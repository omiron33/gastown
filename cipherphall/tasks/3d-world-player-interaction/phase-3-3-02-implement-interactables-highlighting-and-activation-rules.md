---
title: Implement interactables, highlighting, and activation rules.
status: completed
bucket: Done
---

Plan item (Phase 3) from plans/3d-world-player-interaction-plan.md: Implement interactables + highlighting + activation rules (terminals/NPCs/gates).

## Task
Make terminals, NPCs, and gates selectable and activatable from the world.

### Requirements
- Hover/selection highlights must be visible and consistent.
- Activation must respect approach radius (optional) and world/terminal modes.

### Acceptance Criteria
- [x] At least one terminal and one NPC are interactable end-to-end.
- [x] Gate interaction triggers travel/spawn behavior.

## Evidence
- Interactable handling in `src/app/world/WorldScene.tsx`.
- Hub POI/NPC/gate definitions in `src/app/world/poi.ts`.
