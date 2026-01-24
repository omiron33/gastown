---
title: Modify WorldScene to add camera mode toggle
status: completed
bucket: Done
priority: 1
depends_on: [phase-5-04-implement-zoom]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 5
labels:
  - Feature:IsometricCamera
  - Phase:CameraSystem
assignee: CodingAgent
---

Integrate isometric camera into WorldScene with toggle.

## Task
Modify `src/app/world/WorldScene.tsx`:
- Add state for camera mode: "follow" | "isometric"
- Conditionally render FollowCamera or IsometricCamera
- Add UI toggle button
- Persist preference

## Implementation
```tsx
const [cameraMode, setCameraMode] = useState<"follow" | "isometric">("isometric");

return (
  <Canvas>
    {cameraMode === "follow" ? (
      <FollowCamera target={playerPosition} />
    ) : (
      <IsometricCamera target={playerPosition} />
    )}
    {/* ... rest of scene */}
  </Canvas>
);
```

## Toggle UI
```tsx
<button
  onClick={() => setCameraMode(m => m === "follow" ? "isometric" : "follow")}
  className="camera-toggle"
>
  {cameraMode === "follow" ? "📷 Follow" : "🗺️ Isometric"}
</button>
```

## Acceptance Criteria
- [ ] Camera mode state in WorldScene
- [ ] Toggle button visible in UI
- [ ] Smooth transition between modes (optional)
- [ ] Camera mode persists in localStorage
- [ ] Both cameras receive same target

## Notes
- Consider keyboard shortcut (C key?)
- Default to isometric for new users
