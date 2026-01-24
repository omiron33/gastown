---
title: Define click-to-move controller and movement bounds.
status: completed
bucket: Done
---

Plan item (Phase 2) from plans/3d-world-player-interaction-plan.md: Define click-to-move controller (speed, acceleration, bounds, collision strategy).

## Task
Design the movement controller for a 3/4 view click-to-move game.

### Requirements
- Define speed/acceleration and stop distance.
- Define bounds/collision strategy for MVP (big blockers only).

### Acceptance Criteria
- [x] Movement spec defines: target acquisition, movement step, stopping, and bounds clamping.
- [x] Input rules define how clicks on interactables differ from clicks on the ground plane.

## Evidence
- Movement controller spec in `docs/3d-world-interaction-design.md`.
