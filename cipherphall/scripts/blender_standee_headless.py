#!/usr/bin/env python3
"""
Headless standee cutout + GLB export pipeline.

Usage:
  blender -b --factory-startup --python scripts/blender_standee_headless.py -- \
    --image /abs/path/to/albedo.png \
    --character tech-shaman \
    --output-blend /abs/path/to/output.blend \
    --output-glb /abs/path/to/output.glb

Notes:
- Uses the slab workflow by default (StandeeConfig.USE_BASE_SLAB = True).
- Exports GLB with embedded textures, selected objects only, Y-up, -Z forward.
"""

import argparse
import json
import sys
from pathlib import Path
from typing import Optional

import bpy
import runpy


def _default_paths(image_path: Path, character_id: Optional[str]):
    if character_id is None:
        # Derive from parent folder name when using assets/standees/<id>/albedo.png
        character_id = image_path.parent.name

    repo_root = Path(__file__).resolve().parents[1]
    standee_dir = repo_root / "assets" / "standees" / character_id
    base = image_path.stem
    glb_dir = repo_root / "assets" / "exported" / "glb" / "standees" / character_id
    glb_dir.mkdir(parents=True, exist_ok=True)

    blend_path = standee_dir / f"slab_cutout_oak_{base}.blend"
    glb_path = glb_dir / f"{base}.glb"
    return blend_path, glb_path, character_id


def _resolve_sticker_from_character(standee_dir: Path) -> Optional[Path]:
    stickers_root = standee_dir / "stickers"
    if not stickers_root.exists():
        return None

    default_meta = stickers_root / "default.json"
    if default_meta.exists():
        try:
            payload = json.loads(default_meta.read_text())
            for key in ("stickerHexPath", "sticker_path", "stickerHex", "stickerPath"):
                value = payload.get(key)
                if value:
                    p = Path(value)
                    if not p.is_absolute():
                        p = (standee_dir / value).resolve()
                    if p.exists():
                        return p
        except Exception:
            pass

    hex_candidates = sorted(stickers_root.rglob("sticker_hex_*.png"))
    if hex_candidates:
        return hex_candidates[0]

    sticker_candidates = sorted(stickers_root.rglob("sticker_*.png"))
    if sticker_candidates:
        return sticker_candidates[0]

    return None


def export_glb(objects, output_path: Path):
    # Export selected only per GLB export settings
    bpy.ops.object.select_all(action="DESELECT")
    selection = [obj for obj in objects if obj is not None]
    if not selection:
        raise RuntimeError("No objects provided for GLB export")
    for obj in selection:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = selection[0]

    bpy.ops.export_scene.gltf(
        filepath=str(output_path),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
    )


def _parse_args():
    parser = argparse.ArgumentParser(description="Headless standee cutout + GLB export")
    parser.add_argument("--image", required=True, help="Path to standee PNG with alpha")
    parser.add_argument("--character", default=None, help="Character id (slug)")
    parser.add_argument("--sticker", default=None, help="Optional token sticker image path")
    parser.add_argument("--output-blend", default=None, help="Output .blend path")
    parser.add_argument("--output-glb", default=None, help="Output .glb path")

    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    return parser.parse_args(argv)


def main():
    args = _parse_args()

    image_path = Path(args.image).resolve()
    if not image_path.exists():
        raise FileNotFoundError(image_path)

    sticker_path = Path(args.sticker).resolve() if args.sticker else None
    if sticker_path is not None and not sticker_path.exists():
        print(f"WARN: Sticker path not found: {sticker_path}")
        sticker_path = None
    if sticker_path is None:
        standee_dir = image_path.parent
        sticker_path = _resolve_sticker_from_character(standee_dir)

    default_blend, default_glb, character_id = _default_paths(image_path, args.character)
    output_blend = Path(args.output_blend).resolve() if args.output_blend else default_blend
    output_glb = Path(args.output_glb).resolve() if args.output_glb else default_glb

    # Clear scene
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()

    # Load standee pipeline
    script_path = Path(__file__).resolve().parents[0] / "blender_standee_full.py"
    ns = runpy.run_path(str(script_path), run_name="__standee__")
    StandeeConfig = ns["StandeeConfig"]
    run_full = ns.get("run_full_standee_pipeline")

    StandeeConfig.USE_UV_TRANSFER = True
    StandeeConfig.UV_SOURCE_OBJECT = "Chibi_Image_Plane"
    StandeeConfig.HIDE_PANES_AFTER_CUT = True

    try:
        if run_full is not None:
            standee = run_full(
                image_path,
                token_sticker_path=sticker_path,
                preserve_thickness=True,
                use_base_slab=True,
                snap_with_external_script=True,
            )
        else:
            standee = ns["create_standee_from_image"](image_path, mesh_name="Card_Slab", use_uv_transfer=True)
    except RuntimeError:
        # Fallback to a simple base rectangle if the base slab boolean collapses.
        StandeeConfig.USE_BASE_SLAB = False
        StandeeConfig.PADDING_WORLD = 0.0
        StandeeConfig.SIMPLIFY_TOLERANCE = 0.01
        StandeeConfig.SMOOTH_ITERATIONS = 1
        standee = ns["create_standee_from_image"](
            image_path,
            mesh_name="Standee_Base_Rect",
            use_uv_transfer=True,
        )

    # Save .blend
    output_blend.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(output_blend))

    # Export GLB
    token_name = getattr(StandeeConfig, "SNAP_TOKEN_NAME", "Standee_Token")
    token_obj = bpy.data.objects.get(token_name)
    export_glb([standee, token_obj], output_glb)

    print("SUCCESS: Standee cutout saved to", output_blend)
    print("SUCCESS: Standee GLB exported to", output_glb)
    print("Character:", character_id)


if __name__ == "__main__":
    main()
