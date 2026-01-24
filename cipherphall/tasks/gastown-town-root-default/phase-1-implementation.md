---
title: Default town root to current repo
status: complete
bucket: Done
priority: 1
depends_on: []
plan: plans/gastown-town-root-default-plan.md
phase: 1
labels:
  - Feature:Orchestration
  - Phase:GastownDefault
  - Assignee:CodingAgent
assignee: CodingAgent
---

Default town root to the current working directory when not specified.

## Acceptance Criteria
- [x] CLI uses CWD as town root fallback.
- [x] Tauri init uses CWD as town root fallback.
