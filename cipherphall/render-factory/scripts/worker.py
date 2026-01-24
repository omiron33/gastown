#!/usr/bin/env python3
"""
Cipherphall Render Factory Worker
Watches for job files and executes Blender tasks on the PC.

Run: python worker.py
"""

import json
import os
import subprocess
import sys
import time
import shutil
from datetime import datetime
from pathlib import Path

# Configuration
BASE_DIR = Path(os.environ.get("CIPHERPHALL_DIR", "C:/cipherphall"))
JOBS_DIR = BASE_DIR / "jobs"
PENDING_DIR = JOBS_DIR / "pending"
RUNNING_DIR = JOBS_DIR / "running"
DONE_DIR = JOBS_DIR / "done"
FAILED_DIR = JOBS_DIR / "failed"
LOGS_DIR = BASE_DIR / "logs"
PROJECTS_DIR = BASE_DIR / "projects"

# Blender executable (adjust if needed)
BLENDER_EXE = os.environ.get("BLENDER_EXE", "blender")

# Poll interval in seconds
POLL_INTERVAL = 2


def setup_dirs():
    """Ensure all directories exist."""
    for d in [PENDING_DIR, RUNNING_DIR, DONE_DIR, FAILED_DIR, LOGS_DIR, PROJECTS_DIR]:
        d.mkdir(parents=True, exist_ok=True)


def log(msg: str, job_id: str = None):
    """Log a message to console and optionally to job log."""
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{timestamp}] {msg}"
    print(line)

    if job_id:
        log_file = LOGS_DIR / f"{job_id}.log"
        with open(log_file, "a") as f:
            f.write(line + "\n")


def run_blender_command(args: list, job_id: str, cwd: Path = None) -> tuple[int, str, str]:
    """Run a Blender command and capture output."""
    cmd = [BLENDER_EXE] + args
    log(f"Running: {' '.join(cmd)}", job_id)

    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            cwd=cwd,
            timeout=3600 * 4  # 4 hour timeout
        )
        return result.returncode, result.stdout, result.stderr
    except subprocess.TimeoutExpired:
        return -1, "", "Job timed out after 4 hours"
    except Exception as e:
        return -1, "", str(e)


def execute_render_job(job: dict, job_id: str) -> bool:
    """Execute a Cycles render job."""
    blend_file = PROJECTS_DIR / job["blend"]
    output_path = job.get("output", "//output/renders/frame_####")
    engine = job.get("engine", "CYCLES")
    frame_start = job.get("frame_start", 1)
    frame_end = job.get("frame_end", frame_start)

    if not blend_file.exists():
        log(f"ERROR: Blend file not found: {blend_file}", job_id)
        return False

    args = [
        "--background", str(blend_file),
        "--engine", engine,
        "--render-output", output_path,
    ]

    if frame_start == frame_end:
        args.extend(["--render-frame", str(frame_start)])
    else:
        args.extend([
            "--frame-start", str(frame_start),
            "--frame-end", str(frame_end),
            "--render-anim"
        ])

    returncode, stdout, stderr = run_blender_command(args, job_id, cwd=blend_file.parent)

    log(f"STDOUT:\n{stdout}", job_id)
    if stderr:
        log(f"STDERR:\n{stderr}", job_id)

    return returncode == 0


def execute_export_glb_job(job: dict, job_id: str) -> bool:
    """Execute a GLB export job."""
    blend_file = PROJECTS_DIR / job["blend"]
    output_path = job.get("output", "//output/exports/model.glb")

    if not blend_file.exists():
        log(f"ERROR: Blend file not found: {blend_file}", job_id)
        return False

    # Inline Python script for GLB export
    script = f'''
import bpy
import sys

try:
    # Select all mesh objects
    bpy.ops.object.select_all(action='DESELECT')
    for obj in bpy.data.objects:
        if obj.type == 'MESH':
            obj.select_set(True)

    # Export GLB
    bpy.ops.export_scene.gltf(
        filepath=bpy.path.abspath("{output_path}"),
        export_format='GLB',
        export_materials='EXPORT',
        export_colors=True,
        export_apply=True,
        export_animations=True,
    )
    print("SUCCESS: GLB exported")
except Exception as e:
    print(f"ERROR: {{e}}", file=sys.stderr)
    sys.exit(1)
'''

    args = ["--background", str(blend_file), "--python-expr", script]
    returncode, stdout, stderr = run_blender_command(args, job_id, cwd=blend_file.parent)

    log(f"STDOUT:\n{stdout}", job_id)
    if stderr:
        log(f"STDERR:\n{stderr}", job_id)

    return returncode == 0


