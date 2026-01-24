---
title: Design command sets and data flows for each terminal app.
status: completed
bucket: Done
---

Plan item (Phase 2) from plans/diegetic-world-systems-integration-plan.md: Design command sets + data flows for each terminal app (mission/clinic/loadout/vendor/ops/scan/ar_settings).

## Task
Specify commands and how they read/write state for each terminal app.

### Requirements
- Commands must map cleanly onto existing systems and persistence.
- Output must be user-readable and instruction-guide quality.
- Must include HUD commands (`hud on|off`, and at tier 5+ `hud widgets ...`) and the dedicated `ar_settings` command surface.

### Acceptance Criteria
- [x] Each terminal app has a command list with side effects and persistence/events.
- [x] Error handling rules exist (invalid command, locked feature, insufficient creds).

## Evidence
- Command sets + data flows and error handling documented in `docs/diegetic-integration-design.md`.
