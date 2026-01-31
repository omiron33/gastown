---
title: Image Gen Backend Toggle (OpenAI vs ComfyUI)
formula: image-gen-backend-toggle
type: plan
version: 1
priority: 18
convoy:
  name: "Image Gen Backend Toggle"
  threat_level: standard
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
---

# Image Gen Backend Toggle (OpenAI vs ComfyUI)

> Status: Phase 1-2 Complete, Phase 3 Blocked (Pending Live Testing)
> Goal: Add a UI toggle that switches image generation between OpenAI (gpt-image-1.5) and local ComfyUI, and route all image-generation flows through the selected backend.

## Goals
- Users can switch between OpenAI and local ComfyUI in the UI.
- Standee image generation and catalog image generation use the selected backend.
- Backend supports ComfyUI generation using the chibi workflow.

## Non-Goals
- Replacing sticker generation backend (stickers remain OpenAI for now).
- Changing prompt orchestration logic.

## Phase 1: Backend Wiring ✓ {#phase-1}
- [x] Add ComfyUI generation path in Tauri (queue prompt, poll history, download output).
- [x] Accept backend selector in image generation commands and route accordingly.
- [x] Store backend label in metadata (image model field or method).
- [x] Route sticker generation through ComfyUI when backend is local.

## Phase 2: Frontend Toggle + Routing ✓ {#phase-2}
- [x] Add backend toggle UI and persist selection.
- [x] Route standee image generation and catalog image generation via selected backend.
- [x] Ensure admin image generation settings include backend selector.
- [x] Ignore generated standee/export assets in Vite watch to avoid HMR reloads.
- [x] Defer preview/results until image + stickers complete; show preview spinner during generation.
- [x] Clarify sticker prompt to enforce hexagon shape and pointy-top rotation.
- [x] Attach model/tier metadata to standee images and stickers (naming + UI badges).
- [x] Strip white ComfyUI backgrounds to restore transparent standee alpha.
- [x] Split pipeline controls into Prompt/Image/Stickers/Variants/Mesh/Full Pipeline with confirm modal.
- [x] Auto-run local base pipeline (prompt/image/stickers/mesh) after character creation.
- [x] Load latest prompt from history when character selected.
- [x] Add mesh delete command + UI action.

## Phase 3: Validation 🔄 {#phase-3}
- [ ] Run a local ComfyUI generation from the UI with the chibi prompt.
- [ ] Verify OpenAI path still works via toggle.

**Note:** Phase 3 requires a live ComfyUI instance. Validation blocked pending environment setup. Backend wiring and frontend routing complete and ready for end-to-end testing.

## Outcomes
- Toggle switches between OpenAI and ComfyUI without changing prompts.
- Local ComfyUI output is saved to the same asset directories as OpenAI.
