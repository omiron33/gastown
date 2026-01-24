"""
Build and apply PBR edge materials for standee cutouts.

Usage (Blender Text Editor):
- Open a .blend with standee meshes
- Run this script
- Then call helpers from the console, e.g.:
    apply_pbr_edge_material(obj=bpy.data.objects['Cardboard_Corrugation'],
                            edge_material='PBR_Wood_Oak',
                            front_material='Standee_Front')

CLI usage:
    blender -b <blend> -P scripts/blender_pbr_edge_materials.py -- \
      --mesh Cardboard_Corrugation --edge PBR_Wood_Oak --front Standee_Front

Notes:
- PBR textures are expected under assets/standees/neon-medic/material_tests/pbr
- Color maps use sRGB; roughness/normal/metalness use Non-Color
"""
from __future__ import annotations

import argparse
from pathlib import Path
from typing import Optional

import bpy
import bmesh
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
PBR_ROOT = ROOT / "assets" / "standees" / "neon-medic" / "material_tests" / "pbr"
ASSET_PBR_ROOT = ROOT / "assets" / "materials" / "pbr"

PBR_ASSETS = {
    "Marble": PBR_ROOT / "Onyx014_1K-JPG",
    "Chrome": PBR_ROOT / "Metal011_1K-JPG",
    "Wood_Oak": PBR_ROOT / "WoodFloor064_1K-JPG",
    "Wood_Walnut": PBR_ROOT / "WoodFloor011_1K-JPG",
    "Stone": PBR_ROOT / "Rock058_1K-JPG",
    "Cardboard": PBR_ROOT / "Cardboard003_1K-JPG",
    "Copper": PBR_ROOT / "Metal057A_1K-JPG",
}

PBR_MAP_ASSETS = {
    "Cardboard_Edge_Realistic": {
        "folder": ASSET_PBR_ROOT / "realistic_cardboard_edge",
        "files": {
            "albedo": "cardboard_edge_albedo.png",
            "roughness": "cardboard_edge_roughness.png",
            "normal": "cardboard_edge_normal_gl.png",
            "ao": "cardboard_edge_ao.png",
        },
    }
}


def _tex_path(folder: Path, suffix: str) -> Optional[Path]:
    for p in folder.glob(f"*{suffix}"):
        return p
    return None


def _map_path(folder: Path, filename: str) -> Optional[Path]:
    p = folder / filename
    return p if p.exists() else None


def _set_input(node, name: str, value) -> None:
    if name in node.inputs:
        node.inputs[name].default_value = value


