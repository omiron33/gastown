#!/usr/bin/env python3
"""
Simple Blender Standee Cutter

Fixes the three issues with standee creation:
1. Image showing on front face (not white)
2. Honeycomb cardboard edges preserved
3. Correct thickness (not 4x thicker)

USAGE:
1. Open Blender with your rectangular standee mesh
2. The mesh should have your image material already applied
3. Open this script in Blender's Text Editor
4. Set the IMAGE_PATH variable below to your chibi image
5. Run the script (Alt+P or Run Script button)

The script will:
- Create a silhouette cutter from the image alpha
- Boolean cut the mesh to the silhouette shape
- Preserve the front face material/UVs
- Apply honeycomb material to edge faces
- Maintain original thickness
"""

import bpy
import bmesh
from mathutils import Vector
import os

# =============================================================================
# CONFIGURATION - EDIT THESE VALUES
# =============================================================================

# Path to your chibi image (with transparency)
IMAGE_PATH = "/path/to/your/chibi_image.png"

# Simplification level for silhouette (higher = smoother but less detail)
SIMPLIFY_DECIMATE_RATIO = 0.1

# Padding around silhouette in world units (meters). 0.002 = 2mm bleed.
PADDING_WORLD = 0.002

# =============================================================================
# STEP 1: Create Honeycomb Edge Material
# =============================================================================

