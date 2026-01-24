# Onboarding Flow State Machine & UI Beats

## Purpose
Define the onboarding flow states and the UI beats that support dialogue, quest cues, risk selection, rewards, and the Streetdeck gate.

## State Machine (MVP)
State keys are stable and can be used in quest flags or progression fields.

States:
1. `onboard.start`
   - Entry: new profile or first load.
   - UI beats: cold open title card, ambient hub shot, minimal HUD.

2. `onboard.first_contact`
   - Trigger: player reaches Latchpoint Yard.
   - UI beats: dialogue panel with Rook Vance, “rumor card” for first job, quest log entry created (diegetic).

3. `onboard.clear.offered`
   - Trigger: Rook offers clear job.
   - UI beats: risk selection modal (low/medium/high), confirmation chime, world marker pulse.

4. `onboard.clear.active`
   - Trigger: player accepts.
   - UI beats: objective hint (no checklist), district overlay, encounter card for daemon nest.

5. `onboard.clear.complete`
   - Trigger: objective success.
   - UI beats: reward screen (XP/creds/items), world stabilization vignette, Rook follow-up ping.

6. `onboard.collect.offered`
   - Trigger: clear complete.
   - UI beats: new rumor source, optional NPC overhear bubble, quest log update.

7. `onboard.collect.active`
   - Trigger: accept collect job.
   - UI beats: cache scanning overlay, progress pips (diegetic), optional risk escalation choice.

8. `onboard.collect.complete`
   - Trigger: collection quota met.
   - UI beats: reward screen, district mood shift, invitation to clinic.

9. `onboard.retrieve.offered`
   - Trigger: collect complete.
   - UI beats: courier stash dossier card, risk selection, marker set.

10. `onboard.retrieve.active`
    - Trigger: accept retrieve job.
    - UI beats: encounter card, chase/ambush vignette if failure branch triggers.

11. `onboard.retrieve.complete`
    - Trigger: retrieve success.
    - UI beats: reward screen, Lira intro message, Streetdeck purchase prompt queued.

12. `onboard.streetdeck.prompt`
    - Trigger: retrieve complete and player in hub/clinic.
    - UI beats: shop UI (Lira), deck preview, price gate (500 creds).

13. `onboard.streetdeck.owned`
    - Trigger: purchase complete.
    - UI beats: unlock toast for Ether run + auto-approve, deck module slots reveal.

14. `onboard.class.select`
    - Trigger: retrieve token obtained (in-Ether).
    - UI beats: whisper contact presents class selection (Decker/Fixer/Architect) as a “shape/pact” moment.

15. `onboard.first_run.ready`
    - Trigger: class selected.
    - UI beats: Ether run briefing card, jack-in button highlight.

16. `onboard.complete`
    - Trigger: first Ether run completed or player exits to free roam.
    - UI beats: world state unlocks, quest log pivots to free roam feed.

## Failure Paths (Fail-Forward)
- Any quest `active` state can transition to `failed` which:
  - Applies world corruption modifiers.
  - Spawns a recovery rumor (boosted rewards).
  - Returns to the same quest `offered` state with higher reward multipliers.
- Failure never blocks Streetdeck purchase or class selection.

## UI Beat Catalog
- Dialogue panel: diegetic character portraits + short lines.
- Rumor cards: “heard at the yard” snippets instead of explicit tasks.
- Risk selection modal: three-tier choice with rewards preview.
- World marker pulse: subtle beacon highlighting zone.
- Encounter card: “daemon nest detected / courier stash tracked” overlay.
- Reward screen: XP/creds/items + district status update.
- Shop UI: Streetdeck preview, price gate, confirm purchase.
- Unlock toast: “Auto-approve unlocked” + “Ether run available”.
- Class select: three archetypes, one skill preview each.
- Quest log: diegetic feed; no numbered checklist.

## State Transitions (Summary)
- `start` -> `first_contact` -> `clear.offered` -> `clear.active` -> `clear.complete`
- `clear.complete` -> `collect.offered` -> `collect.active` -> `collect.complete`
- `collect.complete` -> `retrieve.offered` -> `retrieve.active` -> `retrieve.complete`
- `retrieve.complete` -> `streetdeck.prompt` -> `streetdeck.owned`
- `streetdeck.owned` -> `class.select` -> `first_run.ready` -> `complete`

## Notes
- Risk tier selection applies reward multipliers and narrative intensity.
- Quest log entries are phrased as rumors and contact pings.
- Reward screen also surfaces world modifier effects (stabilized/corrupted).
