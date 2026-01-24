---
title: Test theme loading and switching in isolation
status: completed
bucket: Done
priority: 2
depends_on: [phase-1-04-create-theme-index]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 1
labels:
  - Feature:AssetPipeline
  - Phase:ThemingFoundation
assignee: CodingAgent
---

Verify theming system works correctly before integration.

## Task
Test the theme system:
- Load default Cipherphall theme
- Switch between themes
- Verify prompt building with race/district combos
- Test localStorage persistence

## Acceptance Criteria
- [ ] `getActiveTheme()` returns Cipherphall theme by default
- [ ] `buildAssetPrompt()` generates correct prompts for each race
- [ ] Theme survives page reload (localStorage)
- [ ] No console errors on load

## Notes
