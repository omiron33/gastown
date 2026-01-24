---
title: Author usage guardrails + config opt-in
status: complete
bucket: Done
---

Plan item (Phase 1) from plans/gastown-library-integration-plan.md: Extract author usage stance, add opt-in config, and define town/rig resolution.

## Task
Create explicit Gastown opt-in config (CLI + env), define town root resolution, and prepare warning banner text that reflects the author’s usage guidance.

### Requirements
- Gastown mode requires explicit opt-in.
- Town root resolution is deterministic (env/flag + fallback).
- Warning text is ready for TUI + engine status.

### Acceptance Criteria
- [x] Opt-in config exists (CLI flag + env).
- [x] Town root/rig root resolution documented in code.
- [x] Warning banner text is defined for TUI.
