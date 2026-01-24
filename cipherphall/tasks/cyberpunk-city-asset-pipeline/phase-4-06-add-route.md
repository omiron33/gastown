---
title: Add route /admin/asset-pipeline to App.tsx
status: completed
bucket: Done
priority: 2
depends_on: [phase-4-01-create-admin-pipeline-screen]
plan: plans/cyberpunk-city-asset-pipeline-plan.md
phase: 4
labels:
  - Feature:AssetPipeline
  - Phase:BulkUI
assignee: CodingAgent
---

Register the new admin screen in the app router.

## Task
- Add route `/admin/asset-pipeline` to `src/App.tsx`
- Ensure admin-only access (if applicable)
- Add to admin navigation (if exists)

## Acceptance Criteria
- [ ] Route `/admin/asset-pipeline` renders AdminAssetPipelineScreen
- [ ] Navigation works from existing admin screens
- [ ] Back navigation works correctly

## Notes
