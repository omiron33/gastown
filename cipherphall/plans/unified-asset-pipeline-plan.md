---
title: Unified Asset Pipeline - Standee & Tripo Integration
formula: unified-asset-pipeline
type: plan
version: 1
priority: 30
depends_on_plans:
  - blender-standee-cutout-integration
  - asset-database-tracking  # For durable tracking of generated assets at scale
convoy:
  name: "Unified Asset Pipeline"
  threat_level: standard
gates:
  - after: phase-3
    type: build
    command: "pnpm build"
  - after: phase-6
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

# Unified Asset Pipeline - Standee & Tripo Integration

> **Status:** Planned
> **Goal:** Merge standee cutout and Tripo mesh generation into a single pipeline UI with switchable output modes and filterable results.

## Outcomes
- Single Asset Image Gen screen handles both standee cutouts and Tripo 3D meshes
- User selects output mode: **Standee (Blender cutout)** or **3D Mesh (Tripo)**
- Results from both pipelines display in unified grid, filterable by type
- Same UI layout preserved - no separate screens for different asset types
- Cost tracking unified across both backends

## Current State

### Two Separate Screens
1. **AssetImageGenScreen** (`src/app/screens/AssetImageGenScreen.tsx`)
   - Codex-driven standee factory
   - Character-based workflow (batch config with CharacterSpec)
   - GPT-5.2 prompt orchestration → OpenAI image generation
   - No mesh/3D output currently

2. **AdminAssetPipelineScreen** (`src/app/screens/AdminAssetPipelineScreen.tsx`)
   - Catalog-based asset workflow (90 assets from enumerate script)
   - OpenAI image generation → Tripo mesh generation
   - Status-based progression (draft → image_queued → mesh_queued → integrated)
   - Tripo balance tracking and model selection

### Target: Unified Screen
Single screen where:
- Character specs OR catalog assets can be selected
- After image generation, user chooses output: Standee Cutout OR Tripo Mesh
- Both output types coexist in the result grid
- Filter bar allows showing: All | Standees | Meshes

---

## Architecture

### Output Mode Enum
```typescript
type AssetOutputMode = 'standee' | 'tripo' | 'both';

interface GenerationResult {
  characterId: string;
  imagePath: string;
  outputMode: AssetOutputMode;
  // Standee fields
  standeeCutoutStatus?: 'pending' | 'processing' | 'complete' | 'failed';
  blendPath?: string;
  // Tripo fields
  meshStatus?: 'pending' | 'processing' | 'complete' | 'failed';
  glbPath?: string;
  tripoTaskId?: string;
}
```

### Unified State
```typescript
interface UnifiedPipelineState {
  // Source selection
  sourceType: 'character' | 'catalog';
  selectedCharacter?: CharacterSpec;
  selectedCatalogAsset?: AssetRequirement;

  // Output mode
  outputMode: AssetOutputMode;

  // Results (both types intermingled)
  results: GenerationResult[];

  // Filter
  resultFilter: 'all' | 'standee' | 'tripo';
}
```

---

## Execution Phases

### Phase 1 – Database Unification
- [ ] Extend `image_runs` table with `output_mode` column (standee | tripo | both)
- [ ] Add `standee_cutout_status` and `blend_path` columns to `image_runs`
- [ ] Migration 0011: Add unified output tracking fields

**Migration SQL:**
```sql
ALTER TABLE image_runs
  ADD COLUMN IF NOT EXISTS output_mode TEXT DEFAULT 'tripo',
  ADD COLUMN IF NOT EXISTS standee_cutout_status TEXT,
  ADD COLUMN IF NOT EXISTS blend_path TEXT;

CREATE INDEX IF NOT EXISTS idx_image_runs_output_mode ON image_runs(output_mode);
```

### Phase 2 – Backend Commands
- [ ] Add `output_mode` parameter to existing image generation commands
- [ ] Create unified `generate_asset` command that routes to appropriate backend
- [ ] Integrate standee cutout queue from `blender-standee-cutout-integration-plan.md`

**Command Signature:**
```rust
#[tauri::command]
pub fn generate_asset(
    input: GenerateAssetInput,
    output_mode: String,  // "standee" | "tripo" | "both"
) -> Result<CommandResult<GenerateAssetResult>>
```

### Phase 3 – UI Mode Selector
- [ ] Add output mode toggle to AssetImageGenScreen toolbar
- [ ] Mode options: "Standee Cutout" | "3D Mesh (Tripo)" | "Both"
- [ ] Display appropriate cost estimate based on mode
- [ ] Show backend availability status (Blender / Tripo)

**UI Component:**
```tsx
<div className="asset-image-gen__mode-selector">
  <label>Output Mode</label>
  <select value={outputMode} onChange={e => setOutputMode(e.target.value)}>
    <option value="standee">Standee Cutout (Blender)</option>
    <option value="tripo">3D Mesh (Tripo) - {tripoBalance} credits</option>
    <option value="both">Both</option>
  </select>
</div>
```

