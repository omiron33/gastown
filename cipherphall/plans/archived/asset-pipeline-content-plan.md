> **ARCHIVED:** 2026-01-20 — All phases complete. See master-plan-planner.md for current status.

# Asset Pipeline & Content Pack Plan

## Outcomes
- Custom low-poly asset pipeline defined with Blender source + exported GLB.
- Asset manifest and loader support runtime lookup + instancing.
- Starter asset pack covers hub, clinic (Streetdeck vendor), basic buildings, NPCs.
- Blender setup is standardized (version, add-ons, scene template, export settings).
- Asset style guide is defined (palette, scale, poly budgets, materials, naming).
- MVP pack includes Ether/ICE visuals and terminal props that match the hacking fantasy.

## Scope
### In scope
- Asset folder structure for source + exported assets.
- Naming conventions, scale rules, and export workflow.
- Asset registry/manifest and runtime loader integration.
- Blender installation guidance and version pinning for contributors.
- Blender scene template and collection structure for city assets.
- Export checklists and validation rules for GLB outputs.
- MVP environment props: hub landmark, clinic interior/exterior, quest props.
- MVP Ether/ICE visuals: breach gates, ICE nodes, trace indicators, arena props.
- Terminal/console props and UI frame elements to support the sysadmin fantasy.
### Out of scope
- Full production art pass or high-detail assets.
- Automated build pipeline for asset compression.
- Photogrammetry or high-fidelity scanned assets.
- Procedural generation tooling for assets (beyond layout placement rules).

## Assumptions & Constraints
- Blender is the standard DCC tool for asset authoring.
- GLB is the runtime format for three.js/R3F.
- Use Blender LTS as the baseline (avoid experimental features that change exports).
- Unit scale is 1 Blender unit = 1 meter; Z-up, Y-forward; pivots on grid.
- Materials are simple PBR with a limited neon noir palette (few textures).
- Assets are low-poly with consistent silhouette readability at top-down 3/4 view.
- Naming uses ASCII, kebab-case, and versioned suffixes where needed.

## Dependencies
- World visualization plan to consume and place assets.
- Progression plan for quest location props (e.g., clinic, data caches).
- Core gameplay plan for required NPCs, ICE visuals, and quest props.

## Execution Phases
### Phase 1 – Discovery ✅
- [x] Define MVP asset categories and required counts (buildings, NPCs, props).
- [x] Define tooling baseline (Blender + glTF export + texture workflow).
- [x] Define target polycounts, scale, and naming conventions.
- [x] Select Blender LTS version and required add-ons (glTF exporter, optional helpers).
- [x] Inventory all gameplay-driven asset needs (hub, clinic, quest props, ICE, terminal).
- [x] Define palette and material rules (colors, emissive usage, metal/roughness targets).
- [x] Define animation needs for MVP (idle NPCs, simple looped effects).
- [x] Draft export and validation checklist for artists (scale, pivot, naming, materials).
### Phase 2 – Design/Architecture ✅
- [x] Design asset repo/folder structure with source + exported files.
- [x] Define asset manifest schema (id, path, category, scale, pivot).
- [x] Define runtime asset loader and registry interfaces.
- [x] Design Blender scene template (collections for buildings, props, NPCs, ICE).
- [x] Design naming conventions for files, collections, and materials.
- [x] Define GLB export settings and texture packing rules.
- [x] Design asset metadata spec (dimensions, tags, LOD flags, collision hints).
- [x] Define test scene(s) to validate asset scale and lighting in-engine.
### Phase 3 – Implementation ✅
- [x] Create assets directory structure with sample source + exported GLB files.
- [x] Implement asset loader/registry and replace placeholders in scene.
- [x] Build MVP asset pack (hub props, clinic, buildings, NPCs).
- [x] Document export workflow for artists (step-by-step Blender -> GLB).
- [x] Add Blender setup docs (install, version pin, add-ons, template usage).
- [x] Create Blender template file with collections, grid, and lighting baseline.
- [x] Build Ether/ICE asset set (breach gates, ICE nodes, trace meter props).
- [x] Build terminal/console prop set and UI frame meshes.
- [x] Add sample asset manifest entries and loader smoke test.
### Phase 4 – Validation ✅
- [x] Validate assets load with correct scale/orientation in scene.
- [x] Profile render performance and apply instancing/LOD as needed.
- [x] Verify fallback rendering when assets are missing.
- [x] Validate GLB exports for material correctness and texture links.
- [x] Validate asset naming and metadata compliance against the checklist.
- [x] Review in-engine lighting/readability in the 3/4 top-down camera.
- [x] Validate animation playback for any looped effects.

## Risks & Mitigations
- **Risk:** Asset production becomes bottleneck. **Mitigation:** start with minimal kitbash pack and iterate.
- **Risk:** Inconsistent scale breaks scene composition. **Mitigation:** enforce scale conventions and loader normalization.
- **Risk:** Blender version drift causes export inconsistencies. **Mitigation:** pin Blender LTS and document export settings.
- **Risk:** ICE visuals do not read in the camera angle. **Mitigation:** test in-engine early with proxy meshes.

## Open Questions
- Final art direction palette for city props and NPCs.
- Whether to include animated NPCs in MVP or static placeholders.
- Whether Ether/ICE visuals should be abstract glyphs or more architectural structures.
- Whether terminal UI props are 3D diegetic or 2D overlays in the viewport.

## Task Backlog
- Add LOD variants and texture atlases.
- Add asset validation script for export compliance.
- Add damage/decay variants for buildings and props.
- Add faction-themed prop sets for mid-game differentiation.

## Parallel / Unblock Options
- Prototype asset loader with a small external GLB while pack is built.
- Establish naming conventions before creating many assets.
- Build a temporary proxy pack to unblock city layout and combat scenes.
