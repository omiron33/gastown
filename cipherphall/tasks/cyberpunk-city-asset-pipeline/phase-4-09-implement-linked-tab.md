---
title: Implement Linked tab showing integrated assets with POI connections
status: completed
bucket: Done
priority: 1
depends_on: [phase-4-08-implement-link-button]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 4
labels:
  - Feature:AssetPipeline
  - Phase:BulkUI
assignee: CodingAgent
---

Implement the "Linked" tab showing all integrated and connected assets.

## Task
Create Linked tab view showing:
- All assets with status = `integrated`
- Their POI/object connections
- Quick actions (unlink, re-generate, view in world)

## Linked Tab Layout
```
┌─────────────────────────────────────────────────────────┐
│ [Suggested (54)]  [🔗 Linked (36)]                      │
├─────────────────────────────────────────────────────────┤
│ Filter: [Category ▾] [District ▾]  Search: [____]       │
├─────────────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────────┐   │
│ │ npc_lira_voss_a                                  │   │
│ │ Dr. Lira Voss                    [NPC] [Hub]     │   │
│ │ ─────────────────────────────────────────────────│   │
│ │ 🔗 poi_clinic_terminal (Clinic NPC Position)     │   │
│ │ 📁 assets/exported/glb/npcs/npc_lira_voss_a.glb  │   │
│ │ 📅 Linked: 2026-01-13 10:30                      │   │
│ │ ─────────────────────────────────────────────────│   │
│ │ [View in World] [Unlink] [Regenerate]            │   │
│ └──────────────────────────────────────────────────┘   │
│                                                         │
│ ┌──────────────────────────────────────────────────┐   │
│ │ prop_terminal_mission_a                          │   │
│ │ Mission Board Terminal           [Prop] [Hub]    │   │
│ │ ─────────────────────────────────────────────────│   │
│ │ 🔗 poi_mission_board (Mission Board Kiosk)       │   │
│ │ 📁 assets/exported/glb/props/prop_terminal_...   │   │
│ │ 📅 Linked: 2026-01-13 09:15                      │   │
│ │ ─────────────────────────────────────────────────│   │
│ │ [View in World] [Unlink] [Regenerate]            │   │
│ └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

## Card Information
- Asset ID and display name
- Category and district badges
- Linked POI ID and description
- File path to exported GLB
- Link timestamp
- Quick actions

## Quick Actions
- **View in World**: Navigate to asset in 3D world view
- **Unlink**: Remove POI connection, move back to Suggested tab
- **Regenerate**: Re-run mesh generation (keeps link target)

## Acceptance Criteria
- [ ] Tab shows only integrated assets
- [ ] Each card shows POI connection details
- [ ] File path is visible and copyable
- [ ] Link timestamp displayed
- [ ] View in World navigates to 3D scene
- [ ] Unlink moves asset back to Suggested
- [ ] Regenerate triggers new mesh generation

## Notes
- Consider list view option for Linked tab (more info density)
- Sort by link date (most recent first) by default
