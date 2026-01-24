---
title: Create Cipherphall theme with races, styles, districts
status: done
bucket: Done
priority: 1
depends_on: [phase-1-01-create-asset-pipeline-types]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 1
labels:
  - Feature:AssetPipeline
  - Phase:ThemingFoundation
assignee: CodingAgent
---

Create the default Cipherphall theme with Shadowrun-inspired settings.

## Task
Create `src/app/assetPipeline/themes/cipherphall.ts` with:
- 5 metahuman races (Human, Elf, Ork, Dwarf, Troll)
- Visual styles (Kenney base, Cyberpunk Quaternius, Tech-Magic)
- 4 districts (Hub, Industrial, Corporate, Slums)
- Prompt templates (NPC pose, building framing, prop framing)
- Category defaults (triangle budgets, texture budgets)
- Helper functions (buildAssetPrompt, getRaceById, etc.)

## Acceptance Criteria
- [x] All 5 Shadowrun races defined with physical traits
- [x] Visual styles match low-poly aesthetic
- [x] Districts have mood descriptions
- [x] Prompt builder combines style + race + district
- [x] Scale modifiers correct (dwarf 0.7, troll 1.5)

## Evidence
- `src/app/assetPipeline/themes/cipherphall.ts`

## Notes
- 2026-01-13: Completed. Full theme with races, styles, districts, and prompt building.
