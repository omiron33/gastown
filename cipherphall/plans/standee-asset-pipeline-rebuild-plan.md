---
title: Standee Asset Pipeline Rebuild
formula: standee-asset-pipeline-rebuild
type: plan
version: 1
priority: 15
convoy:
  name: "Standee Asset Pipeline Rebuild"
  threat_level: standard
gates:
  - after: phase-5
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
  - id: phase-5
    needs: [phase-4]
  - id: phase-6
    needs: [phase-5]
---

# Standee Asset Pipeline Rebuild

> **Status:** In Progress (Phase 3 Complete)
> **Goal:** Reset the asset pipeline from Tripo-first 3D mesh generation to standee-first 2D cutout workflow, where image generation feeds Blender cutout processing with optional mesh generation as a secondary path.

## Outcomes
- Asset Pipeline defaults to standee generation (image → cutout → .blend)
- Tripo mesh generation becomes opt-in for specific asset types (props needing full 3D)
- UI reflects standee-first workflow with cutout status badges
- Clear deprecation of Tripo-only UI elements and state paths
- Catalog updated with standee size classes and footprint rules

---

## ✅ Phase 1: Pipeline Reset + Standee-First Spec [COMPLETE]

### 1.1 Current Asset Pipeline Inventory

**Screens (3 active):**

| Screen | File | Purpose | Primary Backend |
|--------|------|---------|-----------------|
| Admin Asset Pipeline | `src/app/screens/AdminAssetPipelineScreen.tsx` | Catalog-based asset workflow (90+ assets) | Tripo mesh |
| Admin Image-to-3D | `src/app/screens/AdminImageTo3DScreen.tsx` | Direct image-to-3D conversion | Tripo mesh |
| Asset Image Gen | `src/app/screens/AssetImageGenScreen.tsx` | Character standee factory | Blender cutout |

**Pipeline State Flow (Current):**
```
new → draft → image_queued → image_ready → image_approved →
mesh_queued → mesh_ready → mesh_approved → integrated
```

**Pipeline State Flow (Standee-First):**
```
new → draft → image_queued → image_ready → image_approved →
cutout_queued → cutout_ready → cutout_approved → integrated
                    ↘ (optional)
              mesh_queued → mesh_ready → mesh_approved
```

**Jobs/Queues:**
- `mesh_queue.rs` - Background Tripo mesh processing
- `standee_cutout_queue` (planned) - Background Blender cutout processing

**Tripo-Specific Integration Points:**
- `getTripoBalance()` - API balance check
- `generateMeshStub()` - Mesh generation via Tripo
- `tripoModel` state (turbo, v2.5, v3)
- Budget tracking (10,000 credits default)

### 1.2 Tripo Retirement Strategy

**Phase-Out Approach:** Soft deprecation - Tripo paths remain available but hidden by default.

1. **Hide mesh generation UI** - Remove "Generate Meshes" bulk action from default view
2. **Add asset type filter** - Show mesh option only for `category: prop` or tagged `needs-3d-mesh`
3. **Budget tracking freeze** - Stop incrementing Tripo budget counters for standee workflow
4. **Preserve data** - Existing mesh data/paths remain in database for integrated assets

**State Cleanup:**
- Assets in `mesh_queued`/`mesh_ready`/`mesh_approved` states: Review and either complete or reset to `image_approved`
- No automatic migration - manual review required for in-flight assets

### 1.3 Tripo Deprecation List

**UI Elements to Remove/Hide:**

| Element | File | Action |
|---------|------|--------|
| Tripo Balance display | `AdminAssetPipelineScreen.tsx:707-733` | Hide unless mesh mode enabled |
| "Generate Meshes" bulk button | `AdminAssetPipelineScreen.tsx:826-830` | Remove from default bulk actions |
| Mesh generation modal | `AdminAssetPipelineScreen.tsx:952-997` | Gate behind `needs-3d-mesh` filter |
| `tripoModel` selector | `AdminAssetPipelineScreen.tsx:961-970` | Move to advanced settings |
| Mesh status filter options | `AdminAssetPipelineScreen.tsx:793-796` | Replace with cutout statuses |

**State Manager Changes:**

| Function | File | Action |
|----------|------|--------|
| `canGenerateMesh()` | `stateManager.ts:668-687` | Add `needs3DMesh` guard |
| `queueMeshGeneration()` | `stateManager.ts:692-727` | Require explicit opt-in |
| `completeMeshGeneration()` | `stateManager.ts:733-792` | Keep for legacy/prop assets |

**Type Changes:**

| Type | File | Action |
|------|------|--------|
| `AssetStatus` | `types.ts:167-176` | Add `cutout_queued`, `cutout_ready`, `cutout_approved` |
| `MeshBackend` | `types.ts:178` | Add `blender_cutout` option |

### 1.4 Standee Generation Requirements

**Source Image Spec:**
- **Resolution:** 1024×1536 (2:3 portrait ratio)
- **Format:** PNG with alpha transparency
- **Background:** Fully transparent
- **Style:** Chibi cyberpunk, consistent art direction

**Size Classes:**

