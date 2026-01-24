#!/usr/bin/env python3
"""
Building Slab Cutout Pipeline (Blender)

This mirrors the NPC standee cutout flow but targets large building slabs.
Steps:
  1) Clear the scene (delete objects, no factory reset).
  2) Add soft lights + camera.
  3) Create a large asset slab (XL by default).
  4) Apply the image cutout using the standee cutter.
  5) Disable token snapping (buildings use a different standee).

Usage (Blender Text Editor / MCP):
  - Run this script
  - Adjust IMAGE_PATH / SIZE_CLASS if needed
"""

from pathlib import Path

import bpy


# -----------------------------------------------------------------------------
# Config
# -----------------------------------------------------------------------------

ROOT = Path(__file__).resolve().parents[1]
IMAGE_PATH = ROOT / "assets/standees/tech-clinic/albedo_final_gpt_image_1_5_20260123_085005.png"
SIZE_CLASS = "XL"
BASE_NAME = "Building_XL_Slab"


# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------

def clear_scene():
    """Delete all objects without factory reset (Blender-safe)."""
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)

    # Remove unused datablocks to keep the scene clean.
    for datablock in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.lights, bpy.data.cameras):
        for item in list(datablock):
            if item.users == 0:
                datablock.remove(item)


def setup_lighting():
    """Soft, neutral lighting for slab preview."""
    bpy.ops.object.light_add(type="AREA", location=(4.0, -4.0, 5.0))
    key = bpy.context.active_object
    key.data.energy = 1200
    key.data.size = 5.0

    bpy.ops.object.light_add(type="AREA", location=(-4.0, -2.0, 3.5))
    fill = bpy.context.active_object
    fill.data.energy = 700
    fill.data.size = 4.0

    bpy.ops.object.light_add(type="AREA", location=(0.0, 4.0, 4.0))
    back = bpy.context.active_object
    back.data.energy = 500
    back.data.size = 4.0


def setup_camera():
    bpy.ops.object.camera_add(location=(0.0, -14.0, 8.0))
    bpy.context.scene.camera = bpy.context.active_object


# -----------------------------------------------------------------------------
# Pipeline
# -----------------------------------------------------------------------------

def create_building_cutout():
    """Build an XL slab and cut it with the provided image."""
    if not IMAGE_PATH.exists():
        raise RuntimeError(f"Missing image: {IMAGE_PATH}")

    # Import pipelines
    from blender_large_asset_pipeline import create_size_class_base
    from blender_standee_full import StandeeConfig, create_standee_from_image

    # Buildings ignore the standee token.
    StandeeConfig.SNAP_TO_TOKEN = False
    StandeeConfig.SNAP_CREATE_TOKEN = False
    # Enforce a flat base region for 2.5D building slabs.
    StandeeConfig.FORCE_BOTTOM_RECT = True
    StandeeConfig.BOTTOM_RECT_SPLIT_UV = 0.5

    base = create_size_class_base(BASE_NAME, SIZE_CLASS, location=(0.0, 0.0, 0.0))
    return create_standee_from_image(
        str(IMAGE_PATH),
        mesh_name=base.name,
        use_uv_transfer=True,
    )


def main():
    clear_scene()
    setup_lighting()
    setup_camera()
    create_building_cutout()


if __name__ == "__main__":
    main()
