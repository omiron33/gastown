# Image-to-3D Pipeline Workflows

## 1) Apple Object Capture (recommended on Apple Silicon)
**Input:** folder of multi-view images (front/side/back/top + angles)

**Pipeline (queued job):**
1. Object Capture photogrammetry
2. Export mesh + texture
3. Blender normalization
4. GLB export

**Expected outputs:**
- `assets/generated/meshes/<run-id>/object_capture/raw.obj`
- `assets/generated/glb/<asset-id>.glb`

## 2) Open-source photogrammetry stack
**Input:** folder of multi-view images

**Pipeline (queued job):**
1. COLMAP (structure from motion)
2. OpenMVS (dense mesh + texture)
3. Blender normalization
4. GLB export

**Expected outputs:**
- `assets/generated/meshes/<run-id>/photogrammetry/raw.obj`
- `assets/generated/glb/<asset-id>.glb`

## 3) Tripo / Meshy stubs
Used as placeholders for API wiring.

**Output:**
- Stub OBJ written to `assets/generated/meshes/<run-id>/<backend>/raw.obj`

## Notes
- Jobs are queued to `assets/generated/jobs/<run-id>-<backend>.json`.
- The admin UI writes the job file; a runner can process jobs asynchronously.
