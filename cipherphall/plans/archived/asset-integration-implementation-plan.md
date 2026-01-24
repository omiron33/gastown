> Archived on 2026-01-12. Superseded by the merged portfolio in plans/master-plan-planner.md.

# Asset Integration Implementation Plan

## Outcomes
- Asset loader resolves manifest entries at runtime.
- Scene renders placeholders when assets missing.
- Test scenes validate scale and lighting.
- Manifest validation surfaces missing assets.

## Scope
### In scope
- Asset manifest parsing and loader.
- Placeholder meshes and fallback rendering.
- In-engine test scenes.
- Manifest validation tooling.
### Out of scope
- Full art production pipeline.

## Assumptions & Constraints
- Asset manifest schema is stable.

## Dependencies
- docs/asset-manifest-schema.md
- docs/asset-folder-structure.md
- docs/asset-loader-interfaces.md
- docs/asset-test-scenes.md

## Execution Phases
### Phase 1 – Discovery 🟡
- [x] Audit asset folders and manifest placeholders.
- [x] Confirm loader requirements from world visualization.
- [x] Identify test scene requirements.
- [x] Review fallback rendering requirements.
- [x] Confirm placeholder asset coverage needed.
### Phase 2 – Design/Architecture 🟡
- [x] Define loader API and caching strategy.
- [x] Define placeholder asset strategy.
- [x] Define manifest validation rules.
- [x] Define test scene composition.
- [x] Define asset-to-entity mapping rules.
### Phase 3 – Implementation 🟡
- [x] Implement loader and manifest parsing.
- [x] Implement placeholder meshes and fallback rendering.
- [x] Build in-engine test scenes.
- [x] Add manifest validation script.
- [x] Wire asset loader into world scene.
### Phase 4 – Validation 🟡
- [x] Verify assets load with correct scale.
- [x] Verify fallback rendering when assets missing.
- [x] Validate lighting/scale using test scenes.
- [x] Run manifest validation in CI/local.
- [x] Verify missing assets surface warnings.

## Risks & Mitigations
- **Risk:** Missing assets block scene load. **Mitigation:** Use placeholders and manifest validation.

## Open Questions
- Final art direction palette.
- Whether NPCs are animated or static for MVP.

## Task Backlog
- Add LOD variants and texture atlases.

## Parallel / Unblock Options
- Prototype loader with a small GLB set.
