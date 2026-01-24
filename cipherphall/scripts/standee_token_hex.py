#!/usr/bin/env python3
"""
Create or replace the hex standee token at the current locked dimensions.

Usage (Blender MCP / Text Editor):
  - Run this script to create/update Standee_Token with the locked size.
"""

import bpy
import bmesh
import math
import os
import sys
from pathlib import Path
from mathutils import Vector


TOKEN_NAME = "Standee_Token"

# Locked dimensions from current viewport token (world units)
HEX_FLAT_TO_FLAT = 0.4857342541
HEX_POINT_TO_POINT = 0.5608776212
TOKEN_THICKNESS = 0.0366363730
RIDGE_WIDTH = 0.03
RIDGE_HEIGHT = 0.006

# PBR wood (oak) texture locations (first match wins)
PBR_WOOD_OAK_DIRS = [
    Path(__file__).resolve().parents[1]
    / "assets"
    / "standees"
    / "neon-medic"
    / "material_tests"
    / "pbr"
    / "WoodFloor064_1K-JPG",
    Path(__file__).resolve().parents[1]
    / "_trash"
    / "standees_mock"
    / "neon-medic"
    / "material_tests"
    / "pbr"
    / "WoodFloor064_1K-JPG",
]

PBR_WOOD_OAK_FILES = {
    "color": "WoodFloor064_1K-JPG_Color.jpg",
    "roughness": "WoodFloor064_1K-JPG_Roughness.jpg",
    "normal": "WoodFloor064_1K-JPG_NormalGL.jpg",
}

CARDBOARD_EDGE_DIR = (
    Path(__file__).resolve().parents[1]
    / "assets"
    / "materials"
    / "pbr"
    / "realistic_cardboard_edge"
)
CARDBOARD_EDGE_FILES = {
    "albedo": "cardboard_edge_albedo.png",
    "roughness": "cardboard_edge_roughness.png",
    "normal": "cardboard_edge_normal_gl.png",
    "ao": "cardboard_edge_ao.png",
}

# Default sticker image fallback is disabled; placeholder is used when no image supplied.
STICKER_IMAGE_PATHS = []
STICKER_MATERIAL_NAME = "Token_Sticker"
STICKER_UV_NAME = "TokenStickerUV"
STICKER_ENV_VAR = "TOKEN_STICKER_IMAGE"
PLACEHOLDER_TEXT = "PLACEHOLDER"
PLACEHOLDER_TEXT_OBJ_NAME = "Standee_Token_Placeholder_Text"
PLACEHOLDER_TEXT_MATERIAL_NAME = "Token_Placeholder_Text"
PLACEHOLDER_SURFACE_MATERIAL_NAME = "Token_Placeholder_Surface"
PLACEHOLDER_TEXT_OFFSET = 0.0005
PREFERRED_FONT_PATHS = [
    Path(__file__).resolve().parents[1] / "assets" / "fonts" / "oxanium" / "Oxanium-Bold.ttf",
    Path(__file__).resolve().parents[1] / "assets" / "fonts" / "orbitron" / "Orbitron-Bold.ttf",
    Path("/Library/Fonts/Calibri.ttf"),
    Path("/System/Library/Fonts/Supplemental/Calibri.ttf"),
    Path.home() / "Library" / "Fonts" / "Calibri.ttf",
]


def _find_oak_pbr_folder() -> Path:
    for folder in PBR_WOOD_OAK_DIRS:
        if folder.exists():
            return folder
    raise RuntimeError(
        "Oak PBR textures not found. Expected under assets/standees/... or _trash/standees_mock/..."
    )


