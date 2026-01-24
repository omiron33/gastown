---
title: Add asset card with naming convention display and link target info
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

Implement asset card component with naming convention and link info display.

## Task
Create `AssetPipelineCard.tsx` showing:
- Asset ID following naming convention
- Human-readable display name
- Category and district badges
- Link target info (what POI/object it connects to)
- Status badge
- Link button (when mesh is ready)

## Naming Convention
```
{category}_{descriptor}_{variant}

Categories:
- bld_ = building
- prop_ = prop
- npc_ = character
- ice_ = enemy/ICE
- env_ = environment
- eth_ = ether structure

Examples:
- npc_lira_voss_a      → "Dr. Lira Voss" (Elf, Clinic Doctor)
- prop_terminal_mission_a → "Mission Terminal"
- bld_district_gate_a  → "District Gate"
- ice_watcher_a        → "Watcher ICE"
```

## Card Layout
```
┌────────────────────────┐
│ ☐  [Thumbnail/Preview] │
├────────────────────────┤
│ npc_lira_voss_a        │  ← ID (monospace, copyable)
│ Dr. Lira Voss          │  ← Display name
│ [NPC] [Hub] [Elf]      │  ← Category, district, race badges
├────────────────────────┤
│ 🔗 Links to:           │
│   poi_clinic_terminal  │  ← POI/object connection
│   (Clinic NPC)         │  ← Connection description
├────────────────────────┤
│ [MESH READY]    [Link] │  ← Status + action
└────────────────────────┘
```

## Link Target Display
- Show linked POI ID if defined in `linkedPoiIds`
- Show description of what the link does
- If no link target, show "(No link target defined)"
- Multiple links show as list

## Acceptance Criteria
- [ ] Asset ID displayed in monospace font
- [ ] Display name is human-readable
- [ ] Category/district/race badges visible
- [ ] Link target info clearly shown
- [ ] Link button visible when mesh_approved or integrated
- [ ] Card is selectable (checkbox)

## Notes
- Make ID copyable on click
- Consider tooltip for full prompt preview
