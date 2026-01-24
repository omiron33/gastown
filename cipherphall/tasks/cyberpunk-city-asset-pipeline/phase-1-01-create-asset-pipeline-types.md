---
title: Create asset pipeline types
status: done
bucket: Done
priority: 1
depends_on: []
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 1
labels:
  - Feature:AssetPipeline
  - Phase:ThemingFoundation
assignee: CodingAgent
---

Create TypeScript types for the asset pipeline theming system.

## Task
Create `src/app/assetPipeline/types.ts` with types for:
- Theme definitions (AssetTheme)
- Race definitions (RaceDefinition)
- Visual styles (VisualStyle)
- District definitions (ThemeDistrict)
- Asset catalog (AssetRequirement, AssetCatalog)
- Pipeline state (AssetStatus, AssetStateEntry, PipelineState)

## Acceptance Criteria
- [x] Theme system types defined
- [x] Race definitions support Shadowrun metahumans
- [x] Pipeline state machine types defined
- [x] Types exported from module

## Evidence
- `src/app/assetPipeline/types.ts`

## Notes
- 2026-01-13: Completed. Full type system created with theming, races, districts, and state management.
