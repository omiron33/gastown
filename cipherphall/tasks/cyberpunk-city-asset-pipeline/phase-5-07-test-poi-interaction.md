---
title: Test POI interaction at all zoom levels
status: completed
bucket: Done
blocked_reason: Requires manual runtime testing with dev server
priority: 2
depends_on: [phase-5-06-adjust-lighting]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 5
labels:
  - Feature:IsometricCamera
  - Phase:CameraSystem
assignee: CodingAgent
---

Verify POI interaction works correctly with isometric camera.

## Task
Test all POI types at min, mid, and max zoom:
- Terminal interactions
- NPC interactions
- Gate/portal interactions
- Collectible pickups

## Test Matrix
| POI Type | Min Zoom | Mid Zoom | Max Zoom |
|----------|----------|----------|----------|
| Mission Board | ☐ | ☐ | ☐ |
| Clinic Terminal | ☐ | ☐ | ☐ |
| Vendor Stall | ☐ | ☐ | ☐ |
| NPC (Rook) | ☐ | ☐ | ☐ |
| District Gate | ☐ | ☐ | ☐ |

## Potential Issues
- Click detection at extreme zoom
- Hover highlights visibility
- Interaction radius at different zoom levels
- Label readability

## Acceptance Criteria
- [ ] All POI types clickable at all zoom levels
- [ ] Hover states visible
- [ ] Click-to-move works correctly
- [ ] No z-fighting or visual artifacts

## Notes
- May need to scale interaction radius with zoom
- Consider larger click targets for touch
