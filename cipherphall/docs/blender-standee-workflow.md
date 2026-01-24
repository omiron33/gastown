# Blender Standee Cookie-Cutter Workflow

This guide shows how to create Card Hunter style cardboard standees in Blender, addressing these common issues:
1. **Image showing on front face** (not white)
2. **Honeycomb cardboard edges** preserved through the cut
3. **Correct thickness** (matching original)

## Prerequisites

- Blender 3.0+
- Your chibi character image (PNG with transparency)
- Basic Blender knowledge
- Default card slab asset (no corrugation): `assets/standees/_base/card_slab_default.blend`
  - Object name: `Card_Slab`

---

## Method 1: Manual Workflow (Recommended for Learning)

### Step 1: Set Up Your Base Mesh

1. **Create a plane** sized to your image aspect ratio:
   - `Shift+A` → Mesh → Plane
   - Scale to match your image (e.g., 1024x1536 image = 2:3 ratio)

2. **Add thickness** (this becomes your cardboard):
   - Select plane, go to Edit Mode (`Tab`)
   - Select all faces (`A`)
   - `E` to extrude, then `0.0502` (default slab thickness used by the pipeline)
   - **IMPORTANT**: Note this thickness value - we'll preserve it!

### Step 2: Create Materials

**Front Face Material (with your image):**

1. Select the mesh
2. Go to Material Properties (sphere icon)
3. Click `+ New` to create a material named "Standee_Front"
4. Enable "Use Nodes"
5. In Shader Editor:
   - Add → Texture → Image Texture
   - Load your chibi PNG
   - Connect Color → Base Color
   - Connect Alpha → Alpha
6. In Material settings:
   - Blend Mode: Alpha Clip
   - Shadow Mode: Alpha Clip

**Edge Material (honeycomb cardboard):**

1. Click `+` to add another material slot
2. Click `+ New` to create "Standee_Edge"
3. In Shader Editor, create this node setup:

```
[Texture Coordinate] → [Mapping] → [Voronoi Texture] → [Color Ramp] → [Principled BSDF] → [Output]
       Object             Scale:1,1,3    Scale:80           Light brown     Roughness:0.85
                                         F1 mode            to dark brown
                                              ↓
                                         [Bump] ────────────────────────→ Normal input
                                         Strength:0.5
```

Quick settings:
- Voronoi Scale: 80 (adjust for honeycomb density)
- Color Ramp: Position 0 = (0.76, 0.58, 0.38) light kraft, Position 1 = (0.35, 0.25, 0.15) dark

### Step 3: Assign Materials to Faces

1. Go to Edit Mode (`Tab`)
2. **Select front face** (face pointing +Z or toward camera):
   - Press `3` for face select mode
   - Click front face
3. In Material Properties, select "Standee_Front" slot, click **Assign**
4. **Select back face**:
   - `Shift+Click` back face
   - Assign to "Standee_Front" (or create separate back material)
5. **Select edge faces** (all 4 sides):
   - `Shift+Click` each edge face
   - Select "Standee_Edge" slot, click **Assign**

### Step 4: Create the Cookie Cutter Shape

**Option A: Image as Planes Add-on (Easiest)**

1. Enable add-on: Edit → Preferences → Add-ons → search "Import Images as Planes" → Enable
2. File → Import → Images as Planes → Select your chibi PNG
3. In import settings:
   - Check "Alpha Clip" for transparency
4. Position the imported plane to overlap your standee
5. This plane becomes your boolean cutter

**Option B: Manual Silhouette Tracing**

1. Add a plane in Edit Mode
2. In background, add your image as reference (Add → Image → Reference)
3. Use the Knife tool (`K`) to trace the silhouette
4. Delete vertices outside the silhouette

### Step 5: Boolean Cut

1. Select your **standee mesh** (the one with thickness and materials)
2. Add Boolean modifier:
   - Modifiers tab → Add Modifier → Boolean
   - Operation: **Intersect**
   - Object: Select your silhouette cutter
   - Solver: **Exact** (important for clean edges)
3. Click **Apply**
4. Delete the silhouette cutter object

### Step 6: Fix Materials After Boolean

The boolean often messes up material assignments. Fix them:

1. Go to Edit Mode
2. Select all faces: `A`
3. Mesh → Normals → Recalculate Outside (or `Shift+N`)
4. Reassign materials:
   - **Front faces** (normal pointing out): Select, assign "Standee_Front"
   - **Back faces**: Select, assign "Standee_Front"
   - **Edge faces** (new geometry from cut): Select, assign "Standee_Edge"

