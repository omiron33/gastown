---
title: Implement Link button to auto-connect mesh to POI/game object
status: completed
bucket: Done
priority: 1
depends_on: [phase-4-07-implement-asset-card-naming]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 4
labels:
  - Feature:AssetPipeline
  - Phase:BulkUI
assignee: CodingAgent
---

Implement the Link button that connects approved meshes to game objects.

## Task
When user clicks "Link" button:
1. Copy mesh to `assets/exported/glb/{category}/`
2. Add/update entry in `assets/manifests/assets.json`
3. Update POI definition in `src/app/world/poi.ts` with new `assetId`
4. Move asset from "Suggested" tab to "Linked" tab
5. Update pipeline state to `integrated`

## Link Flow
```
User clicks [Link]
    ↓
Confirm dialog: "Link npc_lira_voss_a to poi_clinic_terminal?"
    ↓
Copy GLB: assets/generated/meshes/... → assets/exported/glb/npcs/npc_lira_voss_a.glb
    ↓
Update assets.json: add entry with all metadata
    ↓
Update poi.ts: set assetId for poi_clinic_terminal
    ↓
Update state: status = "integrated", linkedAt = timestamp
    ↓
Show success toast: "✓ Linked npc_lira_voss_a to poi_clinic_terminal"
    ↓
Asset moves to "Linked" tab
```

## POI Update Logic
```typescript
// Before
const HUB_NPCS: POI[] = [
  {
    id: "poi_clinic_terminal",
    type: "npc",
    assetId: "npc_blocky_a", // placeholder
    // ...
  },
];

// After linking
const HUB_NPCS: POI[] = [
  {
    id: "poi_clinic_terminal",
    type: "npc",
    assetId: "npc_lira_voss_a", // ← updated
    // ...
  },
];
```

## Implementation Options
1. **File write** - Direct AST manipulation of poi.ts (complex)
2. **Config file** - Separate poi-asset-mapping.json that runtime merges
3. **Code generation** - Generate poi.ts from template + mappings

Recommend option 2 (config file) for safety and simplicity.

## Config File Approach
```json
// assets/pipeline/poi-asset-links.json
{
  "poi_clinic_terminal": "npc_lira_voss_a",
  "poi_mission_board": "prop_terminal_mission_a",
  "gate_repo": "bld_district_gate_a"
}
```

Runtime: POI loader merges config with base definitions.

## Acceptance Criteria
- [ ] Link button visible only when mesh is approved/ready
- [ ] Confirmation dialog before linking
- [ ] GLB copied to correct export folder
- [ ] Manifest entry created/updated
- [ ] POI-asset mapping saved (config or code)
- [ ] Asset moves to Linked tab
- [ ] Success/error feedback shown

## Notes
- Consider bulk link for multiple selected assets
- Handle case where POI doesn't exist yet
- Log all link operations for audit
