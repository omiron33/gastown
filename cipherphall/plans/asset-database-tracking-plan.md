---
title: Asset Database Tracking System (Generated Assets)
formula: asset-database-tracking
type: plan
version: 1
priority: 22
convoy:
  name: "Asset Database Tracking"
  threat_level: standard
phases:
  - id: phase-1
    title: Schema Design
    tasks:
      - Design asset table schema
      - Design variant/version tracking
      - Design generation history table
      - Design tag and category indexing
  - id: phase-2
    title: Database Implementation
    needs: [phase-1]
    tasks:
      - Create Rust migrations
      - Implement asset CRUD commands
      - Migrate existing manifest data
  - id: phase-3
    title: UI Integration
    needs: [phase-2]
    tasks:
      - Update Asset Pipeline UI to use DB
      - Add search and filtering
      - Add batch operations
  - id: phase-4
    title: Pipeline Integration
    needs: [phase-3]
    tasks:
      - Wire generation pipeline to DB
      - Track generation history
      - Implement asset lineage
  - id: phase-5
    title: Default Selection & Non-Destructive Upgrades
    needs: [phase-4]
    tasks:
      - Add is_active flag and default_sticker_id
      - Implement non-destructive upgrade flow
      - UI for upgrade/degrade and default selection
---

# Asset Database Tracking System (Generated Assets)

> **Status:** Backlog
> **Priority:** 22
> **Created:** 2026-01-21
> **Depends on:** standee-asset-pipeline-rebuild (partial)
> **Scope:** AI-generated assets (standees, images, cutouts) - NOT sourced CC0 assets

## Context

AI-generated assets (standees, character images, cutouts) need durable tracking as production scales. Currently there's no persistent record of:
- What was generated
- What prompts produced what outputs
- Which variants belong to which base asset
- Generation costs and history

**Scope: Generated assets only**
- Standee images (OpenAI gpt-image)
- Blender cutouts (from standee PNGs)
- Character variants and colorways
- Token stickers and hex renders

**NOT in scope:**
- Sourced CC0 assets (Kenney, Quaternius, etc.) - those use the manifest
- Hand-modeled Blender assets

**Problems at scale (100s-1000s of generated assets):**
- No generation history or provenance tracking
- No relationships between variants/versions
- Can't query "show me all ghost-decker variants"
- Can't track costs per asset or per session
- No way to regenerate with same prompt

## Target Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Asset Database (PostgreSQL)                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  assets                    asset_variants                        │
│  ────────                  ───────────────                       │
│  id (uuid)                 id (uuid)                             │
│  slug (unique)             asset_id (FK)                         │
│  display_name              variant_type (albedo, normal, etc)    │
│  category                  file_path                             │
│  size_class                created_at                            │
│  created_at                                                      │
│  updated_at                asset_generations                     │
│                            ──────────────────                    │
│  asset_tags                id (uuid)                             │
│  ──────────                asset_id (FK)                         │
│  asset_id (FK)             prompt                                │
│  tag (string)              model_used                            │
│  (compound idx)            source_image_path                     │
│                            output_path                           │
│  asset_lineage             status (pending/complete/failed)      │
│  ─────────────             created_at                            │
│  child_id (FK)             completed_at                          │
│  parent_id (FK)            metadata (jsonb)                      │
│  relationship              cost_tokens                           │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Phase 1: Schema Design

- [ ] Design `assets` table:
  - `id` (UUID, primary key)
  - `slug` (unique, kebab-case identifier)
  - `display_name` (human-readable)
  - `category` (building, prop, npc, ice, vehicle, standee)
  - `size_class` (XS, S, M, L, XL, XXL)
  - `primary_path` (path to main GLB/PNG)
  - `source` (internal, kenney, sketchfab, etc.)
  - `license` (CC0, CC-BY, internal)
  - `attribution` (credit string)
  - `collider_type` (box, capsule, none)
  - `pivot` (base, center)
  - `scale` (float)
  - `created_at`, `updated_at`
  - `metadata` (JSONB for extensible fields)

- [ ] Design `asset_variants` table:
  - Links multiple files to one asset (albedo, normal, GLB, cutout, etc.)
  - Variant types: `source_image`, `albedo`, `normal`, `glb`, `cutout_glb`, `thumbnail`

- [ ] Design `asset_generations` table:
  - Tracks every AI generation attempt
  - Prompt, model, status, cost, timestamps
  - Links to asset and output path

- [ ] Design `asset_tags` table:
  - Many-to-many tag relationships
  - Indexed for fast filtering

- [ ] Design `asset_lineage` table:
  - Tracks parent-child relationships
  - Types: `derived_from`, `variant_of`, `upgraded_from`

