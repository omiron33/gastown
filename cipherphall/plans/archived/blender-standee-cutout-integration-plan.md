---
title: AI Image Gen → Blender Standee Cutout Integration
formula: blender-standee-cutout-integration
type: plan
version: 1
priority: 20
status: complete
convoy:
  name: "Blender Standee Pipeline"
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
    needs: [phase-1]
  - id: phase-4
    needs: [phase-2, phase-3]
---

# AI Image Gen → Blender Standee Cutout Integration

> **Status:** Complete
> **Goal:** After generating a standee PNG in Asset Image Gen, queue it to Blender for cookie-cutter processing to produce the final `.blend` model with honeycomb edges.

**Implementation Notes (2026-01-21):**
- Sticker generation now supports mini test variants + final upgrades with tiered storage under `assets/standees/{id}/stickers/{mini|final}` and tiered filenames.
- Sticker gallery modal added so cards open a full sticker preview grid instead of tiny badges.
- Sticker test runs now use `gpt-image-1.5` with `quality=low`, mapping to the `mini` tier; upgrades remain `quality=high` in `final`.
- Generate button now checks for existing image before running and creates a 4-sticker low-quality base set; sticker preview shows inline card grid with upgrade/delete actions.

## Outcomes
- User generates chibi PNG via OpenAI in Asset Image Gen screen
- User clicks "Queue to Blender" button to queue for processing
- Background processor runs `blender_standee_cutter.py` headlessly
- Outputs `factory_node_02_cutout_{id}.blend` with honeycomb edges
- UI shows cutout status and allows opening completed .blend files

## Scope
### In scope
- Database table for cutout job queue
- Background processor for Blender headless execution
- Tauri commands for queueing and checking job status
- Frontend button and event listeners in AssetImageGenScreen
- Error handling with retry support

### Out of scope
- Blender script modifications (using existing `blender_standee_cutter.py`)
- Manual Blender GUI workflows
- Automatic GLB export (manual step post-cutout)

## Assumptions & Constraints
- Blender is installed at `/Applications/Blender.app/Contents/MacOS/Blender`
- `scripts/blender_standee_cutter.py` exists and is tested
- Standee PNGs are saved to `assets/standees/{character_id}/albedo.png`
- PostgreSQL database is available (omi-db on port 5433)

## Dependencies
- `src-tauri/src/mesh_queue.rs` - pattern to follow for background processor
- `scripts/blender_standee_cutter.py` - Blender script to invoke
- `src/app/screens/AssetImageGenScreen.tsx` - UI integration point
- `src-tauri/src/db/migrations.rs` - migration location

## Architecture

Follows existing `mesh_queue.rs` pattern:
- Background thread polls for pending jobs every 5 seconds
- Executes Blender CLI: `/Applications/Blender.app/Contents/MacOS/Blender -b -P script.py`
- Emits Tauri events for UI progress updates
- Database tracks job status (pending → processing → complete/failed)

---

## Execution Phases

### Phase 1 – Database Schema {#phase-1}
- [x] Add migration 0013 for `standee_cutout_queue` table
- [x] Create `src-tauri/src/db/standee_cutout.rs` module with CRUD operations

**Migration SQL:**
```sql
CREATE TABLE IF NOT EXISTS standee_cutout_queue (
  id TEXT PRIMARY KEY,
  character_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  image_path TEXT NOT NULL,
  output_blend_path TEXT,
  error_message TEXT,
  retry_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cutout_queue_status ON standee_cutout_queue(status);
CREATE INDEX IF NOT EXISTS idx_cutout_queue_character ON standee_cutout_queue(character_id);
```

**DB Module Functions:**
- `insert(job: &StandeeCutoutJob) -> Result<()>`
- `get_next_pending() -> Result<Option<StandeeCutoutJob>>`
- `update_status(id: &str, status: &str, error: Option<&str>) -> Result<()>`
- `update_output_path(id: &str, path: &str) -> Result<()>`
- `list_by_character(character_id: &str) -> Result<Vec<StandeeCutoutJob>>`

### Phase 2 – Background Queue Processor {#phase-2}
- [x] Create `src-tauri/src/standee_cutout_queue.rs` module
- [x] Implement `start_cutout_queue_processor(app: tauri::AppHandle)`
- [x] Implement `run_blender_cutout(job: &StandeeCutoutJob) -> Result<CutoutOutput>`
- [x] Register processor in `src-tauri/src/main.rs` setup hook

**Key Implementation:**
```rust
pub fn start_cutout_queue_processor(app: tauri::AppHandle) {
    // Spawn background thread
    // Poll for pending jobs every 5 seconds
    // Execute Blender headless
    // Emit events: cutout-queue-progress, cutout-queue-complete
}

fn run_blender_cutout(job: &StandeeCutoutJob) -> Result<CutoutOutput> {
    // Build Python script arguments
    // Execute: blender --background --python script.py -- args
    // Parse stdout for success/failure
    // Return output paths
}
```

### Phase 3 – Tauri Commands {#phase-3}
- [x] Add `queue_standee_cutout` command
- [x] Add `list_cutout_jobs` command
- [x] Add `get_cutout_job` command
- [x] Register commands in `main.rs` invoke handler

