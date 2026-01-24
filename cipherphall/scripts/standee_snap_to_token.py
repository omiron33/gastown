#!/usr/bin/env python3
"""
Snap a standee mesh down onto a token mesh so the bottom surface intersects.

Usage (Blender MCP / Text Editor):
  - Select the standee object (active)
  - Run this script (MCP execute_blender_code or Text Editor)

Note:
  - `scripts/blender_standee_full.py` now calls the same snap logic automatically.
"""

import argparse
import sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import bpy


DEFAULT_TOKEN_NAME = "Standee_Token"
DEFAULT_PENETRATION = 0.002
DEFAULT_NORMAL_THRESHOLD = -0.9


def _parse_args():
    parser = argparse.ArgumentParser(description="Snap standee to token.")
    parser.add_argument("--standee", help="Standee object name (defaults to active object)")
    parser.add_argument("--token", help="Token object name (defaults to Standee_Token or nearest)")
    parser.add_argument("--penetration", type=float, default=DEFAULT_PENETRATION)
    parser.add_argument("--normal-threshold", type=float, default=DEFAULT_NORMAL_THRESHOLD)

    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    return parser.parse_args(argv)


def _bvh_from_object(obj):
    mesh = obj.data
    world = obj.matrix_world
    verts = [world @ v.co for v in mesh.vertices]
    polys = [p.vertices[:] for p in mesh.polygons]
    return BVHTree.FromPolygons(verts, polys, all_triangles=False)


def _bottom_vertices(obj, normal_threshold):
    mesh = obj.data
    mw = obj.matrix_world
    nmat = mw.to_3x3()
    verts = []
    for poly in mesh.polygons:
        n = (nmat @ poly.normal).normalized()
        if n.z < normal_threshold:
            for vid in poly.vertices:
                verts.append(mw @ mesh.vertices[vid].co)
    if verts:
        return verts
    # Fallback to lowest 5% of vertices if no downward faces found
    world_verts = [mw @ v.co for v in mesh.vertices]
    if not world_verts:
        return []
    zs = sorted(v.z for v in world_verts)
    z_cut = zs[max(0, int(len(zs) * 0.05) - 1)]
    return [v for v in world_verts if v.z <= z_cut + 1e-6]


def _nearest_token(obj):
    tokens = [o for o in bpy.data.objects if o.name.startswith("Standee_Token")]
    if not tokens:
        return None
    s_xy = Vector((obj.location.x, obj.location.y))
    return min(tokens, key=lambda t: (Vector((t.location.x, t.location.y)) - s_xy).length)


def snap_standee_to_token(standee, token, penetration, normal_threshold):
    bvh = _bvh_from_object(token)
    candidates = _bottom_vertices(standee, normal_threshold)
    if not candidates:
        print("WARN: No candidate vertices found for snap.")
        return False

    down = Vector((0.0, 0.0, -1.0))
    min_hit = None
    for v in candidates:
        origin = v + Vector((0.0, 0.0, 0.01))
        hit = bvh.ray_cast(origin, down, 10.0)
        if hit[0] is None:
            continue
        dist = (origin - hit[0]).length
        if min_hit is None or dist < min_hit:
            min_hit = dist

    if min_hit is None:
        print("WARN: No raycast hit on token.")
        return False

    delta = min_hit - penetration
    standee.location.z -= delta
    bpy.context.view_layer.update()
    return True


def main():
    args = _parse_args()

    if bpy.ops.object.mode_set.poll():
        bpy.ops.object.mode_set(mode="OBJECT")

    standee = bpy.data.objects.get(args.standee) if args.standee else bpy.context.active_object
    if standee is None:
        raise RuntimeError("Standee object not found (no active object and no --standee).")

    token = bpy.data.objects.get(args.token) if args.token else bpy.data.objects.get(DEFAULT_TOKEN_NAME)
    if token is None:
        token = _nearest_token(standee)
    if token is None:
        raise RuntimeError("Token object not found.")

    ok = snap_standee_to_token(standee, token, args.penetration, args.normal_threshold)
    print(f"Snap {'ok' if ok else 'failed'}: standee={standee.name} token={token.name}")


if __name__ == "__main__":
    main()
