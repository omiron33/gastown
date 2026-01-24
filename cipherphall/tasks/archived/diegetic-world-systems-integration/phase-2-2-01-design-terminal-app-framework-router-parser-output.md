---
title: Design terminal app framework (router, command parser, output renderer).
status: completed
bucket: Done
---

Plan item (Phase 2) from plans/diegetic-world-systems-integration-plan.md: Design terminal app framework (router by terminal type, command parser, output renderer).

## Task
Design a reusable terminal component that can host multiple "apps" based on terminal type.

### Requirements
- Must support routing by terminal type/id.
- Must support command parsing, help output, and consistent rendering.

### Acceptance Criteria
- [x] Terminal framework contract exists (types/interfaces) and supports extension.
- [x] Input/output rules include safety constraints (no raw prompt leakage).

## Evidence
- Terminal framework design in `docs/diegetic-integration-design.md`.
