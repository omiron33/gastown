---
title: Verify loot crates cannot be bypassed unintentionally.
status: completed
bucket: Done
---

Plan item (Phase 4) from plans/diegetic-world-systems-integration-plan.md: Verify loot crates are required and cannot be bypassed unintentionally.

## Task
Validate that loot acquisition is always mediated by physical crates.

### Requirements
- Verify there is no code path that directly grants inventory/skills in response to rewards.

### Acceptance Criteria
- [x] Manual test confirms crates are required.
- [x] A short note documents any exceptions (if any) and why.

## Evidence
- Reward + vendor + agent loot routes spawn crates in `src/app/gameplay/terminal.ts` and `src/app/tauri/useTauriBridge.ts`.
- Pickup flow + persistence in `src/app/screens/WorldScreen.tsx`.
- Exception noted in `docs/diegetic-integration-validation.md`.