## Phase 2: Database Implementation

- [ ] Create Rust migrations in `src-tauri/migrations/`
- [ ] Add sqlx queries for:
  - Create/read/update/delete assets
  - Search by tag, category, size_class
  - Get asset with all variants
  - Get generation history
- [ ] Create migration script for existing manifest:
  - Parse `assets/manifests/assets.json`
  - Insert into database
  - Preserve existing IDs as `legacy_id` field
- [ ] Add Tauri commands:
  - `asset_list`, `asset_get`, `asset_create`, `asset_update`
  - `asset_search`, `asset_by_tag`, `asset_by_category`
  - `generation_create`, `generation_complete`, `generation_history`

## Phase 3: UI Integration

- [ ] Update Asset Pipeline screen to query DB instead of manifest
- [ ] Add search/filter UI:
  - Search by name/slug
  - Filter by category, size_class, tags
  - Sort by created_at, name
- [ ] Add pagination for large lists
- [ ] Add batch operations:
  - Batch tag assignment
  - Batch category change
  - Batch delete
- [ ] Show generation history per asset
- [ ] Show variant files per asset

## Phase 4: Pipeline Integration

- [ ] Update Asset Image Gen to:
  - Create `asset_generations` record on start
  - Update record on completion/failure
  - Link output to asset record
- [ ] Update Blender cutout pipeline to:
  - Create variant record for cutout output
  - Link to parent asset
- [ ] Track token costs per generation
- [ ] Add lineage tracking:
  - When creating variant, link to source
  - When upgrading asset, preserve history

## Phase 5: Default Selection & Non-Destructive Upgrades

- [ ] Add `is_active` flag to variants (which sticker/image is currently used)
- [ ] Add `default_sticker_id` FK to character records
- [ ] Implement non-destructive upgrade flow:
  - `upgrade_of` relationship in lineage table
  - Low-res variant links to high-res upgrade
  - **Original never deleted** on upgrade
- [ ] UI: Show upgraded version when exists
  - Badge/indicator showing "upgraded from low-res"
  - Thumbnail shows high-res version
- [ ] UI: "Degrade" action to switch back to original low-res
  - Swaps `is_active` flag, doesn't delete anything
- [x] UI: Set default sticker per character (like setting default image)
- [ ] Query: Get active variant for asset (respects upgrade chain)

**Note:** Default sticker selection is currently stored in
`assets/standees/{id}/stickers/default.json` as a file-based stopgap until
the DB-backed `default_sticker_id` workflow is built.

```sql
-- Get active variant (upgraded if exists, else original)
SELECT v.* FROM asset_variants v
WHERE v.asset_id = $1
  AND v.is_active = true
ORDER BY v.created_at DESC
LIMIT 1;

-- Get upgrade chain for variant
SELECT * FROM asset_lineage
WHERE relationship = 'upgrade_of'
  AND (child_id = $1 OR parent_id = $1);
```

## Migration Strategy

1. **Keep manifest as fallback** during transition
2. **Dual-write** - write to both DB and manifest initially
3. **Read from DB** - UI reads from DB, manifest for validation
4. **Deprecate manifest** - once stable, stop writing to JSON

## Queries Needed

```sql
-- Find all standees
SELECT * FROM assets WHERE category = 'standee' ORDER BY created_at DESC;

-- Find assets by tag
SELECT a.* FROM assets a
JOIN asset_tags t ON a.id = t.asset_id
WHERE t.tag IN ('npc', 'character');

-- Get asset with variants
SELECT a.*, json_agg(v.*) as variants
FROM assets a
LEFT JOIN asset_variants v ON a.id = v.asset_id
WHERE a.slug = 'ghost-decker'
GROUP BY a.id;

-- Generation history for an asset
SELECT * FROM asset_generations
WHERE asset_id = $1
ORDER BY created_at DESC;

-- Assets pending generation
SELECT * FROM asset_generations
WHERE status = 'pending'
ORDER BY created_at ASC;
```

## Integration Points

| Component | Current | After DB |
|-----------|---------|----------|
| Asset Pipeline UI | Reads manifest | Queries DB |
| Asset Image Gen | Writes files only | Creates generation record |
| Blender cutout | Reads manifest | Queries DB, creates variant |
| World renderer | Reads manifest | Reads manifest (cached from DB) |
| Validation script | Reads manifest | Queries DB |

## Notes

- Uses existing omi-db PostgreSQL container on port 5433
- Migrations run automatically via `db::health_check()` on startup
- Consider adding pgvector for future image similarity search
- Asset thumbnails could be generated and stored for fast browsing
