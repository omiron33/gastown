---
title: Implement player avatar, click-to-move, and camera follow.
status: completed
bucket: Done
---

Plan item (Phase 3) from plans/3d-world-player-interaction-plan.md: Implement player avatar entity and click-to-move controller with camera follow.

## Task
Add a tangible player avatar entity that moves through the world and is framed by a 3/4 camera.

### Requirements
- Player movement must feel stable and predictable.
- Camera must follow without jitter and respect terminal mode locks.

### Acceptance Criteria
- [x] Player avatar renders in-world (placeholder mesh is ok).
- [x] Click-to-move works on the ground plane.
- [x] Camera follow stays locked to the avatar in world mode.

## Evidence
- Player controller in `src/app/world/WorldScene.tsx`.
- Placeholder avatar mesh in `src/app/world/FallbackMesh.tsx`.
