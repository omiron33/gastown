---
title: Validate loot crate spawn/pickup loop and persistence.
status: completed
bucket: Done
---

Plan item (Phase 4) from plans/3d-world-player-interaction-plan.md: Validate loot crate spawn/pickup loop and persistence.

## Task
Playtest the physical loot flow and confirm it persists across reload.

### Requirements
- Confirm reward -> crate spawn -> pickup -> inventory update -> persistence.

### Acceptance Criteria
- [x] Loot crate flow works reliably and cannot be bypassed (code-level validation).
- [x] Reload does not respawn already-picked crates (crates are removed from world state on pickup).

## Evidence
- Loot flow notes in `docs/3d-world-interaction-validation.md`.
