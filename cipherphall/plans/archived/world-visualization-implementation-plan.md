> Archived on 2026-01-12. Superseded by the merged portfolio in plans/master-plan-planner.md.

# World Visualization Implementation Plan

## Outcomes
- Repo scan produces deterministic city layout.
- R3F scene renders city with camera controls.
- Rescan updates without resetting player state.
- Quest markers and activity overlays render correctly.

## Scope
### In scope
- Repo scanner in Rust.
- City layout generator and entity transforms.
- R3F scene and overlay UI.
- Rescan diffing + state merge.
- Spawn logic for Latchpoint hub.
### Out of scope
- Full art pass and final performance tuning.

## Assumptions & Constraints
- Repo mapping rules from docs are stable.
- Scene uses placeholder assets until art pack arrives.

## Dependencies
- docs/repo-city-mapping-rules.md
- docs/world-state-schema.md
- docs/input-navigation-overlays.md
- docs/repo-activity-visual-signals.md

## Execution Phases
### Phase 1 – Discovery 🟡
- [x] Audit current world visualization scaffolding.
- [x] Confirm mapping inputs from repo scanner.
- [x] Identify R3F dependencies and bundler setup.
- [x] Review overlay requirements for quests/markers.
- [x] Confirm spawn logic requirements for hub.
### Phase 2 – Design/Architecture 🟡
- [x] Define entity rendering pipeline and batching.
- [x] Define camera rig and navigation handlers.
- [x] Define overlay rendering and selection model.
- [x] Define rescan diffing and merge behavior.
- [x] Define entity-to-asset mapping lookup.
- [x] Define district layout constraints and bounds.
### Phase 3 – Implementation 🟡
- [x] Implement repo scanner and activity metrics.
- [x] Implement city layout generator.
- [x] Implement R3F scene with overlays and controls.
- [x] Implement rescan merge logic without reset.
- [x] Wire quest markers to world state.
- [x] Implement Latchpoint spawn anchor.
### Phase 4 – Validation 🟡
- [x] Validate rescan updates without player reset.
- [x] Profile scene performance on large repo sets.
- [x] Verify visuals match reference shots.
- [x] Confirm overlays respond to quest state changes.
- [x] Validate spawn location remains fixed.

## Risks & Mitigations
- **Risk:** Large repo counts degrade performance. **Mitigation:** Use instancing and LOD for heavy scenes.

## Open Questions
- Navigation scheme choice after first playtest.
- Monorepo mapping rules for district sizing.

## Task Backlog
- Add district travel gates tied to quests.
- Add ambient NPC traffic and crowd density effects.

## Parallel / Unblock Options
- Build camera rig prototype in isolation.