**Quick selection tip**:
- Select one front face, then `Shift+G` → Normal to select all faces pointing same direction

### Step 7: Verify Thickness

1. In Object Mode, check dimensions (`N` to open sidebar)
2. The thin axis should match your original value (e.g., 0.0502)
3. If different, scale only that axis to correct:
   - `S` → `Z` (or whichever axis) → type the correction factor

---

## Method 2: Using the Python Scripts

### Quick Script (blender_standee_simple.py)

1. Open Blender
2. Load/create your rectangular standee mesh with image material
3. Select the mesh
4. Open Text Editor in Blender
5. Open script: `scripts/blender_standee_simple.py`
6. **Edit line 28**: Set `IMAGE_PATH` to your chibi image
7. Run: Alt+P or click "Run Script"

### Full Script (blender_standee_cutter.py)

This script:
- Auto-detects the image from materials
- Extracts silhouette from alpha
- Performs boolean cut
- Assigns materials by face normal

1. Select your standee mesh
2. Run the script
3. Use the operator: `bpy.ops.mesh.create_standee()`

### Honeycomb Test Script (blender_standee_honeycomb_cutout.py)

This test script preserves the stacked corrugation by cutting each loose layer
independently, then joining the layers for inspection.

1. Ensure `Cardboard_Corrugation` and `Chibi_Image_Plane` are present
2. Run: `scripts/blender_standee_honeycomb_cutout.py`
3. Inspect the output object: `Cardboard_Corrugation_Stage2_Honeycomb`

---

## Factory Pipeline Snapshot (Current Next Step)

This repo includes a **saved end-state example asset** that represents the current target output for the factory pipeline (cutout + correct UVs + cardboard edges):

- `factory_node_02_cutout_complete.blend`

Use this file as the reference snapshot for “next step” expectations when validating future pipeline changes.

### Steps Used to Produce the Snapshot (Current Pipeline Step)

This is the exact workflow used to reach the saved snapshot above:

1. **Open the default scene**:
   - `factory_node_01_image_applied.blend`
   - Scene: `Creation_Room`
2. **Ensure visibility + shading**:
   - Set viewport shading to **Material Preview**.
   - Confirm `Chibi_Image_Plane` shows the chibi PNG.
3. **Run the cutout script**:
   - Script: `scripts/blender_standee_cutter.py`
   - Target mesh: `Cardboard_Corrugation`
   - Alpha source: `assets/standees/chibilira/chibilira.png` (auto-detected from the image plane material)
   - Uses UV transfer from `Chibi_Image_Plane` so the image fills the cutout.
   - **Do not disable UV transfer**: turning it off causes the image pane to drift/mismatch the cutout.
4. **Inspect the result** (optional):
   - Hide `Chibi_Image_Plane`, `Card_Back_Pane`, `Card_Front_Pane_B`, `Card_Back_Pane_B`
   - Verify the silhouette + 2mm white bleed + edges.
5. **Save the end state**:
   - `factory_node_02_cutout_complete.blend`

---

## Corrugate Interior Snapshot (Angled, Alternating Layers)

Saved checkpoint for the angled corrugate interior test stack (alternating peaks/valleys).
Use this if the test stack gets edited incorrectly and you need to restore the known-good state:

- `angled_corrugate_interior.blend`

---

## Saved Snapshots / Packages (Cardboard Standee Pipeline)

These are the canonical Blender snapshots we keep for the standee + corrugate workflow.
Use them as restore points when a step goes sideways.

| File | Phase | Purpose |
| --- | --- | --- |
| `cardboard_creation_room_v01.blend` | Base | Cardboard creation room scene (starting point). |
| `cardboard_v01.blend` | Phase 0 | Early cardboard material + room setup experiments. |
| `cardboard_v02.blend` | Phase 0 | Iteration on cardboard material + lighting. |
| `factory_node_01_image_applied.blend` | Phase 1 | Chibi image applied to the standee base (pre-cut). |
| `factory_node_02_cutout_complete.blend` | Phase 2 | Boolean cutout finished with edge material restored. |
| `factory_node_test_screen.blend` | Phase 3 | Post-cutout test screen / validation scene. |

---

## PBR Edge Material Examples

Material comparison scenes (procedural + PBR) live in:

- `docs/material-edge-examples.blend`
- `docs/material-edge-examples-v2.blend`

