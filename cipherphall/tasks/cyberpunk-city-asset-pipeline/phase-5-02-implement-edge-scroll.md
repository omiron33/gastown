---
title: Implement edge-scroll panning
status: completed
bucket: Done
priority: 1
depends_on: [phase-5-01-create-isometric-camera]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 5
labels:
  - Feature:IsometricCamera
  - Phase:CameraSystem
assignee: CodingAgent
---

Add RTS-style edge scrolling for camera panning.

## Task
Detect mouse position near screen edges and pan camera:
- Top edge: pan camera "up" (north in world space)
- Bottom edge: pan camera "down" (south)
- Left edge: pan camera "left" (west)
- Right edge: pan camera "right" (east)

## Configuration
```typescript
const EDGE_SCROLL = {
  threshold: 40,        // pixels from edge to trigger
  speed: 12,            // world units per second
  acceleration: 1.5,    // speed multiplier at edge
};
```

## Implementation
```typescript
const handleEdgeScroll = (mouseX: number, mouseY: number) => {
  const width = window.innerWidth;
  const height = window.innerHeight;

  let dx = 0, dz = 0;

  if (mouseX < threshold) dx = -1;
  if (mouseX > width - threshold) dx = 1;
  if (mouseY < threshold) dz = -1;
  if (mouseY > height - threshold) dz = 1;

  // Apply to camera target
  target.x += dx * speed * deltaTime;
  target.z += dz * speed * deltaTime;
};
```

## Acceptance Criteria
- [ ] Mouse near edges triggers panning
- [ ] Panning speed is comfortable (not too fast)
- [ ] Diagonal panning works (corners)
- [ ] Panning stops when mouse leaves edge zone
- [ ] Optional: visual indicator when edge-scrolling active

## Notes
- Consider disabling when in menus/dialogs
- May need to adjust speed based on zoom level
