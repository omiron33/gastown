#!/usr/bin/env python3
"""
Large Asset Base Pipeline (Blender)

Creates slab bases for large assets (props/vehicles/buildings) and applies
realistic cardboard edge material to side faces, with white front/back.

Usage (Blender Text Editor / MCP):
  - Run this script
  - Call create_large_asset_base(...) from the console
"""

from pathlib import Path

import bpy
import bmesh
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
EDGE_ASSET_NAME = "Cardboard_Edge_Realistic"
EDGE_MAT_NAME = "PBR_Cardboard_Edge_Realistic"
FRONT_BACK_MAT_NAME = "Slab_FrontBack_White"


SIZE_CLASSES = {
    "S": {"width": 1.0, "depth": 1.0, "thickness": 0.08},
    "L": {"width": 4.0, "depth": 2.0, "thickness": 0.22},
    "XL": {"width": 8.0, "depth": 4.0, "thickness": 0.40},
}


def _ensure_front_back_white() -> bpy.types.Material:
    mat = bpy.data.materials.get(FRONT_BACK_MAT_NAME) or bpy.data.materials.new(FRONT_BACK_MAT_NAME)
    mat.use_nodes = True
    for node in mat.node_tree.nodes:
        if node.type == "BSDF_PRINCIPLED":
            node.inputs["Base Color"].default_value = (1.0, 1.0, 1.0, 1.0)
            node.inputs["Roughness"].default_value = 0.7
            break
    return mat


def _ensure_edge_material() -> bpy.types.Material:
    from blender_pbr_edge_materials import (
        build_pbr_material_from_maps,
        PBR_MAP_ASSETS,
    )

    entry = PBR_MAP_ASSETS.get(EDGE_ASSET_NAME)
    if entry is None:
        raise RuntimeError(f"Missing edge map asset: {EDGE_ASSET_NAME}")
    folder = entry["folder"]
    if not folder.exists():
        raise RuntimeError(f"Edge map folder missing: {folder}")

    return build_pbr_material_from_maps(
        EDGE_MAT_NAME,
        folder,
        entry["files"],
        mapping_scale=0.5,
    )


def _assign_edge_faces(obj: bpy.types.Object) -> None:
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.faces.ensure_lookup_table()

    axis_idx = min(range(3), key=lambda i: obj.dimensions[i])
    axis = Vector((1, 0, 0)) if axis_idx == 0 else Vector((0, 1, 0)) if axis_idx == 1 else Vector((0, 0, 1))

    for f in bm.faces:
        dot = f.normal.dot(axis)
        if dot > 0.5 or dot < -0.5:
            f.material_index = 0  # front/back
        else:
            f.material_index = 1  # edge

    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def create_large_asset_base(
    name: str,
    *,
    width: float,
    depth: float,
    thickness: float,
    location=(0.0, 0.0, 0.0),
) -> bpy.types.Object:
    if bpy.ops.object.mode_set.poll():
        bpy.ops.object.mode_set(mode="OBJECT")

    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)

    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, verts=bm.verts, vec=(width, thickness, depth))
    bm.to_mesh(mesh)
    bm.free()

    obj.location = (location[0], location[1], depth / 2)

    front_back = _ensure_front_back_white()
    edge = _ensure_edge_material()

    obj.data.materials.clear()
    obj.data.materials.append(front_back)
    obj.data.materials.append(edge)
    _assign_edge_faces(obj)
    return obj


def create_size_class_base(name: str, size_class: str, location=(0.0, 0.0, 0.0)) -> bpy.types.Object:
    spec = SIZE_CLASSES.get(size_class.upper())
    if not spec:
        raise RuntimeError(f"Unknown size class: {size_class}")
    return create_large_asset_base(name, location=location, **spec)