| Size Class | PNG Resolution | World Units (W×H) | Hex Footprint | Use Case |
|------------|---------------|-------------------|---------------|----------|
| `small` | 768×1152 | 0.6×0.9 | 1 hex | Small props, ICE nodes |
| `standard` | 1024×1536 | 0.8×1.2 | 1 hex | NPCs, standard characters |
| `large` | 1280×1920 | 1.0×1.5 | 1 hex (overflow) | Elites, named NPCs |
| `huge` | 1536×2304 | 1.2×1.8 | 2 hex | Bosses, large creatures |

**Hex Token Base (from `standee-token-spec.md`):**
- Flat-to-flat width: `0.4857342541`
- Point-to-point height: `0.5608776212`
- Token thickness: `0.0366363730`
- Orientation: Pointy-top

**Combat Standee Config (from `combat/standees/types.ts`):**
```typescript
STANDEE_CONFIG = {
  width: 0.8,           // World units
  height: 1.2,          // World units
  thickness: 0.05,      // Cardboard fake 3D
  baseHeight: 0.02,     // Above ground
  bobAmplitude: 0.02,   // Idle animation
}
```

### 1.5 Standee-First Pipeline Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         STANDEE-FIRST PIPELINE                          │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌──────────┐    ┌──────────────┐    ┌──────────────┐                  │
│  │ CATALOG  │───▶│ PROMPT BUILD │───▶│ IMAGE GEN    │                  │
│  │ (asset)  │    │ (GPT-5.2)    │    │ (OpenAI)     │                  │
│  └──────────┘    └──────────────┘    └──────┬───────┘                  │
│                                              │                          │
│                                              ▼                          │
│                                       ┌──────────────┐                  │
│                                       │ PNG REVIEW   │                  │
│                                       │ (approve/    │                  │
│                                       │  regenerate) │                  │
│                                       └──────┬───────┘                  │
│                                              │                          │
│                        ┌─────────────────────┴─────────────────────┐   │
│                        ▼                                           ▼   │
│                 ┌──────────────┐                           ┌───────────┐│
│                 │ BLENDER      │                           │ TRIPO 3D  ││
│                 │ CUTOUT       │                           │ (opt-in)  ││
│                 │ (default)    │                           │ props only││
│                 └──────┬───────┘                           └─────┬─────┘│
│                        │                                         │      │
│                        ▼                                         ▼      │
│                 ┌──────────────┐                           ┌───────────┐│
│                 │ .blend +     │                           │ .glb mesh ││
│                 │ GLB export   │                           │           ││
│                 └──────┬───────┘                           └─────┬─────┘│
│                        │                                         │      │
│                        └────────────────────┬────────────────────┘      │
│                                             ▼                           │
│                                      ┌──────────────┐                   │
│                                      │ MANIFEST     │                   │
│                                      │ INTEGRATION  │                   │
│                                      └──────────────┘                   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

**Stage Transitions:**

| From | To | Trigger | Backend |
|------|-----|---------|---------|
| `new` | `draft` | Manual or auto | - |
| `draft` | `image_queued` | "Generate Image" button | OpenAI |
| `image_queued` | `image_ready` | Image generation complete | - |
| `image_ready` | `image_approved` | Manual approval | - |
| `image_approved` | `cutout_queued` | "Queue to Blender" (default) | Blender |
| `image_approved` | `mesh_queued` | "Generate 3D Mesh" (opt-in) | Tripo |
| `cutout_queued` | `cutout_ready` | Blender processing complete | - |
| `cutout_ready` | `cutout_approved` | Manual approval | - |
| `cutout_approved` | `integrated` | Manifest integration | - |

- [x] Inventory current asset pipeline screens, jobs, and Tripo-only paths.
- [x] Define how to clear or retire existing Tripo-only pipeline state (statuses, records, UI).
- [x] Define explicit deprecation list for Tripo-first generation (no default mesh queue).
- [x] Finalize standee generation requirements and size classes.
- [x] Document standee-first pipeline flow (image -> cutout -> optional mesh).

---

## Phase 2: Regenerate Asset Catalog (Standee v1)

### Asset Record Schema

```typescript
interface StandeeAssetRecord {
  id: string;                    // e.g., "npc_named_lira_a"
  displayName: string;           // e.g., "Lira (Named NPC)"
  category: AssetCategory;       // building | prop | npc | ice | environment | marker
  subcategory?: string;          // e.g., "named" | "generic" | "boss"

  // Standee-specific
  sizeClass: SizeClass;          // small | standard | large | huge
  hexFootprint: number;          // 1 or 2 hexes

  // Prompt
  basePrompt: string;
  race?: string;                 // For NPCs
  district?: string;

  // Pipeline flags
  needs3DMesh: boolean;          // True for props needing full 3D

  // Tags
  tags: string[];
  priority: AssetPriority;
}

type SizeClass = "small" | "standard" | "large" | "huge";
```

- [ ] Confirm the asset record schema and required fields.
- [ ] Validate the catalog list against current world, hex, and movement plans.
- [ ] Export catalog to a JSON asset list for pipeline consumption.

---

## ✅ Phase 3: Pipeline Data Model Updates

### New Status Types

