#!/usr/bin/env python3
"""
Honeycomb-preserving standee cutout test.

Creates a third-slot cutout that preserves the stacked corrugation by
cutting each loose layer independently, then joining the layers (without
merging) for easy inspection.

Expected scene objects:
- Cardboard_Corrugation (stage 1 stacked mesh)
- Chibi_Image_Plane (image plane with chibi PNG in material)

Output object:
- Cardboard_Corrugation_Stage2_Honeycomb (at X_OFFSET)
"""

import bpy
import bmesh
import runpy
from mathutils import Vector

SOURCE_MESH = "Cardboard_Corrugation"
PLANE_NAME = "Chibi_Image_Plane"
CUTTER_NAME = "Cutout_Cutter_TMP_Honeycomb"
OUTPUT_NAME = "Cardboard_Corrugation_Stage2_Honeycomb"
X_OFFSET = 1.6


def apply_modifiers(obj):
    deps = bpy.context.evaluated_depsgraph_get()
    obj_eval = obj.evaluated_get(deps)
    new_mesh = bpy.data.meshes.new_from_object(obj_eval)
    obj.modifiers.clear()
    obj.data = new_mesh


def remove_if_exists(name):
    obj = bpy.data.objects.get(name)
    if obj:
        bpy.data.objects.remove(obj, do_unlink=True)


def find_image_from_plane(plane):
    if not plane or not plane.data.materials:
        return None
    mat = plane.data.materials[0]
    if not mat or not mat.node_tree:
        return None
    for node in mat.node_tree.nodes:
        if node.type == "TEX_IMAGE" and node.image:
            return node.image
    return None


def extract_face_components(bm):
    visited = set()
    components = []
    for face in bm.faces:
        if face.index in visited:
            continue
        stack = [face]
        comp = []
        visited.add(face.index)
        while stack:
            cur = stack.pop()
            comp.append(cur.index)
            for edge in cur.edges:
                for other in edge.link_faces:
                    if other.index not in visited:
                        visited.add(other.index)
                        stack.append(other)
        components.append(comp)
    return components


def build_object_from_faces(source_obj, bm_source, face_indices, name):
    bm_new = bmesh.new()
    vert_map = {}
    for face_index in face_indices:
        face = bm_source.faces[face_index]
        new_verts = []
        for v in face.verts:
            if v.index not in vert_map:
                vert_map[v.index] = bm_new.verts.new(v.co)
            new_verts.append(vert_map[v.index])
        try:
            bm_new.faces.new(new_verts)
        except ValueError:
            pass
    bm_new.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm_new.to_mesh(mesh)
    bm_new.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.matrix_world = source_obj.matrix_world.copy()
    for mat in source_obj.data.materials:
        obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    return obj


def main():
    source = bpy.data.objects.get(SOURCE_MESH)
    if source is None:
        raise RuntimeError(f"Source mesh not found: {SOURCE_MESH}")

    plane = bpy.data.objects.get(PLANE_NAME)
    img = find_image_from_plane(plane)
    if img is None:
        raise RuntimeError("Chibi image not found on image plane")

    # Clean old output if present
    remove_if_exists(OUTPUT_NAME)

    # Duplicate source to generate the cutout cutter (no operators)
    cutter = source.copy()
    cutter.data = source.data.copy()
    cutter.name = CUTTER_NAME
    bpy.context.collection.objects.link(cutter)

    # Run existing cutout script on the cutter duplicate
    ns = runpy.run_path(
        bpy.path.abspath("//scripts/blender_standee_cutter.py"),
        run_name="__standee__",
    )
    ns["create_standee_cutout"](cutter, alpha_image=img, preserve_thickness=True)

    # Split source into loose-part face components without operators
    bm = bmesh.new()
    bm.from_mesh(source.data)
    bm.faces.ensure_lookup_table()
    components = extract_face_components(bm)
    layer_objs = []
    for idx, comp in enumerate(components):
        obj = build_object_from_faces(source, bm, comp, f"{OUTPUT_NAME}_Layer{idx:02d}")
        layer_objs.append(obj)
    bm.free()

    # Intersect each layer with the cutter
    for obj in layer_objs:
        mod = obj.modifiers.new(name="LayerCut", type="BOOLEAN")
        mod.operation = "INTERSECT"
        mod.object = cutter
        mod.solver = "EXACT"
        apply_modifiers(obj)

    # Parent layers to an empty for easy transform
    parent = bpy.data.objects.new(OUTPUT_NAME, None)
    bpy.context.collection.objects.link(parent)
    for obj in layer_objs:
        obj.parent = parent
    parent.location = Vector((X_OFFSET, parent.location.y, parent.location.z))

    # Cleanup temp objects
    remove_if_exists(CUTTER_NAME)

    print(f"Created honeycomb-preserving cutout: {OUTPUT_NAME}")


if __name__ == "__main__":
    main()