def create_honeycomb_material():
    """Create a procedural honeycomb cardboard material"""
    mat_name = "Cardboard_Honeycomb"

    # Check if already exists
    if mat_name in bpy.data.materials:
        return bpy.data.materials[mat_name]

    mat = bpy.data.materials.new(name=mat_name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links

    # Clear defaults
    nodes.clear()

    # Output
    output = nodes.new('ShaderNodeOutputMaterial')
    output.location = (600, 0)

    # Principled BSDF
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.location = (300, 0)
    bsdf.inputs['Roughness'].default_value = 0.85

    # Color ramp for honeycomb pattern
    color_ramp = nodes.new('ShaderNodeValToRGB')
    color_ramp.location = (0, 0)
    color_ramp.color_ramp.elements[0].color = (0.76, 0.58, 0.38, 1.0)  # Light kraft
    color_ramp.color_ramp.elements[1].color = (0.35, 0.25, 0.15, 1.0)  # Dark holes

    # Voronoi for honeycomb pattern
    voronoi = nodes.new('ShaderNodeTexVoronoi')
    voronoi.location = (-200, 0)
    voronoi.feature = 'F1'
    voronoi.inputs['Scale'].default_value = 80.0  # Honeycomb density

    # Mapping for better control
    mapping = nodes.new('ShaderNodeMapping')
    mapping.location = (-400, 0)
    mapping.inputs['Scale'].default_value = (1, 1, 3)  # Stretch along thickness

    # Tex coord
    tex_coord = nodes.new('ShaderNodeTexCoord')
    tex_coord.location = (-600, 0)

    # Bump for depth
    bump = nodes.new('ShaderNodeBump')
    bump.location = (100, -200)
    bump.inputs['Strength'].default_value = 0.5

    # Connect
    links.new(tex_coord.outputs['Object'], mapping.inputs['Vector'])
    links.new(mapping.outputs['Vector'], voronoi.inputs['Vector'])
    links.new(voronoi.outputs['Distance'], color_ramp.inputs['Fac'])
    links.new(voronoi.outputs['Distance'], bump.inputs['Height'])
    links.new(color_ramp.outputs['Color'], bsdf.inputs['Base Color'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    links.new(bsdf.outputs['BSDF'], output.inputs['Surface'])

    print(f"Created honeycomb material: {mat_name}")
    return mat


# =============================================================================
# STEP 2: Create Silhouette Mesh from Image
# =============================================================================

def create_silhouette_from_image(image_path, target_mesh):
    """
    Create a 2D silhouette mesh from an image's alpha channel.
    The silhouette is scaled and positioned to match the target mesh.
    """
    # Load image
    if not os.path.exists(image_path):
        raise FileNotFoundError(f"Image not found: {image_path}")

    img = bpy.data.images.load(image_path)
    width, height = img.size

    print(f"Loaded image: {width}x{height}")

    # Get target mesh bounds
    target_obj = target_mesh
    bbox = [Vector(corner) for corner in target_obj.bound_box]
    min_x = min(v.x for v in bbox)
    max_x = max(v.x for v in bbox)
    min_y = min(v.y for v in bbox)
    max_y = max(v.y for v in bbox)
    min_z = min(v.z for v in bbox)
    max_z = max(v.z for v in bbox)

    # Determine orientation (which axis is thin = thickness)
    dims = (max_x - min_x, max_y - min_y, max_z - min_z)
    thickness_axis = dims.index(min(dims))

    print(f"Mesh bounds: X[{min_x:.3f}, {max_x:.3f}] Y[{min_y:.3f}, {max_y:.3f}] Z[{min_z:.3f}, {max_z:.3f}]")
    print(f"Thickness axis: {['X', 'Y', 'Z'][thickness_axis]} (value: {dims[thickness_axis]:.4f})")

    # Create plane with image
    bpy.ops.mesh.primitive_plane_add(size=1)
    silhouette_obj = bpy.context.active_object
    silhouette_obj.name = "Silhouette_Plane"

    # Add image as texture (for viewport preview)
    mat = bpy.data.materials.new(name="Silhouette_Material")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    output = nodes.new('ShaderNodeOutputMaterial')
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    tex = nodes.new('ShaderNodeTexImage')
    tex.image = img

    links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
    links.new(bsdf.outputs['BSDF'], output.inputs['Surface'])

    mat.blend_method = 'CLIP'
    silhouette_obj.data.materials.append(mat)

    # Convert to mesh with alpha-based geometry
    # Use the Solidify + Decimate approach for silhouette extraction

    # Scale plane to match image aspect ratio
    aspect = width / height
    silhouette_obj.scale = (aspect, 1, 1)
    bpy.ops.object.transform_apply(scale=True)

    # Now we need to actually trace the alpha.
    # Blender doesn't have a built-in alpha trace, so we'll use a different approach:
    # Create a dense grid and remove vertices where alpha < threshold

    # Subdivide the plane
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.subdivide(number_cuts=64)  # Create detailed mesh
    bpy.ops.object.mode_set(mode='OBJECT')

    # Compute silhouette plane bounds for proper UV mapping
    plane_bbox = [Vector(corner) for corner in silhouette_obj.bound_box]
    min_px = min(v.x for v in plane_bbox)
    max_px = max(v.x for v in plane_bbox)
    min_py = min(v.y for v in plane_bbox)
    max_py = max(v.y for v in plane_bbox)
    plane_w = max_px - min_px
    plane_h = max_py - min_py

    # Padding in UV (map 2mm bleed into UV space of the target mesh)
    pad_u = (PADDING_WORLD / dims[0]) if dims[0] else 0.0
    pad_v = (PADDING_WORLD / dims[1]) if dims[1] else 0.0
    scale_u = 1.0 + 2.0 * pad_u
    scale_v = 1.0 + 2.0 * pad_v

    # Sample image alpha at each vertex and delete transparent vertices
    mesh = silhouette_obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)

    # Get pixel data
    pixels = list(img.pixels)  # RGBA flat array

    verts_to_delete = []
    for v in bm.verts:
        # Map vertex position (0-1 range) to image coordinates
        u = (v.co.x - min_px) / plane_w if plane_w else 0.0
        vv = (v.co.y - min_py) / plane_h if plane_h else 0.0

        # Apply padding (bleed)
        u = 0.5 + (u - 0.5) * scale_u
        vv = 0.5 + (vv - 0.5) * scale_v

        # Clamp to valid range
        u = max(0, min(1, u))
        vv = max(0, min(1, vv))

        # Sample image
        px = int(u * (width - 1))
        py = int(vv * (height - 1))
        idx = (py * width + px) * 4
        alpha = pixels[idx + 3] if idx + 3 < len(pixels) else 0

        if alpha < 0.5:
            verts_to_delete.append(v)

    # Delete transparent vertices
    bmesh.ops.delete(bm, geom=verts_to_delete, context='VERTS')

    bm.to_mesh(mesh)
    bm.free()

    # Clean up mesh
    bpy.context.view_layer.objects.active = silhouette_obj
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=0.01)
    bpy.ops.mesh.dissolve_limited(angle_limit=0.1)
    bpy.ops.object.mode_set(mode='OBJECT')

    # Add Decimate modifier to simplify
    decimate = silhouette_obj.modifiers.new(name="Simplify", type='DECIMATE')
    decimate.ratio = SIMPLIFY_DECIMATE_RATIO
    bpy.ops.object.modifier_apply(modifier=decimate.name)

    # Scale and position to match target mesh
    if thickness_axis == 0:  # X is thin (YZ plane)
        silhouette_obj.scale = (max_z - min_z, max_y - min_y, 1)
        silhouette_obj.rotation_euler = (1.5708, 0, 1.5708)  # Rotate to YZ plane
        silhouette_obj.location = ((min_x + max_x) / 2, (min_y + max_y) / 2, (min_z + max_z) / 2)
    elif thickness_axis == 1:  # Y is thin (XZ plane)
        silhouette_obj.scale = (max_x - min_x, max_z - min_z, 1)
        silhouette_obj.rotation_euler = (1.5708, 0, 0)  # Rotate to XZ plane
        silhouette_obj.location = ((min_x + max_x) / 2, (min_y + max_y) / 2, (min_z + max_z) / 2)
    else:  # Z is thin (XY plane)
        silhouette_obj.scale = (max_x - min_x, max_y - min_y, 1)
        silhouette_obj.location = ((min_x + max_x) / 2, (min_y + max_y) / 2, (min_z + max_z) / 2)

    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    return silhouette_obj, img


# =============================================================================
# STEP 3: Boolean Cut the Standee
# =============================================================================

def boolean_cut_standee(standee_obj, silhouette_obj, original_thickness, thickness_axis):
    """
    Use the silhouette to cut the standee shape.
    Uses INTERSECT to keep only the silhouette area.
    """
    # First, extrude the silhouette to make it a solid cutter
    bpy.context.view_layer.objects.active = silhouette_obj
    silhouette_obj.select_set(True)

    # Go to edit mode and select all
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')

    # Extrude along the thickness axis (more than the standee thickness)
    if thickness_axis == 0:
        extrude_vec = (original_thickness * 2, 0, 0)
    elif thickness_axis == 1:
        extrude_vec = (0, original_thickness * 2, 0)
    else:
        extrude_vec = (0, 0, original_thickness * 2)

    bpy.ops.mesh.extrude_region_move(
        TRANSFORM_OT_translate={"value": extrude_vec}
    )

    # Clean up geometry
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)

    bpy.ops.object.mode_set(mode='OBJECT')

    # Position the cutter to encompass the standee
    mesh = silhouette_obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)

    # Offset all verts so cutter surrounds the target
    for v in bm.verts:
        if thickness_axis == 0:
            v.co.x -= original_thickness
        elif thickness_axis == 1:
            v.co.y -= original_thickness
        else:
            v.co.z -= original_thickness

    bm.to_mesh(mesh)
    bm.free()

    # Apply boolean INTERSECT
    bpy.context.view_layer.objects.active = standee_obj
    standee_obj.select_set(True)

    bool_mod = standee_obj.modifiers.new(name="SilhouetteCut", type='BOOLEAN')
    bool_mod.operation = 'INTERSECT'
    bool_mod.object = silhouette_obj
    bool_mod.solver = 'EXACT'

    # Apply the modifier
    bpy.ops.object.modifier_apply(modifier=bool_mod.name)

    print("Boolean cut applied")

    return standee_obj


