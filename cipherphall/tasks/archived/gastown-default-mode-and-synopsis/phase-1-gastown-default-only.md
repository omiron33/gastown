---
title: Gastown default-only mode
status: complete
bucket: Done
priority: 1
depends_on: []
plan: plans/gastown-default-mode-and-synopsis-plan.md
phase: 1
labels:
  - Feature:Orchestration
  - Phase:GastownDefault
  - Assignee:CodingAgent
assignee: CodingAgent
---

Make Gastown the default and only orchestration mode across CLI and Tauri.

## Acceptance Criteria
- [x] CLI no longer requires a Gastown flag to enable the backend.
- [x] Tauri init always enables Gastown.
- [x] Non-Gastown dispatch UX is disabled or guarded.
