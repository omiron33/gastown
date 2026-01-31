#!/usr/bin/env python3
"""
Blender Standee Full Pipeline Script

Creates Card Hunter style cardboard standees from a rectangular mesh with:
- Image texture on front/back (preserved through boolean)
- Mask cutout based on alpha channel
- PBR wood edge material applied after cut
- Proper thickness (matches original)

Usage in Blender:
1. Select your rectangular standee mesh (with image material on front)
2. Run this script in Blender's scripting workspace
3. Provide the alpha mask image path when prompted (or use automatic detection)

Requirements:
- Blender 3.0+
- Original mesh must have at least 2 materials:
  - Index 0: Front face material (with image texture)
  - Index 1: Edge/cardboard material (honeycomb pattern)
- OR the script will create default materials

Author: Cipherphall Standee Factory
"""

import bpy
import bmesh
import os
import sys
from pathlib import Path
import math
import runpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


# =============================================================================
# Configuration
# =============================================================================

class StandeeConfig:
    """Configuration for standee generation"""
    # Silhouette extraction
    ALPHA_THRESHOLD = 0.5  # Pixels with alpha > this are considered opaque
    SIMPLIFY_TOLERANCE = 0.005  # Simplification tolerance for silhouette (0-1)
    SMOOTH_ITERATIONS = 2       # Laplacian smoothing passes on the contour
    SMOOTH_ALPHA = 0.5          # Blend toward neighbor average per pass
    USE_UV_TRANSFER = True      # Preserve original UVs via data transfer after boolean
    UV_SOURCE_OBJECT = "Chibi_Image_Plane"  # Object with correct UVs for the front image
    PADDING_WORLD = 0.002  # 2mm bleed, converted to UV based on mesh size
    FORCE_BASELINE = False  # Flatten the bottom edge for stable standees
    BASELINE_BAND_UV = 0.08  # Portion of image height to flatten at the bottom
    BASELINE_PAD_UV = 0.0    # Optional pad to widen baseline (UV space)
    FORCE_BOTTOM_RECT = False  # Force bottom region to be fully opaque for cutout
    BOTTOM_RECT_SPLIT_UV = 0.5  # Bottom portion (0-1) to force as full-width rectangle

    # Geometry
    MIN_THICKNESS = 0.01  # Minimum thickness to maintain
    EXTRUDE_DEPTH = 0.005  # Depth for cookie cutter extrusion

    # Materials
    FRONT_MATERIAL_NAME = "Standee_Front"
    EDGE_MATERIAL_NAME = "Standee_Edge"
    BACK_MATERIAL_NAME = "Standee_Back"
    EDGE_STYLE = "WOOD_PBR"  # WOOD_PBR or HONEYCOMB
    EDGE_PBR_NAME = "PBR_Cardboard_Edge_Realistic"
    EDGE_PBR_ASSET = "Cardboard_Edge_Realistic"
    EDGE_PBR_SCALE = 0.5

    # ─── World Scale Constants ─────────────────────────────────────
    # Canonical: 1 hex = 4 feet diameter (flat-to-flat)
    # These mirror src/app/world/worldScale.ts
    HEX_SIZE_WU = 1.0
    HEX_WIDTH_WU = math.sqrt(3) * HEX_SIZE_WU  # ~1.732
    HEX_DIAMETER_FEET = 4.0
    WU_PER_FOOT = HEX_WIDTH_WU / HEX_DIAMETER_FEET  # ~0.433

    # Per-asset-type target dimensions (world units)
    ASSET_TARGET_HEIGHTS = {
        'character_small':  3.5 * WU_PER_FOOT,   # ~1.52 WU
        'character_medium': 5.5 * WU_PER_FOOT,   # ~2.38 WU
        'character_large':  8.0 * WU_PER_FOOT,   # ~3.46 WU
        'building_small':   10.0 * WU_PER_FOOT,  # ~4.33 WU
        'building_medium':  20.0 * WU_PER_FOOT,  # ~8.66 WU
        'building_large':   30.0 * WU_PER_FOOT,  # ~13.0 WU
    }

    ASSET_TARGET_WIDTHS = {
        'character_small':  HEX_WIDTH_WU * 0.6,   # ~1.04 WU
        'character_medium': HEX_WIDTH_WU * 0.85,  # ~1.47 WU
        'character_large':  HEX_WIDTH_WU,          # ~1.73 WU
        'building_small':   HEX_WIDTH_WU,          # ~1.73 WU
        'building_medium':  HEX_WIDTH_WU * 2,      # ~3.46 WU
        'building_large':   HEX_WIDTH_WU * 3,      # ~5.20 WU
    }

    # Legacy dimensions (kept for backward compatibility with existing GLBs)
    DEFAULT_HEIGHT = 1.0
    # Default slab thickness matches Card_Slab (and tech-shaman) GLB thickness.
    DEFAULT_THICKNESS = 0.0502
    GROUND_Z = 0.0
    GROUND_MARGIN = 0.001
    HIDE_PANES_AFTER_CUT = True
    IMAGE_INTERPOLATION = "Closest"
    FRONT_BACK_EPS = 0.001
    USE_BASE_SLAB = True
    BASE_SLAB_OBJECT = "Card_Slab"
    BASE_SLAB_PATH = "assets/standees/_base/card_slab_default.blend"
    BASE_SLAB_DIMS = (0.6173, 0.0502, 0.8827)  # X, Y, Z dims from Card_Slab asset
    VALIDATE_OUTPUT = True
    MIN_VERTS_AFTER_CUT = 16
    MIN_FACES_AFTER_CUT = 12
    SNAP_TO_TOKEN = True
    SNAP_TOKEN_NAME = "Standee_Token"
    SNAP_PENETRATION = 0.002
    SNAP_NORMAL_THRESHOLD = -0.9
    SNAP_CREATE_TOKEN = True
    SNAP_TOKEN_SCRIPT = "standee_token_hex.py"


# =============================================================================
# Utility Functions
# =============================================================================

def get_active_mesh():
    """Get the active mesh object or raise error"""
    obj = bpy.context.active_object
    if obj is None:
        raise ValueError("No active object selected")
    if obj.type != 'MESH':
        raise ValueError(f"Active object is not a mesh: {obj.type}")
    return obj


def get_mesh_bounds(obj):
    """Get the bounding box dimensions in local space"""
    bbox = [Vector(corner) for corner in obj.bound_box]
    min_corner = Vector((
        min(v.x for v in bbox),
        min(v.y for v in bbox),
        min(v.z for v in bbox)
    ))
    max_corner = Vector((
        max(v.x for v in bbox),
        max(v.y for v in bbox),
        max(v.z for v in bbox)
    ))
    return min_corner, max_corner


def flatten_bottom_edge(uvs, band=0.08, pad=0.0):
    """Flatten the lowest part of the silhouette to a straight horizontal base."""
    if not uvs:
        return uvs

    min_v = min(v for _, v in uvs)
    band_max = min_v + band

    bottom = [(u, v) for (u, v) in uvs if v <= band_max]
    if not bottom:
        return uvs

    min_u = max(0.0, min(u for u, _ in bottom) - pad)
    max_u = min(1.0, max(u for u, _ in bottom) + pad)

    flattened = []
    for u, v in uvs:
        if v <= band_max:
            clamped_u = min(max(u, min_u), max_u)
            flattened.append((clamped_u, min_v))
        else:
            flattened.append((u, v))
    return flattened


