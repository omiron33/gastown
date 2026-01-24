#!/usr/bin/env python3
"""
Render thumbnails for scene GLB files.

Usage:
  blender -b --python render_scene_thumbnails.py -- --input DIR --output DIR [--size 512]
"""

import bpy
import mathutils
import sys
import argparse
import math
from pathlib import Path


def parse_args():
    """Parse command line arguments after '--'."""
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []

    parser = argparse.ArgumentParser(description="Render scene thumbnails")
    parser.add_argument("--input", "-i", required=True, help="Input directory with GLB files")
    parser.add_argument("--output", "-o", required=True, help="Output directory for thumbnails")
    parser.add_argument("--size", "-s", type=int, default=512, help="Thumbnail size (default: 512)")
    parser.add_argument("--single", help="Render only this single file")

    return parser.parse_args(argv)


def clear_scene():
    """Remove all objects from scene."""
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()

    # Clear orphan data
    for block in bpy.data.meshes:
        if block.users == 0:
            bpy.data.meshes.remove(block)
    for block in bpy.data.materials:
        if block.users == 0:
            bpy.data.materials.remove(block)


def import_glb(filepath: str):
    """Import GLB file."""
    bpy.ops.import_scene.gltf(filepath=filepath)
    print(f"Imported: {filepath}")


def get_scene_bounds():
    """Get bounding box of all mesh objects."""
    min_co = [float('inf')] * 3
    max_co = [float('-inf')] * 3

    for obj in bpy.data.objects:
        if obj.type == 'MESH':
            for corner in obj.bound_box:
                world_corner = obj.matrix_world @ mathutils.Vector(corner)
                for i in range(3):
                    min_co[i] = min(min_co[i], world_corner[i])
                    max_co[i] = max(max_co[i], world_corner[i])

    if min_co[0] == float('inf'):
        return ([0, 0, 0], [1, 1, 1])

    return (min_co, max_co)


def setup_camera_and_light(scene_name: str):
    """Set up camera to frame the scene with appropriate lighting."""
    min_co, max_co = get_scene_bounds()

    # Calculate center and size
    center = [(min_co[i] + max_co[i]) / 2 for i in range(3)]
    size = [max_co[i] - min_co[i] for i in range(3)]
    max_size = max(size)

    # Camera distance based on scene size
    distance = max_size * 2.0

    # Position camera at isometric-ish angle
    angle_h = math.radians(45)  # horizontal angle
    angle_v = math.radians(30)  # vertical angle

    cam_x = center[0] + distance * math.cos(angle_v) * math.sin(angle_h)
    cam_y = center[1] - distance * math.cos(angle_v) * math.cos(angle_h)
    cam_z = center[2] + distance * math.sin(angle_v) + max_size * 0.3

    # Create camera
    cam_data = bpy.data.cameras.new("ThumbnailCam")
    cam_data.lens = 35
    cam_obj = bpy.data.objects.new("ThumbnailCam", cam_data)
    bpy.context.scene.collection.objects.link(cam_obj)

    cam_obj.location = (cam_x, cam_y, cam_z)

    # Point camera at center
    direction = mathutils.Vector(center) - cam_obj.location
    rot_quat = direction.to_track_quat('-Z', 'Y')
    cam_obj.rotation_euler = rot_quat.to_euler()

    bpy.context.scene.camera = cam_obj

    # Add sun light
    light_data = bpy.data.lights.new("ThumbnailSun", type='SUN')
    light_data.energy = 3.0
    light_obj = bpy.data.objects.new("ThumbnailSun", light_data)
    bpy.context.scene.collection.objects.link(light_obj)
    light_obj.location = (cam_x + 10, cam_y + 10, cam_z + 20)
    light_obj.rotation_euler = (math.radians(45), 0, math.radians(45))

    # Add fill light
    fill_data = bpy.data.lights.new("ThumbnailFill", type='AREA')
    fill_data.energy = 100.0
    fill_obj = bpy.data.objects.new("ThumbnailFill", fill_data)
    bpy.context.scene.collection.objects.link(fill_obj)
    fill_obj.location = (cam_x - 5, cam_y - 5, cam_z)

    print(f"Camera at ({cam_x:.1f}, {cam_y:.1f}, {cam_z:.1f}) looking at ({center[0]:.1f}, {center[1]:.1f}, {center[2]:.1f})")


def setup_render_settings(size: int):
    """Configure render settings for thumbnails."""
    scene = bpy.context.scene

    # Use Eevee for fast rendering
    scene.render.engine = 'BLENDER_EEVEE'

    # Resolution
    scene.render.resolution_x = size
    scene.render.resolution_y = size
    scene.render.resolution_percentage = 100

    # Output format
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'

    # Transparent background
    scene.render.film_transparent = True

    # Sampling (lower for speed)
    try:
        scene.eevee.taa_render_samples = 32
    except AttributeError:
        pass  # Different Blender version

    print(f"Render settings: {size}x{size} PNG with Eevee")


def render_thumbnail(output_path: str):
    """Render the scene to file."""
    bpy.context.scene.render.filepath = output_path
    bpy.ops.render.render(write_still=True)
    print(f"Rendered: {output_path}")


def process_scene(glb_path: Path, output_dir: Path, size: int):
    """Process a single scene GLB."""
    scene_name = glb_path.stem
    output_path = str(output_dir / f"{scene_name}.png")

    print(f"\n{'='*50}")
    print(f"Processing: {scene_name}")
    print(f"{'='*50}")

    clear_scene()
    import_glb(str(glb_path))
    setup_camera_and_light(scene_name)
    setup_render_settings(size)
    render_thumbnail(output_path)

    return output_path


def main():
    args = parse_args()

    input_dir = Path(args.input)
    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)

    print("="*60)
    print("Scene Thumbnail Renderer")
    print("="*60)
    print(f"Input:  {input_dir}")
    print(f"Output: {output_dir}")
    print(f"Size:   {args.size}x{args.size}")

    if args.single:
        glb_files = [input_dir / args.single]
    else:
        glb_files = sorted(input_dir.glob("*.glb"))

    if not glb_files:
        print("ERROR: No GLB files found")
        sys.exit(1)

    print(f"Found {len(glb_files)} scene(s) to render")

    rendered = []
    for glb_path in glb_files:
        if glb_path.exists():
            out = process_scene(glb_path, output_dir, args.size)
            rendered.append(out)
        else:
            print(f"SKIP: {glb_path} not found")

    print(f"\n{'='*60}")
    print(f"COMPLETE: Rendered {len(rendered)} thumbnails")
    print(f"{'='*60}")
    for path in rendered:
        print(f"  - {path}")


if __name__ == "__main__":
    main()
