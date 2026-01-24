---
title: Implement bulk selection with checkboxes
status: completed
bucket: Done
priority: 1
depends_on: [phase-4-02-implement-filters]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 4
labels:
  - Feature:AssetPipeline
  - Phase:BulkUI
assignee: CodingAgent
---

Add bulk selection functionality to asset grid.

## Task
Implement selection system:
- Individual checkbox per asset card
- "Select All" selects visible (filtered) assets
- "Select None" clears selection
- Selection count displayed
- Selection persists across filter changes (for visible items)

## Selection Actions
Based on selection status, enable/disable actions:
- "Generate Images" - enabled if any selected are in `catalog` or `draft`
- "Approve Images" - enabled if any selected are in `image_ready`
- "Generate Meshes" - enabled if any selected are in `image_approved`
- "Approve Meshes" - enabled if any selected are in `mesh_ready`
- "Integrate" - enabled if any selected are in `mesh_approved`

## Acceptance Criteria
- [ ] Checkbox toggles individual selection
- [ ] Select All/None work with filtered view
- [ ] Selection count updates in real-time
- [ ] Action buttons enable/disable based on selection
- [ ] Shift+click for range selection

## Notes
