---
title: Implement filter controls for asset grid
status: completed
bucket: Done
priority: 1
depends_on: [phase-4-01-create-admin-pipeline-screen]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 4
labels:
  - Feature:AssetPipeline
  - Phase:BulkUI
assignee: CodingAgent
---

Add filtering capabilities to the asset grid.

## Task
Implement filter dropdowns:
- Category: building, prop, npc, ice, environment
- District: hub, industrial, corporate, slums
- Status: catalog, draft, image_ready, image_approved, mesh_ready, mesh_approved, integrated
- Priority: critical, high, medium, low
- Race (for NPCs): human, elf, ork, dwarf, troll
- Text search: matches displayName

## Filter Logic
- Filters are AND combined
- Empty filter = show all
- URL sync for shareable filter states

## Acceptance Criteria
- [ ] All filter dropdowns functional
- [ ] Filters combine with AND logic
- [ ] Text search filters by name
- [ ] Filter state persists on page navigation
- [ ] "Clear Filters" button

## Notes
