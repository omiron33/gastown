# App Shell HUD Elements (Quest / Risk / Trace)

## Purpose
Capture the minimum HUD elements needed to surface quest state, risk tier, and trace pressure without exposing raw prompts.

## Required HUD Elements
### Quest
- **Active quest title + source** (rumor/contact label) to reinforce diegetic quest log feed.
- **Quest status chip** (`offered` / `active` / `failed` / `completed`) tied to quest events.
- **Objective hint** (short, non-checklist text) aligned with onboarding state beats.
- **Quest marker indicator** (icon + distance/zone) that matches world marker pulses.

### Risk
- **Risk tier indicator** (low/medium/high) visible once selected.
- **Reward multiplier readout** (e.g., 1.0x / 1.2x / 1.5x) derived from quest template risk multipliers.
- **Risk escalation affordance** (only when a quest allows re-selection or escalation) to match onboarding beats.

### Trace
- **Trace meter** with clearly labeled thresholds (warning/high/cap) for terminal + Ether run loops.
- **Trace delta ticker** (small +/- feedback after key actions) to reinforce trace pressure.
- **Trace state warnings** (e.g., throttled, node lockout, forced jack-out imminent) for high trace states.

### Placement Notes
- Minimal HUD for `onboard.start` and early hub beats; expand once first quest is offered.
- HUD corner placement is acceptable for trace/quest status per navigation overlay spec.

## Source Notes
- HUD must show quest + risk/trace in hub/world minimum screens.
- Trace meter behavior and warnings align with terminal minigame rules.
- Risk tier visibility aligns with onboarding risk selection beats.

## References
- docs/app-shell-minimum-screens.md
- docs/input-navigation-overlays.md
- docs/onboarding-flow-state-machine.md
- docs/quest-data-model.md
- docs/terminal-sysadmin-fantasy.md
