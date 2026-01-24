---
title: Implement physical loot crates and click-to-pickup flow.
status: completed
bucket: Done
---

Plan item (Phase 3) from plans/3d-world-player-interaction-plan.md: Implement physical loot crates + pickup interaction + inventory add flow.

## Task
Make loot tangible in the world and required for acquisition.

### Requirements
- Rewards spawn loot crates instead of directly granting inventory.
- Player clicks crate -> auto-walk into range -> pickup triggers.
- Pickup persists inventory/skills changes and emits a small diegetic confirmation signal.

### Acceptance Criteria
- [x] Loot crate entity renders and can be picked up.
- [x] Inventory/skills are only granted after pickup.

## Evidence
- Loot crate spawn in `src/app/screens/HubScreen.tsx`.
- Loot pickup + inventory merge in `src/app/screens/WorldScreen.tsx`.
- Crate rendering in `src/app/world/WorldScene.tsx`.