### Phase 4 – Unified Results Grid
- [ ] Modify result cards to display output type badge
- [ ] Add filter bar: All | Standees | Meshes
- [ ] Show appropriate preview (PNG for standee, 3D viewer for mesh)
- [ ] Action buttons adapt to output type (Open in Blender / View GLB)

**Filter Bar:**
```tsx
<div className="asset-image-gen__result-filters">
  <button
    className={resultFilter === 'all' ? 'active' : ''}
    onClick={() => setResultFilter('all')}
  >
    All ({results.length})
  </button>
  <button
    className={resultFilter === 'standee' ? 'active' : ''}
    onClick={() => setResultFilter('standee')}
  >
    Standees ({results.filter(r => r.outputMode === 'standee').length})
  </button>
  <button
    className={resultFilter === 'tripo' ? 'active' : ''}
    onClick={() => setResultFilter('tripo')}
  >
    Meshes ({results.filter(r => r.outputMode === 'tripo').length})
  </button>
</div>
```

### Phase 5 – Cost & Status Unification
- [ ] Unified cost display showing both Tripo credits and estimated Blender time
- [ ] Combined status indicators for parallel processing
- [ ] Single progress view when "both" mode is selected

**Status Display:**
```tsx
{outputMode === 'both' && (
  <div className="asset-image-gen__dual-status">
    <div className="status-row">
      <span>Standee:</span>
      <StatusBadge status={result.standeeCutoutStatus} />
    </div>
    <div className="status-row">
      <span>3D Mesh:</span>
      <StatusBadge status={result.meshStatus} />
    </div>
  </div>
)}
```

### Phase 6 – Event System Integration
- [ ] Unified event listeners for both backends
- [ ] Single progress notification system
- [ ] Combined completion notifications

**Events:**
- `asset-generation-progress` - Unified progress event
- `asset-generation-complete` - Unified completion event
- Payload includes `outputMode` to differentiate

---

## File Changes Summary

| File | Action | Phase |
|------|--------|-------|
| `src-tauri/src/db/migrations.rs` | Add migration 0011 | 1 |
| `src-tauri/src/db/image_run.rs` | Add output_mode fields | 1 |
| `src-tauri/src/commands/mod.rs` | Add unified generate command | 2 |
| `src/app/screens/AssetImageGenScreen.tsx` | Add mode selector + filters | 3, 4 |
| `src/app/screens/AssetImageGenScreen.tsx` | Unified results grid | 4 |
| `src/styles.css` | Add mode selector + filter styles | 3, 4 |

---

## UI Layout (Preserved)

```
┌─────────────────────────────────────────────────────────────────┐
│ Header: Asset Image Gen                    [Codex Ready] [GPT]  │
├──────────┬──────────────────────────────────────────────────────┤
│          │  Toolbar: Name | Size | [Mode: Standee ▾] | Actions  │
│ Sidebar  ├──────────────────────────────────────────────────────┤
│          │                                                      │
│ Char 1 ● │  ┌─────────┐  ┌─────────┐  ┌─────────┐              │
│ Char 2   │  │ Preview │  │ Cards   │  │ Data    │              │
│ Char 3   │  │  (PNG)  │  │ Grid    │  │ Column  │              │
│ Char 4   │  │         │  │         │  │         │              │
│          │  └─────────┘  └─────────┘  └─────────┘              │
│          ├──────────────────────────────────────────────────────┤
│          │  Filter: [All] [Standees] [Meshes]                   │
│          │  Result Grid with type badges                        │
├──────────┴──────────────────────────────────────────────────────┤
│ Log Footer: [timestamp] Latest message                          │
└─────────────────────────────────────────────────────────────────┘
```

---

## Dependencies

- `blender-standee-cutout-integration-plan.md` - Blender queue processor (Phase 1-2 must complete first)
- `image-to-3d-pipeline-plan.md` - Existing Tripo integration (complete)
- `mesh_queue.rs` - Pattern for background processing

## Verification

1. **Generate standee only** - Select standee mode, generate, verify .blend output
2. **Generate mesh only** - Select Tripo mode, generate, verify .glb output
3. **Generate both** - Select both mode, verify parallel processing
4. **Filter results** - Toggle filters, verify correct filtering
5. **Cost tracking** - Verify Tripo credits and generation counts

---

## Risks & Mitigations

- **Blender unavailable** → Disable standee mode, show tooltip
- **Tripo out of credits** → Disable mesh mode, show balance warning
- **Long processing times** → Show clear progress for each backend
- **Mixed results confusing** → Clear type badges and preview differences

## Task Backlog

- [ ] Add batch mode selection for bulk generation
- [ ] Add preset configurations (standee-only for NPCs, mesh for props)
- [ ] Add cost comparison calculator
- [ ] Add output quality preview (standee = 2D flat, mesh = 3D rotatable)

## Parallel / Unblock Options

- Implement mode selector UI while backend integration completes
- Use existing Tripo flow as baseline, add standee as second path
- Stub Blender queue with mock responses for UI testing
