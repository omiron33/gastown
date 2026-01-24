---
title: Add detail panel with prompt preview and history
status: completed
bucket: Done
priority: 2
depends_on: [phase-4-04-implement-bulk-actions]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 4
labels:
  - Feature:AssetPipeline
  - Phase:BulkUI
assignee: CodingAgent
---

Add expandable detail panel for selected asset.

## Task
Create detail panel (sidebar or modal) showing:
- Full asset info (name, category, district, race)
- Complete prompt preview (with style prefix applied)
- Image preview (if generated)
- Mesh preview (GLB viewer if generated)
- State history timeline
- Individual action buttons

## Detail Panel Sections
```
┌─────────────────────────────────────┐
│ npc_lira_voss_a                 [X] │
├─────────────────────────────────────┤
│ Category: npc    District: hub      │
│ Race: elf        Priority: HIGH     │
├─────────────────────────────────────┤
│ [Image Preview]     [Mesh Preview]  │
│  1024x1024           12,431 tris    │
├─────────────────────────────────────┤
│ Prompt:                             │
│ ┌─────────────────────────────────┐ │
│ │ Create a stylized, low-poly... │ │
│ │ Elf metahuman: slender...      │ │
│ │ Character: Dr. Lira Voss...    │ │
│ └─────────────────────────────────┘ │
├─────────────────────────────────────┤
│ History:                            │
│ • 2026-01-13 10:00 - catalog        │
│ • 2026-01-13 10:15 - image_ready    │
│ • 2026-01-13 10:20 - image_approved │
├─────────────────────────────────────┤
│ [Regenerate Image] [Edit Prompt]    │
└─────────────────────────────────────┘
```

## Acceptance Criteria
- [ ] Click asset card opens detail panel
- [ ] Full prompt displayed with syntax highlighting
- [ ] Image preview at reasonable size
- [ ] GLB viewer for mesh preview (use existing component)
- [ ] History timeline shows all transitions
- [ ] Edit prompt and regenerate options

## Notes
