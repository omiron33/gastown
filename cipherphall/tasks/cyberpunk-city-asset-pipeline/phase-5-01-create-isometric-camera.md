---
title: Create IsometricCamera component with fixed 40° pitch
status: completed
bucket: Done
priority: 1
depends_on: []
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 5
labels:
  - Feature:IsometricCamera
  - Phase:CameraSystem
assignee: CodingAgent
---

Create the RTS-style isometric camera component.

## Task
Create `src/app/world/IsometricCamera.tsx` with:
- Fixed pitch angle (40° from horizontal)
- Fixed yaw angle (45° for NE direction)
- No rotation allowed (view angle locked)

## Configuration
```typescript
const ISO_CONFIG = {
  pitchAngle: 40,         // degrees from horizontal (StarCraft-like)
  yawAngle: 45,           // fixed NE direction
  distanceMin: 8,
  distanceMax: 25,
  defaultDistance: 15,
  panSmoothing: 0.15,
  zoomSmoothing: 0.1,
};
```

## Camera Math
```
// Position calculation
const pitchRad = (pitchAngle * Math.PI) / 180;
const yawRad = (yawAngle * Math.PI) / 180;

cameraPosition.x = target.x + distance * Math.cos(pitchRad) * Math.sin(yawRad);
cameraPosition.y = target.y + distance * Math.sin(pitchRad);
cameraPosition.z = target.z + distance * Math.cos(pitchRad) * Math.cos(yawRad);
```

## Acceptance Criteria
- [ ] Camera maintains fixed 40° pitch
- [ ] Camera maintains fixed 45° yaw (NE view)
- [ ] Camera looks at target position
- [ ] Smooth interpolation on target changes
- [ ] Works with React Three Fiber

## Notes
- Reference: StarCraft/Warcraft camera angle
- Should feel natural for RTS-style gameplay