def create_alpha_override_image(image, split=0.5):
    """Return a temporary image copy with the bottom portion forced opaque."""
    tmp = image.copy()
    tmp.name = f"{image.name}_mask_override"
    width, height = tmp.size[0], tmp.size[1]
    pixels = list(tmp.pixels)

    cutoff = max(0, min(height, int(height * split)))
    for y in range(cutoff):
        row_start = (y * width) * 4
        for x in range(width):
            idx = row_start + x * 4
            pixels[idx + 3] = 1.0

    tmp.pixels = pixels
    tmp.update()
    return tmp


def ensure_above_floor(obj, ground_z=None, margin=None):
    """Lift object so its world-space min Z sits above the ground plane."""
    if ground_z is None:
        ground_z = StandeeConfig.GROUND_Z
    if margin is None:
        margin = StandeeConfig.GROUND_MARGIN

    min_world_z = min((obj.matrix_world @ Vector(corner)).z for corner in obj.bound_box)
    target_z = ground_z + margin
    if min_world_z < target_z:
        obj.location.z += (target_z - min_world_z)


def apply_modifiers_with_depsgraph(obj):
    """Apply modifiers without relying on UI context."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    obj_eval = obj.evaluated_get(depsgraph)
    new_mesh = bpy.data.meshes.new_from_object(obj_eval)
    obj.modifiers.clear()
    obj.data = new_mesh


def transfer_uvs_from_source(target_obj, source_obj):
    """Transfer UVs from source to target using a Data Transfer modifier."""
    if not target_obj.data.uv_layers:
        target_obj.data.uv_layers.new(name="UVMap")
    mod = target_obj.modifiers.new(name="UVTransfer", type='DATA_TRANSFER')
    mod.object = source_obj
    mod.use_loop_data = True
    mod.data_types_loops = {'UV'}
    mod.loop_mapping = 'POLYINTERP_NEAREST'
    apply_modifiers_with_depsgraph(target_obj)


def ensure_uv_source_plane(mesh_obj, image, name="Chibi_Image_Plane", create_back=True, back_name="Card_Back_Pane"):
    """
    Ensure UV source planes exist and are aligned to the mesh's outer faces.
    Creates/updates the front plane (UV source) and an optional back plane.
    """
    if image is None:
        return None

    min_corner, max_corner = get_mesh_bounds(mesh_obj)
    thickness_axis, _ = get_mesh_thickness(mesh_obj)

    if thickness_axis == 'X':
        umin, umax = min_corner.y, max_corner.y
        vmin, vmax = min_corner.z, max_corner.z
        front_axis = max_corner.x
        back_axis = min_corner.x
        def vtx(u, v, axis_val):
            return Vector((axis_val, u, v))
    elif thickness_axis == 'Y':
        umin, umax = min_corner.x, max_corner.x
        vmin, vmax = min_corner.z, max_corner.z
        front_axis = max_corner.y
        back_axis = min_corner.y
        def vtx(u, v, axis_val):
            return Vector((u, axis_val, v))
    else:
        umin, umax = min_corner.x, max_corner.x
        vmin, vmax = min_corner.y, max_corner.y
        front_axis = max_corner.z
        back_axis = min_corner.z
        def vtx(u, v, axis_val):
            return Vector((u, v, axis_val))

    def create_or_update_plane(obj_name, axis_val):
        obj = bpy.data.objects.get(obj_name)
        if obj is None:
            mesh = bpy.data.meshes.new(f"{obj_name}_Mesh")
            obj = bpy.data.objects.new(obj_name, mesh)
            bpy.context.scene.collection.objects.link(obj)
        else:
            mesh = bpy.data.meshes.new(f"{obj_name}_Mesh")
            obj.data = mesh

        bm = bmesh.new()
        verts = [
            bm.verts.new(vtx(umin, vmin, axis_val)),
            bm.verts.new(vtx(umax, vmin, axis_val)),
            bm.verts.new(vtx(umax, vmax, axis_val)),
            bm.verts.new(vtx(umin, vmax, axis_val)),
        ]
        bm.faces.new(verts)
        uv_layer = bm.loops.layers.uv.new("UVMap")

        uv_coords = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
        for face in bm.faces:
            for loop, uv in zip(face.loops, uv_coords):
                loop[uv_layer].uv = uv

        bm.to_mesh(mesh)
        bm.free()

        obj.matrix_world = mesh_obj.matrix_world.copy()

        mat = bpy.data.materials.get(StandeeConfig.FRONT_MATERIAL_NAME)
        if mat is None:
            mat = create_front_material(image)
        else:
            rebuild_front_material(mat, image)
        obj.data.materials.clear()
        obj.data.materials.append(mat)
        return obj

    front_obj = create_or_update_plane(name, front_axis)

    if create_back:
        create_or_update_plane(back_name, back_axis)

    return front_obj


def append_object_from_blend(blend_path, object_name):
    """Append an object by name from a .blend file."""
    if not blend_path.exists():
        return None
    with bpy.data.libraries.load(str(blend_path), link=False) as (data_from, data_to):
        if object_name not in data_from.objects:
            return None
        data_to.objects = [object_name]
    if not data_to.objects:
        return None
    obj = data_to.objects[0]
    return obj


def ensure_cardboard_mesh(mesh_name="Cardboard_Corrugation"):
    """Ensure the cardboard mesh exists by appending it from known .blend sources."""
    existing = bpy.data.objects.get(mesh_name)
    if existing and existing.type == 'MESH':
        if existing.name not in bpy.context.scene.objects:
            bpy.context.scene.collection.objects.link(existing)
    return existing


def _bvh_from_object(obj):
    mesh = obj.data
    world = obj.matrix_world
    verts = [world @ v.co for v in mesh.vertices]
    polys = [p.vertices[:] for p in mesh.polygons]
    return BVHTree.FromPolygons(verts, polys, all_triangles=False)


def _bottom_vertices(obj, normal_threshold):
    mesh = obj.data
    mw = obj.matrix_world
    nmat = mw.to_3x3()
    verts = []
    for poly in mesh.polygons:
        n = (nmat @ poly.normal).normalized()
        if n.z < normal_threshold:
            for vid in poly.vertices:
                verts.append(mw @ mesh.vertices[vid].co)
    if verts:
        return verts
    # Fallback to lowest 5% of vertices if no downward faces found
    world_verts = [mw @ v.co for v in mesh.vertices]
    if not world_verts:
        return []
    zs = sorted(v.z for v in world_verts)
    z_cut = zs[max(0, int(len(zs) * 0.05) - 1)]
    return [v for v in world_verts if v.z <= z_cut + 1e-6]


def _ensure_hex_token():
    """Create the hex token using the locked-dimension script if missing."""
    token = bpy.data.objects.get(StandeeConfig.SNAP_TOKEN_NAME)
    if token or not StandeeConfig.SNAP_CREATE_TOKEN:
        return token

    script_root = Path(__file__).resolve().parents[0]
    token_script = script_root / StandeeConfig.SNAP_TOKEN_SCRIPT
    if not token_script.exists():
        print(f"WARN: Token script not found: {token_script}")
        return None

    try:
        ns = runpy.run_path(str(token_script), run_name="__standee_token__")
        if "ensure_hex_token" in ns:
            ns["ensure_hex_token"]()
        token = bpy.data.objects.get(StandeeConfig.SNAP_TOKEN_NAME)
        return token
    except Exception as exc:
        print(f"WARN: Failed to create hex token ({exc})")
        return None


def snap_standee_to_token(standee):
    token = bpy.data.objects.get(StandeeConfig.SNAP_TOKEN_NAME)
    if token is None:
        token = _ensure_hex_token()
    if token is None:
        print("WARN: Token not found; skipping snap.")
        return False

    bvh = _bvh_from_object(token)
    candidates = _bottom_vertices(standee, StandeeConfig.SNAP_NORMAL_THRESHOLD)
    if not candidates:
        print("WARN: No candidate vertices found for snap.")
        return False

    down = Vector((0.0, 0.0, -1.0))
    min_hit = None
    for v in candidates:
        origin = v + Vector((0.0, 0.0, 0.01))
        hit = bvh.ray_cast(origin, down, 10.0)
        if hit[0] is None:
            continue
        dist = (origin - hit[0]).length
        if min_hit is None or dist < min_hit:
            min_hit = dist

    if min_hit is None:
        print("WARN: No raycast hit on token.")
        return False

    delta = min_hit - StandeeConfig.SNAP_PENETRATION
    standee.location.z -= delta
    bpy.context.view_layer.update()
    return True


def _snap_with_external_script(
    standee,
    token_name=None,
    penetration=None,
    normal_threshold=None,
):
    """Snap standee using the dedicated standee_snap_to_token.py script."""
    script_root = Path(__file__).resolve().parents[0]
    snap_script = script_root / "standee_snap_to_token.py"
    if not snap_script.exists():
        print(f"WARN: Snap script not found: {snap_script}")
        return False

    token = bpy.data.objects.get(token_name or StandeeConfig.SNAP_TOKEN_NAME)
    if token is None:
        token = _ensure_hex_token()
    if token is None:
        print("WARN: Token not found; skipping external snap.")
        return False

    try:
        ns = runpy.run_path(str(snap_script), run_name="__standee_snap__")
        snap_fn = ns.get("snap_standee_to_token")
        if snap_fn is None:
            print("WARN: snap_standee_to_token not found in snap script.")
            return False
        snap_fn(
            standee,
            token,
            penetration if penetration is not None else StandeeConfig.SNAP_PENETRATION,
            normal_threshold if normal_threshold is not None else StandeeConfig.SNAP_NORMAL_THRESHOLD,
        )
        return True
    except Exception as exc:
        print(f"WARN: External snap failed ({exc})")
        return False

    repo_root = Path(__file__).resolve().parents[1]
    candidates = [
        repo_root / "factory_node_01_image_applied.blend",
        repo_root / "cardboard_creation_room_v01.blend",
        repo_root / "cardboard_v02.blend",
        repo_root / "cardboard_v01.blend",
        repo_root / "angled_corrugate_interior.blend",
    ]

    for blend_path in candidates:
        obj = append_object_from_blend(blend_path, mesh_name)
        if obj is not None:
            if obj.name not in bpy.context.scene.objects:
                bpy.context.scene.collection.objects.link(obj)
            return obj

    return None


def ensure_base_slab_mesh():
    """Ensure the base slab mesh exists by loading/appending it from the base slab asset."""
    existing = bpy.data.objects.get(StandeeConfig.BASE_SLAB_OBJECT)
    if existing and existing.type == 'MESH':
        if existing.name not in bpy.context.scene.objects:
            bpy.context.scene.collection.objects.link(existing)
        # Always keep slabs above the floor plane before cutting.
        ensure_above_floor(existing)
        return existing

    repo_root = Path(__file__).resolve().parents[1]
    slab_path = repo_root / StandeeConfig.BASE_SLAB_PATH
    if not slab_path.exists():
        return None

    # If current file is the slab file, do not reload; just create fallback if missing
    if Path(bpy.data.filepath) == slab_path:
        obj = bpy.data.objects.get(StandeeConfig.BASE_SLAB_OBJECT)
        if obj:
            if obj.name not in bpy.context.scene.objects:
                bpy.context.scene.collection.objects.link(obj)
            ensure_above_floor(obj)
            return obj
        obj = create_base_slab_from_dims(name=StandeeConfig.BASE_SLAB_OBJECT)
        ensure_above_floor(obj)
        return obj

    # Append the slab from the asset file
    try:
        with bpy.data.libraries.load(str(slab_path), link=False) as (data_from, data_to):
            if StandeeConfig.BASE_SLAB_OBJECT not in data_from.objects:
                return None
            data_to.objects = [StandeeConfig.BASE_SLAB_OBJECT]
    except Exception:
        # Fall back to a generated slab if the .blend is unreadable (version mismatch, corruption).
        obj = create_base_slab_from_dims(name=StandeeConfig.BASE_SLAB_OBJECT)
        ensure_above_floor(obj)
        return obj

    obj = data_to.objects[0] if data_to.objects else None
    if obj and obj.name not in bpy.context.scene.objects:
        bpy.context.scene.collection.objects.link(obj)
    if obj is None:
        obj = create_base_slab_from_dims(name=StandeeConfig.BASE_SLAB_OBJECT)
    ensure_above_floor(obj)
    return obj


def get_mesh_thickness(obj):
    """Determine the thickness axis and value of the mesh"""
    min_c, max_c = get_mesh_bounds(obj)
    dims = max_c - min_c

    # Find the smallest dimension (thickness axis)
    if dims.x <= dims.y and dims.x <= dims.z:
        return 'X', dims.x
    elif dims.y <= dims.x and dims.y <= dims.z:
        return 'Y', dims.y
    else:
        return 'Z', dims.z


def create_base_rectangle_from_image(image, name="Cardboard_Corrugation"):
    """Create a solid rectangular mesh sized to the image aspect ratio."""
    if image is None:
        raise ValueError("Image required to size base rectangle")

    img_w, img_h = image.size
    if not img_h:
        raise ValueError("Image height is zero")

    aspect = img_w / img_h
    height = StandeeConfig.DEFAULT_HEIGHT
    width = height * aspect
    thickness = StandeeConfig.DEFAULT_THICKNESS

    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)

    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, verts=bm.verts, vec=(width, thickness, height))
    bm.to_mesh(mesh)
    bm.free()

    obj.location = (0.0, 0.0, height * 0.5)
    # Explicitly lift above the ground plane before any cuts.
    ensure_above_floor(obj)

    return obj


def create_base_slab_from_dims(name="Card_Slab"):
    """Create a simple slab using the recorded base slab dimensions."""
    width, thickness, height = StandeeConfig.BASE_SLAB_DIMS

    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)

    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, verts=bm.verts, vec=(width, thickness, height))
    bm.to_mesh(mesh)
    bm.free()

    obj.location = (0.0, 0.0, height * 0.5)
    # Explicitly lift above the ground plane before any cuts.
    ensure_above_floor(obj)
    return obj


def find_image_texture_in_material(mat):
    """Find the image texture node in a material's node tree"""
    if mat is None or mat.node_tree is None:
        return None

    for node in mat.node_tree.nodes:
        if node.type == 'TEX_IMAGE' and node.image:
            return node.image
    return None


