# Gaming Rig → Dedicated Gen Server - PRD

**Status:** backlog
**Priority:** low (when time permits)
**Complexity:** medium

## Summary

Convert underutilized gaming rig (3080ti) into a headless Linux generation server dedicated to AI workloads: image generation, Blender mesh creation, LLM inference, and other GPU-intensive tasks. Zero system overhead, pure generation power.

## Current State

- Gaming rig with 3080ti (12GB VRAM)
- Rarely used for gaming
- Sitting idle most of the time
- Network connected

## Target State

Headless Linux server optimized for:
1. **Image Generation** - ComfyUI/Stable Diffusion endpoint
2. **Blender Rendering** - Headless Blender for mesh generation/rendering
3. **LLM Inference** - Ollama or vLLM for local models
4. **Any GPU workload** - Flexible endpoint for future AI tools

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Network (Tailscale)                       │
└──────────┬────────────────────────────────────┬─────────────┘
           │                                    │
           ▼                                    ▼
┌─────────────────────┐              ┌─────────────────────────┐
│   MacBook (Dev)     │              │   Gaming Rig (Gen)      │
│                     │              │                         │
│  - Claude Code      │   HTTP/WS    │  - ComfyUI :8188        │
│  - Perbot UI        │ ◄──────────► │  - Ollama :11434        │
│  - Gastown          │              │  - Blender MCP :9876    │
│  - Orchestration    │              │  - Queue Service :8000  │
│                     │              │                         │
│  (No GPU work)      │              │  (All GPU work)         │
└─────────────────────┘              └─────────────────────────┘
```

## Hardware

- **GPU:** NVIDIA RTX 3080ti (12GB VRAM)
- **Target OS:** Headless Ubuntu Server or Arch Linux
- **Boot:** Dual boot (keep Windows for rare gaming)

## Services to Run

### 1. ComfyUI (Image Generation)
- Port: 8188
- Workflows: Flux, SD3, SDXL
- Already configured, just needs migration

### 2. Ollama (LLM Inference)
- Port: 11434
- Models: dolphin, llama3, mistral
- For local prompt generation

### 3. Blender MCP Server
- Port: 9876
- Headless Blender with MCP addon
- Remote mesh generation

### 4. Queue Service
- Port: 8000
- Job queue for generation tasks
- Prevents resource contention

### 5. Future Services
- vLLM for faster inference
- Whisper for transcription
- Other GPU workloads as needed

## Optimization Goals

1. **No Desktop Environment** - Headless, SSH only
2. **Minimal Services** - Only what's needed for generation
3. **Auto-start** - Services come up on boot
4. **Remote Management** - Cockpit or similar for monitoring
5. **VRAM Optimization** - No display buffer waste
6. **Network Priority** - Fast response to requests

## Linux Setup Checklist

### Base Install
- [ ] Ubuntu Server 22.04 LTS or Arch (minimal)
- [ ] NVIDIA drivers (headless)
- [ ] CUDA toolkit
- [ ] Docker (optional, for isolation)
- [ ] Tailscale for network access

### Python Environment
- [ ] pyenv or system Python 3.11+
- [ ] venv for each service
- [ ] uv for fast package management

### Services
- [ ] ComfyUI in venv, systemd service
- [ ] Ollama via official install
- [ ] Blender + MCP addon
- [ ] Queue service (FastAPI)

### Networking
- [ ] Static IP or Tailscale hostname
- [ ] Firewall rules (only needed ports)
- [ ] SSH key auth only

### Monitoring
- [ ] nvidia-smi logging
- [ ] Service health checks
- [ ] Disk space alerts

## Migration Path

1. **Phase 1:** Dual boot setup, keep Windows
2. **Phase 2:** Install services, test alongside current setup
3. **Phase 3:** Update perbot/cipherphall to use new endpoints
4. **Phase 4:** Optimize and tune
5. **Phase 5:** (Optional) Nuke Windows, full Linux

## Benefits

- **12GB VRAM dedicated** - No display buffer, no gaming overhead
- **Always-on generation** - Services available 24/7
- **Network accessible** - Any device can submit jobs
- **Scalable** - Add more services as needed
- **Cost:** $0 - Already own the hardware

## Open Questions

1. Ubuntu Server vs Arch vs NixOS?
2. Docker containers or bare venvs?
3. Keep Windows dual boot or nuke?
4. Wake-on-LAN for power savings?
5. UPS for clean shutdowns?

## Related

- Current ComfyUI runs on `omipc.taila697f2.ts.net:8188`
- Queue service on `100.116.109.96:8000`
- This would replace/upgrade that setup
