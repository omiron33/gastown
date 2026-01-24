---
title: Wire inventory, skills, and loadout into progression persistence.
status: completed
bucket: Done
---

Plan item (Phase 3) from plans/gear-system-expansion-plan.md: Wire inventory/skills/loadout into progression normalization + persistence.

## Task
Add new progression fields across UI, data adapters, and Rust persistence.

### Requirements
- Complete the work described in the plan item.

### Acceptance Criteria
- [x] Progression normalization includes inventory, skills, loadout.
- [x] Rust persistence reads/writes new fields.
- [x] Migrations add missing columns safely.

## Evidence
- `src/app/state/adapters/progression.ts`
- `src-tauri/src/db/player.rs`
- `src-tauri/src/db/migrations.rs`
