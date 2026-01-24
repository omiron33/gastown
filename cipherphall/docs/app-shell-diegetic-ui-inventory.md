# Diegetic UI Inventory (App Shell)

## Purpose
Capture all diegetic UI surfaces referenced across onboarding, terminal, and world docs so the app shell can stage overlays, modals, and screens without introducing non-diegetic UI.

## Global Overlays (Always Mounted)
- Quest log feed: diegetic rumor/contact entries; no numbered checklist.
- Active quest HUD: quest title + source label; risk/trace meters; creds/XP.
- Unlock toasts: short diegetic notifications (e.g., Ether run unlocked, auto-approve).
- Reward grant toast: small confirmation surface for minor rewards.

## Onboarding / Narrative Beats
- Dialogue panel: character portrait + short lines (Rook Vance, Dr. Lira).
- Rumor card: initial quest offer card tied to a contact/rumor source.
- Risk selection modal: three-tier choice with reward preview; confirmation chime.
- Objective hint overlay: non-checklist prompt + world marker pulse.
- Encounter card: short alert overlay (e.g., daemon nest detected).
- Reward screen: XP/creds/items + district status modifier callout.
- District mood shift vignette: stabilization/corruption feedback tied to reward.
- Streetdeck purchase prompt: vendor-facing purchase modal/screen.
- Class selection screen: three archetypes with ability preview.
- Optional overhear bubble: ambient NPC rumor hint (lightweight overlay).

## World View (Map + Hub)
- Hub spawn overlay: Latchpoint Yard anchored with NPC/vendor markers.
- District overlay: activity tier + corruption/stability cues.
- Quest/NPC markers: temporary markers layered over base map.
- Camera/input overlay: world-only control hints per navigation spec.

## Terminal Minigame
- Login entry UI: diegetic terminal shell.
- Inbox/logs surfaces: corp mail/logs/vault nodes.
- Scan/extraction overlay: progress pips, cache scanning feedback.
- Key acquired toast: compact reward confirmation.
- Reward summary screen: success/failure summary tied to extraction.
- Trace cap alert: forced jack-out warning + partial reward callout.

## Agent Run View
- Run progress surface: diegetic status of agent execution.
- Outcome summary: success/failure with reward/impact recap.

## Reward/Progression Surfaces
- Reward screen (full): XP/creds/items + world modifier effects.
- Reward toast (light): inventory update or small rewards.
- Unlock toast: new feature access (Ether run, auto-approve).

## References
- docs/onboarding-flow-state-machine.md
- docs/app-shell-navigation-routing.md
- docs/app-shell-hud-elements.md
- docs/app-shell-minimum-screens.md
- docs/terminal-minigame-ux.md
- docs/terminal-sysadmin-fantasy.md
- docs/input-navigation-overlays.md
- docs/rescan-cadence-rules.md
