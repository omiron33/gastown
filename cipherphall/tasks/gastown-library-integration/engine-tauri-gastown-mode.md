---
title: Engine + Tauri Gastown mode wiring
status: complete
bucket: Done
---

Plan item (Phase 3) from plans/gastown-library-integration-plan.md: Use Gastown backend for Tauri command paths and queue/cancel/retry.

## Task
Wire the engine Tauri commands to use Gastown when enabled and add error handling when gt/bd are missing.

### Requirements
- sr_* commands choose Gastown backend based on opt-in config.
- queue/cancel/retry map to bd/gt actions.
- Errors are readable and surfaced to UI.

### Acceptance Criteria
- [x] Tauri engine commands support Gastown mode.
- [x] Missing gt/bd returns clear error messages.
- [x] Queue/cancel/retry map correctly to Gastown actions.
