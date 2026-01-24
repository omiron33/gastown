---
title: Implement full-screen terminal overlay entry/exit and input capture.
status: completed
bucket: Done
---

Plan item (Phase 3) from plans/3d-world-player-interaction-plan.md: Implement full-screen terminal overlay entry/exit and input capture.

## Task
Create a full-screen terminal mode that is entered from in-world terminals and cleanly exited back to the world.

### Requirements
- Terminal must capture keyboard input and trap focus.
- Exiting terminal restores world input/camera state.

### Acceptance Criteria
- [x] Terminal mode is accessible from an in-world terminal interactable.
- [x] Terminal mode exit returns to world mode without stuck inputs.

## Evidence
- Overlay UI in `src/app/world/TerminalOverlay.tsx`.
- Mode gating in `src/app/world/WorldScene.tsx` and `src/app/screens/WorldScreen.tsx`.