# =============================================================================
# STEP 4: Assign Materials to Faces
# =============================================================================

def assign_front_back_uvs(standee_obj, thickness_axis):
    """Project UVs for front/back faces after boolean."""
    mesh = standee_obj.data

    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")

    bm = bmesh.new()
    bm.from_mesh(mesh)
    uv_layer = bm.loops.layers.uv.active

    # Local bounds
    xs = [v.co.x for v in bm.verts]
    ys = [v.co.y for v in bm.verts]
    zs = [v.co.z for v in bm.verts]
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    min_z, max_z = min(zs), max(zs)

    def project(loop):
        if thickness_axis == 0:  # X thin, face plane YZ
            u = (loop.vert.co.y - min_y) / (max_y - min_y) if max_y != min_y else 0.0
            v = (loop.vert.co.z - min_z) / (max_z - min_z) if max_z != min_z else 0.0
        elif thickness_axis == 1:  # Y thin, face plane XZ
            u = (loop.vert.co.x - min_x) / (max_x - min_x) if max_x != min_x else 0.0
            v = (loop.vert.co.z - min_z) / (max_z - min_z) if max_z != min_z else 0.0
        else:  # Z thin, face plane XY
            u = (loop.vert.co.x - min_x) / (max_x - min_x) if max_x != min_x else 0.0
            v = (loop.vert.co.y - min_y) / (max_y - min_y) if max_y != min_y else 0.0
        return (u, v)

    threshold = 0.5
    for face in bm.faces:
        normal = face.normal
        if thickness_axis == 0:
            is_front = normal.x > threshold or normal.x < -threshold
        elif thickness_axis == 1:
            is_front = normal.y > threshold or normal.y < -threshold
        else:
            is_front = normal.z > threshold or normal.z < -threshold

        if is_front:
            for loop in face.loops:
                loop[uv_layer].uv = project(loop)

    bm.to_mesh(mesh)
    bm.free()


