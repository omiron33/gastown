#!/usr/bin/env python3
"""
Cipherphall GLB Export Script for Blender
Standardized GLB export settings for R3F compatibility.

Usage:
  blender -b scene.blend --python export_glb.py -- --output output.glb [options]

Options:
  --output PATH       Output GLB path (required)
  --collection NAME   Export only objects from this collection
  --no-animations     Skip animation export
  --draco             Use Draco compression
  --apply-transforms  Apply all transforms before export
"""

import bpy
import sys
import argparse
from pathlib import Path


def parse_args():
    """Parse command line arguments after '--'."""
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []

    parser = argparse.ArgumentParser(description="Export GLB for R3F")
    parser.add_argument("--output", "-o", required=True, help="Output GLB path")
    parser.add_argument("--collection", "-c", help="Export only this collection")
    parser.add_argument("--no-animations", action="store_true", help="Skip animations")
    parser.add_argument("--draco", action="store_true", help="Use Draco compression")
    parser.add_argument("--apply-transforms", action="store_true", help="Apply transforms")

    return parser.parse_args(argv)


def select_collection_objects(collection_name: str):
    """Select all objects in a collection."""
    bpy.ops.object.select_all(action='DESELECT')

    if collection_name not in bpy.data.collections:
        print(f"ERROR: Collection '{collection_name}' not found")
        print(f"Available: {[c.name for c in bpy.data.collections]}")
        sys.exit(1)

    collection = bpy.data.collections[collection_name]

    def select_recursive(coll):
        for obj in coll.objects:
            obj.select_set(True)
        for child in coll.children:
            select_recursive(child)

    select_recursive(collection)
    print(f"Selected {len(bpy.context.selected_objects)} objects from '{collection_name}'")


def apply_transforms():
    """Apply transforms to all selected objects."""
    for obj in bpy.context.selected_objects:
        if obj.type == 'MESH':
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    print("Applied transforms")


def export_glb(output_path: str, args):
    """Export GLB with standardized settings."""
    # Resolve relative paths
    output_path = bpy.path.abspath(output_path)

    # Ensure output directory exists
    Path(output_path).parent.mkdir(parents=True, exist_ok=True)

    export_settings = {
        "filepath": output_path,
        "export_format": "GLB",

        # Selection
        "use_selection": args.collection is not None,
        "use_visible": True,
        "use_active_collection": False,

        # Materials
        "export_materials": "EXPORT",
        "export_colors": True,
        "export_image_format": "AUTO",

        # Geometry
        "export_apply": True,  # Apply modifiers
        "export_texcoords": True,
        "export_normals": True,
        "export_tangents": False,

        # Animation
        "export_animations": not args.no_animations,
        "export_current_frame": args.no_animations,

        # Compression
        "export_draco_mesh_compression_enable": args.draco,
    }

    if args.draco:
        export_settings.update({
            "export_draco_mesh_compression_level": 6,
            "export_draco_position_quantization": 14,
            "export_draco_normal_quantization": 10,
            "export_draco_texcoord_quantization": 12,
            "export_draco_color_quantization": 10,
        })

    print(f"Exporting to: {output_path}")
    bpy.ops.export_scene.gltf(**export_settings)
    print(f"SUCCESS: Exported {output_path}")

    # Report file size
    size = Path(output_path).stat().st_size
    if size > 1024 * 1024:
        print(f"Size: {size / (1024*1024):.2f} MB")
    else:
        print(f"Size: {size / 1024:.2f} KB")


def main():
    args = parse_args()

    print("=" * 50)
    print("Cipherphall GLB Export")
    print("=" * 50)
    print(f"Blend file: {bpy.data.filepath}")
    print(f"Output: {args.output}")

    if args.collection:
        select_collection_objects(args.collection)
    else:
        # Select all mesh objects
        bpy.ops.object.select_all(action='DESELECT')
        for obj in bpy.data.objects:
            if obj.type in {'MESH', 'ARMATURE', 'EMPTY'}:
                obj.select_set(True)
        print(f"Selected {len(bpy.context.selected_objects)} objects")

    if args.apply_transforms:
        apply_transforms()

    export_glb(args.output, args)


if __name__ == "__main__":
    main()
