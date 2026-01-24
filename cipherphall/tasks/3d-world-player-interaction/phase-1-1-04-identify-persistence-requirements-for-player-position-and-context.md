---
title: Identify persistence requirements for player position and last interaction context.
status: completed
bucket: Done
---

Plan item (Phase 1) from plans/3d-world-player-interaction-plan.md: Identify persistence requirements for player position + last interaction context.

## Task
Decide what must persist so the 3D world feels continuous across reloads.

### Requirements
- Persist player position (world coordinates) and facing (optional).
- Persist last visited POI / last active terminal id (optional but recommended).
- Persist HUD toggle preference globally for the player.
- Persist HUD widget configuration (unlocked by deck tier) in DB.

### Acceptance Criteria
- [x] List of persisted fields exists (schema + progression fields).
- [x] Migration plan exists if new DB columns are required.

## Evidence
- Persistence requirements captured in `docs/3d-world-interaction-discovery.md`.