def execute_bake_job(job: dict, job_id: str) -> bool:
    """Execute a texture baking job."""
    blend_file = PROJECTS_DIR / job["blend"]
    bake_type = job.get("bake_type", "AO")
    output_dir = job.get("output", "//output/bakes")
    resolution = job.get("resolution", 1024)

    if not blend_file.exists():
        log(f"ERROR: Blend file not found: {blend_file}", job_id)
        return False

    script = f'''
import bpy
import sys
import os

try:
    # Ensure output directory exists
    out_dir = bpy.path.abspath("{output_dir}")
    os.makedirs(out_dir, exist_ok=True)

    # Set render engine to Cycles (required for baking)
    bpy.context.scene.render.engine = 'CYCLES'
    bpy.context.scene.cycles.device = 'GPU'

    # Bake settings
    bpy.context.scene.render.bake.use_pass_direct = False
    bpy.context.scene.render.bake.use_pass_indirect = False

    # For each selected object, bake
    for obj in bpy.context.selected_objects:
        if obj.type != 'MESH':
            continue

        bpy.context.view_layer.objects.active = obj

        # Create bake image
        img_name = f"{{obj.name}}_{bake_type.lower()}"
        img = bpy.data.images.new(img_name, {resolution}, {resolution})

        # Assign to material
        for mat in obj.data.materials:
            if mat is None:
                continue
            mat.use_nodes = True
            nodes = mat.node_tree.nodes
            tex_node = nodes.new('ShaderNodeTexImage')
            tex_node.image = img
            nodes.active = tex_node

        # Bake
        bpy.ops.object.bake(type='{bake_type}')

        # Save
        img.filepath_raw = os.path.join(out_dir, f"{{img_name}}.png")
        img.file_format = 'PNG'
        img.save()
        print(f"Baked: {{img_name}}.png")

    print("SUCCESS: Baking complete")
except Exception as e:
    print(f"ERROR: {{e}}", file=sys.stderr)
    sys.exit(1)
'''

    args = ["--background", str(blend_file), "--python-expr", script]
    returncode, stdout, stderr = run_blender_command(args, job_id, cwd=blend_file.parent)

    log(f"STDOUT:\n{stdout}", job_id)
    if stderr:
        log(f"STDERR:\n{stderr}", job_id)

    return returncode == 0


def execute_script_job(job: dict, job_id: str) -> bool:
    """Execute a custom Blender Python script."""
    blend_file = PROJECTS_DIR / job.get("blend", "")
    script_path = PROJECTS_DIR / job["script"]
    script_args = job.get("args", [])

    if not script_path.exists():
        log(f"ERROR: Script not found: {script_path}", job_id)
        return False

    args = ["--background"]
    if blend_file and (PROJECTS_DIR / blend_file).exists():
        args.append(str(PROJECTS_DIR / blend_file))

    args.extend(["--python", str(script_path), "--"])
    args.extend(script_args)

    returncode, stdout, stderr = run_blender_command(args, job_id)

    log(f"STDOUT:\n{stdout}", job_id)
    if stderr:
        log(f"STDERR:\n{stderr}", job_id)

    return returncode == 0


def execute_fbx_to_glb_job(job: dict, job_id: str) -> bool:
    """Convert FBX file to GLB."""
    fbx_file = PROJECTS_DIR / job["fbx"]
    output_path = job.get("output", fbx_file.with_suffix(".glb"))

    if not fbx_file.exists():
        log(f"ERROR: FBX file not found: {fbx_file}", job_id)
        return False

    script = f'''
import bpy
import sys

try:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=r"{fbx_file}")
    bpy.ops.export_scene.gltf(
        filepath=r"{output_path}",
        export_format='GLB',
        export_materials='EXPORT',
        export_colors=True,
        export_apply=True
    )
    print("SUCCESS: Converted to GLB")
except Exception as e:
    print(f"ERROR: {{e}}", file=sys.stderr)
    sys.exit(1)
'''

    args = ["--background", "--python-expr", script]
    returncode, stdout, stderr = run_blender_command(args, job_id)

    log(f"STDOUT:\n{stdout}", job_id)
    if stderr:
        log(f"STDERR:\n{stderr}", job_id)

    return returncode == 0


def process_job(job_file: Path) -> bool:
    """Process a single job file."""
    job_id = job_file.stem
    running_file = RUNNING_DIR / job_file.name

    # Move to running
    shutil.move(job_file, running_file)
    log(f"Processing job: {job_id}", job_id)

    try:
        with open(running_file) as f:
            job = json.load(f)

        job_type = job.get("type", "unknown")
        log(f"Job type: {job_type}", job_id)

        # Dispatch to handler
        success = False
        if job_type == "render":
            success = execute_render_job(job, job_id)
        elif job_type == "export_glb":
            success = execute_export_glb_job(job, job_id)
        elif job_type == "bake":
            success = execute_bake_job(job, job_id)
        elif job_type == "script":
            success = execute_script_job(job, job_id)
        elif job_type == "fbx_to_glb":
            success = execute_fbx_to_glb_job(job, job_id)
        else:
            log(f"ERROR: Unknown job type: {job_type}", job_id)
            success = False

        # Move to done or failed
        if success:
            log(f"Job completed successfully: {job_id}", job_id)
            shutil.move(running_file, DONE_DIR / job_file.name)
        else:
            log(f"Job failed: {job_id}", job_id)
            shutil.move(running_file, FAILED_DIR / job_file.name)

        return success

    except Exception as e:
        log(f"ERROR processing job: {e}", job_id)
        shutil.move(running_file, FAILED_DIR / job_file.name)
        return False


def main():
    """Main worker loop."""
    setup_dirs()
    log("Cipherphall Render Worker started")
    log(f"Watching: {PENDING_DIR}")
    log(f"Blender: {BLENDER_EXE}")

    # Verify Blender is available
    try:
        result = subprocess.run([BLENDER_EXE, "--version"], capture_output=True, text=True)
        log(f"Blender version: {result.stdout.strip().split(chr(10))[0]}")
    except Exception as e:
        log(f"ERROR: Blender not found - {e}")
        sys.exit(1)

    while True:
        try:
            # Find pending jobs (sorted by creation time)
            pending = sorted(PENDING_DIR.glob("*.json"), key=lambda p: p.stat().st_mtime)

            if pending:
                job_file = pending[0]
                process_job(job_file)
            else:
                time.sleep(POLL_INTERVAL)

        except KeyboardInterrupt:
            log("Worker stopped by user")
            break
        except Exception as e:
            log(f"ERROR in main loop: {e}")
            time.sleep(POLL_INTERVAL)


if __name__ == "__main__":
    main()
