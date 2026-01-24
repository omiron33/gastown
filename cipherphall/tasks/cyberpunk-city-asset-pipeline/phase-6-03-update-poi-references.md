---
title: Update POI assetId references for linked assets
status: completed
bucket: Done
priority: 2
depends_on: [phase-6-01-create-manifest-integration]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 6
labels:
  - Feature:AssetPipeline
  - Phase:MeshIntegration
assignee: CodingAgent
---

Update POI definitions to use new asset IDs.

## Task
When asset is integrated and has `linkedPoiIds`:
- Find POI definitions in `src/app/world/poi.ts`
- Update `assetId` field to new asset ID
- Generate update suggestions (manual or automated)

## POI → Asset Mappings
```typescript
const POI_ASSET_MAPPINGS: Record<string, string> = {
  "poi_mission_board": "prop_terminal_mission_a",
  "poi_clinic_terminal": "prop_terminal_clinic_a",
  "poi_vendor_terminal": "prop_terminal_vendor_a",
  "poi_loadout": "prop_terminal_loadout_a",
  "poi_ops_terminal": "prop_terminal_ops_a",
  "npc_rook_vance": "npc_rook_vance_a",
  "npc_yard_runner": "npc_yard_runner_a",
  "npc_lira": "npc_lira_voss_a",
  "npc_vendor": "npc_vendor_a",
};
```

## Implementation Options
1. **Manual**: Generate diff/suggestion for developer to apply
2. **Automated**: AST transform on poi.ts (complex)
3. **Config file**: Separate POI-asset mapping JSON

## Acceptance Criteria
- [ ] linkedPoiIds in catalog connect to POI definitions
- [ ] Clear output showing which POIs need update
- [ ] Optional: automated update of poi.ts
- [ ] POIs render new assets after update

## Notes
- Start with manual/suggestion approach
- Consider separate mapping config for flexibility
