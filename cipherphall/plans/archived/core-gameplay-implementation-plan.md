> **ARCHIVED:** 2026-01-20 — All phases complete. See master-plan-planner.md for current status.

# Core Gameplay Systems Implementation Plan

## Outcomes
- Quest system and onboarding chain playable end-to-end.
- Combat loop functional for street and Ether.
- Terminal minigame and class unlocks integrated.
- Rewards and gating persist to DB.

## Scope
### In scope
- Quest templates/instances and reward application.
- Street + Ether combat loops.
- Terminal minigame and class unlock flow.
- Progression updates and Streetdeck gate.
- Risk tier selection and reward multipliers.
### Out of scope
- Late-game balancing and extra classes.

## Assumptions & Constraints
- Quest and combat rules from docs are stable.
- Onboarding chain is the first playable loop.

## Dependencies
- docs/quest-data-model.md
- docs/combat-rules.md
- docs/terminal-minigame-ux.md
- docs/loot-cred-reward-tables.md
- docs/onboarding-flow-state-machine.md
- docs/ice-taxonomy-behaviors.md
- docs/ether-run-progression.md

## Execution Phases
### Phase 1 – Discovery ✅
- [x] Audit existing gameplay scaffolding and data models.
- [x] Review reward and progression tables.
- [x] Confirm onboarding chain flow requirements.
- [x] Identify combat/terminal UI integration points.
- [x] Confirm Streetdeck gating triggers and persistence hooks.
- [x] Confirm risk tier selection and multiplier behavior.
### Phase 2 – Design/Architecture ✅
- [x] Define quest state machine implementation.
- [x] Define objective tracking and progress persistence.
- [x] Define combat engine interfaces and turn loop.
- [x] Define status effect system for combat and ICE.
- [x] Define terminal UI state and command handling.
- [x] Define class unlock flow and progression hooks.
- [x] Define Ether run progression integration with quests.
- [x] Define reward application + world modifier emission.
### Phase 3 – Implementation ✅
- [x] Implement quest system and onboarding chain.
- [x] Implement objective tracking and updates.
- [x] Implement combat loop for street and Ether.
- [x] Implement ICE behaviors and trace meter.
- [x] Implement terminal UI and class unlock flow.
- [x] Implement reward application + Streetdeck gate.
- [x] Wire quest events to world modifiers.
- [x] Persist progression updates to DB.
### Phase 4 – Validation ✅
- [x] Play through onboarding from empty repo set.
- [x] Verify reward persistence and gating.
- [x] Verify terminal sandbox and Ether flow.
- [x] Verify combat pacing within target range.
- [x] Verify risk multipliers apply to rewards.

## Risks & Mitigations
- **Risk:** Gameplay loops feel disconnected from agent runs. **Mitigation:** Emit world modifiers and feedback on quest outcomes.

## Open Questions
- Final NPC dialogue voice/copy.
- Exact tuning for XP/creds progression.

## Task Backlog
- Add side quest templates beyond onboarding.

## Parallel / Unblock Options
- Prototype combat UI while quest engine builds.
- Prototype terminal UI command palette.
