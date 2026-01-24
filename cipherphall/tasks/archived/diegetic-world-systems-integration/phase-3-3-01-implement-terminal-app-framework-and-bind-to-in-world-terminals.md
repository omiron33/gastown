---
title: Implement terminal app framework and bind it to in-world terminals.
status: completed
bucket: Done
---

Plan item (Phase 3) from plans/diegetic-world-systems-integration-plan.md: Implement terminal app framework and bind it to in-world terminals.

## Task
Create the terminal app router and connect it to world interactables so each POI opens the correct app.

### Requirements
- Terminal must launch with a terminal type/id context.
- Command routing must be deterministic and testable.

### Acceptance Criteria
- [x] At least two terminal apps can be opened from two different POIs.
- [x] `help` output works consistently across apps.

## Evidence
- Terminal app router + command handling in `src/app/gameplay/terminal.ts`.
- Terminal overlay binding in `src/app/world/TerminalOverlay.tsx`.
