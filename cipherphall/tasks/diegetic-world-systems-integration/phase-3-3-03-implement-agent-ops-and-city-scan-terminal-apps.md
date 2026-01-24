---
title: Implement agent ops and city scan terminal apps.
status: completed
bucket: Done
---

Plan item (Phase 3) from plans/diegetic-world-systems-integration-plan.md: Implement agent ops + city scan terminal apps and wire events into the terminal timeline.

## Task
Expose agent runs and world scanning as in-world terminal interactions.

### Requirements
- Agent ops supports start/cancel and timeline display.
- City scan supports scanning a repo root path and rebuilding layout.

### Acceptance Criteria
- [x] Agent run can be started from a world terminal and progress appears in terminal.
- [x] City scan triggers world layout refresh and updates world state.

## Evidence
- Agent ops + city scan handlers in `src/app/gameplay/terminal.ts`.
- World layout refresh via `WORLD_LAYOUT_SNAPSHOT` in `src/app/gameplay/terminal.ts`.
