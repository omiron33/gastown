---
title: Implement mission board, clinic, loadout dock, and vendor terminal apps.
status: completed
bucket: Done
---

Plan item (Phase 3) from plans/diegetic-world-systems-integration-plan.md: Implement mission board + clinic + loadout + vendor terminal apps (core loop coverage).

## Task
Move the core gameplay loop into terminal apps.

### Requirements
- Mission board supports quest list/accept/advance/claim.
- Clinic supports Streetdeck purchase/upgrades and class selection.
- Loadout supports deck selection and equip/unequip.
- Vendor supports spending creds for gear acquisition.

### Acceptance Criteria
- [x] Player can complete onboarding loop using terminals only.
- [x] Progression changes persist and reflect in-world feedback.

## Evidence
- Mission/clinic/loadout/vendor command handlers in `src/app/gameplay/terminal.ts`.
- Progression persistence via `update_player_progression` from terminal commands.
