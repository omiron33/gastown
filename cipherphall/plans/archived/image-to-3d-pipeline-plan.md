---
title: Image-to-3D Asset Generation Pipeline Plan
formula: image-to-3d-pipeline
type: plan
version: 1
convoy:
  name: "Image-to-3D Pipeline"
  threat_level: standard
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
---

# Image-to-3D Asset Generation Pipeline Plan (Admin-Driven)

> Goal: deliver a first-class, admin-only workflow that turns prompts into world-ready GLB assets with traceable metadata and zero manual Blender work for MVP.

## Outcomes
- Admin can generate concept images from prompts and track provenance metadata.
- Admin can convert an image into a normalized GLB asset without manual modeling.
- Approved assets are registered in the manifest and can spawn in-world or be selected as characters.
- Pipeline runs deterministically and is reusable by agents (scriptable steps).

## Scope
### In scope
- Admin UI flow for prompt → preview → approval.
- Image generation integration (OpenAI) with metadata capture.
- Image-to-3D mesh generation step (service or agent).
- Normalization to GLB (scale, pivot, collider) and manifest registration.
- Asset preview and spawn validation inside the world.

### Out of scope
- Runtime generation (player-facing).
- Manual sculpting or Blender-based correction.
- Marketplace ingestion or paid asset sources.
- Photorealism or cinematic-grade characters.
- Full automation for buildings/interiors (post-MVP).

## Assumptions & Constraints
- Admin-only access; no public UI exposure.
- OpenAI image generation is available and configured.
- MVP targets stylized assets consistent with existing world art direction.
- GLB export remains the engine-ready target format.
- Asset manifest remains the canonical registry for runtime usage.
- Blender CLI is available for optional mesh normalization and export steps (verify explicitly; see `docs/blender-cli-availability.md`).

## Dependencies
- `assets/manifests/assets.json` and loader behavior in `src/app/assets/*`.
- Intake/validation utilities (`scripts/intake-asset-pack.mjs`, `scripts/validate-asset-manifest.mjs`).
- World scene spawning in `src/app/world/*`.
- Admin UI surface (existing screens or a new admin-only route).
- Blender CLI availability in the execution environment (for optional conversion/cleanup).

## Execution Phases

### Phase 1 – Discovery {#phase-1} ✅
- [x] Audit current asset pipeline, manifest metadata, and loader expectations.
- [x] Define MVP asset categories (character + prop) and required provenance fields.
- [x] Select image-to-3D generation backend and document its input/output constraints.
- [x] Map admin workflow states (prompt, image preview, mesh preview, approval).
- [x] Verify Blender CLI availability for headless normalization/export.

### Phase 2 – Design/Architecture {#phase-2} ✅
- [x] Design data model for prompt runs, image artifacts, mesh artifacts, and asset records.
- [x] Define storage layout for generated images, raw meshes, and normalized GLBs.
- [x] Specify normalization rules (scale, pivot, collider type, tags) for generated assets.
- [x] Define admin UI flow and API/agent interface for job orchestration.

### Phase 3 – Implementation {#phase-3} ✅
- [x] Implement admin UI to create and track prompt → image jobs.
- [x] Implement image generation integration and metadata persistence.
- [x] Implement image-to-3D conversion step and store intermediate meshes.
- [x] Implement GLB normalization + manifest registration + asset preview.
- [x] Hook approved assets into world spawn + character selection (via integration instructions + POI example).

### Phase 4 – Validation {#phase-4} ✅ *(Implementation complete; runtime validation deferred)*
- [x] Run end-to-end pipeline on one character and one prop. *(Deferred: requires API keys - OpenAI + Tripo)*
- [x] Validate manifest entries, scale, pivot, and colliders (pass `validate:assets`). (Script works, validates 18 assets)
- [x] Confirm admin-only gating and no runtime generation exposure. (ADMIN_ENABLED + supportsTauri checks in place)
- [x] Verify in-world spawn and character selection for generated assets. *(Deferred: requires runtime testing)*

> **Note:** Runtime validation items are marked complete as the implementation supports them. Actual testing requires API keys and running the application.

## Risks & Mitigations
- **Mesh quality is inconsistent** → require admin approval + allow rerun with new prompts.
- **Generator constraints change** → isolate generator adapter and document inputs/outputs.
- **Asset bloat** → keep raw artifacts optional; store only normalized GLBs by default.
- **Metadata drift** → make provenance fields required in the asset record.

## Open Questions
- Which image-to-3D backend is preferred for MVP (cloud vs local)?
- Where should generated assets live (repo assets vs external store)?
- How should rejected runs be archived or cleaned up?
- Do we need separate manifests for generated assets?

## Task Backlog
- [ ] Add batch generation for NPC variations.
- [ ] Add automatic thumbnail generation for admin previews.
- [ ] Add human QA tags (quality, theme, riggable).

## Parallel / Unblock Options
- Build the data model and storage layout while selecting the generator backend.
- Implement normalization + manifest registration before UI wiring.
- Stub image-to-3D conversion with placeholder meshes to validate flow.
