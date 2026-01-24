# Blender Standee Cutout Integration - Technical Research

> **Status:** Research complete, implementation pending
> **Purpose:** Document how to call Blender headlessly from Tauri/Rust for standee cookie-cutter processing

## Overview

The goal is to queue standee PNG images from the Asset Image Gen screen to Blender for cookie-cutter processing, producing `.blend` files with honeycomb edges.

---

## Current System Patterns

### 1. Process Spawning (Rust)

From `src-tauri/src/agent/runner.rs`:

```rust
use std::process::{Command, Stdio};
use std::io::{BufRead, BufReader};

let mut child = Command::new(&command)
    .args(&args)
    .current_dir(&working_dir)
    .env("KEY", "value")
    .stdout(Stdio::piped())
    .stderr(Stdio::piped())
    .spawn()
    .map_err(|err| err.to_string())?;

// Stream output
if let Some(stdout) = child.stdout.take() {
    for line in BufReader::new(stdout).lines().flatten() {
        // Process line
    }
}

// Wait for completion
let status = child.wait().map_err(|err| err.to_string())?;
```

### 2. Background Queue Pattern

From `src-tauri/src/mesh_queue.rs`:

```rust
pub fn start_mesh_queue_processor(app: tauri::AppHandle) {
    std::thread::spawn(move || {
        loop {
            match process_next_pending_job(&app) {
                Ok(true) => continue,  // Processed one, check for more
                Ok(false) => {}        // No jobs, wait
                Err(e) => eprintln!("Error: {}", e),
            }
            std::thread::sleep(Duration::from_secs(5));
        }
    });
}
```

### 3. Blender CLI Invocation (Python)

From `render-factory/scripts/worker.py`:

```python
BLENDER_EXE = os.environ.get("BLENDER_EXE", "blender")

def run_blender_command(args: list, job_id: str, cwd: Path = None):
    cmd = [BLENDER_EXE] + args
    result = subprocess.run(
        cmd,
        capture_output=True,
        text=True,
        cwd=cwd,
        timeout=3600 * 4  # 4 hour timeout
    )
    return result.returncode, result.stdout, result.stderr

# Example: GLB export with inline script
script = '''
import bpy
bpy.ops.export_scene.gltf(filepath="output.glb", export_format='GLB')
'''
args = ["--background", str(blend_file), "--python-expr", script]
```

---

## Blender CLI Reference

### Paths

| Platform | Path |
|----------|------|
| macOS (App) | `/Applications/Blender.app/Contents/MacOS/Blender` |
| macOS (Homebrew) | `/usr/local/bin/blender` |
| Linux | `/usr/bin/blender` or `blender` on PATH |
| Windows | `C:\Program Files\Blender Foundation\Blender 4.x\blender.exe` |

Current dev machine (from `docs/blender-cli-availability.md`):
- Available at: `/usr/local/bin/blender`
- Version: Blender 5.0.1

### Invocation Patterns

```bash
# Run script on existing .blend file
blender -b scene.blend -P script.py

# Run script with arguments (args after -- go to script)
blender -b scene.blend -P script.py -- --arg1 value1 --arg2 value2

# Run inline Python expression
blender -b scene.blend --python-expr "import bpy; print(bpy.app.version)"

# Create new file and run script (no input .blend)
blender -b --python script.py

# With factory settings (ignore user prefs)
blender -b --factory-startup --python script.py
```

### Key Flags

| Flag | Description |
|------|-------------|
| `-b`, `--background` | Run without GUI (headless) |
| `-P`, `--python` | Run Python script file |
| `--python-expr` | Run inline Python code |
| `--factory-startup` | Ignore user preferences |
| `-o`, `--render-output` | Set render output path |
| `--` | Separator for script arguments |

---

## Current Script Analysis

### `scripts/blender_standee_cutter.py`

**Purpose:** Cookie-cutter a rectangular mesh to match image silhouette

**Current limitations:**
- Designed for interactive use (expects mesh already selected)
- No command-line argument parsing
- Requires scene already set up with:
  - Active mesh object with image material
  - Image texture for silhouette extraction

**Key function:**
```python
def create_standee_cutout(mesh_obj, alpha_image=None, preserve_thickness=True):
    """
    Main function to create a cookie-cutter standee from a rectangular mesh.

    Args:
        mesh_obj: The source rectangular mesh with image material
        alpha_image: Image to use for silhouette (auto-detected if None)
        preserve_thickness: If True, maintain original mesh thickness

    Returns:
        The modified mesh object
    """
```

