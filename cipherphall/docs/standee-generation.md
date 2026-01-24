# Standee Generation System

> Codex-driven AI image factory for Cipherphall Card Hunter migration

## Overview

This system generates consistent chibi-style cyberpunk standee PNGs using a two-stage orchestration pipeline:

1. **Stage A (Prompt Orchestration)**: GPT-5.2 thinking model generates optimized image-ready prompts
2. **Stage B (Image Generation)**: Codex image tool (or direct API fallback) creates the PNG

## Quick Start

```bash
# Generate all characters in batch.json
./scripts/gen-standees.sh

# Dry run - show prompts without generating images
./scripts/gen-standees.sh --dry-run

# Generate specific character
./scripts/gen-standees.sh --character neon-medic

# Verbose logging
./scripts/gen-standees.sh --verbose
```

## Prerequisites

- Node.js 18+ with `npx` available
- Codex CLI installed and authenticated (`codex auth login`)
- OR `OPENAI_API_KEY` environment variable for direct API fallback

## File Structure

```
prompts/standees/
├── batch.json          # Character definitions

assets/standees/
└── <character-slug>/
    ├── albedo.png      # Generated standee image (latest)
    ├── mesh_index.json # Per-image mesh tracking + default
    ├── meta.json       # Generation metadata
    └── prompt.txt      # Final optimized prompt

assets/exported/glb/standees/
├── standee_<id>.glb    # Canonical default mesh
└── <id>/<image-stem>.glb # Per-image mesh exports

docs/
└── standee-generation.md  # This file
```

## Batch JSON Format

```json
{
  "version": "1.0",
  "description": "Batch description",
  "defaults": {
    "size": "1024x1536",
    "background": "transparent",
    "style": "chibi-cyberpunk"
  },
  "characters": [
    {
      "id": "unique-slug",
      "name": "Display Name",
      "archetype": "character role/class",
      "description": "Brief character description",
      "accentColors": ["primary", "secondary"],
      "props": ["prop 1", "prop 2"],
      "clothing": "clothing description",
      "hair": "hair description",
      "pose": "pose description",
      "expression": "expression description",
      "assetType": "character"
    }
  ]
}
```

For building standees, set `assetType` to `"building"` and use a square output size:

- `assetType`: `"building"`
- `size`: `2048x2048`

## CLI Options

| Option | Description |
|--------|-------------|
| `--input <path>` | Input batch JSON (default: `prompts/standees/batch.json`) |
| `--output <path>` | Output directory (default: `assets/standees`) |
| `--character <id>` | Generate only specific character by ID |
| `--dry-run` | Show prompts without generating images |
| `--use-direct-api` | Force direct OpenAI API instead of Codex |
| `--verbose` | Enable verbose logging |

## Style Constraints

All generated images follow these mandatory constraints:

### Proportions
- **Chibi style**: Oversized head ~40-45% of total body height
- **Full body**: Head to feet, vertically centered
- **Portrait orientation**: 1024×1536 (2:3 ratio)

### Technical Requirements
- **Transparent background**: Perfect alpha channel
- **Crisp edges**: No glow bleed outside character silhouette
- **Game-ready**: Suitable for 2D sprite rendering in R3F

### Aesthetic
- **Cyberpunk**: Neon accents, tech details, urban grit
- **Cardboard standee feel**: Flat front-facing art, like Card Hunter
- **Consistent style**: All characters share unified art direction

## Building Standee Prompt Template

Use this base prompt (filled with the building name/type) for building standees:

```
Create a "Card Hunter"-style tabletop standee BUILDING sticker in a chibi cyberpunk universe.

SUBJECT: [BUILDING TYPE + NAME] (ex: "Tech Clinic").
PERSPECTIVE: shallow 3/4 diorama view with **camera level** (no top-down tilt), NOT strict isometric. Depth is implied with lighting and minor side faces, not heavy perspective taper. The base must be a clean, flat, solid platform (plinth) with a crisp bottom edge; everything above the base can have irregular/hand-built shapes and asymmetry. The bottom edge must be straight and perfectly level (horizontal to the frame), suitable as the standee's resting edge.

STYLE: chibi game asset sticker, clean bold outline, subtle soft shading, high-contrast readability at small size, crisp edges, glossy highlights on metal and glass, neon glow accents. Visual language should match chibi cyberpunk NPC stickers: oversized readable shapes, simplified but premium detail, "toy diorama" feel, studio-lit, no harsh shadows.

MATERIALS: dark gunmetal + graphite panels, brushed metal trims, tempered glass, rubber seals, exposed cables, vents, bolts, small greebles. Add a few tech props appropriate to the building type (e.g., holographic sign, service terminal, canisters, antenna, utility conduit).

COLOR PALETTE: neutral dark body + neon cyan/teal primary glow + neon magenta secondary accents, occasional small warning yellow/green indicators. Keep the glow localized (thin emissive strips, screen UI, small LEDs) so it reads cleanly.

SIGNAGE: include a readable, simple sign with the building name "[NAME]" in a compact sci-fi font; optional small icon badge (gear/shield/chip). No extra text.

COMPOSITION: centered, sticker cutout with a thick white border (die-cut), slight shadow inside the sticker edge only (not a scene shadow). Keep the center clear of clutter; major silhouette should be instantly identifiable.
BASELINE: enforce a long, straight, horizontal bottom edge; no angled or curved base line. The lowest silhouette must be a straight line across the base.
PLINTH MASK RULE: the **bottom 50% of the image is a full-width solid rectangle** (flat plinth). Only the **top 50%** can have irregular roof silhouette/cutout detail.

BACKGROUND: transparent preferred; otherwise flat dark neutral (no environment). No watermark, no labels.

OUTPUT: 2048×2048 PNG, high detail, production-ready game asset.
NEGATIVE: no characters, no vehicles, no full city scene, no photorealism, no messy perspective distortion, no heavy motion blur.
```

