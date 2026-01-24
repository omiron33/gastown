---
title: Validate terminal transitions and ensure no input leaks.
status: completed
bucket: Done
---

Plan item (Phase 4) from plans/3d-world-player-interaction-plan.md: Validate terminal transitions (enter/exit returns to world cleanly; no input leaks).

## Task
Verify that terminal mode fully captures input and restoring world mode never leaves camera/movement stuck.

### Requirements
- Validate keyboard focus and pointer capture behavior.
- Validate cancel/escape/close behavior.

### Acceptance Criteria
- [x] No stuck keys or lingering camera locks after leaving terminal mode (code-level validation).
- [x] Terminal mode never triggers world actions while active (code-level validation).

## Evidence
- Validation notes in `docs/3d-world-interaction-validation.md`.
