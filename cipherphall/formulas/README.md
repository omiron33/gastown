# Cipherphall Formula Pack

This folder contains official Beads/Gas Town formulas tailored to the
Cipherphall workflow.

## Included formulas

- `cipherphall-release` - release process for Cargo + Tauri + UI
- `cipherphall-plan` - create and register a new plan file
- `cipherphall-masterplan` - execute the repo master plan with plan hygiene
- `cipherphall-card-image-swap` - swap chibi card image on the mesh via Blender MCP
- `cipherphall-standee-cutout` - cut the cardboard standee mesh from the chibi image (pipeline next step)
- `cipherphall-swarm` - decompose a prompt into parallel swarm beads and sling them to the rig

## Install to a town

Run the installer to copy these formulas into the active town root:

```bash
./scripts/install-formulas.sh
```

By default the installer uses:
- `CIPHERPHALL_GASTOWN_TOWN_ROOT`, else
- `GT_TOWN_ROOT`, else
- `~/Code/gt`

## Usage

```bash
bd mol wisp create cipherphall-release --var version=0.1.0
bd mol wisp create cipherphall-plan --var plan_slug=vibe-terminal-ui --var plan_title="Vibe Terminal UI"
bd mol wisp create cipherphall-masterplan
bd mol wisp create cipherphall-card-image-swap --var image_path="/ABS/PATH/TO/IMAGE.png" --var blend_path="/ABS/PATH/TO/factory_node_01_image_applied.blend"
bd mol wisp create cipherphall-standee-cutout --var blend_path="/ABS/PATH/TO/factory_node_01_image_applied.blend" --var output_path="/ABS/PATH/TO/factory_node_02_cutout_complete.blend"
gt formula run cipherphall-swarm --prompt="Fix X, Y, Z in parallel" --rig=cipherphall --max_tasks=5
```
