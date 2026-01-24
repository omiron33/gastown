---
title: Adjust lighting for top-down visibility
status: completed
bucket: Done
priority: 2
depends_on: [phase-5-05-worldscene-integration]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 5
labels:
  - Feature:IsometricCamera
  - Phase:CameraSystem
assignee: CodingAgent
---

Optimize scene lighting for isometric view.

## Task
Adjust lighting to ensure assets are visible from above:
- Add/adjust directional light from camera direction
- Ensure shadows fall appropriately for isometric view
- Balance ambient light for visibility without washing out

## Lighting Setup
```tsx
// Primary directional light (from camera direction)
<directionalLight
  position={[10, 20, 10]}  // Match camera angle
  intensity={1.2}
  castShadow
  shadow-mapSize={[2048, 2048]}
/>

// Fill light from opposite side
<directionalLight
  position={[-5, 10, -5]}
  intensity={0.4}
/>

// Ambient for base visibility
<ambientLight intensity={0.3} />
```

## Acceptance Criteria
- [ ] Assets visible from isometric angle
- [ ] Shadows help establish depth/ground plane
- [ ] No harsh shadows obscuring details
- [ ] Consistent lighting across zoom levels

## Notes
- May need different lighting per district (industrial darker, corporate brighter)
- Consider time-of-day lighting later
