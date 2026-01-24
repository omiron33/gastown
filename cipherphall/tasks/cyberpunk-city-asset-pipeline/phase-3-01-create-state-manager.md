---
title: Create state manager for asset generation workflow
status: completed
bucket: Done
priority: 1
depends_on: [phase-2-03-validate-catalog-no-duplicates]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 3
labels:
  - Feature:AssetPipeline
  - Phase:StateManagement
assignee: CodingAgent
---

Create state management for tracking asset generation progress.

## Task
Create `src/app/assetPipeline/stateManager.ts` with:
- State loading/saving to `assets/pipeline/generation-state.json`
- Individual asset state updates
- Bulk state updates for batch operations
- State history tracking for audit trail

## State Machine
```
catalog → draft → image_queued → image_ready → image_approved
       → mesh_queued → mesh_ready → mesh_approved → integrated
```

## State Entry Structure
```typescript
{
  assetId: string;
  themeId: string;
  status: AssetStatus;
  imageRunId: string | null;
  imagePath: string | null;
  meshBackend: "tripo" | "meshy" | null;
  meshPath: string | null;
  manifestEntryId: string | null;
  history: StateHistoryEntry[];
}
```

## Acceptance Criteria
- [ ] `loadPipelineState()` reads from JSON file
- [ ] `savePipelineState()` writes to JSON file
- [ ] `updateAssetState()` updates single asset with history
- [ ] `bulkUpdateStatus()` updates multiple assets
- [ ] State file created on first run if missing

## Notes