def find_front_image(obj):
    """Find the standee image from the mesh's materials"""
    for mat in obj.data.materials:
        img = find_image_texture_in_material(mat)
        if img:
            return img
    return None


# =============================================================================
# Silhouette Extraction
# =============================================================================

def extract_silhouette_from_image(image, threshold=0.5):
    """
    Extract silhouette vertices from image alpha channel.
    Returns list of (u, v) coordinates forming the silhouette outline.
    """
    if image is None:
        raise ValueError("No image provided for silhouette extraction")

    # Get image pixels
    width, height = image.size[0], image.size[1]
    pixels = list(image.pixels)  # RGBA flat array

    # Create alpha mask
    alpha_mask = []
    for y in range(height):
        row = []
        for x in range(width):
            idx = (y * width + x) * 4  # 4 channels (RGBA)
            alpha = pixels[idx + 3]  # Alpha is 4th channel
            row.append(alpha > threshold)
        alpha_mask.append(row)

    # Build edge mask
    edge_mask = [[False for _ in range(width)] for _ in range(height)]

    def is_edge_pixel(px, py):
        if not alpha_mask[py][px]:
            return False
        for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            ny, nx = py + dy, px + dx
            if ny < 0 or ny >= height or nx < 0 or nx >= width:
                return True
            if not alpha_mask[ny][nx]:
                return True
        return False

    start = None
    for y in range(height):
        for x in range(width):
            if is_edge_pixel(x, y):
                edge_mask[y][x] = True
                if start is None:
                    start = (x, y)
            elif alpha_mask[y][x]:
                edge_mask[y][x] = False

    if start is None:
        raise ValueError("Could not extract valid silhouette (no edge pixels)")

    # Trace boundary using a simple chain-code (Moore-neighbor) walk
    # Neighbor order: clockwise starting at east
    dirs = [(1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1)]
    contour = []
    current = start
    prev_dir = 0
    max_steps = width * height * 2

    for _ in range(max_steps):
        contour.append(current)
        found = False
        # Start search from two steps counter-clockwise (right-hand rule)
        for i in range(8):
            idx = (prev_dir + 6 + i) % 8
            nx = current[0] + dirs[idx][0]
            ny = current[1] + dirs[idx][1]
            if 0 <= nx < width and 0 <= ny < height and edge_mask[ny][nx]:
                current = (nx, ny)
                prev_dir = idx
                found = True
                break
        if not found:
            break
        if current == start:
            break

    if len(contour) < 3:
        raise ValueError("Could not extract valid silhouette (need at least 3 points)")

    contour_points = [((x + 0.5) / width, (y + 0.5) / height) for x, y in contour]

    # Smooth to reduce jagged pixel edges before simplifying
    contour_points = smooth_contour(
        contour_points,
        iterations=StandeeConfig.SMOOTH_ITERATIONS,
        alpha=StandeeConfig.SMOOTH_ALPHA,
    )

    # Simplify contour using Ramer-Douglas-Peucker algorithm
    simplified = simplify_contour(contour_points, StandeeConfig.SIMPLIFY_TOLERANCE)

    return simplified


