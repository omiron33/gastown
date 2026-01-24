---
title: Implement mouse wheel zoom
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

Add zoom functionality via mouse wheel.

## Task
Handle mouse wheel for zoom:
- Scroll up: zoom in (decrease distance)
- Scroll down: zoom out (increase distance)
- Clamp to min/max distance

## Configuration
```typescript
const ZOOM = {
  min: 8,          // closest zoom
  max: 25,         // farthest zoom
  default: 15,     // starting zoom
  speed: 2,        // zoom per wheel tick
  smoothing: 0.1,  // interpolation factor
};
```

## Implementation
```typescript
const targetDistance = useRef(ZOOM.default);
const currentDistance = useRef(ZOOM.default);

const handleWheel = (e: WheelEvent) => {
  e.preventDefault();
  const delta = e.deltaY > 0 ? 1 : -1;
  targetDistance.current = Math.max(
    ZOOM.min,
    Math.min(ZOOM.max, targetDistance.current + delta * ZOOM.speed)
  );
};

useFrame(() => {
  // Smooth interpolation
  currentDistance.current = THREE.MathUtils.lerp(
    currentDistance.current,
    targetDistance.current,
    ZOOM.smoothing
  );
});
```

## Acceptance Criteria
- [ ] Mouse wheel zooms in/out
- [ ] Zoom is clamped to min/max
- [ ] Smooth interpolation (not instant jumps)
- [ ] Zoom works while edge-scrolling
- [ ] Optional: zoom toward cursor position

## Notes
- Prevent page scroll when over canvas
- Consider pinch-to-zoom for trackpad
