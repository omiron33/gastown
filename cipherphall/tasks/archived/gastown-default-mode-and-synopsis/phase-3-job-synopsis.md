---
title: Job synopsis modal
status: complete
bucket: Done
priority: 3
depends_on: []
plan: plans/gastown-default-mode-and-synopsis-plan.md
phase: 3
labels:
  - Feature:Deck
  - Phase:Synopsis
  - Assignee:CodingAgent
assignee: CodingAgent
---

Add a job synopsis view sourced from `bd show`.

## Acceptance Criteria
- [x] Job Details modal displays synopsis and artifacts/labels.
- [x] Details fetched once per modal open (cached in state).
- [x] Fallback copy shown when synopsis missing.
