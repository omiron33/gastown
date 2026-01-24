---
title: Implement bulk actions (Generate, Approve, Integrate)
status: completed
bucket: Done
priority: 1
depends_on: [phase-4-03-implement-bulk-selection]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 4
labels:
  - Feature:AssetPipeline
  - Phase:BulkUI
assignee: CodingAgent
---

Implement bulk action handlers for the selection.

## Task
Implement action buttons:

### Generate Images
- Filter selected to `catalog` or `draft` status
- For each: call OpenAI image generation
- Update state to `image_queued` → `image_ready`
- Show progress indicator

### Approve Images
- Filter selected to `image_ready` status
- Update state to `image_approved`
- Record approval timestamp

### Generate Meshes
- Filter selected to `image_approved` status
- Queue mesh generation (Tripo or Object Capture)
- Update state to `mesh_queued` → `mesh_ready`
- Handle failures (Tripo 400 errors) with retry option

### Approve Meshes
- Filter selected to `mesh_ready` status
- Update state to `mesh_approved`

### Integrate
- Filter selected to `mesh_approved` status
- Copy GLB to exports, update manifest
- Update state to `integrated`

## Acceptance Criteria
- [ ] Each action only processes valid-status assets
- [ ] Progress indicator during async operations
- [ ] Error handling with clear messages
- [ ] State updates reflected in grid immediately
- [ ] Confirmation dialog for destructive actions

## Notes
- Tripo API can fail with 400 - add retry button
- Consider parallel processing for speed
