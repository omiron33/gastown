---
title: Inventory interaction surfaces and define world mode vs terminal mode.
status: completed
bucket: Done
---

Plan item (Phase 1) from plans/3d-world-player-interaction-plan.md: Inventory existing interaction surfaces and define "world mode" vs "terminal mode".

## Task
Define the interaction modes that govern camera, input, and UI rendering.

### Requirements
- Define at minimum: `world_mode` and `terminal_mode`.
- Define entry/exit triggers and which inputs are enabled in each mode.

### Acceptance Criteria
- [x] Interaction mode definitions exist (doc or code comment in a central place).
- [x] Mode transitions list what must be enabled/disabled (camera orbit, click-to-move, keyboard focus).

## Evidence
- Interaction surface inventory and mode notes in `docs/3d-world-interaction-discovery.md`.
