# Core Gameplay Architecture Notes

## Quest System
- `src/app/gameplay/quests.ts` defines onboarding quest and objective advancement.
- Quest snapshots flow through state store and HUD view model.

## Combat Loop
- `src/app/gameplay/combat.ts` provides a simple turn-based combat round.
- Designed to be extended with ICE behavior and status effects.

## Terminal Minigame
- `src/app/gameplay/terminal.ts` evaluates commands and trace changes.
- Terminal screen renders command execution results in the console log.

## Rewards + Gating
- `src/app/gameplay/rewards.ts` applies risk multipliers to XP/creds.
- Hub flow toggles Streetdeck ownership; class selection is an Ops/Ether beat during Q003 (stored in progression state).
