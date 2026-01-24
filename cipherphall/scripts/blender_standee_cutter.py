#!/usr/bin/env python3
"""
Blender Standee Cookie-Cutter Script

Creates Card Hunter style cardboard standees from a rectangular mesh with:
- Image texture on front face (preserved through boolean)
- Honeycomb cardboard texture on edges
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
import math
from mathutils import Vector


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

    # Geometry
    MIN_THICKNESS = 0.01  # Minimum thickness to maintain
    EXTRUDE_DEPTH = 0.005  # Depth for cookie cutter extrusion

    # Materials
    FRONT_MATERIAL_NAME = "Standee_Front"
    EDGE_MATERIAL_NAME = "Standee_Edge"
    BACK_MATERIAL_NAME = "Standee_Back"
    EDGE_STYLE = "WOOD_PBR"  # WOOD_PBR or HONEYCOMB
    EDGE_PBR_NAME = "PBR_Wood_Oak"
    EDGE_PBR_SCALE = 10.0
    DEFAULT_HEIGHT = 1.0
    DEFAULT_THICKNESS = 0.01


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

    # Write to mesh
    bm.to_mesh(mesh_data)
    bm.free()

    # Match transform of target object
    cutter_obj.matrix_world = mesh_obj.matrix_world.copy()

    return cutter_obj


def create_inverse_cutter(silhouette_uvs, mesh_obj, extrude_depth=0.05):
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
    bool_mod.solver = 'EXACT'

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

        links.new(tex_node.outputs['Color'], bsdf.inputs['Base Color'])
        links.new(tex_node.outputs['Alpha'], bsdf.inputs['Alpha'])

        mat.blend_method = 'CLIP'
        if hasattr(mat, "shadow_method"):
            mat.shadow_method = 'CLIP'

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

        links.new(tex_node.outputs['Color'], bsdf.inputs['Base Color'])
        links.new(tex_node.outputs['Alpha'], bsdf.inputs['Alpha'])

        mat.blend_method = 'CLIP'
        if hasattr(mat, "shadow_method"):
            mat.shadow_method = 'CLIP'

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

            pbr_folder = PBR_ASSETS.get("Wood_Oak")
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


def assign_materials_by_normal(obj, thickness_axis):
    """
    Assign materials to faces based on their normal direction:
    - Faces pointing along +thickness axis -> Front (slot 0)
    - Faces pointing along -thickness axis -> Back (slot 2)
    - All other faces -> Edge (slot 1)
    """
    mesh = obj.data

    # Ensure we have at least 3 material slots
    while len(mesh.materials) < 3:
        mesh.materials.append(None)

    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.faces.ensure_lookup_table()

    threshold = 0.7  # Dot product threshold for face direction

    for face in bm.faces:
        normal = face.normal

        if thickness_axis == 'X':
            if normal.x > threshold:
                face.material_index = 0  # Front
            elif normal.x < -threshold:
                face.material_index = 2  # Back
            else:
                face.material_index = 1  # Edge
        elif thickness_axis == 'Y':
            if normal.y > threshold:
                face.material_index = 0  # Front
            elif normal.y < -threshold:
                face.material_index = 2  # Back
            else:
                face.material_index = 1  # Edge
        else:  # Z
            if normal.z > threshold:
                face.material_index = 0  # Front
            elif normal.z < -threshold:
                face.material_index = 2  # Back
            else:
                face.material_index = 1  # Edge

    bm.to_mesh(mesh)
    bm.free()


def create_standee_from_image(image_path, mesh_name="Cardboard_Corrugation", use_uv_transfer=True):
    """Create a standee from an image without relying on a prebuilt cardboard mesh.

    Keep use_uv_transfer=True to preserve image alignment to the cutout silhouette.
    """
    image = bpy.data.images.load(str(image_path), check_existing=True)
    mesh_obj = bpy.data.objects.get(mesh_name)
    if mesh_obj is None:
        mesh_obj = create_base_rectangle_from_image(image, name=mesh_name)

    if mesh_obj.type != 'MESH':
        raise ValueError(f"{mesh_name} is not a mesh")

    front_mat, edge_mat, back_mat = ensure_standee_materials(mesh_obj, image)
    rebuild_front_material(front_mat, image)
    rebuild_front_material(back_mat, image)

    prev_uv_transfer = StandeeConfig.USE_UV_TRANSFER
    StandeeConfig.USE_UV_TRANSFER = use_uv_transfer
    try:
        return create_standee_cutout(mesh_obj, alpha_image=image, preserve_thickness=True)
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
    silhouette_uvs = extract_silhouette_from_image(alpha_image, StandeeConfig.ALPHA_THRESHOLD)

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
    print(f"Silhouette has {len(silhouette_uvs)} vertices")

    # Step 4: Create inverse cookie cutter
    print("Creating inverse cookie cutter...")
    inverse_cutter = create_inverse_cutter(silhouette_uvs, mesh_obj, original_thickness)

    # Step 5: Ensure proper materials before boolean
    print("Setting up materials...")
    front_mat, edge_mat, back_mat = ensure_standee_materials(mesh_obj, alpha_image)

    # Step 6: Apply boolean difference
    print("Applying boolean cut...")
    uv_source = None
    if StandeeConfig.USE_UV_TRANSFER:
        uv_source = bpy.data.objects.get(StandeeConfig.UV_SOURCE_OBJECT)

    bool_mod = mesh_obj.modifiers.new(name="CookieCut", type='BOOLEAN')
    bool_mod.operation = 'DIFFERENCE'
    bool_mod.object = inverse_cutter
    bool_mod.solver = 'EXACT'

    # Apply the modifier without context ops
    apply_modifiers_with_depsgraph(mesh_obj)

    # Step 7: Clean up cutter
    bpy.data.objects.remove(inverse_cutter, do_unlink=True)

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
    assign_materials_by_normal(mesh_obj, thickness_axis)

    # Step 10: Verify thickness
    _, new_thickness = get_mesh_thickness(mesh_obj)
    print(f"Final thickness: {new_thickness:.4f}")

    if preserve_thickness and abs(new_thickness - original_thickness) > 0.001:
        print(f"WARNING: Thickness changed from {original_thickness:.4f} to {new_thickness:.4f}")

    print("="*60)
    print("STANDEE CREATION COMPLETE")
    print("="*60)

    return mesh_obj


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
            create_standee_cutout(mesh_obj, preserve_thickness=self.preserve_thickness)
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
            create_standee_cutout(mesh_obj)
        except Exception as e:
            print(f"Error: {e}")
    else:
        print("Select a mesh object and run this script again,")
        print("or use the operator: bpy.ops.mesh.create_standee()")