See `docs/material-edge-examples.md` for the exact PBR texture packs,
material wiring, and the balsa‑toned oak setup used for the latest scene.
| `angled_corrugate_interior.blend` | Phase 3 | Angled corrugate interior stack test (alternating peaks/valleys). |
| `blender_backups/cardboard_creation_room_corrugate_import_20260118_213602.blend` | Backup | Safety copy after importing the corrugate + chibi cutout into the creation room. |

Notes:
- `.blend1` files are Blender auto-backups; treat them as last-resort recovery, not primary checkpoints.
- New manual backups should go in `blender_backups/` with a timestamp in the filename.

## Troubleshooting

### Image Shows White on Front

**Cause**: UV mapping lost during boolean, or material not assigned.

**Fix**:
1. Check material is in slot 0 and assigned to front faces
2. Verify UV mapping:
   - Edit Mode → Select front face
   - Open UV Editor
   - Face should be mapped to image
3. If UVs missing, unwrap: `U` → Project from View

### Honeycomb Not Showing on Edges

**Cause**: New geometry from boolean doesn't have material assigned.

**Fix**:
1. Edit Mode → Select edge faces (faces perpendicular to front)
2. Assign "Standee_Edge" material
3. Check material uses Object coordinates (not UV) for Voronoi texture

### Thickness Changed (4x Thicker)

**Cause**: Boolean cutter was extruded incorrectly, or scale applied wrong.

**Fix**:
1. Check object scale: `Ctrl+A` → Scale (apply scale)
2. In Edit Mode, measure thickness:
   - Select two vertices across thickness
   - `N` panel shows distance in Item tab
3. If wrong, scale: `S` → `[axis]` → `[target/current]`

### Inverted/Upside Down

**Cause**: Image plane created with wrong orientation.

**Fix**:
- Object Mode: `R` → `X` → `180` (rotate 180° on X axis)
- Or: Edit Mode → `A` → `S` → `Z` → `-1` (flip on Z)

---

## Best Practices

1. **Work non-destructively**: Keep original mesh, duplicate before boolean
2. **Check normals**: Blue = outside, red = inside (enable face orientation overlay)
3. **Use Exact solver**: "Fast" solver creates messy geometry
4. **Simplify silhouette**: Too detailed = slow boolean, ugly edges
5. **Apply transforms**: Before boolean, do `Ctrl+A` → All Transforms

---

## Export Settings

For use in Three.js/R3F:

1. File → Export → glTF 2.0 (.glb)
2. Settings:
   - Format: glTF Binary (.glb)
   - Include: Selected Objects only
   - Transform: +Y Up
   - Mesh: Apply Modifiers ✓
   - Material: Export Materials ✓
   - Images: Include (embeds in GLB)

## Headless Export Pipeline (Standee GLB)

Use the headless standee pipeline to generate a cutout + GLB in one step:

```
blender -b --factory-startup --python scripts/blender_standee_headless.py -- \
  --image /ABS/PATH/TO/albedo.png \
  --character tech-shaman
```

Outputs:
- `.blend`: `assets/standees/<character>/slab_cutout_oak_<image-stem>.blend`
- `.glb` (per-image): `assets/exported/glb/standees/<character>/<image-stem>.glb`
- `.glb` (default): `assets/exported/glb/standees/standee_<character>.glb`

Mesh tracking:
- `assets/standees/<character>/mesh_index.json` keeps per-image mesh records
  and marks which mesh is the **default** (copied to the canonical path).
  Use **Set Default Mesh** in Asset Image Gen to promote a per-image mesh.

---

## Token Base (Hex Grid)

Standees are mounted on a **hexagonal token** sized to the combat grid.
See `docs/standee-token-spec.md` for the exact dimensions and orientation.
`scripts/blender_standee_full.py` now auto-creates the hex token (if missing)
and snaps the standee using the same logic as `scripts/standee_snap_to_token.py`.
For a single-call pipeline (token sticker + standee + external snap), use:
```
import runpy
from pathlib import Path

ns = runpy.run_path("scripts/blender_standee_full.py", run_name="__standee_full__")
ns["run_full_standee_pipeline"](
  Path("assets/standees/<character>/albedo.png"),
  token_sticker_path=Path("assets/standees/<character>/sticker_albedo.png"),
  snap_with_external_script=True,
)
```

---

## Reference Images

The honeycomb cardboard edge should look like compressed corrugated cardboard, similar to:
- Card Hunter standee edges
- Physical board game standees

Density guideline: ~50-100 "cells" across the height of the standee.
