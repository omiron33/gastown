# Core Gameplay Discovery Notes

## Data Model Audit
- Quest + progression fields align with UI adapters in `src/app/state/adapters`.
- Terminal and combat surfaces currently live in UI screens.

## Rewards + Progression Tables
- Reward multipliers implemented for low/medium/high risk tiers.
- Progression defaults initialized in Hub flow.

## Onboarding Flow
- Onboarding quest template: "Signal Spike".
- Hub flow handles quest start, objective advancement, and reward grant.

## Integration Points
- HUD uses quest/progression state for updates.
- Terminal screen uses command execution module for minigame state.