**Output markers (for parsing):**
```
============================================================
STANDEE COOKIE CUTTER
============================================================
...
============================================================
STANDEE CREATION COMPLETE
============================================================
```

### `scripts/blender_standee_simple.py`

**Purpose:** Simplified version with hardcoded `IMAGE_PATH` config

**Limitation:** Requires editing the script to change input path

### `scripts/blender_standee_honeycomb_cutout.py`

**Purpose:** Preserves stacked corrugation layers (more complex cutout)

**Expects:**
- `Cardboard_Corrugation` mesh in scene
- `Chibi_Image_Plane` with chibi PNG material

---

## Recommended Implementation

### Option A: Wrapper Script (Preferred)

**Important:** keep `use_uv_transfer=True` when calling `create_standee_from_image`. Disabling UV transfer causes the image plane to drift and no longer match the cutout silhouette.

Create `scripts/blender_standee_headless.py`:

```python
#!/usr/bin/env python3
"""
Headless standee cutout processor.

Usage:
  blender -b --python blender_standee_headless.py -- \
    --image /path/to/albedo.png \
    --output /path/to/output.blend \
    --template factory_node_02
"""

import bpy
import sys
import argparse
import os

def parse_args():
    """Parse command-line arguments after '--' separator."""
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []

    parser = argparse.ArgumentParser(description="Headless standee cutout")
    parser.add_argument("--image", required=True, help="Path to albedo PNG with transparency")
    parser.add_argument("--output", required=True, help="Output .blend file path")
    parser.add_argument("--template", default="factory_node_02", help="Base mesh template name")
    parser.add_argument("--template-blend", help="Path to .blend with template mesh")
    return parser.parse_args(argv)

def main():
    args = parse_args()

    # 1. Load template .blend or create default mesh
    if args.template_blend:
        bpy.ops.wm.open_mainfile(filepath=args.template_blend)
    else:
        # Create default rectangular standee mesh
        bpy.ops.mesh.primitive_plane_add(size=1.0)
        # Extrude for thickness, apply transforms, etc.

    # 2. Load and apply image
    img = bpy.data.images.load(args.image)
    # Create material, assign to mesh...

    # 3. Import and run cutout function
    script_dir = os.path.dirname(os.path.abspath(__file__))
    sys.path.insert(0, script_dir)
    from blender_standee_cutter import create_standee_cutout

    mesh_obj = bpy.context.active_object
    create_standee_cutout(mesh_obj, alpha_image=img, preserve_thickness=True)

    # 4. Save output
    os.makedirs(os.path.dirname(args.output), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=args.output)

    print("SUCCESS: Standee cutout saved to", args.output)

if __name__ == "__main__":
    main()
```

### Option B: Inline Python Expression

Embed script directly in Rust command:

```rust
let script = format!(r#"
import bpy
import sys
sys.path.insert(0, "{repo_root}/scripts")

# Load image
img = bpy.data.images.load("{image_path}")

# Create mesh and material...
# ...

from blender_standee_cutter import create_standee_cutout
create_standee_cutout(bpy.context.active_object, alpha_image=img)

bpy.ops.wm.save_as_mainfile(filepath="{output_path}")
"#, repo_root=repo_root, image_path=image_path, output_path=output_path);

Command::new(blender_path)
    .args(["--background", "--factory-startup", "--python-expr", &script])
    .output()
```

**Pros:** No additional script file needed
**Cons:** Harder to debug, escaping issues, can't easily test standalone

---

## Rust Implementation Sketch

