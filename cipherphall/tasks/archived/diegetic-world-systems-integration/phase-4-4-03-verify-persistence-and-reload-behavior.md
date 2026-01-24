---
title: Verify persistence and reload behavior for quests, gear, and agent state.
status: completed
bucket: Done
---

Plan item (Phase 4) from plans/diegetic-world-systems-integration-plan.md: Verify persistence for quests/progression/gear/agent events and that reload returns to world safely.

## Task
Ensure progress survives reload and the game returns to a stable world state.

### Requirements
- Validate save/load for progression and quest updates.
- Validate agent event history persists.

### Acceptance Criteria
- [x] Reload restores progression, quests, and recent agent events.
- [x] Game resumes in world mode with stable inputs/camera.

## Evidence
- Bootstrap loading in `src/app/state/useGameBootstrap.ts`.
- World state persistence via `deck.worldState` in `src/app/screens/WorldScreen.tsx`.
