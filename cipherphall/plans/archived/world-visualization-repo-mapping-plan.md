> **ARCHIVED:** 2026-01-20 — All phases complete. See master-plan-planner.md for current status.

# World Visualization & Repo Mapping Plan

## Outcomes
- Low-poly 3D city renders in 3/4 top-down view with navigation controls.
- Repo scan (root git repos + commit recency) drives buildings and district density.
- City updates on a 30-minute rescan schedule without losing player state.

## Scope
### In scope
- Repo discovery (git roots) and commit-recency signals.
- City layout generation and entity placement rules.
- R3F rendering pipeline, camera, lighting, and input controls.
- Start location consistent across empty or populated root directories.
### Out of scope
- Advanced city simulation (traffic, economy, or real-time NPC AI).
- High-fidelity lighting/post-processing beyond the MVP visual look.

## Assumptions & Constraints
- Repo signals are limited to repo list + commit timestamps for MVP.
- Visual health cues are simple (lights, glow, decals) rather than complex analytics.
- File ignores respect .gitignore plus a 50MB size cap.

## Dependencies
- Asset pipeline for low-poly building/NPC meshes.
- Persistence schema to store city entities and scan snapshots.

## Execution Phases
### Phase 1 – Discovery ✅
- [x] Define repo-to-city mapping rules (districts, building types, density, spawn points).
- [x] Confirm rescan cadence (30 minutes) and delta update rules.
- [x] Document minimum visual signals for repo activity and health.
### Phase 2 – Design/Architecture ✅
- [x] Design world state schema for city entities, transforms, and districts.
- [x] Define R3F rendering architecture (scene graph, grid, lighting, camera rig).
- [x] Design input/navigation controls and UI overlays for the 3/4 view.
### Phase 3 – Implementation ✅
- [x] Implement repo scanner in Rust (git discovery + commit recency + ignore rules).
- [x] Implement city layout generator that outputs entity list + transforms.
- [x] Build R3F scene with low-poly placeholders and camera controls.
- [x] Add consistent start location spawn logic for all scan states.
### Phase 4 – Validation ✅
- [x] Verify rescan updates city without resetting player position or quest state.
- [x] Profile scene performance on large repo sets and validate culling/instancing.
- [x] Compare visuals to reference shots and adjust camera angle/scale.

## Risks & Mitigations
- **Risk:** City generation looks repetitive or empty. **Mitigation:** add variation rules (height, color, decals) and props from asset pack.
- **Risk:** Large repo counts cause perf drops. **Mitigation:** instancing, LOD, and chunk-based rendering.

## Open Questions
- Final mapping rules for monorepos vs multi-repo districts.
- Exact navigation scheme (click-to-move vs WASD-only) after first playtest.

## Task Backlog
- Add district transitions and travel gates tied to main quest objectives.
- Add ambient NPC traffic and crowd density effects.

## Parallel / Unblock Options
- Prototype camera rig and input controls in isolation.
- Build a sample city layout generator using static data.
