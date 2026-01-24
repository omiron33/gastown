#!/usr/bin/env python3
"""Inspect contents of a GLB file."""

import bpy
import sys
from pathlib import Path

# Get GLB path from args
argv = sys.argv
if "--" in argv:
    argv = argv[argv.index("--") + 1:]
else:
    argv = []

if not argv:
    print("Usage: blender -b --python inspect_glb.py -- <glb_path>")
    sys.exit(1)

glb_path = argv[0]

# Clear scene
for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj, do_unlink=True)

# Import
bpy.ops.import_scene.gltf(filepath=glb_path)

print(f"\n=== {Path(glb_path).name} CONTENTS ===")
print(f"{'Object Name':<50} {'Location':<25} {'Dimensions':<25}")
print("=" * 100)

objects = sorted(bpy.data.objects, key=lambda o: o.name)
for obj in objects:
    if obj.type == 'MESH':
        loc = obj.location
        dims = obj.dimensions
        loc_str = f"({loc.x:.1f}, {loc.y:.1f}, {loc.z:.1f})"
        dims_str = f"({dims.x:.1f}, {dims.y:.1f}, {dims.z:.1f})"
        print(f"{obj.name[:50]:<50} {loc_str:<25} {dims_str:<25}")

print(f"\nTotal mesh objects: {sum(1 for o in bpy.data.objects if o.type == 'MESH')}")
