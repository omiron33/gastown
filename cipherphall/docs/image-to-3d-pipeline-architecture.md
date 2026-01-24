# Image-to-3D Pipeline Architecture (Phase 2)

## Data model (MVP)
### Image generation runs
- `id`: unique run id
- `prompt`: original prompt text
- `status`: `draft | image_generating | image_ready | image_failed`
- `image_model`: `gpt-image-1.5`
- `image_request_id`: OpenAI request id (if available)
- `revised_prompt`: optional revised prompt
- `image_base64`: base64 PNG/JPEG/WEBP
- `settings`: size/quality/background/output_format
- `created_at`, `updated_at`
- `error`: error message for failed runs

### Mesh conversion artifacts (placeholder until backend selected)
- `mesh_backend`: backend identifier (TBD)
- `mesh_status`: `pending | mesh_ready | mesh_failed`
- `mesh_artifact_path`: `assets/generated/meshes/<id>/raw.*`

### Normalized asset record (manifest)
- `id`, `path`, `category`, `scale`, `pivot`, `collider`, `tags`
- provenance fields embedded alongside the asset record:
  - `prompt`, `image_model`, `image_request_id`, `mesh_backend`, `approved_at`, `approved_by`

## Storage layout (repo-local)
- `assets/generated/images/<run-id>.png`
- `assets/generated/meshes/<run-id>/raw.*`
- `assets/generated/glb/<asset-id>.glb`
- `assets/generated/metadata/<run-id>.json`

Runtime UI persists run metadata to local storage (admin-only UI), then syncs to repo paths when approved.

## Normalization rules (MVP)
- `npc`: `pivot=base`, `collider=capsule`, `scale=1`
- `prop`: `pivot=base`, `collider=box`, `scale=1`
- `tags`: `["generated", "image-to-3d", "admin"]` + semantic tags

## Admin workflow + API surface
- Admin UI route: `/admin/image-to-3d`
- Image generation: OpenAI Image API `POST /v1/images/generations` via local Tauri command
- Persist run metadata locally; approved assets write to repo layout above.

## Backend selection (Phase 1-1-03)
- **Image generation:** OpenAI `gpt-image-1.5` called from the local app using `OPENAI_API_KEY`.
- **Image→3D conversion:**\n+  - **Object Capture (macOS):** queued as a local job using multi-view image folder input.\n+  - **Open-source photogrammetry:** queued as a local job using COLMAP + OpenMVS-style inputs.\n+  - **Tripo/Meshy:** stub mesh generation for API wiring validation.
