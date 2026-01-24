---
title: Define selection/hover/highlight model for interactables.
status: completed
bucket: Done
---

Plan item (Phase 2) from plans/3d-world-player-interaction-plan.md: Define selection/hover/highlight model (raycast targets, priority, focus rules).

## Task
Design how the player targets and selects world objects in a 3/4 view.

### Requirements
- Use raycast picking with clear priority rules.
- Define hover highlight + selected highlight rules.

### Acceptance Criteria
- [x] Spec exists for: hover state, selected state, focused state (approach radius), and activation.
- [x] Edge cases are covered (overlapping objects, dense scenes, occlusion).

## Evidence
- Selection + highlight spec in `docs/3d-world-interaction-design.md`.