```rust
// src-tauri/src/standee_cutout_queue.rs

use std::process::Command;
use std::path::Path;

const POLL_INTERVAL_SECS: u64 = 5;

pub struct CutoutOutput {
    pub blend_path: String,
}

fn resolve_blender_path() -> Result<String, String> {
    // Try environment variable first
    if let Ok(path) = std::env::var("BLENDER_PATH") {
        return Ok(path);
    }

    // Try common paths
    let candidates = [
        "/Applications/Blender.app/Contents/MacOS/Blender",  // macOS app
        "/usr/local/bin/blender",                             // Homebrew
        "blender",                                            // PATH
    ];

    for candidate in candidates {
        if Command::new(candidate)
            .arg("--version")
            .output()
            .map(|o| o.status.success())
            .unwrap_or(false)
        {
            return Ok(candidate.to_string());
        }
    }

    Err("Blender not found. Set BLENDER_PATH or install Blender.".into())
}

fn run_blender_cutout(
    image_path: &str,
    output_blend_path: &str,
    repo_root: &Path,
) -> Result<CutoutOutput, String> {
    let blender_path = resolve_blender_path()?;
    let script_path = repo_root.join("scripts/blender_standee_headless.py");

    if !script_path.exists() {
        return Err(format!("Script not found: {:?}", script_path));
    }

    // Ensure output directory exists
    if let Some(parent) = Path::new(output_blend_path).parent() {
        std::fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create output dir: {}", e))?;
    }

    let output = Command::new(&blender_path)
        .args([
            "--background",
            "--factory-startup",
            "--python", script_path.to_str().unwrap(),
            "--",
            "--image", image_path,
            "--output", output_blend_path,
        ])
        .current_dir(repo_root)
        .output()
        .map_err(|e| format!("Failed to spawn Blender: {}", e))?;

    let stdout = String::from_utf8_lossy(&output.stdout);
    let stderr = String::from_utf8_lossy(&output.stderr);

    if !output.status.success() {
        return Err(format!(
            "Blender failed (exit {})\nstdout: {}\nstderr: {}",
            output.status.code().unwrap_or(-1),
            stdout,
            stderr
        ));
    }

    // Verify output file was created
    if !Path::new(output_blend_path).exists() {
        return Err(format!(
            "Blender completed but output not found: {}\nstdout: {}",
            output_blend_path,
            stdout
        ));
    }

    // Check for success marker in output
    if stdout.contains("STANDEE CREATION COMPLETE") || stdout.contains("SUCCESS:") {
        Ok(CutoutOutput {
            blend_path: output_blend_path.to_string(),
        })
    } else {
        Err(format!("Blender completed but success marker not found\nstdout: {}", stdout))
    }
}
```

---

## Open Questions

### 1. Template Mesh Source

Where does the base `factory_node_02` rectangular mesh come from?

| Option | Pros | Cons |
|--------|------|------|
| Include `.blend` template in `assets/templates/` | Exact geometry, materials pre-configured | Another file to maintain |
| Script creates mesh procedurally | Self-contained, no dependencies | More complex script, harder to match exact look |
| Load from existing factory node | Reuses production asset | Requires specific file structure |

### 2. Blender Path Discovery

| Option | Pros | Cons |
|--------|------|------|
| `BLENDER_PATH` env var only | Explicit, user-controlled | Requires configuration |
| Try multiple paths with fallback | Works out of box on most systems | May find wrong Blender version |
| Hardcode macOS path | Simple | Platform-specific |

**Recommendation:** Try `BLENDER_PATH` env → common paths → fail with helpful error.

### 3. Error Handling

| Scenario | Detection | Recovery |
|----------|-----------|----------|
| Blender not installed | `--version` check fails | Show UI warning, disable feature |
| Script import error | stderr contains "ImportError" | Log full error, mark job failed |
| Cutout fails (bad silhouette) | stdout lacks success marker | Retry with different params? |
| Timeout (hung process) | Process doesn't complete in N seconds | Kill process, mark failed |
| Output file not created | File doesn't exist after success exit | Mark failed, log stdout |

### 4. Timeout Configuration

Blender operations can take varying time depending on:
- Image complexity (more edge pixels = longer silhouette extraction)
- Mesh density
- Boolean solver performance

**Recommendation:** Start with 60-second timeout, make configurable via env var.

---

## File Structure

```
cipherphall/
├── scripts/
│   ├── blender_standee_cutter.py      # Existing (interactive)
│   ├── blender_standee_simple.py      # Existing (interactive)
│   ├── blender_standee_honeycomb_cutout.py  # Existing (interactive)
│   └── blender_standee_headless.py    # NEW: CLI wrapper
├── assets/
│   ├── templates/
│   │   └── factory_node_02.blend      # NEW: Base mesh template
│   └── standees/
│       └── {character_id}/
│           ├── albedo.png             # Input (from image gen)
│           └── cutout_{job_id}.blend  # Output
├── src-tauri/src/
│   ├── standee_cutout_queue.rs        # NEW: Background processor
│   └── db/
│       └── standee_cutout.rs          # NEW: Job persistence
└── docs/
    └── blender-standee-cutout-integration.md  # This file
```

---

## Related Files

- `src-tauri/src/mesh_queue.rs` - Pattern for background queue processor
- `src-tauri/src/agent/runner.rs` - Pattern for process spawning with output streaming
- `render-factory/scripts/worker.py` - Pattern for Blender CLI invocation
- `docs/blender-cli-availability.md` - Blender installation verification
- `plans/blender-standee-cutout-integration-plan.md` - Implementation plan
- `plans/unified-asset-pipeline-plan.md` - UI integration plan
