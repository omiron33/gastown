---
title: Create AdminAssetPipelineScreen with tabbed layout
status: completed
bucket: Done
priority: 1
depends_on: [phase-3-02-implement-state-transitions]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 4
labels:
  - Feature:AssetPipeline
  - Phase:BulkUI
assignee: CodingAgent
---

Create the main UI screen with tabbed interface for asset management.

## Task
Create `src/app/screens/AdminAssetPipelineScreen.tsx` with:
- **Tabbed interface** with two main tabs:
  - "Suggested" - catalog assets awaiting generation/linking
  - "Linked" - assets integrated and connected to POIs/game objects
- Grid layout displaying assets based on active tab
- Theme selector dropdown

## Layout Structure
```
┌─────────────────────────────────────────────────────────┐
│ Asset Pipeline                         [Theme: ▾]       │
├─────────────────────────────────────────────────────────┤
│ [🎯 Suggested (72)]  [🔗 Linked (18)]                   │
├─────────────────────────────────────────────────────────┤
│ Filters: [Category ▾] [District ▾] [Status ▾] ...       │
├─────────────────────────────────────────────────────────┤
│ [Select All] [Select None]  Selected: 5                 │
│ [Generate Images] [Approve] [Generate Meshes] [Link]    │
├─────────────────────────────────────────────────────────┤
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐    │
│ │ [thumb]  │ │ [thumb]  │ │ [thumb]  │ │ [thumb]  │    │
│ │          │ │          │ │          │ │          │    │
│ │ npc_lira │ │ prop_ter │ │ bld_gate │ │ ice_watc │    │
│ │ _voss_a  │ │ minal_mi │ │ _distric │ │ her_a    │    │
│ │          │ │ ssion_a  │ │ t_a      │ │          │    │
│ │ Links to:│ │ Links to:│ │ Links to:│ │ Links to:│    │
│ │ poi_clin │ │ poi_miss │ │ gate_rep │ │ (none)   │    │
│ │          │ │ ion_boar │ │ o        │ │          │    │
│ │ [IMAGE]  │ │ [READY]  │ │ [CATLG]  │ │ [CATLG]  │    │
│ │   [Link] │ │   [Link] │ │   [Link] │ │          │    │
│ └──────────┘ └──────────┘ └──────────┘ └──────────┘    │
└─────────────────────────────────────────────────────────┘
```

## Tab Behavior
- **Suggested tab**: Shows assets with status < `integrated`
- **Linked tab**: Shows assets with status = `integrated` AND have POI/object linkage
- Tab counts update dynamically
- Filters apply within active tab

## Acceptance Criteria
- [ ] Tabbed interface with Suggested / Linked tabs
- [ ] Tab counts show asset totals
- [ ] Grid displays assets from catalog + state
- [ ] Theme selector in header
- [ ] Responsive grid layout (3-6 columns)
- [ ] Loading state while data loads

## Notes
- Start with Suggested tab active by default
- Use existing design patterns from AdminImageTo3DScreen