def assign_face_materials(standee_obj, front_mat, edge_mat, thickness_axis):
    """
    Assign materials based on face normal:
    - Front faces (facing +thickness) get front_mat
    - Back faces (facing -thickness) get front_mat (or back_mat)
    - Edge faces (perpendicular to thickness) get edge_mat
    """
    mesh = standee_obj.data

    # Ensure materials are in slots
    # Clear and re-add in correct order
    mat_list = list(mesh.materials)
    mesh.materials.clear()

    mesh.materials.append(front_mat)  # Index 0 - Front
    mesh.materials.append(edge_mat)   # Index 1 - Edge

    # Use BMesh to assign materials
    bm = bmesh.new()
    bm.from_mesh(mesh)

    threshold = 0.5  # Dot product threshold

    for face in bm.faces:
        normal = face.normal

        # Check which way face is pointing
        if thickness_axis == 0:  # X is thin
            is_front = normal.x > threshold
            is_back = normal.x < -threshold
        elif thickness_axis == 1:  # Y is thin
            is_front = normal.y > threshold
            is_back = normal.y < -threshold
        else:  # Z is thin
            is_front = normal.z > threshold
            is_back = normal.z < -threshold

        if is_front or is_back:
            face.material_index = 0  # Front/back material
        else:
            face.material_index = 1  # Edge material

    bm.to_mesh(mesh)
    bm.free()

    print("Materials assigned to faces")


# =============================================================================
# MAIN EXECUTION
# =============================================================================

def main():
    print("\n" + "="*60)
    print("STANDEE COOKIE CUTTER - SIMPLE VERSION")
    print("="*60)

    # Get active object
    standee_obj = bpy.context.active_object
    if standee_obj is None or standee_obj.type != 'MESH':
        print("ERROR: Select your rectangular standee mesh first!")
        return

    print(f"Processing: {standee_obj.name}")

    # Store original material (front face with image)
    front_mat = None
    if standee_obj.data.materials:
        front_mat = standee_obj.data.materials[0]
        print(f"Found front material: {front_mat.name}")

    # Get original thickness
    bbox = [Vector(corner) for corner in standee_obj.bound_box]
    dims = (
        max(v.x for v in bbox) - min(v.x for v in bbox),
        max(v.y for v in bbox) - min(v.y for v in bbox),
        max(v.z for v in bbox) - min(v.z for v in bbox)
    )
    thickness_axis = dims.index(min(dims))
    original_thickness = dims[thickness_axis]

    print(f"Original thickness: {original_thickness:.4f} on axis {['X','Y','Z'][thickness_axis]}")

    # Create honeycomb edge material
    edge_mat = create_honeycomb_material()

    # Check for image path
    if IMAGE_PATH == "/path/to/your/chibi_image.png":
        # Try to find image from material
        if front_mat and front_mat.use_nodes:
            for node in front_mat.node_tree.nodes:
                if node.type == 'TEX_IMAGE' and node.image:
                    # Use this image
                    img = node.image
                    if img.filepath:
                        image_path = bpy.path.abspath(img.filepath)
                        print(f"Using image from material: {image_path}")
                        break
            else:
                print("ERROR: Set IMAGE_PATH at the top of the script!")
                return
        else:
            print("ERROR: Set IMAGE_PATH at the top of the script!")
            return
    else:
        image_path = IMAGE_PATH

    # Create silhouette
    print("\nCreating silhouette from image...")
    silhouette_obj, img = create_silhouette_from_image(image_path, standee_obj)

    # Apply boolean cut
    print("\nApplying boolean cut...")
    boolean_cut_standee(standee_obj, silhouette_obj, original_thickness, thickness_axis)

    # Clean up silhouette cutter
    bpy.data.objects.remove(silhouette_obj, do_unlink=True)

    # Verify thickness didn't change
    bbox = [Vector(corner) for corner in standee_obj.bound_box]
    new_dims = (
        max(v.x for v in bbox) - min(v.x for v in bbox),
        max(v.y for v in bbox) - min(v.y for v in bbox),
        max(v.z for v in bbox) - min(v.z for v in bbox)
    )
    new_thickness = new_dims[thickness_axis]
    print(f"\nFinal thickness: {new_thickness:.4f}")

    if abs(new_thickness - original_thickness) > 0.001:
        print(f"WARNING: Thickness changed! Original: {original_thickness:.4f}, New: {new_thickness:.4f}")

    # Restore UVs on front/back faces
    assign_front_back_uvs(standee_obj, thickness_axis)

    # Assign materials
    print("\nAssigning materials...")
    if front_mat:
        assign_face_materials(standee_obj, front_mat, edge_mat, thickness_axis)

    print("\n" + "="*60)
    print("DONE! Your standee should now have:")
    print("  - Image on front face")
    print("  - Honeycomb cardboard on edges")
    print("  - Original thickness preserved")
    print("="*60)


# Run when script is executed
if __name__ == "__main__":
    main()
