# Material Edge Examples (Standee Cutouts)

This doc captures the **PBR edge material** workflow for standee cutouts and
records the example scenes created in Blender.

**Baseline:** The current Asset Image Gen pipeline outputs the **Bronze** cosmetic tier for standee edges, which corresponds to the PBR grain/cardboard look documented here.

## Example .blend files

- `docs/material-edge-examples.blend`
- `docs/material-edge-examples-v2.blend` (latest: balsa‑toned oak PBR)

Backups are stored in `blender_backups/` (see below).

## What this scene contains

Two rows of standee cutouts, each using the **same chibi front/back material**
with **different edge materials**:

Row 1 (procedural):
- Marble
- Chrome
- Wood (Oak)
- Wood (Walnut)
- Stone
- Cardboard
- Copper

Row 2 (PBR textures):
- Marble (Onyx)
- Chrome (Metal)
- Wood Oak (PBR)
- Wood Walnut (PBR)
- Stone (Rock)
- Cardboard (PBR)
- Copper (Metal)

Each object is labeled in‑scene for quick comparison.

## PBR texture sources (local copies)

Stored under:
`assets/standees/neon-medic/material_tests/pbr/`

Example packs used (1K JPG):
- `Onyx014_1K-JPG` (marble)
- `Metal011_1K-JPG` (chrome)
- `WoodFloor064_1K-JPG` (oak)
- `WoodFloor011_1K-JPG` (walnut)
- `Rock058_1K-JPG` (stone)
- `Cardboard003_1K-JPG` (cardboard)
- `Metal057A_1K-JPG` (copper)

## How to recreate the oak PBR edge (balsa‑toned)

1) Generate the chibi PNG and run the standee cutout:

- Use `cipherphall-card-image-swap` to update the image plane.
- Use `cipherphall-standee-cutout` to generate the cutout mesh.

2) Build the oak PBR material using the texture set:

- Color = sRGB
- Roughness/Normal/Metalness = Non‑Color
- Mapping scale = `(3, 3, 3)`

3) Apply balsa‑tone correction:

- Insert a Hue/Saturation node between Color and Base Color:
  - Hue: `0.45`
  - Saturation: `0.35`
  - Value: `1.25`

4) Assign materials by face normal:

- **Front/back faces** → `Standee_Front`
- **Edge faces** → `PBR_Wood_Oak`

The helper script below automates steps 2–4.

## Helper script

Use `scripts/blender_pbr_edge_materials.py` to build/apply the PBR edge material.

Example CLI:

```bash
blender -b docs/material-edge-examples-v2.blend \
  -P scripts/blender_pbr_edge_materials.py -- \
  --build --mesh Cardboard_Corrugation --edge PBR_Wood_Oak --front Standee_Front
```

This uses the same balsa‑toned oak setup as the v2 example scene.

## Backups

Make a copy of the latest example file any time you update it:

```bash
cp docs/material-edge-examples-v2.blend blender_backups/material-edge-examples-v2_YYYYMMDD_HHMMSS.blend
```
