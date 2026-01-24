# Cipherphall Render Factory

Offload heavy Blender compute (Cycles renders, texture baking, FBX→GLB conversion) from your Mac to a Windows PC with NVIDIA GPU over Tailscale.

## Architecture

```
┌─────────────────────────┐         ┌─────────────────────────┐
│    Mac (M4 Mac mini)    │         │   Windows PC (NVIDIA)   │
│                         │         │                         │
│  render-factory/        │  SSH    │  C:\cipherphall\        │
│  ├── scripts/           │ ────────▶ ├── jobs/               │
│  │   └── submit.sh      │ Tailscale │   ├── pending/        │
│  ├── jobs/              │         │   ├── running/          │
│  └── projects/          │         │   ├── done/             │
│      └── my-scene/      │  rsync  │   └── failed/           │
│          ├── scene.blend│ ◀────── │ ├── logs/               │
│          └── output/    │         │ ├── scripts/            │
│                         │         │ │   └── worker.py       │
└─────────────────────────┘         │ └── projects/           │
                                    │     └── my-scene/       │
                                    └─────────────────────────┘
```

## Quick Start

### 1. Set Up Your PC (One-Time)

Follow [docs/PC_SETUP.md](docs/PC_SETUP.md) to install:
- Tailscale (connect to your tailnet)
- OpenSSH Server
- Blender 4.x with NVIDIA GPU configured
- Worker script

### 2. Configure Mac Connection

```bash
cd ~/Code/cipherphall/render-factory

# Copy and edit config
cp config.env.example config.env
# Update RENDER_PC_HOST and RENDER_PC_USER

# Source config
source config.env

# Test connection
./scripts/submit.sh test
```

### 3. Submit Jobs

```bash
# Render a frame
./scripts/submit.sh render scenes/hero.blend 1

# Export GLB
./scripts/submit.sh export scenes/prop.blend //output/prop.glb

# Convert FBX to GLB
./scripts/submit.sh fbx2glb assets/model.fbx

# Bake AO texture
./scripts/submit.sh bake scenes/level.blend AO 2048

# Check status
./scripts/submit.sh status

# View logs
./scripts/submit.sh logs job_20260117_123456 -f
```

## Job Types

### Render (Cycles)
```json
{
  "type": "render",
  "blend": "scenes/hero.blend",
  "engine": "CYCLES",
  "frame_start": 1,
  "frame_end": 240,
  "output": "//output/renders/hero/frame_####"
}
```

### Export GLB
```json
{
  "type": "export_glb",
  "blend": "scenes/prop.blend",
  "output": "//output/exports/prop.glb"
}
```

### Bake Textures
```json
{
  "type": "bake",
  "blend": "scenes/level.blend",
  "bake_type": "AO",
  "resolution": 2048,
  "output": "//output/bakes"
}
```

### FBX to GLB Conversion
```json
{
  "type": "fbx_to_glb",
  "fbx": "imports/model.fbx",
  "output": "exports/model.glb"
}
```

### Custom Script
```json
{
  "type": "script",
  "blend": "scenes/scene.blend",
  "script": "scripts/custom_task.py",
  "args": ["--preset", "high"]
}
```

## File Sync

### Push project to PC
```bash
./scripts/submit.sh sync my-project
```

### Pull outputs back
```bash
./scripts/submit.sh pull my-project
```

## Folder Structure

```
render-factory/
├── README.md
├── config.env              # Your PC connection settings
├── config.env.example
├── docs/
│   └── PC_SETUP.md         # Windows setup guide
├── jobs/                   # Local job queue mirror
│   ├── pending/
│   ├── running/
│   ├── done/
│   └── failed/
├── logs/                   # Local log copies
├── projects/               # Your Blender projects
│   └── example/
│       ├── scene.blend
│       ├── assets/
│       └── output/
│           ├── renders/
│           ├── bakes/
│           └── exports/
└── scripts/
    ├── submit.sh           # Mac CLI for job submission
    ├── worker.py           # PC worker (copy to Windows)
    ├── export_glb.py       # Blender export script
    └── bake_textures.py    # Blender baking script
```

## Integration with Cipherphall Asset Pipeline

This integrates with the existing asset pipeline:

1. **FBX → GLB conversion**: Process Quaternius/Mixamo assets
2. **Texture baking**: Generate AO/Normal maps for optimized assets
3. **Batch rendering**: Generate asset previews and scene renders

Example workflow:
```bash
# Convert downloaded Quaternius FBX pack
for fbx in /tmp/quaternius-cyberpunk/*.fbx; do
  ./scripts/submit.sh fbx2glb "imports/$(basename $fbx)"
done

# Bake AO for all props
./scripts/submit.sh bake scenes/props_combined.blend AO 1024
```

## Troubleshooting

### Connection Issues
```bash
# Test SSH
ssh $RENDER_PC_USER@$RENDER_PC_HOST "echo ok"

# Test Blender on PC
ssh $RENDER_PC_USER@$RENDER_PC_HOST "blender --version"
```

### Missing Dependencies
PC needs Python 3.x for worker script. Windows usually has this, or install from Microsoft Store.

### GPU Not Used
1. Open Blender GUI on PC
2. Edit → Preferences → System → Cycles Render Devices
3. Enable CUDA/OptiX and select your GPU
4. Save Preferences

### Jobs Stuck
```bash
# Check PC worker status
ssh $RENDER_PC_USER@$RENDER_PC_HOST "tasklist | findstr python"

# Restart worker
ssh $RENDER_PC_USER@$RENDER_PC_HOST "cd C:\cipherphall && python scripts\worker.py"
```
