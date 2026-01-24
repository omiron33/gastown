---
title: Deck history keeps completed jobs
status: complete
bucket: Done
priority: 2
depends_on: []
plan: plans/gastown-default-mode-and-synopsis-plan.md
phase: 2
labels:
  - Feature:Deck
  - Phase:History
  - Assignee:CodingAgent
assignee: CodingAgent
---

Ensure the Deck retains completed jobs instead of dropping them.

## Acceptance Criteria
- [x] Job board uses all statuses (open + closed).
- [x] Completed jobs remain visible after finish.
