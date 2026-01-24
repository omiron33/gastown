#!/usr/bin/env python3
"""Check scale of GLB files against player reference."""

import bpy
import mathutils
import sys
from pathlib import Path

def clear_scene():
    # Remove all objects
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)

    # Clear orphan data
    for block in list(bpy.data.meshes):
        bpy.data.meshes.remove(block)
    for block in list(bpy.data.materials):
        bpy.data.materials.remove(block)
    for block in list(bpy.data.images):
        if block.users == 0:
            bpy.data.images.remove(block)

def get_bounds(filepath):
    """Import GLB and get bounding box dimensions."""
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=str(filepath))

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
        return None

    return {
        'width': max_co[0] - min_co[0],
        'depth': max_co[1] - min_co[1],
        'height': max_co[2] - min_co[2]
    }

# Player reference (typical human ~1.8m)
PLAYER_HEIGHT = 1.8

# Check player character
player_path = Path("assets/exported/glb/npcs/qtr_cyberpunk_character_a.glb")
if player_path.exists():
    dims = get_bounds(player_path)
    if dims:
        print(f"\n=== PLAYER CHARACTER ===")
        print(f"File: {player_path.name}")
        print(f"Height: {dims['height']:.2f}m (expected ~{PLAYER_HEIGHT}m)")
        print(f"Width: {dims['width']:.2f}m, Depth: {dims['depth']:.2f}m")
        actual_player_height = dims['height']
    else:
        actual_player_height = PLAYER_HEIGHT
else:
    print(f"Player character not found: {player_path}")
    actual_player_height = PLAYER_HEIGHT

# Scene scales from prompt library
SCENE_SCALES = {
    'hub': (36, 36, 18),  # hub tile ~36x36, buildings ~8-18m tall
    'clinic_interior': (10, 7.8, 3),
    'vendor_interior': (10, 7.8, 2.8),
    'ops_interior': (12, 9.8, 3),
    'district_exterior': (30, 30, 6),
    'district_gate': (12, 10, 4),
    'yard_outskirts': (24, 18, 5),
    'relay_spire': (20, 20, 6),
    'relay_site': (10, 8, 3),
    'shard_caches': (18, 14, 5),
    'courier_cache': (14, 10, 4),
    'safehouse_interior': (10, 8, 3),
    'corridor': (8, 12, 3),
    'ether_seam': (14, 14, 6),
    'ether_vault': (12, 12, 6),
    'ether_icewall': (16, 10, 6),
    'ether_backdoor': (10, 10, 6),
    'corp_telemetry': (12, 10, 5),
    'exfil_zone': (16, 12, 5),
}

# Check each scene
print(f"\n=== SCENE SCALE CHECK (Player ~{actual_player_height:.1f}m) ===")
print(f"{'Scene':<25} {'Spec (WxDxH)':<15} {'Actual (WxDxH)':<20} {'Scale OK?':<10}")
print("=" * 75)

scenes_dir = Path("assets/exported/glb/scenes")
interiors_dir = Path("assets/exported/glb/interiors")

issues = []

for scene_name, expected in SCENE_SCALES.items():
    glb_path = scenes_dir / f"{scene_name}.glb"
    if not glb_path.exists():
        glb_path = interiors_dir / f"{scene_name}.glb"

    if not glb_path.exists():
        print(f"{scene_name:<25} {'N/A':<15} {'FILE NOT FOUND':<20} {'SKIP':<10}")
        continue

    dims = get_bounds(glb_path)
    if not dims:
        print(f"{scene_name:<25} {str(expected):<15} {'EMPTY':<20} {'SKIP':<10}")
        continue

    # Check if actual dimensions are reasonable
    exp_w, exp_d, exp_h = expected
    act_w, act_d, act_h = dims['width'], dims['depth'], dims['height']

    # Allow 50% variance
    w_ok = 0.5 <= act_w/exp_w <= 2.0 if exp_w > 0 else True
    d_ok = 0.5 <= act_d/exp_d <= 2.0 if exp_d > 0 else True
    h_ok = 0.5 <= act_h/exp_h <= 2.0 if exp_h > 0 else True

    # Check if player would fit (ceiling height > player height)
    player_fits = act_h >= actual_player_height * 1.2  # 20% headroom

    status = "OK" if (w_ok and d_ok and h_ok and player_fits) else "CHECK"
    if status == "CHECK":
        issues.append((scene_name, expected, (act_w, act_d, act_h), player_fits))

    exp_str = f"{exp_w}x{exp_d}x{exp_h}"
    act_str = f"{act_w:.1f}x{act_d:.1f}x{act_h:.1f}"
    print(f"{scene_name:<25} {exp_str:<15} {act_str:<20} {status:<10}")

# Summary
print(f"\n=== SUMMARY ===")
print(f"Scenes checked: {len(SCENE_SCALES)}")
print(f"Issues found: {len(issues)}")

if issues:
    print(f"\n=== ISSUES ===")
    for scene, expected, actual, fits in issues:
        print(f"- {scene}: expected {expected}, got ({actual[0]:.1f}, {actual[1]:.1f}, {actual[2]:.1f})")
        if not fits:
            print(f"  WARNING: Ceiling too low for player ({actual[2]:.1f}m < {actual_player_height*1.2:.1f}m)")
else:
    print("All scenes pass scale check!")
