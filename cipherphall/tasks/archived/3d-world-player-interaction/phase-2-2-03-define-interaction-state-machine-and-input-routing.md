---
title: Define interaction state machine and input routing.
status: completed
bucket: Done
---

Plan item (Phase 2) from plans/3d-world-player-interaction-plan.md: Define interaction state machine (enter/exit terminal, lock camera, input routing).

## Task
Define how input and camera behavior changes when entering terminal mode.

### Requirements
- Must describe: world mode, terminal mode.
- Must define which inputs are consumed by terminal vs world.
- Must define HUD toggle hotkey (`H`) routing and persistence triggers.

### Acceptance Criteria
- [x] State machine diagram/notes exist and are implementable.
- [x] Rules exist for preventing "input leaks" (e.g., WASD moving while terminal is open).

## Evidence
- Mode transition and input routing notes in `docs/3d-world-interaction-design.md`.
