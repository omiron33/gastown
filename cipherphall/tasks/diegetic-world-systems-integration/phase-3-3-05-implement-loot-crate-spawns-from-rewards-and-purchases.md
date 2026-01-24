---
title: Implement loot crate spawns from quest rewards and vendor purchases.
status: completed
bucket: Done
---

Plan item (Phase 3) from plans/diegetic-world-systems-integration-plan.md: Implement loot crate spawns from rewards and vendor purchases (physical-only).

## Task
Implement end-to-end loot crate creation from terminal commands and reward events.

### Requirements
- Quest reward claim spawns crate(s) instead of granting immediately.
- Vendor purchase spawns crate(s) next to vendor POI.
- Agent run completion spawns crate(s) next to agent ops POI.

### Acceptance Criteria
- [x] Each acquisition path spawns crates in the world and requires pickup.
- [x] Pickups update inventory/skills and persist correctly.

## Evidence
- Quest + vendor crates in `src/app/gameplay/terminal.ts` and `src/app/screens/HubScreen.tsx`.
- Agent run completion crates in `src/app/tauri/useTauriBridge.ts`.
- Pickup merge + persistence in `src/app/screens/WorldScreen.tsx`.