```typescript
type AssetStatus =
  | "new"
  | "draft"
  | "image_queued"
  | "image_ready"
  | "image_approved"
  // Standee cutout path (default)
  | "cutout_queued"
  | "cutout_ready"
  | "cutout_approved"
  // Mesh path (opt-in for props)
  | "mesh_queued"
  | "mesh_ready"
  | "mesh_approved"
  // Terminal
  | "integrated";
```

### State Entry Extensions

```typescript
interface AssetStateEntry {
  // ... existing fields ...

  // Standee cutout tracking
  cutoutJobId: string | null;
  cutoutStatus: "pending" | "processing" | "ready" | "failed" | "approved" | null;
  cutoutBlendPath: string | null;
  cutoutGlbPath: string | null;
  cutoutApprovedAt: string | null;

  // Size class
  sizeClass: SizeClass;
  hexFootprint: number;
}
```

- [x] Extend asset pipeline types to store standee metadata and variants.
- [x] Update pipeline state manager to load standee catalog fields.
- [x] Add standee generation status states (image queued, cutout queued, cutout ready).
- [x] Map standee size classes to hex footprint rules.

---

## Phase 4: Admin Asset Pipeline UI - Standee Generation

### UI Changes

1. **Replace default action:** "Generate Meshes" → "Queue Cutouts"
2. **Add cutout status badges:** `cutout_queued`, `cutout_ready`, `cutout_approved`
3. **Add size class indicator:** Show size class badge on asset cards
4. **Hide Tripo balance:** Only show when filtering for `needs3DMesh` assets
5. **Add cutout preview:** Show .blend/.glb paths and "Open in Blender" button

- [ ] Replace Tripo balance/mesh UI with standee generation controls.
- [ ] Integrate prompt editor and per-asset prompt overrides.
- [ ] Surface standee image previews, selection, and approval controls.
- [ ] Add queue-to-Blender cutout actions and status badges.

---

## ✅ Phase 5: Batch CRUD + Parity with Asset Image Gen [COMPLETE]

- [x] Add batch selection and bulk generation controls.
- [x] Mirror prompt history, prompt detail view, and edit flows.
- [x] Support batch updates to size class, variants, tags, and prompt core.
- [x] Add bulk reset, bulk approve, and batch queue-to-cutout actions.

---

## ✅ Phase 6: Migration + Validation [COMPLETE]

- [x] Migrate existing catalog entries to standee schema.
- [x] Ensure pipeline state reflects standee-only statuses.
- [x] Validate JSON catalog load in Admin Asset Pipeline screen.
- [x] Run `pnpm build` gate and document any regressions.

### Migration Summary

**Catalog Migration (91 entries):**
- Added `sizeClass`: small (17), standard (38), large (27), huge (9)
- Added `hexFootprint`: 1 hex (82), 2 hex (9 huge entries)
- Added `needs3DMesh`: true (26 for buildings/environment), false (65 for standees)
- Updated catalog version to 2.0.0

**UI Updates:**
- Added cutout status labels: Cutout Queued, Cutout Ready, Cutout Approved
- Added cutout status filter options to Admin Asset Pipeline screen
- Fixed manifest integration CategoryMapping for standee categories

**Build Gate:** Passed (TypeScript + Vite build successful)

---

## File Changes Summary

| File | Action | Phase |
|------|--------|-------|
| `plans/standee-asset-pipeline-rebuild-plan.md` | Create | 1 |
| `src/app/assetPipeline/types.ts` | Add cutout statuses, size classes | 3 |
| `src/app/assetPipeline/stateManager.ts` | Add cutout tracking functions | 3 |
| `src/app/screens/AdminAssetPipelineScreen.tsx` | UI overhaul | 4 |
| `public/pipeline/asset-catalog.json` | Add standee fields | 2 |
| `src-tauri/src/db/migrations.rs` | Add cutout fields migration | 3 |

---

## Dependencies

- `blender-standee-cutout-integration-plan.md` - Blender queue processor
- `unified-asset-pipeline-plan.md` - Future unified screen
- `standee-token-spec.md` - Hex grid alignment rules
- `combat/standees/types.ts` - Runtime standee config

---

## Risks & Mitigations

- **In-flight mesh assets** → Manual review before migration, preserve existing data
- **Blender unavailable** → Fallback to image-only workflow with warning
- **Size class mismatch** → Validate against hex grid constants at catalog import
- **UI complexity** → Progressive disclosure, hide advanced options by default

---

## Backlog / Future Work

- [ ] **User verification of Phase 5-6 UI** - Test batch mode, cutout workflow, and filter persistence once gen workflows are fully updated
- [ ] Wire up actual Blender cutout queue backend (currently UI-only state transitions)
- [ ] Add cutout preview thumbnails to asset cards
- [ ] Implement "Open in Blender" button for cutout assets

---

## Related Documentation

- [Standee Generation System](../docs/standee-generation.md)
- [Standee Token Spec](../docs/standee-token-spec.md)
- [Blender Standee Workflow](../docs/blender-standee-workflow.md)
- [Unified Asset Pipeline Plan](./unified-asset-pipeline-plan.md)
