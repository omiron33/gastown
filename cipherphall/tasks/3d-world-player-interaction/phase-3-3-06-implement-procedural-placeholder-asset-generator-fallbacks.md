---
title: Implement procedural placeholder asset generator/fallbacks.
status: completed
bucket: Done
---

Plan item (Phase 3) from plans/3d-world-player-interaction-plan.md: Implement placeholder asset generator/fallbacks for missing meshes.

## Task
Ensure missing art never blocks the build by generating consistent placeholder meshes.

### Requirements
- Provide clear, category-specific placeholders (terminal, npc, crate, gate).
- Placeholders should match teal palette and be readable from 3/4 view.

### Acceptance Criteria
- [x] Missing assets render as procedural placeholders without errors.
- [x] Placeholder visuals are distinct enough to communicate role/type.

## Evidence
- Placeholder mesh generator in `src/app/world/FallbackMesh.tsx`.
- Placeholder usage in `src/app/world/WorldScene.tsx`.