Example asset path (drop the Tech Clinic example here):
- `assets/standees/tech-clinic/tech_clinic_base.png`

## Two-Stage Pipeline

### Stage A: Prompt Orchestration

The GPT-5.2 thinking model receives the character spec and generates an optimized prompt:

```
INPUT: Character spec (archetype, colors, props, etc.)
PROCESS: GPT-5.2 with reasoning analyzes and crafts prompt
OUTPUT: Image-ready prompt with style constraints baked in
```

### Stage B: Image Generation

The optimized prompt is sent to the image generation endpoint:

```
INPUT: Optimized prompt from Stage A
PROCESS: Codex image tool or direct API call
OUTPUT: PNG with transparency
```

### Stage C (Default Next Step): Blender Cutout Snapshot

After the PNG is generated, the default next step in the pipeline is to run
the Blender cutout workflow to produce the cardboard standee mesh.

App mesh generation uses the headless standee pipeline:
- `scripts/run-standee-headless.sh` → `scripts/blender_standee_headless.py`
- `run_full_standee_pipeline(...)` applies the cardboard edge material, creates the hex token,
  and applies a token sticker when a matching `sticker_meta_*.json` exists for the source image.

### Token Base (Hex Grid Alignment)

Standees must sit on a **hexagonal token** that fits exactly inside one combat
hex cell. Token dimensions are tied to the combat grid constants in
`src/app/combat/grid/hexGrid.ts`.

Reference spec:
- `docs/standee-token-spec.md`

Placement:
- `scripts/blender_standee_full.py` now auto-creates the hex token (if missing)
  and snaps the standee using the same logic as `scripts/standee_snap_to_token.py`.
- `run_full_standee_pipeline(...)` in `scripts/blender_standee_full.py` wraps the
  full workflow (token sticker + standee cutout + external snap) in one call.

Example (Blender Text Editor):
```
import runpy
from pathlib import Path

ns = runpy.run_path("scripts/blender_standee_full.py", run_name="__standee_full__")
ns["run_full_standee_pipeline"](
  Path("assets/standees/drone-rigger/albedo_20260121_045159.png"),
  token_sticker_path=Path("assets/standees/drone-rigger/sticker_albedo_20260121_045159.png"),
  snap_with_external_script=True,
)
```

Reference snapshot:
- `factory_node_02_cutout_complete.blend`

Gastown formula:
- `cipherphall-standee-cutout`

See `docs/blender-standee-workflow.md` for the exact steps used to reach the
snapshot and the expected visual result.

### Stage D (Headless GLB Export for Three.js)

For game runtime usage, export the standee to GLB with embedded textures:

```
blender -b --factory-startup --python scripts/blender_standee_headless.py -- \
  --image /ABS/PATH/TO/albedo.png \
  --character <id>
```

Outputs:
- `.blend`: `assets/standees/<id>/slab_cutout_oak_<image-stem>.blend`
- `.glb` (per-image): `assets/exported/glb/standees/<id>/<image-stem>.glb`
- `.glb` (default): `assets/exported/glb/standees/standee_<id>.glb`

Mesh tracking:
- `assets/standees/<id>/mesh_index.json` keeps per-image mesh records
  and marks which mesh is the **default** (copied to the canonical path).
  Use **Set Default Mesh** in Asset Image Gen to promote a per-image mesh.

## Retry Logic

If generation fails validation (e.g., background not transparent):
1. Prompt is re-orchestrated with additional emphasis on failed constraint
2. Image generation is retried with stricter instructions
3. After 3 attempts, generation is skipped with error logged

## Output Metadata

Each generated standee includes `meta.json`:

```json
{
  "characterId": "neon-medic",
  "characterName": "Neon Medic",
  "generatedAt": "2026-01-17T12:00:00.000Z",
  "promptVersion": "1.0",
  "model": "gpt-image-1.5",
  "orchestrationModel": "gpt-5.2",
  "size": "1024x1536",
  "attempts": 1,
  "success": true
}
```

## Adding New Characters

1. Edit `prompts/standees/batch.json`
2. Add new character object to `characters` array
3. Run `./scripts/gen-standees.sh --character <new-id>`

## Troubleshooting

### "Codex CLI not found"
Install Codex CLI: `npm install -g @anthropic-ai/codex`

### "OPENAI_API_KEY not set"
Set environment variable or use Codex CLI (preferred):
```bash
export OPENAI_API_KEY=sk-...
```

### "Background not transparent"
The retry logic should handle this automatically. If persistent:
- Check if model supports transparency
- Verify prompt includes transparency instructions

### "Style inconsistent"
GPT-5.2 orchestration should enforce consistency. If issues persist:
- Review the style schema in `gen-standees.ts`
- Consider adding reference images to prompts

## Integration with Cipherphall

Generated standees are used by:
- `src/app/combat/components/StandeeRenderer.tsx` - Combat standee rendering
- `src/app/world/StandeeEntity.tsx` - Hub world entities
- Asset manifest at `assets/manifests/standees.json` (auto-generated)

## Related Documentation

- [Card Hunter Migration Spec](./cardhunter-spec/cipherfall_mvp_cardhunter_migration.md)
- [Phase 6: AI Standee Factory](../plans/cardhunter/phase-6-factory.md)
