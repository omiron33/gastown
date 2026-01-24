---
title: Validate persistence of player position and interaction mode.
status: completed
bucket: Done
---

Plan item (Phase 4) from plans/3d-world-player-interaction-plan.md: Validate persistence (reload restores position and mode safely).

## Task
Ensure the game resumes in a coherent world state after reload.

### Requirements
- Player position must persist at minimum (hub/district).
- Mode must default safely (world mode) even if terminal was open at shutdown.

### Acceptance Criteria
- [x] Reload restores player position in a sane location (code-level validation).
- [x] Reload never traps the player in terminal mode unexpectedly (code-level validation).

## Evidence
- Persistence notes in `docs/3d-world-interaction-validation.md`.
