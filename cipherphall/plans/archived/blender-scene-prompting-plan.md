---
title: Blender Scene Prompting Plan
formula: blender-scene-prompting
type: plan
version: 1
priority: 15
convoy:
  name: "Blender Scene Prompting"
  threat_level: standard
gates:
  - after: phase-4
    type: build
    command: "pnpm build"
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
---

# Blender Scene Prompting Plan (Per-Scene Prompts)

## Outcomes
- A prompt library that captures style, palette, and prop requirements per scene.
- Consistent scene naming + asset export conventions across all generated scenes.
- Blender scenes populated using the prompt library with repeatable quality.
- Critical scene assets are manually curated/created for MVP scenes so they can run in-engine.

## Scope
### In scope
- Create prompt templates for exterior/interior/ether scenes.
- Draft prompts for each required questline scene.
- Use prompts to guide Blender scene assembly and asset placement.

### Out of scope
- Automated LLM generation pipelines outside the current Blender MCP.
- High-poly or cinematic-only assets.
- Full narrative scripting or cutscene blocking.

## Assumptions & Constraints
- Prompts must match the Quaternius/Kenney low-poly cyberpunk style.
- Scene prompts should be usable for manual or agentic generation.
- Exported assets must align with game scale and pivot conventions.

## Dependencies
- Questline location tags and scene inventory.
- Existing asset manifest and palette decisions in `assets/manifests/assets.json`.
- Blender MCP for assembly and placement.

## Execution Phases
### Phase 1 – Manual Critical Scene Assets + Discovery {#phase-1} ✅
Manual asset phase. If a required scene asset is missing, default to `ast_placeholder_token_a` (standee token placeholder).
- [x] Manually curate critical MVP props/assets per scene to unblock scene assembly.
- [x] Extract visual goals per scene from questline narrative beats.
- [x] Identify palette and mood variants (clinic/corp/ether/yard).
- [x] List critical prop types per scene (counter, relay, vault, etc.).

### Phase 2 – Design/Architecture {#phase-2} ✅
- [x] Define a prompt template (scene type, palette, props, mood, scale).
- [x] Map each scene to prompt parameters and naming conventions.
- [x] Define Blender import + placement rules for generated assets.

### Phase 3 – Implementation {#phase-3} ✅
- [x] Write prompts for each scene and store in a prompt library doc.
- [x] Generate/select assets per prompt and place into Blender scenes.
- [x] Harmonize materials and ensure scene-scale consistency.

### Phase 4 – Validation {#phase-4} ✅
- [x] Render thumbnails for each scene for visual review.
- [x] Check scale vs player and adjust prompt guidance as needed.
- [x] Iterate prompts based on visual feedback and update scenes.

## Risks & Mitigations
- **Prompt drift across scenes** → Use a single shared template + palette sheet.
- **Scale inconsistencies** → Explicitly include scale targets in every prompt.
- **Asset mismatch** → Maintain a per-scene prop checklist with fallbacks.

## Open Questions
- Which scenes must be photoreal vs low-poly stylized? (Assume low-poly.)
- Are there any narrative beats requiring bespoke hero props?
- Should ether scenes use a distinct shader/palette set?

## Task Backlog
- Build a reusable prompt pack for future quest expansions.
- Add prompt validation rules (length, required fields).
- Automate prompt → scene scaffolding.
- Low priority: non-critical prop variants routed through `plans/standee-asset-pipeline-rebuild-plan.md`.

## Parallel / Unblock Options
- Use the existing interior kits while prompts are refined.
- Stub ether scenes with neon primitives until asset generation is ready.