def build_oak_pbr_material() -> bpy.types.Material:
    folder = _find_oak_pbr_folder()
    color_path = folder / PBR_WOOD_OAK_FILES["color"]
    rough_path = folder / PBR_WOOD_OAK_FILES["roughness"]
    normal_path = folder / PBR_WOOD_OAK_FILES["normal"]

    for p in (color_path, rough_path, normal_path):
        if not p.exists():
            raise RuntimeError(f"Missing PBR texture: {p}")

    mat = bpy.data.materials.get("PBR_Wood_Oak") or bpy.data.materials.new("PBR_Wood_Oak")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (3.0, 3.0, 3.0)

    tex_color = nt.nodes.new("ShaderNodeTexImage")
    tex_color.image = bpy.data.images.load(str(color_path), check_existing=True)
    tex_color.image.colorspace_settings.name = "sRGB"

    color_correct = nt.nodes.new("ShaderNodeHueSaturation")
    color_correct.inputs["Hue"].default_value = 0.45
    color_correct.inputs["Saturation"].default_value = 0.35
    color_correct.inputs["Value"].default_value = 1.25

    tex_rough = nt.nodes.new("ShaderNodeTexImage")
    tex_rough.image = bpy.data.images.load(str(rough_path), check_existing=True)
    tex_rough.image.colorspace_settings.name = "Non-Color"

    tex_norm = nt.nodes.new("ShaderNodeTexImage")
    tex_norm.image = bpy.data.images.load(str(normal_path), check_existing=True)
    tex_norm.image.colorspace_settings.name = "Non-Color"
    normal_map = nt.nodes.new("ShaderNodeNormalMap")

    nt.links.new(texcoord.outputs["UV"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex_color.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex_rough.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex_norm.inputs["Vector"])

    nt.links.new(tex_color.outputs["Color"], color_correct.inputs["Color"])
    nt.links.new(color_correct.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex_rough.outputs["Color"], bsdf.inputs["Roughness"])
    nt.links.new(tex_norm.outputs["Color"], normal_map.inputs["Color"])
    nt.links.new(normal_map.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    return mat


def build_cardboard_edge_material() -> bpy.types.Material:
    folder = CARDBOARD_EDGE_DIR
    albedo_path = folder / CARDBOARD_EDGE_FILES["albedo"]
    rough_path = folder / CARDBOARD_EDGE_FILES["roughness"]
    normal_path = folder / CARDBOARD_EDGE_FILES["normal"]
    ao_path = folder / CARDBOARD_EDGE_FILES["ao"]

    for p in (albedo_path, rough_path, normal_path, ao_path):
        if not p.exists():
            raise RuntimeError(f"Missing cardboard edge texture: {p}")

    mat = bpy.data.materials.get("PBR_Cardboard_Edge_Realistic") or bpy.data.materials.new(
        "PBR_Cardboard_Edge_Realistic"
    )
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (0.5, 0.5, 0.5)

    tex_color = nt.nodes.new("ShaderNodeTexImage")
    tex_color.image = bpy.data.images.load(str(albedo_path), check_existing=True)
    tex_color.image.colorspace_settings.name = "sRGB"

    tex_rough = nt.nodes.new("ShaderNodeTexImage")
    tex_rough.image = bpy.data.images.load(str(rough_path), check_existing=True)
    tex_rough.image.colorspace_settings.name = "Non-Color"

    tex_norm = nt.nodes.new("ShaderNodeTexImage")
    tex_norm.image = bpy.data.images.load(str(normal_path), check_existing=True)
    tex_norm.image.colorspace_settings.name = "Non-Color"
    normal_map = nt.nodes.new("ShaderNodeNormalMap")

    tex_ao = nt.nodes.new("ShaderNodeTexImage")
    tex_ao.image = bpy.data.images.load(str(ao_path), check_existing=True)
    tex_ao.image.colorspace_settings.name = "Non-Color"

    mix_ao = nt.nodes.new("ShaderNodeMixRGB")
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Fac"].default_value = 1.0

    nt.links.new(texcoord.outputs["Generated"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex_color.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex_rough.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex_norm.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex_ao.inputs["Vector"])

    nt.links.new(tex_color.outputs["Color"], mix_ao.inputs["Color1"])
    nt.links.new(tex_ao.outputs["Color"], mix_ao.inputs["Color2"])
    nt.links.new(mix_ao.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex_rough.outputs["Color"], bsdf.inputs["Roughness"])
    nt.links.new(tex_norm.outputs["Color"], normal_map.inputs["Color"])
    nt.links.new(normal_map.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    if "Specular" in bsdf.inputs:
        bsdf.inputs["Specular"].default_value = 0.2
    elif "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.2

    return mat


def apply_material_and_uv(token: bpy.types.Object, mat: bpy.types.Material) -> None:
    token.data.materials.clear()
    token.data.materials.append(mat)

    bpy.context.view_layer.objects.active = token
    token.select_set(True)

    if bpy.context.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=66.0, island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")


def apply_edge_material(token: bpy.types.Object, edge_mat: bpy.types.Material, base_mat: bpy.types.Material) -> None:
    token.data.materials.clear()
    token.data.materials.append(base_mat)
    token.data.materials.append(edge_mat)

    if bpy.context.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")

    mesh = token.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.faces.ensure_lookup_table()

    # Assign edge material to side faces (horizontal normals)
    for f in bm.faces:
        if abs(f.normal.z) < 0.2:
            f.material_index = 1
        else:
            f.material_index = 0

    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def _token_edge_material(edge_mat: bpy.types.Material) -> bpy.types.Material:
    """Clone edge material for token-only UV orientation tweaks."""
    name = f"{edge_mat.name}_Token"
    token_mat = bpy.data.materials.get(name) or edge_mat.copy()
    token_mat.name = name
    mapping = None
    for node in token_mat.node_tree.nodes:
        if node.type == "MAPPING":
            mapping = node
            break
    if mapping:
        mapping.inputs["Rotation"].default_value = (1.5708, 0.0, 0.0)
    return token_mat


def _ensure_placeholder_surface_material() -> bpy.types.Material:
    mat = bpy.data.materials.get(PLACEHOLDER_SURFACE_MATERIAL_NAME) or bpy.data.materials.new(
        PLACEHOLDER_SURFACE_MATERIAL_NAME
    )
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.0, 0.0, 0.0, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.65
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def _ensure_placeholder_text_material() -> bpy.types.Material:
    mat = bpy.data.materials.get(PLACEHOLDER_TEXT_MATERIAL_NAME) or bpy.data.materials.new(
        PLACEHOLDER_TEXT_MATERIAL_NAME
    )
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    emission = nt.nodes.new("ShaderNodeEmission")
    add_shader = nt.nodes.new("ShaderNodeAddShader")

    neon = (0.62, 0.1, 0.9, 1.0)
    bsdf.inputs["Base Color"].default_value = neon
    bsdf.inputs["Roughness"].default_value = 0.4
    emission.inputs["Color"].default_value = neon
    emission.inputs["Strength"].default_value = 0.6

    nt.links.new(bsdf.outputs["BSDF"], add_shader.inputs[0])
    nt.links.new(emission.outputs["Emission"], add_shader.inputs[1])
    nt.links.new(add_shader.outputs["Shader"], out.inputs["Surface"])
    return mat


def _load_placeholder_font() -> bpy.types.VectorFont | None:
    for path in PREFERRED_FONT_PATHS:
        if path.exists():
            try:
                return bpy.data.fonts.load(str(path), check_existing=True)
            except Exception:
                continue
    return None


def _ensure_sticker_material(obj, image_path: Path) -> bpy.types.Material:
    mat = bpy.data.materials.get(STICKER_MATERIAL_NAME) or bpy.data.materials.new(
        STICKER_MATERIAL_NAME
    )
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex = nt.nodes.new("ShaderNodeTexImage")
    uvmap = nt.nodes.new("ShaderNodeUVMap")
    uvmap.uv_map = STICKER_UV_NAME

    tex.image = bpy.data.images.load(str(image_path), check_existing=True)
    tex.image.colorspace_settings.name = "sRGB"

    nt.links.new(uvmap.outputs["UV"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    bsdf.inputs["Roughness"].default_value = 0.45

    if obj.data.materials.find(mat.name) == -1:
        obj.data.materials.append(mat)

    return mat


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


def _ensure_placeholder_surface(token: bpy.types.Object, inner_faces):
    mat = _ensure_placeholder_surface_material()
    if token.data.materials.find(mat.name) == -1:
        token.data.materials.append(mat)
    mat_index = token.data.materials.find(mat.name)
    for f in inner_faces:
        f.material_index = mat_index


def _remove_placeholder_text():
    obj = bpy.data.objects.get(PLACEHOLDER_TEXT_OBJ_NAME)
    if obj:
        bpy.data.objects.remove(obj, do_unlink=True)


def _ensure_placeholder_text(token: bpy.types.Object) -> None:
    obj = bpy.data.objects.get(PLACEHOLDER_TEXT_OBJ_NAME)
    if obj and obj.type != "FONT":
        bpy.data.objects.remove(obj, do_unlink=True)
        obj = None

    if obj is None:
        curve = bpy.data.curves.new(PLACEHOLDER_TEXT_OBJ_NAME, type="FONT")
        obj = bpy.data.objects.new(PLACEHOLDER_TEXT_OBJ_NAME, curve)
        bpy.context.scene.collection.objects.link(obj)

    curve = obj.data
    curve.body = PLACEHOLDER_TEXT
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.extrude = 0.0
    curve.bevel_depth = 0.0
    curve.size = 1.0

    font = _load_placeholder_font()
    if font:
        curve.font = font

    mat = _ensure_placeholder_text_material()
    if curve.materials:
        curve.materials[0] = mat
    else:
        curve.materials.append(mat)

    max_z = max(v.co.z for v in token.data.vertices)
    obj.parent = token
    obj.location = Vector((0.0, 0.0, max_z + PLACEHOLDER_TEXT_OFFSET))
    obj.rotation_euler = (0.0, 0.0, 0.0)
    obj.scale = (1.0, 1.0, 1.0)

    bpy.context.view_layer.update()
    width = obj.dimensions.x or 1.0
    target_width = min(token.dimensions.x, token.dimensions.y) * 0.65
    scale = target_width / width
    obj.scale = (scale, scale, scale)


def apply_sticker(token: bpy.types.Object) -> None:
    image_path = _resolve_sticker_path()
    if image_path is None:
        _remove_placeholder_text()

        mesh = token.data
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bm.faces.ensure_lookup_table()

        min_dim = min(token.dimensions.x, token.dimensions.y)
        z_cluster_eps = max(0.0005, min_dim * 0.001)
        inner_faces = _inner_top_faces(bm, z_cluster_eps)
        if inner_faces:
            _ensure_placeholder_surface(token, inner_faces)

        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        _ensure_placeholder_text(token)
        return

    _remove_placeholder_text()

    mat = _ensure_sticker_material(token, image_path)

    mesh = token.data
    if STICKER_UV_NAME not in mesh.uv_layers:
        mesh.uv_layers.new(name=STICKER_UV_NAME)

    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.faces.ensure_lookup_table()

    uv_layer = bm.loops.layers.uv.get(STICKER_UV_NAME)
    if uv_layer is None:
        uv_layer = bm.loops.layers.uv.new(STICKER_UV_NAME)

    min_dim = min(token.dimensions.x, token.dimensions.y)
    z_cluster_eps = max(0.0005, min_dim * 0.001)
    inner_faces = _inner_top_faces(bm, z_cluster_eps)
    if not inner_faces:
        bm.free()
        return

    xs = []
    ys = []
    for f in inner_faces:
        for v in f.verts:
            xs.append(v.co.x)
            ys.append(v.co.y)
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)

    mat_index = token.data.materials.find(mat.name)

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


def _resolve_sticker_path() -> Path | None:
    # 1) Explicit CLI arg: --sticker /abs/path.png
    sticker_arg = _parse_sticker_arg()
    if sticker_arg:
        p = Path(sticker_arg)
        return p if p.exists() else None

    # 2) Environment variable (pipeline-friendly)
    env_path = os.environ.get(STICKER_ENV_VAR)
    if env_path:
        p = Path(env_path)
        return p if p.exists() else None

    # 3) Default fallback(s) (disabled by default)
    for p in STICKER_IMAGE_PATHS:
        if p.exists():
            return p
    return None


def _parse_sticker_arg() -> str | None:
    # Blender CLI passes script args after "--"
    args = sys.argv
    if "--" in args:
        args = args[args.index("--") + 1 :]
    if "--sticker" in args:
        idx = args.index("--sticker")
        if idx + 1 < len(args):
            return args[idx + 1]
    return None


def add_hex_ridge(token):
    """Add a hexagonal ridge on the top face."""
    mesh = token.data
    bm = bmesh.new()
    bm.from_mesh(mesh)

    max_z = max(v.co.z for v in bm.verts)
    eps = 1e-6
    top_verts = [v for v in bm.verts if abs(v.co.z - max_z) < eps]
    if len(top_verts) < 3:
        bm.free()
        raise RuntimeError("Not enough top verts to build ridge")

    center = Vector(
        (
            sum(v.co.x for v in top_verts) / len(top_verts),
            sum(v.co.y for v in top_verts) / len(top_verts),
            max_z,
        )
    )

    def angle(v):
        return math.atan2(v.co.y - center.y, v.co.x - center.x)

    top_verts_sorted = sorted(top_verts, key=angle)
    outer_radius = Vector(
        (
            top_verts_sorted[0].co.x - center.x,
            top_verts_sorted[0].co.y - center.y,
            0.0,
        )
    ).length
    inner_radius = max(outer_radius - RIDGE_WIDTH, outer_radius * 0.5)

    inner_base = []
    for v in top_verts_sorted:
        dir_xy = Vector((v.co.x - center.x, v.co.y - center.y, 0.0))
        if dir_xy.length == 0.0:
            dir_xy = Vector((1.0, 0.0, 0.0))
        dir_xy.normalize()
        inner = Vector((center.x, center.y, max_z)) + dir_xy * inner_radius
        inner_base.append(bm.verts.new((inner.x, inner.y, max_z)))

    outer_up = [bm.verts.new((v.co.x, v.co.y, max_z + RIDGE_HEIGHT)) for v in top_verts_sorted]
    inner_up = [bm.verts.new((v.co.x, v.co.y, max_z + RIDGE_HEIGHT)) for v in inner_base]

    bm.verts.index_update()
    n = len(top_verts_sorted)

    for i in range(n):
        v0 = top_verts_sorted[i]
        v1 = top_verts_sorted[(i + 1) % n]
        v0u = outer_up[i]
        v1u = outer_up[(i + 1) % n]
        try:
            bm.faces.new([v0, v1, v1u, v0u])
        except ValueError:
            pass

    for i in range(n):
        v0 = inner_base[i]
        v1 = inner_base[(i + 1) % n]
        v0u = inner_up[i]
        v1u = inner_up[(i + 1) % n]
        try:
            bm.faces.new([v0u, v1u, v1, v0])
        except ValueError:
            pass

    for i in range(n):
        o0 = outer_up[i]
        o1 = outer_up[(i + 1) % n]
        i1 = inner_up[(i + 1) % n]
        i0 = inner_up[i]
        try:
            bm.faces.new([o0, o1, i1, i0])
        except ValueError:
            pass

    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def ensure_hex_token():
    # Radius is half of point-to-point for a regular hex
    radius = HEX_POINT_TO_POINT / 2.0

    old = bpy.data.objects.get(TOKEN_NAME)
    loc = Vector((0.0, 0.0, TOKEN_THICKNESS / 2.0))
    rot = Vector((0.0, 0.0, 0.0))
    mat = None
    if old:
        loc = old.location.copy()
        rot = old.rotation_euler.copy()
        mat = old.data.materials[0] if old.data.materials else None
        bpy.data.objects.remove(old, do_unlink=True)

    bpy.ops.mesh.primitive_cylinder_add(
        vertices=6,
        radius=radius,
        depth=TOKEN_THICKNESS,
        location=loc,
        rotation=rot,
    )
    token = bpy.context.active_object
    token.name = TOKEN_NAME

    if mat:
        if token.data.materials:
            token.data.materials[0] = mat
        else:
            token.data.materials.append(mat)

    add_hex_ridge(token)
    oak_mat = build_oak_pbr_material()
    edge_mat = build_cardboard_edge_material()
    token_edge_mat = _token_edge_material(edge_mat)
    apply_material_and_uv(token, oak_mat)
    apply_edge_material(token, token_edge_mat, oak_mat)
    apply_sticker(token)
    return token


if __name__ == "__main__":
    ensure_hex_token()
