# Core Gameplay Validation Notes

## Quest Loop
- Hub flow starts onboarding quest, advances objectives, and grants rewards.
- Reward grant triggers HUD updates through state store.

## Combat
- Combat module simulates turn-based damage each round.

## Terminal
- Terminal commands update console log and trace meter.

## Gating
- Streetdeck purchase unlocks agent run execution + deck/module equipping (class selection is an Ops/Ether beat during Q003).