def simplify_contour(points, tolerance):
    """Simplify a contour using Ramer-Douglas-Peucker algorithm"""
    if len(points) < 3:
        return points

    # Find the point with max distance from the line between start and end
    start, end = points[0], points[-1]
    max_dist = 0
    max_idx = 0

    for i in range(1, len(points) - 1):
        dist = point_to_line_distance(points[i], start, end)
        if dist > max_dist:
            max_dist = dist
            max_idx = i

    if max_dist > tolerance:
        # Recursively simplify
        left = simplify_contour(points[:max_idx + 1], tolerance)
        right = simplify_contour(points[max_idx:], tolerance)
        return left[:-1] + right
    else:
        return [start, end]


def smooth_contour(points, iterations=2, alpha=0.5):
    """Laplacian-like smoothing to reduce jagged edges."""
    if len(points) < 3:
        return points
    pts = list(points)
    n = len(pts)
    for _ in range(iterations):
        new_pts = []
        for i in range(n):
            prev_p = pts[i - 1]
            next_p = pts[(i + 1) % n]
            avg_u = (prev_p[0] + next_p[0]) * 0.5
            avg_v = (prev_p[1] + next_p[1]) * 0.5
            u = pts[i][0] * (1.0 - alpha) + avg_u * alpha
            v = pts[i][1] * (1.0 - alpha) + avg_v * alpha
            new_pts.append((u, v))
        pts = new_pts
    return pts


def point_to_line_distance(point, line_start, line_end):
    """Calculate perpendicular distance from point to line"""
    x0, y0 = point
    x1, y1 = line_start
    x2, y2 = line_end

    num = abs((y2 - y1) * x0 - (x2 - x1) * y0 + x2 * y1 - y2 * x1)
    den = math.sqrt((y2 - y1) ** 2 + (x2 - x1) ** 2)

    if den == 0:
        return 0
    return num / den


# =============================================================================
# Boolean Helpers
# =============================================================================

def pick_boolean_solver(preferred="EXACT"):
    """Pick a boolean solver compatible with the current Blender version."""
    try:
        enums = {
            e.identifier
            for e in bpy.types.BooleanModifier.bl_rna.properties["solver"].enum_items
        }
        if preferred in enums:
            return preferred
        if preferred == "FLOAT" and "FAST" in enums:
            return "FAST"
        if "EXACT" in enums:
            return "EXACT"
        if "FAST" in enums:
            return "FAST"
    except Exception:
        pass
    return preferred


# =============================================================================
# Cookie Cutter Creation
# =============================================================================