**Command Signatures:**
```rust
#[tauri::command]
pub fn queue_standee_cutout(input: QueueCutoutInput) -> Result<CommandResult<QueueCutoutResult>>

#[tauri::command]
pub fn list_cutout_jobs(character_id: Option<String>) -> Result<CommandResult<Vec<StandeeCutoutJob>>>

#[tauri::command]
pub fn get_cutout_job(job_id: String) -> Result<CommandResult<Option<StandeeCutoutJob>>>
```

### Phase 4 – Frontend Integration {#phase-4}
- [x] Add cutout job state (implemented in AdminAssetPipelineScreen)
- [x] Add "Queue to Blender" functionality in pipeline UI
- [x] Add Tauri event listeners for progress/completion
- [x] Show cutout status and results

**State:**
```typescript
interface CutoutJobStatus {
  jobId: string;
  characterId: string;
  status: 'pending' | 'processing' | 'complete' | 'failed';
  blendPath?: string;
  error?: string;
}
const [cutoutJobs, setCutoutJobs] = useState<Map<string, CutoutJobStatus>>(new Map());
```

**Button:**
```tsx
{selectedResult?.imagePath && (
  <button
    className="asset-image-gen__btn"
    onClick={() => handleQueueCutout(selectedCharacter, selectedResult.imagePath)}
    disabled={cutoutJobs.get(selectedCharacter.id)?.status === 'processing'}
  >
    {cutoutJobs.get(selectedCharacter.id)?.status === 'processing'
      ? "Cutting..."
      : "Queue to Blender"}
  </button>
)}
```

---

## File Changes Summary

| File | Action | Phase |
|------|--------|-------|
| `src-tauri/src/db/migrations.rs` | Add migration 0010 | 1 |
| `src-tauri/src/db/standee_cutout.rs` | Create (DB ops) | 1 |
| `src-tauri/src/db/mod.rs` | Add module | 1 |
| `src-tauri/src/standee_cutout_queue.rs` | Create (background processor) | 2 |
| `src-tauri/src/lib.rs` | Add module | 2 |
| `src-tauri/src/commands/mod.rs` | Add 3 commands | 3 |
| `src-tauri/src/main.rs` | Register commands + start processor | 2, 3 |
| `src/app/screens/AssetImageGenScreen.tsx` | Add button + event handling | 4 |

---

## Verification

1. **Generate image** - Create standee via Asset Image Gen
2. **Queue cutout** - Click "Queue to Blender" button
3. **Monitor progress** - Check logs show processing started
4. **Verify output** - Confirm `assets/standees/{id}/factory_node_02_cutout_{id}.blend` created
5. **Open in Blender** - Verify model has honeycomb edges and correct cutout

---

## Key Files Reference

- **Pattern to follow:** `src-tauri/src/mesh_queue.rs`
- **Script to invoke:** `scripts/blender_standee_cutter.py`
- **Blender path:** `/Applications/Blender.app/Contents/MacOS/Blender`
- **Output location:** `assets/standees/{character_id}/factory_node_02_cutout_{id}.blend`

---

## Risks & Mitigations

- **Blender not installed** → Check path on startup, show warning in UI
- **Script fails silently** → Capture stderr, store in error_message field
- **Long processing time** → Background thread doesn't block UI, events show progress
- **Concurrent jobs** → Process one at a time (sequential queue)

## Task Backlog

- [x] Add batch processing for multiple standees (scripts/standee_batch_runner.py)
- [ ] Add automatic GLB export after cutout
- [ ] Add preview thumbnail generation
- [ ] Add retry button in UI for failed jobs

## Notes & Divergences
- Batch runner uses `scripts/blender_standee_headless.py` and outputs slab cutouts
  (`slab_cutout_oak_{id}.blend`) + GLB (`standee_{id}.glb`) instead of
  `factory_node_02_cutout_{id}.blend`.
- UI now runs a batch pipeline (prompt → image → remote mesh) via
  `run_standee_mesh_batch` instead of the DB queue in this plan.
- Asset Image Gen now includes single-character mesh generation (Gen Mesh) and
  batch selection UI to drive the pipeline from the character list.
- Remote batch runner now creates temp dirs with proper PowerShell quoting and
  fails non-zero if SCP copy steps fail (surfacing errors in the UI).
- Image-run mesh generation now routes standee images through
  `scripts/run-standee-headless.sh` → `scripts/blender_standee_headless.py`,
  applying the cardboard edge material and token sticker (when available).
- Mock labeling now uses an explicit allowlist so non-mock defaults (e.g. Neko Gal)
  are not forced to Mock in the DB or UI.
- New character creation now updates the list immediately after DB upsert, so the
  newly generated profile appears without requiring a reload.
- Standee full pipeline now auto-creates the hex token (if missing) and snaps the
  standee onto the token using the snap script logic (placement no longer manual).
- Standee full pipeline now exposes `run_full_standee_pipeline(...)` to run the
  token sticker + standee cutout + external snap in one call.

## Parallel / Unblock Options

- Implement database schema while designing UI integration
- Test Blender CLI invocation independently
- Stub the queue command to validate frontend flow

## Follow-Up Plan

Once this plan is complete, proceed to:
→ `unified-asset-pipeline-plan.md` - Merge standee cutout + Tripo mesh into single UI with switchable modes and filterable results.
