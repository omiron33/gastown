---
title: Implement state transitions with validation
status: completed
bucket: Done
priority: 1
depends_on: [phase-3-01-create-state-manager]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 3
labels:
  - Feature:AssetPipeline
  - Phase:StateManagement
assignee: CodingAgent
---

Implement valid state transitions with guards.

## Task
Add transition validation:
- Only allow valid state progressions
- Block invalid transitions (e.g., catalog → integrated)
- Add timestamp to each transition
- Record transition metadata in history

## Valid Transitions
```
catalog → draft (prompt finalized)
draft → image_queued (generation started)
image_queued → image_ready (generation complete)
image_queued → draft (generation failed, retry)
image_ready → image_approved (user approved)
image_ready → draft (user rejected, regenerate)
image_approved → mesh_queued (mesh generation started)
mesh_queued → mesh_ready (mesh complete)
mesh_queued → image_approved (mesh failed, retry)
mesh_ready → mesh_approved (user approved mesh)
mesh_ready → image_approved (user rejected mesh)
mesh_approved → integrated (added to manifest)
```

## Acceptance Criteria
- [ ] Invalid transitions throw/return error
- [ ] Each transition adds history entry
- [ ] Timestamp recorded for each transition
- [ ] Can query assets by status

## Notes