def build_pbr_material(
    name: str,
    folder: Path,
    *,
    is_metal: bool = False,
    tint: Optional[tuple[float, float, float]] = None,
    roughness_scale: float = 1.0,
    mapping_scale: float = 3.0,
    color_correct: Optional[tuple[float, float, float]] = None,
) -> bpy.types.Material:
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (mapping_scale,) * 3

    # Color
    color_path = _tex_path(folder, "_Color.jpg")
    if color_path:
        tex_color = nt.nodes.new("ShaderNodeTexImage")
        tex_color.image = bpy.data.images.load(str(color_path), check_existing=True)
        tex_color.label = "Color"
        tex_color.image.colorspace_settings.name = "sRGB"
        nt.links.new(texcoord.outputs["Generated"], mapping.inputs["Vector"])
        nt.links.new(mapping.outputs["Vector"], tex_color.inputs["Vector"])

        color_out = tex_color.outputs["Color"]
        if color_correct:
            cc = nt.nodes.new("ShaderNodeHueSaturation")
            cc.name = "ColorCorrect"
            cc.inputs["Hue"].default_value = color_correct[0]
            cc.inputs["Saturation"].default_value = color_correct[1]
            cc.inputs["Value"].default_value = color_correct[2]
            nt.links.new(color_out, cc.inputs["Color"])
            color_out = cc.outputs["Color"]

        if tint:
            mix = nt.nodes.new("ShaderNodeMixRGB")
            mix.blend_type = "MULTIPLY"
            mix.inputs["Color2"].default_value = (*tint, 1.0)
            mix.inputs["Fac"].default_value = 1.0
            nt.links.new(color_out, mix.inputs["Color1"])
            nt.links.new(mix.outputs["Color"], bsdf.inputs["Base Color"])
        else:
            nt.links.new(color_out, bsdf.inputs["Base Color"])

    # Roughness
    rough_path = _tex_path(folder, "_Roughness.jpg")
    if rough_path:
        tex_rough = nt.nodes.new("ShaderNodeTexImage")
        tex_rough.image = bpy.data.images.load(str(rough_path), check_existing=True)
        tex_rough.label = "Roughness"
        tex_rough.image.colorspace_settings.name = "Non-Color"
        nt.links.new(mapping.outputs["Vector"], tex_rough.inputs["Vector"])
        if roughness_scale != 1.0:
            mul = nt.nodes.new("ShaderNodeMath")
            mul.operation = "MULTIPLY"
            mul.inputs[1].default_value = roughness_scale
            nt.links.new(tex_rough.outputs["Color"], mul.inputs[0])
            nt.links.new(mul.outputs["Value"], bsdf.inputs["Roughness"])
        else:
            nt.links.new(tex_rough.outputs["Color"], bsdf.inputs["Roughness"])

    # Normal
    normal_path = _tex_path(folder, "_NormalGL.jpg")
    if normal_path:
        tex_norm = nt.nodes.new("ShaderNodeTexImage")
        tex_norm.image = bpy.data.images.load(str(normal_path), check_existing=True)
        tex_norm.label = "Normal"
        tex_norm.image.colorspace_settings.name = "Non-Color"
        normal_map = nt.nodes.new("ShaderNodeNormalMap")
        nt.links.new(mapping.outputs["Vector"], tex_norm.inputs["Vector"])
        nt.links.new(tex_norm.outputs["Color"], normal_map.inputs["Color"])
        nt.links.new(normal_map.outputs["Normal"], bsdf.inputs["Normal"])

    # Metalness
    metal_path = _tex_path(folder, "_Metalness.jpg")
    if metal_path:
        tex_metal = nt.nodes.new("ShaderNodeTexImage")
        tex_metal.image = bpy.data.images.load(str(metal_path), check_existing=True)
        tex_metal.label = "Metalness"
        tex_metal.image.colorspace_settings.name = "Non-Color"
        nt.links.new(mapping.outputs["Vector"], tex_metal.inputs["Vector"])
        nt.links.new(tex_metal.outputs["Color"], bsdf.inputs["Metallic"])
    else:
        bsdf.inputs["Metallic"].default_value = 1.0 if is_metal else 0.0

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_pbr_material_from_maps(
    name: str,
    folder: Path,
    files: dict,
    *,
    mapping_scale: float = 3.0,
    roughness_scale: float = 1.0,
) -> bpy.types.Material:
    albedo_path = _map_path(folder, files.get("albedo", ""))
    rough_path = _map_path(folder, files.get("roughness", ""))
    normal_path = _map_path(folder, files.get("normal", ""))
    ao_path = _map_path(folder, files.get("ao", ""))

    for p in (albedo_path, rough_path, normal_path):
        if p is None or not p.exists():
            raise RuntimeError(f"Missing PBR texture: {p}")

    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (mapping_scale,) * 3

    tex_albedo = nt.nodes.new("ShaderNodeTexImage")
    tex_albedo.image = bpy.data.images.load(str(albedo_path), check_existing=True)
    tex_albedo.image.colorspace_settings.name = "sRGB"

    tex_rough = nt.nodes.new("ShaderNodeTexImage")
    tex_rough.image = bpy.data.images.load(str(rough_path), check_existing=True)
    tex_rough.image.colorspace_settings.name = "Non-Color"

    tex_norm = nt.nodes.new("ShaderNodeTexImage")
    tex_norm.image = bpy.data.images.load(str(normal_path), check_existing=True)
    tex_norm.image.colorspace_settings.name = "Non-Color"
    normal_map = nt.nodes.new("ShaderNodeNormalMap")

    nt.links.new(texcoord.outputs["Generated"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex_albedo.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex_rough.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex_norm.inputs["Vector"])

    if ao_path and ao_path.exists():
        tex_ao = nt.nodes.new("ShaderNodeTexImage")
        tex_ao.image = bpy.data.images.load(str(ao_path), check_existing=True)
        tex_ao.image.colorspace_settings.name = "Non-Color"
        mix_ao = nt.nodes.new("ShaderNodeMixRGB")
        mix_ao.blend_type = "MULTIPLY"
        mix_ao.inputs["Fac"].default_value = 1.0
        nt.links.new(mapping.outputs["Vector"], tex_ao.inputs["Vector"])
        nt.links.new(tex_albedo.outputs["Color"], mix_ao.inputs["Color1"])
        nt.links.new(tex_ao.outputs["Color"], mix_ao.inputs["Color2"])
        nt.links.new(mix_ao.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        nt.links.new(tex_albedo.outputs["Color"], bsdf.inputs["Base Color"])

    if roughness_scale != 1.0:
        mul = nt.nodes.new("ShaderNodeMath")
        mul.operation = "MULTIPLY"
        mul.inputs[1].default_value = roughness_scale
        nt.links.new(tex_rough.outputs["Color"], mul.inputs[0])
        nt.links.new(mul.outputs["Value"], bsdf.inputs["Roughness"])
    else:
        nt.links.new(tex_rough.outputs["Color"], bsdf.inputs["Roughness"])

    nt.links.new(tex_norm.outputs["Color"], normal_map.inputs["Color"])
    nt.links.new(normal_map.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def apply_pbr_edge_material(
    *, obj: bpy.types.Object, edge_material: str, front_material: str
) -> None:
    edge_mat = bpy.data.materials.get(edge_material)
    if edge_mat is None:
        raise RuntimeError(f"Edge material {edge_material} not found")

    front_mat = bpy.data.materials.get(front_material)
    if front_mat is None:
        raise RuntimeError(f"Front material {front_material} not found")

    obj.data.materials.clear()
    obj.data.materials.append(front_mat)
    obj.data.materials.append(edge_mat)

    bm = bmesh.new()
    bm.from_mesh(obj.data)
    axis_idx = min(range(3), key=lambda i: obj.dimensions[i])
    axis = Vector((1, 0, 0)) if axis_idx == 0 else Vector((0, 1, 0)) if axis_idx == 1 else Vector((0, 0, 1))

    for f in bm.faces:
        dot = f.normal.dot(axis)
        if dot > 0.5 or dot < -0.5:
            f.material_index = 0
        else:
            f.material_index = 1

    bm.to_mesh(obj.data)
    bm.free()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--mesh", default="Cardboard_Corrugation")
    parser.add_argument("--edge", default="PBR_Wood_Oak")
    parser.add_argument("--front", default="Standee_Front")
    parser.add_argument("--build", action="store_true", help="Build PBR materials from PBR_ASSETS")
    args = parser.parse_args()

    if args.build:
        # Oak PBR (balsa tint from v2 scene)
        build_pbr_material(
            "PBR_Wood_Oak",
            PBR_ASSETS["Wood_Oak"],
            color_correct=(0.45, 0.35, 1.25),
        )

    obj = bpy.data.objects.get(args.mesh)
    if obj is None:
        raise RuntimeError(f"Mesh {args.mesh} not found")

    apply_pbr_edge_material(obj=obj, edge_material=args.edge, front_material=args.front)
    print(f"Applied {args.edge} to {args.mesh}")


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        pass
