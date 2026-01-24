---
title: Implement hub POIs and district gates with spawn anchors.
status: completed
bucket: Done
---

Plan item (Phase 3) from plans/3d-world-player-interaction-plan.md: Implement hub POIs and district gates as tangible world objects with spawn anchors.

## Task
Render the hub as a tangible place with POIs and clear navigation gates into repo districts.

### Requirements
- All hub POIs must be present as interactables.
- At least one gate must exist for navigating into a repo district.

### Acceptance Criteria
- [x] Player can move around the hub and interact with each POI.
- [x] Gates move the player to a district and provide a way back.

## Evidence
- Hub POIs + gates in `src/app/world/poi.ts`.
- Gate travel behavior in `src/app/world/WorldScene.tsx`.
