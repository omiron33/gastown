#!/usr/bin/env python3
"""
Cipherphall Texture Baking Script for Blender
Bake AO, Normal, Roughness maps for optimized game assets.

Usage:
  blender -b scene.blend --python bake_textures.py -- --type AO --output //bakes [options]

Options:
  --type TYPE         Bake type: AO, NORMAL, ROUGHNESS, DIFFUSE, COMBINED
  --output PATH       Output directory (required)
  --resolution N      Texture resolution (default: 1024)
  --samples N         Bake samples (default: 64)
  --object NAME       Bake specific object only
  --margin N          UV margin in pixels (default: 16)
"""

import bpy
import sys
import argparse
import os
from pathlib import Path


def parse_args():
    """Parse command line arguments after '--'."""
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []

    parser = argparse.ArgumentParser(description="Bake textures for game assets")
    parser.add_argument("--type", "-t", default="AO",
                       choices=["AO", "NORMAL", "ROUGHNESS", "DIFFUSE", "COMBINED", "EMIT"],
                       help="Bake type")
    parser.add_argument("--output", "-o", required=True, help="Output directory")
    parser.add_argument("--resolution", "-r", type=int, default=1024, help="Texture resolution")
    parser.add_argument("--samples", "-s", type=int, default=64, help="Bake samples")
    parser.add_argument("--object", help="Bake specific object only")
    parser.add_argument("--margin", "-m", type=int, default=16, help="UV margin in pixels")

    return parser.parse_args(argv)


def setup_cycles_gpu():
    """Configure Cycles to use GPU."""
    bpy.context.scene.render.engine = 'CYCLES'

    # Try to enable GPU
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'CUDA'  # or 'OPTIX' for RTX cards

    # Enable all CUDA devices
    prefs.get_devices()
    for device in prefs.devices:
        if device.type == 'CUDA':
            device.use = True
            print(f"Enabled GPU: {device.name}")

    bpy.context.scene.cycles.device = 'GPU'
    print("Cycles GPU rendering enabled")


def create_bake_image(name: str, resolution: int):
    """Create a new image for baking."""
    if name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[name])

    img = bpy.data.images.new(
        name=name,
        width=resolution,
        height=resolution,
        alpha=False,
        float_buffer=False
    )
    img.colorspace_settings.name = 'sRGB'

    return img


def setup_material_for_bake(obj, bake_image):
    """Set up material nodes for baking."""
    if not obj.data.materials:
        mat = bpy.data.materials.new(name=f"{obj.name}_bake_mat")
        obj.data.materials.append(mat)

    for mat in obj.data.materials:
        if mat is None:
            continue

        mat.use_nodes = True
        nodes = mat.node_tree.nodes

        # Create or get image texture node
        tex_node = None
        for node in nodes:
            if node.type == 'TEX_IMAGE' and node.name == 'BakeTarget':
                tex_node = node
                break

        if tex_node is None:
            tex_node = nodes.new('ShaderNodeTexImage')
            tex_node.name = 'BakeTarget'
            tex_node.location = (-400, 0)

        tex_node.image = bake_image
        nodes.active = tex_node


def bake_object(obj, bake_type: str, output_dir: str, resolution: int, samples: int, margin: int):
    """Bake a single object."""
    print(f"\nBaking {obj.name}...")

    # Create bake image
    img_name = f"{obj.name}_{bake_type.lower()}"
    bake_image = create_bake_image(img_name, resolution)

    # Setup material
    setup_material_for_bake(obj, bake_image)

    # Select and make active
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    # Configure bake settings
    bpy.context.scene.cycles.samples = samples
    bpy.context.scene.render.bake.margin = margin

    # Map bake type to Blender type
    type_map = {
        "AO": "AO",
        "NORMAL": "NORMAL",
        "ROUGHNESS": "ROUGHNESS",
        "DIFFUSE": "DIFFUSE",
        "COMBINED": "COMBINED",
        "EMIT": "EMIT"
    }

    blender_type = type_map.get(bake_type, "AO")

    # Special settings for normal maps
    if bake_type == "NORMAL":
        bpy.context.scene.render.bake.normal_space = 'TANGENT'

    # Bake!
    print(f"  Type: {blender_type}")
    print(f"  Resolution: {resolution}x{resolution}")
    print(f"  Samples: {samples}")

    try:
        bpy.ops.object.bake(type=blender_type)
    except Exception as e:
        print(f"  ERROR: Bake failed - {e}")
        return None

    # Save image
    output_path = bpy.path.abspath(output_dir)
    os.makedirs(output_path, exist_ok=True)

    filepath = os.path.join(output_path, f"{img_name}.png")
    bake_image.filepath_raw = filepath
    bake_image.file_format = 'PNG'
    bake_image.save()

    print(f"  Saved: {filepath}")

    return filepath


def main():
    args = parse_args()

    print("=" * 50)
    print("Cipherphall Texture Baker")
    print("=" * 50)
    print(f"Blend file: {bpy.data.filepath}")
    print(f"Bake type: {args.type}")
    print(f"Output: {args.output}")
    print(f"Resolution: {args.resolution}")

    # Setup Cycles
    setup_cycles_gpu()

    # Determine objects to bake
    if args.object:
        if args.object not in bpy.data.objects:
            print(f"ERROR: Object '{args.object}' not found")
            print(f"Available: {[o.name for o in bpy.data.objects if o.type == 'MESH']}")
            sys.exit(1)
        objects = [bpy.data.objects[args.object]]
    else:
        # Bake all selected mesh objects, or all if none selected
        selected = [o for o in bpy.context.selected_objects if o.type == 'MESH']
        if selected:
            objects = selected
        else:
            objects = [o for o in bpy.data.objects if o.type == 'MESH' and o.visible_get()]

    print(f"Objects to bake: {len(objects)}")

    # Bake each object
    results = []
    for obj in objects:
        # Check for UV map
        if not obj.data.uv_layers:
            print(f"  SKIP: {obj.name} has no UV map")
            continue

        result = bake_object(
            obj,
            args.type,
            args.output,
            args.resolution,
            args.samples,
            args.margin
        )
        if result:
            results.append(result)

    print("\n" + "=" * 50)
    print("Baking Complete")
    print("=" * 50)
    print(f"Baked {len(results)} textures:")
    for r in results:
        print(f"  - {r}")


if __name__ == "__main__":
    main()
