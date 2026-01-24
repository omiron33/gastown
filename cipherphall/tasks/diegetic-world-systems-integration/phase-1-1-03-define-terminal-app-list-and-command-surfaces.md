---
title: Define terminal app list and command surfaces.
status: completed
bucket: Done
---

Plan item (Phase 1) from plans/diegetic-world-systems-integration-plan.md: Define the minimal set of terminal apps and their command surfaces.

## Task
Define the terminal apps that cover the entire MVP gameplay loop and the commands each app supports.

### Requirements
- Apps must include: mission board, clinic, vendor, loadout, agent ops, city scan, AR settings (`ar_settings`).
- Commands must be discoverable via `help` and consistent across apps.

### Acceptance Criteria
- [x] A command table exists per app (command -> effect -> persistence/events).
- [x] Command surfaces cover: Streetdeck purchase, deck selection, quest flow, rewards, agent run start/cancel, scanning.

## Evidence
- Command list in `docs/poi-map.md` and app inventory in `docs/diegetic-integration-discovery.md`.
