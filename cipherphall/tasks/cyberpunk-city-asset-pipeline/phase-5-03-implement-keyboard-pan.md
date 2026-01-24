---
title: Implement WASD/arrow key panning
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

Add keyboard controls for camera panning.

## Task
Handle keyboard input for camera movement:
- W / ↑: pan up (north)
- S / ↓: pan down (south)
- A / ←: pan left (west)
- D / →: pan right (east)

## Implementation
```typescript
const keysPressed = useRef<Set<string>>(new Set());

useEffect(() => {
  const onKeyDown = (e: KeyboardEvent) => {
    keysPressed.current.add(e.key.toLowerCase());
  };
  const onKeyUp = (e: KeyboardEvent) => {
    keysPressed.current.delete(e.key.toLowerCase());
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };
}, []);

useFrame((_, delta) => {
  let dx = 0, dz = 0;
  if (keysPressed.current.has('w') || keysPressed.current.has('arrowup')) dz = -1;
  if (keysPressed.current.has('s') || keysPressed.current.has('arrowdown')) dz = 1;
  if (keysPressed.current.has('a') || keysPressed.current.has('arrowleft')) dx = -1;
  if (keysPressed.current.has('d') || keysPressed.current.has('arrowright')) dx = 1;

  target.x += dx * panSpeed * delta;
  target.z += dz * panSpeed * delta;
});
```

## Acceptance Criteria
- [ ] WASD keys pan camera
- [ ] Arrow keys pan camera
- [ ] Diagonal movement works (W+A, etc.)
- [ ] Movement is smooth (per-frame updates)
- [ ] No conflict with text input fields

## Notes
- Disable when typing in input fields
- Same speed as edge scrolling
