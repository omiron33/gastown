# Image-to-3D Pipeline Discovery (Phase 1)

## Asset pipeline + loader expectations
- **Manifest source:** `assets/manifests/assets.json` is canonical. Loader imports it via `src/app/assets/assetLoader.ts` (ESM import fallback to `/assets/manifests/assets.json`).
- **Runtime resolve:** `src/app/world/WorldScene.tsx` normalizes asset paths by prefixing `/` when not already absolute, then loads via `useGLTF`.
- **Manifest shape:** `src/app/assets/manifest.ts` defines asset fields; runtime uses `id`, `path`, `category`, `scale`, `pivot`, `collider`, `tags` (others optional).
- **Validation:** `scripts/validate-asset-manifest.mjs` enforces `license`, `collider`, and non-empty `tags`. It warns (does not fail) on missing `triangles` and `textureMax`.
- **Budget defaults:** Validation includes per-category triangle/texture budgets used for warnings.

## MVP asset categories + provenance fields
### MVP categories for generated assets
- **npc** (characters)
- **prop** (objects)

### Required manifest fields for generated assets
- `id`, `path`, `category`, `scale`, `pivot`, `source`, `license`, `attribution`, `collider`, `tags`

### Required provenance fields (stored alongside generated assets)
- **prompt:** user prompt string
- **image_model:** OpenAI image model used (e.g., `gpt-image-1.5`)
- **image_id / generation_run_id:** unique reference for traceability
- **image_created_at:** timestamp
- **seed / variation_index:** if available
- **mesh_backend:** image-to-3D generator identifier
- **mesh_artifact_path:** raw mesh output location
- **normalized_glb_path:** final GLB output location
- **approved_by / approved_at:** admin approval metadata

## Admin workflow states (prompt → asset)
1) **draft**: prompt created
2) **image_generating**: OpenAI image request in-flight
3) **image_ready**: image preview available
4) **mesh_generating**: image→3D conversion in-flight
5) **mesh_ready**: raw mesh ready for preview
6) **normalizing**: GLB normalization/metadata registration
7) **ready_for_review**: preview of normalized GLB
8) **approved**: asset approved for manifest registration
9) **registered**: manifest updated + available in world

## Notes
- OpenAI provides the **image generation** step; image→3D requires a separate backend.
- Generated asset storage should live under `assets/generated/...` (per product direction).
