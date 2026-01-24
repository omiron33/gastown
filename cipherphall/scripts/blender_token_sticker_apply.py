#!/usr/bin/env python3
"""
Apply a token sticker image to the inner top hex panel of Standee_Token.

Usage (Blender headless):
  blender -b --factory-startup --python scripts/blender_token_sticker_apply.py -- \
    --image /ABS/PATH/TO/token_face.png

Notes:
- The sticker is mapped via a dedicated UV layer (default: TokenStickerUV)
- The inner top face is detected by clustering the top Z levels
- By default, alpha is disabled so the image fully fills the inner hex
"""

from __future__ import annotations

import argparse
from pathlib import Path

import bpy
import bmesh


def _ensure_material(obj, name: str) -> bpy.types.Material:
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex = nt.nodes.new("ShaderNodeTexImage")
    uvmap = nt.nodes.new("ShaderNodeUVMap")

    uvmap.uv_map = "TokenStickerUV"

    nt.links.new(uvmap.outputs["UV"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Ensure a stable roughness
    bsdf.inputs["Roughness"].default_value = 0.45

    # Add material slot if missing
    if obj.data.materials.find(mat.name) == -1:
        obj.data.materials.append(mat)

    return mat


def _apply_image(mat: bpy.types.Material, image_path: Path, use_alpha: bool) -> None:
    img = bpy.data.images.load(str(image_path), check_existing=True)

    tex = None
    bsdf = None
    for node in mat.node_tree.nodes:
        if node.type == "TEX_IMAGE":
            tex = node
        elif node.type == "BSDF_PRINCIPLED":
            bsdf = node

    if tex is None or bsdf is None:
        raise RuntimeError("Sticker material nodes missing")

    tex.image = img
    tex.image.colorspace_settings.name = "sRGB"

    # Handle alpha
    if use_alpha:
        mat.blend_method = "CLIP"
        mat.shadow_method = "CLIP" if hasattr(mat, "shadow_method") else mat.shadow_method
        mat.node_tree.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    else:
        # Remove any alpha links
        for link in list(mat.node_tree.links):
            if link.to_socket == bsdf.inputs.get("Alpha"):
                mat.node_tree.links.remove(link)
        bsdf.inputs["Alpha"].default_value = 1.0
        mat.blend_method = "OPAQUE"


def _inner_top_faces(bm: bmesh.types.BMesh, z_cluster_eps: float):
    up_faces = [f for f in bm.faces if f.normal.z > 0.9]
    if not up_faces:
        return []

    z_vals = [f.calc_center_median().z for f in up_faces]
    levels = []
    for z in sorted(z_vals):
        placed = False
        for i, lvl in enumerate(levels):
            if abs(z - lvl) < z_cluster_eps:
                levels[i] = (lvl + z) * 0.5
                placed = True
                break
        if not placed:
            levels.append(z)

    levels = sorted(levels)
    target_z = levels[-2] if len(levels) >= 2 else levels[-1]
    return [f for f in up_faces if abs(f.calc_center_median().z - target_z) < z_cluster_eps]


def main() -> None:
    parser = argparse.ArgumentParser(description="Apply token sticker image to inner top hex panel.")
    parser.add_argument("--image", required=True, help="Sticker image path (square PNG recommended).")
    parser.add_argument("--token", default="Standee_Token", help="Token object name.")
    parser.add_argument("--material", default="Token_Sticker", help="Sticker material name.")
    parser.add_argument("--uv", default="TokenStickerUV", help="UV layer name.")
    parser.add_argument("--use-alpha", action="store_true", help="Use image alpha for masking.")
    args = parser.parse_args()

    image_path = Path(args.image)
    if not image_path.exists():
        raise FileNotFoundError(image_path)

    obj = bpy.data.objects.get(args.token)
    if obj is None or obj.type != "MESH":
        raise RuntimeError(f"Token mesh not found: {args.token}")

    mat = _ensure_material(obj, args.material)
    _apply_image(mat, image_path, args.use_alpha)

    # Ensure UV layer exists on mesh
    mesh = obj.data
    if args.uv not in mesh.uv_layers:
        mesh.uv_layers.new(name=args.uv)

    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.faces.ensure_lookup_table()

    uv_layer = bm.loops.layers.uv.get(args.uv)
    if uv_layer is None:
        uv_layer = bm.loops.layers.uv.new(args.uv)

    min_dim = min(obj.dimensions.x, obj.dimensions.y)
    z_cluster_eps = max(0.0005, min_dim * 0.001)

    inner_faces = _inner_top_faces(bm, z_cluster_eps)
    if not inner_faces:
        bm.free()
        raise RuntimeError("No inner top faces found for sticker mapping")

    # Compute bounds from inner faces only
    xs = []
    ys = []
    for f in inner_faces:
        for v in f.verts:
            xs.append(v.co.x)
            ys.append(v.co.y)
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)

    mat_index = obj.data.materials.find(mat.name)

    for f in inner_faces:
        f.material_index = mat_index
        for loop in f.loops:
            uv = loop[uv_layer]
            u = (loop.vert.co.x - min_x) / (max_x - min_x) if max_x != min_x else 0.0
            v = (loop.vert.co.y - min_y) / (max_y - min_y) if max_y != min_y else 0.0
            uv.uv = (u, v)

    bm.to_mesh(mesh)
    bm.free()
    mesh.update()

    print(f"Applied sticker '{image_path.name}' to {len(inner_faces)} inner top faces.")


if __name__ == "__main__":
    main()