def create_cookie_cutter(silhouette_uvs, mesh_obj, extrude_depth=0.05):
    """
    Create a cookie cutter mesh from silhouette UV coordinates.
    The cutter is positioned and sized to match the target mesh.
    """
    min_corner, max_corner = get_mesh_bounds(mesh_obj)
    thickness_axis, thickness = get_mesh_thickness(mesh_obj)

    # Determine the face plane (perpendicular to thickness axis)
    if thickness_axis == 'X':
        # Front face is in YZ plane
        face_axes = ('Y', 'Z')
        face_min = (min_corner.y, min_corner.z)
        face_max = (max_corner.y, max_corner.z)
        extrude_vec = Vector((extrude_depth * 3, 0, 0))  # Extrude along X
    elif thickness_axis == 'Y':
        # Front face is in XZ plane
        face_axes = ('X', 'Z')
        face_min = (min_corner.x, min_corner.z)
        face_max = (max_corner.x, max_corner.z)
        extrude_vec = Vector((0, extrude_depth * 3, 0))  # Extrude along Y
    else:  # Z
        # Front face is in XY plane
        face_axes = ('X', 'Y')
        face_min = (min_corner.x, min_corner.y)
        face_max = (max_corner.x, max_corner.y)
        extrude_vec = Vector((0, 0, extrude_depth * 3))  # Extrude along Z

    face_size = (face_max[0] - face_min[0], face_max[1] - face_min[1])

    # Convert UV silhouette to 3D coordinates
    vertices_3d = []
    for u, v in silhouette_uvs:
        # Map UV (0-1) to face coordinates
        local_x = face_min[0] + u * face_size[0]
        local_y = face_min[1] + v * face_size[1]

        if thickness_axis == 'X':
            vertices_3d.append(Vector((min_corner.x - extrude_depth, local_x, local_y)))
        elif thickness_axis == 'Y':
            vertices_3d.append(Vector((local_x, min_corner.y - extrude_depth, local_y)))
        else:
            vertices_3d.append(Vector((local_x, local_y, min_corner.z - extrude_depth)))

    # Create the cutter mesh
    mesh_data = bpy.data.meshes.new("CookieCutter")
    cutter_obj = bpy.data.objects.new("CookieCutter", mesh_data)
    bpy.context.collection.objects.link(cutter_obj)

    # Create BMesh for the cutter
    bm = bmesh.new()

    # Add front face vertices
    front_verts = [bm.verts.new(v) for v in vertices_3d]
    bm.verts.ensure_lookup_table()

    # Create front face
    try:
        front_face = bm.faces.new(front_verts)
    except ValueError:
        # Vertices might be in wrong order, try reversed
        front_face = bm.faces.new(list(reversed(front_verts)))

    # Extrude to create volume
    ret = bmesh.ops.extrude_face_region(bm, geom=[front_face])
    extruded_verts = [v for v in ret['geom'] if isinstance(v, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=extrude_vec, verts=extruded_verts)

    # Recalculate normals
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    # Clean and triangulate to improve boolean stability on complex silhouettes
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.triangulate(bm, faces=bm.faces)

    # Write to mesh
    bm.to_mesh(mesh_data)
    bm.free()

    # Match transform of target object
    cutter_obj.matrix_world = mesh_obj.matrix_world.copy()

    return cutter_obj


def create_inverse_cutter(silhouette_uvs, mesh_obj, extrude_depth=0.05, solver="EXACT"):
    """
    Create an INVERSE cookie cutter - a box with the silhouette cut out.
    This is used to boolean-subtract the area OUTSIDE the silhouette.
    """
    min_corner, max_corner = get_mesh_bounds(mesh_obj)
    thickness_axis, thickness = get_mesh_thickness(mesh_obj)

    # Create a box that encompasses the mesh with margin
    margin = 0.1
    box_min = min_corner - Vector((margin, margin, margin))
    box_max = max_corner + Vector((margin, margin, margin))

    # Create box mesh
    box_mesh = bpy.data.meshes.new("InverseCutter")
    box_obj = bpy.data.objects.new("InverseCutter", box_mesh)
    bpy.context.collection.objects.link(box_obj)

    bm = bmesh.new()

    # Create box
    bmesh.ops.create_cube(bm, size=1.0)

    # Scale and position to match bounds
    for v in bm.verts:
        v.co.x = box_min.x + (v.co.x + 0.5) * (box_max.x - box_min.x)
        v.co.y = box_min.y + (v.co.y + 0.5) * (box_max.y - box_min.y)
        v.co.z = box_min.z + (v.co.z + 0.5) * (box_max.z - box_min.z)

    bm.to_mesh(box_mesh)
    bm.free()

    # Align to mesh world transform
    box_obj.matrix_world = mesh_obj.matrix_world.copy()

    # Now create the silhouette cutter and subtract it from the box
    silhouette_cutter = create_cookie_cutter(silhouette_uvs, mesh_obj, extrude_depth * 2)

    # Apply boolean difference: box - silhouette = inverse cutter
    bool_mod = box_obj.modifiers.new(name="Subtract_Silhouette", type='BOOLEAN')
    bool_mod.operation = 'DIFFERENCE'
    bool_mod.object = silhouette_cutter
    bool_mod.solver = pick_boolean_solver(solver)

    # Apply the modifier without context ops
    apply_modifiers_with_depsgraph(box_obj)

    # Delete the silhouette cutter
    bpy.data.objects.remove(silhouette_cutter, do_unlink=True)

    return box_obj


# =============================================================================
# Material Management
# =============================================================================

def ensure_standee_materials(obj, front_image=None):
    """
    Ensure the mesh has proper standee materials:
    - Slot 0: Front face (with image)
    - Slot 1: Edge/cardboard (honeycomb pattern)
    - Slot 2: Back face (optional, can be same as front or different)

    Returns: (front_mat, edge_mat, back_mat)
    """
    mesh = obj.data

    # Check existing materials
    existing_front = None
    existing_edge = None

    for i, mat in enumerate(mesh.materials):
        if mat is None:
            continue
        # Try to identify by name or by having image texture
        if "front" in mat.name.lower() or find_image_texture_in_material(mat):
            existing_front = mat
        elif (
            "edge" in mat.name.lower()
            or "cardboard" in mat.name.lower()
            or mat.name == StandeeConfig.EDGE_PBR_NAME
        ):
            existing_edge = mat

    # Create or get front material
    if existing_front:
        front_mat = existing_front
    else:
        front_mat = bpy.data.materials.get(StandeeConfig.FRONT_MATERIAL_NAME)
        if front_mat is None:
            front_mat = create_front_material(front_image)

    # Create or get edge material
    if existing_edge:
        edge_mat = existing_edge
    else:
        edge_mat = bpy.data.materials.get(StandeeConfig.EDGE_MATERIAL_NAME)
        if edge_mat is None:
            edge_mat = create_edge_material(style=StandeeConfig.EDGE_STYLE)

    # Back material (same as front for now)
    back_mat = front_mat

    # Ensure materials are in the right slots
    mesh.materials.clear()
    mesh.materials.append(front_mat)  # Slot 0
    mesh.materials.append(edge_mat)   # Slot 1
    mesh.materials.append(back_mat)   # Slot 2

    return front_mat, edge_mat, back_mat


def create_front_material(image=None):
    """Create the front face material with image texture"""
    mat = bpy.data.materials.new(name=StandeeConfig.FRONT_MATERIAL_NAME)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links

    # Clear default nodes
    nodes.clear()

    # Create nodes
    output = nodes.new('ShaderNodeOutputMaterial')
    output.location = (400, 0)

    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.location = (100, 0)

    if image:
        tex_node = nodes.new('ShaderNodeTexImage')
        tex_node.location = (-200, 0)
        tex_node.image = image
        tex_node.interpolation = StandeeConfig.IMAGE_INTERPOLATION

        links.new(tex_node.outputs['Color'], bsdf.inputs['Base Color'])
        links.new(tex_node.outputs['Alpha'], bsdf.inputs['Alpha'])

        mat.blend_method = 'CLIP'
        if hasattr(mat, "shadow_method"):
            mat.shadow_method = 'CLIP'
        if hasattr(mat, "alpha_threshold"):
            mat.alpha_threshold = 0.5

    links.new(bsdf.outputs['BSDF'], output.inputs['Surface'])

    return mat


def rebuild_front_material(mat, image=None):
    """Rebuild an existing material to be a front/back image material."""
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links

    nodes.clear()

    output = nodes.new('ShaderNodeOutputMaterial')
    output.location = (400, 0)

    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.location = (100, 0)

    if image:
        tex_node = nodes.new('ShaderNodeTexImage')
        tex_node.location = (-200, 0)
        tex_node.image = image
        tex_node.extension = 'CLIP'
        tex_node.interpolation = StandeeConfig.IMAGE_INTERPOLATION

        links.new(tex_node.outputs['Color'], bsdf.inputs['Base Color'])
        links.new(tex_node.outputs['Alpha'], bsdf.inputs['Alpha'])

        mat.blend_method = 'CLIP'
        if hasattr(mat, "shadow_method"):
            mat.shadow_method = 'CLIP'
        if hasattr(mat, "alpha_threshold"):
            mat.alpha_threshold = 0.5

    links.new(bsdf.outputs['BSDF'], output.inputs['Surface'])
    return mat


def create_edge_material(style="HONEYCOMB"):
    """Create the edge material. Defaults to procedural honeycomb."""
    if style == "WOOD_PBR":
        try:
            import sys
            from pathlib import Path
            script_root = Path(__file__).resolve().parents[0]
            if str(script_root) not in sys.path:
                sys.path.insert(0, str(script_root))
            from blender_pbr_edge_materials import build_pbr_material, PBR_ASSETS

            pbr_folder = PBR_ASSETS.get(StandeeConfig.EDGE_PBR_ASSET)
            if pbr_folder and pbr_folder.exists():
                return build_pbr_material(
                    StandeeConfig.EDGE_PBR_NAME,
                    pbr_folder,
                    is_metal=False,
                    roughness_scale=1.0,
                    mapping_scale=StandeeConfig.EDGE_PBR_SCALE,
                )
        except Exception as exc:
            print(f"WARN: PBR wood edge build failed ({exc}); falling back to honeycomb")

    # Create the cardboard edge material with honeycomb pattern
    mat = bpy.data.materials.new(name=StandeeConfig.EDGE_MATERIAL_NAME)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links

    # Clear default nodes
    nodes.clear()

    # Create nodes for procedural honeycomb pattern
    output = nodes.new('ShaderNodeOutputMaterial')
    output.location = (600, 0)

    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.location = (300, 0)
    bsdf.inputs['Roughness'].default_value = 0.8

    # Mix shader for honeycomb pattern
    mix_rgb = nodes.new('ShaderNodeMixRGB')
    mix_rgb.location = (0, 0)
    mix_rgb.inputs['Color1'].default_value = (0.76, 0.60, 0.42, 1.0)  # Light cardboard
    mix_rgb.inputs['Color2'].default_value = (0.45, 0.35, 0.25, 1.0)  # Dark cardboard

    # Voronoi texture for honeycomb
    voronoi = nodes.new('ShaderNodeTexVoronoi')
    voronoi.location = (-200, 0)
    voronoi.feature = 'F1'
    voronoi.inputs['Scale'].default_value = 50.0  # Adjust for honeycomb density

    # Texture coordinate
    tex_coord = nodes.new('ShaderNodeTexCoord')
    tex_coord.location = (-400, 0)

    # Bump for depth effect
    bump = nodes.new('ShaderNodeBump')
    bump.location = (100, -200)
    bump.inputs['Strength'].default_value = 0.3

    # Connect nodes
    links.new(tex_coord.outputs['Object'], voronoi.inputs['Vector'])
    links.new(voronoi.outputs['Distance'], mix_rgb.inputs['Fac'])
    links.new(voronoi.outputs['Distance'], bump.inputs['Height'])
    links.new(mix_rgb.outputs['Color'], bsdf.inputs['Base Color'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    links.new(bsdf.outputs['BSDF'], output.inputs['Surface'])

    return mat


def assign_materials_by_position(obj, thickness_axis):
    """
    Assign materials to faces based on position along the thickness axis:
    - Faces at max axis -> Front (slot 0)
    - Faces at min axis -> Back (slot 2 if present, else front)
    - All other faces -> Edge (slot 1)
    """
    mesh = obj.data

    # Ensure we have at least 2 material slots (front + edge)
    while len(mesh.materials) < 2:
        mesh.materials.append(None)

    min_corner, max_corner = get_mesh_bounds(obj)
    if thickness_axis == 'X':
        min_axis, max_axis = min_corner.x, max_corner.x
        axis_idx = 0
    elif thickness_axis == 'Y':
        min_axis, max_axis = min_corner.y, max_corner.y
        axis_idx = 1
    else:
        min_axis, max_axis = min_corner.z, max_corner.z
        axis_idx = 2

    eps = max(StandeeConfig.FRONT_BACK_EPS, (max_axis - min_axis) * 0.05)

    front_index = 0
    edge_index = 1
    back_index = 2 if len(mesh.materials) >= 3 else 0

    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.faces.ensure_lookup_table()

    for face in bm.faces:
        center = face.calc_center_median()
        coord = center[axis_idx]
        if coord >= max_axis - eps:
            face.material_index = front_index
        elif coord <= min_axis + eps:
            face.material_index = back_index
        else:
            face.material_index = edge_index

    bm.to_mesh(mesh)
    bm.free()


def create_standee_from_image(image_path, mesh_name="Cardboard_Corrugation", use_uv_transfer=True):
    """Create a standee from an image without relying on a prebuilt cardboard mesh.

    Keep use_uv_transfer=True to preserve image alignment to the cutout silhouette.
    """
    image = bpy.data.images.load(str(image_path), check_existing=True)
    mesh_obj = bpy.data.objects.get(mesh_name)
    if mesh_obj is None:
        if StandeeConfig.USE_BASE_SLAB:
            mesh_obj = ensure_base_slab_mesh()
        if mesh_obj is None:
            mesh_obj = ensure_cardboard_mesh(mesh_name)
    if mesh_obj is None:
        print("WARN: Cardboard mesh not found in scene or library .blend files; using a simple rectangle.")
        mesh_obj = create_base_rectangle_from_image(image, name=mesh_name)

    if mesh_obj.type != 'MESH':
        raise ValueError(f"{mesh_name} is not a mesh")

    # Ensure the mesh sits above the ground plane before any alignment/cuts
    ensure_above_floor(mesh_obj)

    front_mat, edge_mat, back_mat = ensure_standee_materials(mesh_obj, image)
    rebuild_front_material(front_mat, image)
    rebuild_front_material(back_mat, image)

    prev_uv_transfer = StandeeConfig.USE_UV_TRANSFER
    StandeeConfig.USE_UV_TRANSFER = use_uv_transfer
    try:
        return create_standee_full(mesh_obj, alpha_image=image, preserve_thickness=True)
    finally:
        StandeeConfig.USE_UV_TRANSFER = prev_uv_transfer


def assign_front_back_uvs(obj, thickness_axis):
    """Recreate UVs for front/back faces after boolean."""
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")

    bm = bmesh.new()
    bm.from_mesh(mesh)
    uv_layer = bm.loops.layers.uv.active

    xs = [v.co.x for v in bm.verts]
    ys = [v.co.y for v in bm.verts]
    zs = [v.co.z for v in bm.verts]
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    min_z, max_z = min(zs), max(zs)

    def project(loop):
        if thickness_axis == 'X':  # face plane YZ
            u = (loop.vert.co.y - min_y) / (max_y - min_y) if max_y != min_y else 0.0
            v = (loop.vert.co.z - min_z) / (max_z - min_z) if max_z != min_z else 0.0
        elif thickness_axis == 'Y':  # face plane XZ
            u = (loop.vert.co.x - min_x) / (max_x - min_x) if max_x != min_x else 0.0
            v = (loop.vert.co.z - min_z) / (max_z - min_z) if max_z != min_z else 0.0
        else:  # Z thin, face plane XY
            u = (loop.vert.co.x - min_x) / (max_x - min_x) if max_x != min_x else 0.0
            v = (loop.vert.co.y - min_y) / (max_y - min_y) if max_y != min_y else 0.0
        return (u, v)

    threshold = 0.7
    for face in bm.faces:
        n = face.normal
        if thickness_axis == 'X':
            is_front = n.x > threshold or n.x < -threshold
        elif thickness_axis == 'Y':
            is_front = n.y > threshold or n.y < -threshold
        else:
            is_front = n.z > threshold or n.z < -threshold

        if is_front:
            for loop in face.loops:
                loop[uv_layer].uv = project(loop)

    bm.to_mesh(mesh)
    bm.free()


# =============================================================================
# Main Standee Creation
# =============================================================================

def create_standee_cutout(mesh_obj, alpha_image=None, preserve_thickness=True):
    """
    Main function to create a cookie-cutter standee from a rectangular mesh.

    Args:
        mesh_obj: The source rectangular mesh with image material
        alpha_image: Image to use for silhouette (auto-detected if None)
        preserve_thickness: If True, maintain original mesh thickness

    Returns:
        The modified mesh object
    """
    print("="*60)
    print("STANDEE COOKIE CUTTER")
    print("="*60)

    # Step 1: Get original thickness
    thickness_axis, original_thickness = get_mesh_thickness(mesh_obj)
    print(f"Detected thickness axis: {thickness_axis}")
    print(f"Original thickness: {original_thickness:.4f}")

    # Keep the mesh above the ground before generating planes/cutters
    # (prevents floor plane from intersecting and ruining the cut).
    ensure_above_floor(mesh_obj)

    # Step 2: Find the standee image for silhouette
    if alpha_image is None:
        alpha_image = find_front_image(mesh_obj)

    if alpha_image is None:
        raise ValueError("No image found for silhouette extraction. Please provide alpha_image parameter.")

    print(f"Using image for silhouette: {alpha_image.name}")

    # Ensure bounds are fresh
    mesh_obj.data.update()

    # Step 3: Extract silhouette from image alpha
    print("Extracting silhouette from image...")
    mask_image = alpha_image
    if StandeeConfig.FORCE_BOTTOM_RECT:
        mask_image = create_alpha_override_image(alpha_image, StandeeConfig.BOTTOM_RECT_SPLIT_UV)
    silhouette_uvs = extract_silhouette_from_image(mask_image, StandeeConfig.ALPHA_THRESHOLD)
    if mask_image is not alpha_image:
        bpy.data.images.remove(mask_image)

    # Apply 2mm padding in UV space based on mesh size
    min_c, max_c = get_mesh_bounds(mesh_obj)
    if thickness_axis == 'X':
        face_w = max_c.y - min_c.y
        face_h = max_c.z - min_c.z
    elif thickness_axis == 'Y':
        face_w = max_c.x - min_c.x
        face_h = max_c.z - min_c.z
    else:
        face_w = max_c.x - min_c.x
        face_h = max_c.y - min_c.y

    pad_u = (StandeeConfig.PADDING_WORLD / face_w) if face_w else 0.0
    pad_v = (StandeeConfig.PADDING_WORLD / face_h) if face_h else 0.0
    scale_u = 1.0 + 2.0 * pad_u
    scale_v = 1.0 + 2.0 * pad_v

    padded = []
    for u, v in silhouette_uvs:
        pu = 0.5 + (u - 0.5) * scale_u
        pv = 0.5 + (v - 0.5) * scale_v
        padded.append((min(1.0, max(0.0, pu)), min(1.0, max(0.0, pv))))
    silhouette_uvs = padded
    if StandeeConfig.FORCE_BASELINE:
        silhouette_uvs = flatten_bottom_edge(
            silhouette_uvs,
            band=StandeeConfig.BASELINE_BAND_UV,
            pad=StandeeConfig.BASELINE_PAD_UV,
        )
    print(f"Silhouette has {len(silhouette_uvs)} vertices")

    # Step 4: Create inverse cookie cutter
    print("Creating inverse cookie cutter...")
    # Use FLOAT for slab workflows; EXACT can fail on thin solids and return empty meshes.
    boolean_solver = "EXACT"
    if StandeeConfig.USE_BASE_SLAB or mesh_obj.name == StandeeConfig.BASE_SLAB_OBJECT:
        boolean_solver = "FLOAT"
    boolean_solver = pick_boolean_solver(boolean_solver)

    inverse_cutter = create_inverse_cutter(
        silhouette_uvs,
        mesh_obj,
        original_thickness,
        solver=boolean_solver,
    )

    # Step 5: Ensure proper materials before boolean
    print("Setting up materials...")
    front_mat, edge_mat, back_mat = ensure_standee_materials(mesh_obj, alpha_image)

    # Step 6: Apply boolean difference
    print("Applying boolean cut...")
    uv_source = None
    if StandeeConfig.USE_UV_TRANSFER:
        uv_source = ensure_uv_source_plane(
            mesh_obj,
            alpha_image,
            name=StandeeConfig.UV_SOURCE_OBJECT,
            create_back=True,
        )

    original_mesh_data = mesh_obj.data.copy()

    bool_mod = mesh_obj.modifiers.new(name="CookieCut", type='BOOLEAN')
    bool_mod.operation = 'DIFFERENCE'
    bool_mod.object = inverse_cutter
    bool_mod.solver = boolean_solver

    # Apply the modifier without context ops
    apply_modifiers_with_depsgraph(mesh_obj)

    # Step 7: Clean up cutter
    bpy.data.objects.remove(inverse_cutter, do_unlink=True)

    # If the cutout produced no faces, retry with direct intersect cutter on the original mesh
    if len(mesh_obj.data.polygons) == 0:
        print("WARN: Boolean cut produced empty mesh; retrying with direct intersect cutter.")
        empty_mesh_data = mesh_obj.data
        mesh_obj.data = original_mesh_data
        if empty_mesh_data.users == 0:
            bpy.data.meshes.remove(empty_mesh_data)
        direct_cutter = create_cookie_cutter(silhouette_uvs, mesh_obj, original_thickness)
        bool_mod = mesh_obj.modifiers.new(name="CookieCut_Intersect", type='BOOLEAN')
        bool_mod.operation = 'INTERSECT'
        bool_mod.object = direct_cutter
        bool_mod.solver = boolean_solver
        apply_modifiers_with_depsgraph(mesh_obj)
        bpy.data.objects.remove(direct_cutter, do_unlink=True)

    # Fallback: if boolean failed (still a simple box), try direct intersect cutter
    if len(mesh_obj.data.vertices) <= 8:
        print("WARN: Boolean cut appears unchanged; retrying with direct intersect cutter.")
        direct_cutter = create_cookie_cutter(silhouette_uvs, mesh_obj, original_thickness)
        bool_mod = mesh_obj.modifiers.new(name="CookieCut_Intersect", type='BOOLEAN')
        bool_mod.operation = 'INTERSECT'
        bool_mod.object = direct_cutter
        bool_mod.solver = boolean_solver
        apply_modifiers_with_depsgraph(mesh_obj)
        bpy.data.objects.remove(direct_cutter, do_unlink=True)

    # Abort if the cutout produced no faces
    if len(mesh_obj.data.polygons) == 0:
        raise RuntimeError("Standee cutout produced an empty mesh. Check the source image alpha.")
    if original_mesh_data.users == 0:
        bpy.data.meshes.remove(original_mesh_data)

    # Step 8: Restore UVs
    if uv_source is not None and uv_source.data.uv_layers:
        transfer_uvs_from_source(mesh_obj, uv_source)
        # Restore material slots after mesh data replacement
        mesh_obj.data.materials.clear()
        mesh_obj.data.materials.append(front_mat)
        mesh_obj.data.materials.append(edge_mat)
        mesh_obj.data.materials.append(back_mat)
    else:
        assign_front_back_uvs(mesh_obj, thickness_axis)

    # Step 9: Reassign materials based on face normals
    print("Assigning materials to faces...")
    assign_materials_by_position(mesh_obj, thickness_axis)

    # Step 9b: Hide planes used only for UV transfer to avoid rectangular overlay
    if StandeeConfig.HIDE_PANES_AFTER_CUT:
        for pane_name in (StandeeConfig.UV_SOURCE_OBJECT, "Card_Back_Pane"):
            pane = bpy.data.objects.get(pane_name)
            if pane is not None:
                pane.hide_set(True)
                pane.hide_viewport = True

    # Step 10: Verify thickness
    _, new_thickness = get_mesh_thickness(mesh_obj)
    print(f"Final thickness: {new_thickness:.4f}")

    if preserve_thickness and abs(new_thickness - original_thickness) > 0.001:
        print(f"WARNING: Thickness changed from {original_thickness:.4f} to {new_thickness:.4f}")

    # Step 11: Basic validation for agent runs (cutout only)
    if StandeeConfig.VALIDATE_OUTPUT:
        verts = len(mesh_obj.data.vertices)
        faces = len(mesh_obj.data.polygons)
        if verts <= StandeeConfig.MIN_VERTS_AFTER_CUT or faces <= StandeeConfig.MIN_FACES_AFTER_CUT:
            print(
                "WARN: Standee output looks uncut "
                f"(verts={verts}, faces={faces})."
            )

    print("="*60)
    print("STANDEE CREATION COMPLETE")
    print("="*60)

    return mesh_obj


def apply_textured_edge(obj):
    """Apply PBR wood edge material to the standee mesh if available."""
    try:
        script_root = Path(__file__).resolve().parents[0]
        if str(script_root) not in sys.path:
            sys.path.insert(0, str(script_root))
        from blender_pbr_edge_materials import (
            build_pbr_material,
            build_pbr_material_from_maps,
            apply_pbr_edge_material,
            PBR_ASSETS,
            PBR_MAP_ASSETS,
        )

        if StandeeConfig.EDGE_PBR_ASSET in PBR_MAP_ASSETS:
            entry = PBR_MAP_ASSETS[StandeeConfig.EDGE_PBR_ASSET]
            folder = entry["folder"]
            if not folder.exists():
                print("WARN: PBR edge map folder not found; skipping edge material.")
                return False
            build_pbr_material_from_maps(
                StandeeConfig.EDGE_PBR_NAME,
                folder,
                entry["files"],
                mapping_scale=StandeeConfig.EDGE_PBR_SCALE,
            )
        else:
            pbr_folder = PBR_ASSETS.get(StandeeConfig.EDGE_PBR_ASSET)
            if pbr_folder is None or not pbr_folder.exists():
                print("WARN: PBR wood texture folder not found; skipping edge material.")
                return False

            build_pbr_material(
                StandeeConfig.EDGE_PBR_NAME,
                pbr_folder,
                is_metal=False,
                roughness_scale=1.0,
                mapping_scale=StandeeConfig.EDGE_PBR_SCALE,
            )
        apply_pbr_edge_material(
            obj=obj,
            edge_material=StandeeConfig.EDGE_PBR_NAME,
            front_material=StandeeConfig.FRONT_MATERIAL_NAME,
        )
        # Re-assign by position so interior layers stay edge material
        thickness_axis, _ = get_mesh_thickness(obj)
        assign_materials_by_position(obj, thickness_axis)
        return True
    except Exception as exc:
        print(f"WARN: Failed to apply PBR edge material ({exc})")
        return False


def create_standee_full(mesh_obj, alpha_image=None, preserve_thickness=True):
    """Run cutout and then apply PBR edge material as a full product pipeline."""
    standee = create_standee_cutout(
        mesh_obj,
        alpha_image=alpha_image,
        preserve_thickness=preserve_thickness,
    )
    apply_textured_edge(standee)
    if StandeeConfig.SNAP_TO_TOKEN:
        snap_standee_to_token(standee)
    return standee


def run_full_standee_pipeline(
    albedo_image_path,
    token_sticker_path=None,
    preserve_thickness=True,
    use_base_slab=True,
    snap_with_external_script=True,
):
    """
    End-to-end standee pipeline:
    - Optionally set token sticker image, then ensure hex token.
    - Ensure base slab mesh, apply cookie-cutter + edge material.
    - Snap via standee_snap_to_token.py (external script) if enabled.
    """
    if bpy.ops.object.mode_set.poll():
        bpy.ops.object.mode_set(mode="OBJECT")

    prev_use_base_slab = StandeeConfig.USE_BASE_SLAB
    prev_snap = StandeeConfig.SNAP_TO_TOKEN
    StandeeConfig.USE_BASE_SLAB = use_base_slab
    StandeeConfig.SNAP_TO_TOKEN = not snap_with_external_script

    prev_env = os.environ.get("TOKEN_STICKER_IMAGE")
    if token_sticker_path:
        os.environ["TOKEN_STICKER_IMAGE"] = str(token_sticker_path)
    else:
        os.environ.pop("TOKEN_STICKER_IMAGE", None)

    try:
        _ensure_hex_token()

        base = ensure_base_slab_mesh()
        if base is None:
            raise RuntimeError("Base slab could not be created")

        bpy.context.view_layer.objects.active = base
        base.select_set(True)

        image = bpy.data.images.load(str(albedo_image_path), check_existing=True)
        standee = create_standee_full(base, alpha_image=image, preserve_thickness=preserve_thickness)

        if snap_with_external_script:
            _snap_with_external_script(standee)

        bpy.context.view_layer.update()
        return standee
    finally:
        StandeeConfig.USE_BASE_SLAB = prev_use_base_slab
        StandeeConfig.SNAP_TO_TOKEN = prev_snap
        if prev_env is None:
            os.environ.pop("TOKEN_STICKER_IMAGE", None)
        else:
            os.environ["TOKEN_STICKER_IMAGE"] = prev_env


# =============================================================================
# Blender Operator (for UI integration)
# =============================================================================

class MESH_OT_create_standee(bpy.types.Operator):
    """Create a cookie-cutter standee from the selected mesh"""
    bl_idname = "mesh.create_standee"
    bl_label = "Create Standee Cutout"
    bl_options = {'REGISTER', 'UNDO'}

    preserve_thickness: bpy.props.BoolProperty(
        name="Preserve Thickness",
        description="Maintain the original mesh thickness",
        default=True
    )

    alpha_threshold: bpy.props.FloatProperty(
        name="Alpha Threshold",
        description="Pixels with alpha above this value are considered opaque",
        default=0.5,
        min=0.0,
        max=1.0
    )

    def execute(self, context):
        try:
            mesh_obj = get_active_mesh()
            StandeeConfig.ALPHA_THRESHOLD = self.alpha_threshold
            create_standee_full(mesh_obj, preserve_thickness=self.preserve_thickness)
            self.report({'INFO'}, f"Standee created successfully")
            return {'FINISHED'}
        except Exception as e:
            self.report({'ERROR'}, str(e))
            return {'CANCELLED'}

    def invoke(self, context, event):
        return context.window_manager.invoke_props_dialog(self)


def menu_func(self, context):
    self.layout.operator(MESH_OT_create_standee.bl_idname)


def register():
    bpy.utils.register_class(MESH_OT_create_standee)
    bpy.types.VIEW3D_MT_mesh_add.append(menu_func)


def unregister():
    bpy.utils.unregister_class(MESH_OT_create_standee)
    bpy.types.VIEW3D_MT_mesh_add.remove(menu_func)


# =============================================================================
# Direct Script Execution
# =============================================================================

if __name__ == "__main__":
    # When run directly in Blender's text editor
    try:
        # Try to register operator
        register()
        print("Standee operator registered. Use 'mesh.create_standee' or find in Add > Mesh menu.")
    except:
        pass

    # If there's an active mesh selected, run directly
    if bpy.context.active_object and bpy.context.active_object.type == 'MESH':
        try:
            mesh_obj = get_active_mesh()
            create_standee_full(mesh_obj)
        except Exception as e:
            print(f"Error: {e}")
    else:
        print("Select a mesh object and run this script again,")
        print("or use the operator: bpy.ops.mesh.create_standee()")
