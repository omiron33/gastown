# Walkthrough: First Contact + Hub Loop

Status: Draft (player-facing walkthrough script)
Related: `docs/onboarding-first-contact-hub.md`, `docs/internal-tutorial-beats-001-first-contact-and-controls.md`

---

## Purpose

This walkthrough script covers the complete "first contact" experience: from spawning in Latchpoint Yard, meeting Rook Vance, accepting the first job, completing it, and returning to the hub. It serves as the authoritative playthrough reference for implementation agents.

---

## Player Objectives (Diegetic Framing)

1. Arrive at Latchpoint Yard and find your contact.
2. Accept your first job from Rook Vance.
3. Complete the Clear job (neutralize daemon interference).
4. Return to Rook and collect your reward.
5. (Optional) Visit the Mission Board for your next assignment.

---

## Walkthrough Script

### Scene 1: Arrival at Latchpoint Yard

**What the player sees:**
- Fade in to Latchpoint Yard, a scrapyard-market hybrid with neon salvage and improvised networks.
- The Relay Spire (derelict comms tower) dominates the center of the yard.
- Ambient sounds: distant hum of machinery, occasional radio static, low electronic ambient.
- Rook Vance stands near the Relay Spire entrance ramp, subtly highlighted with a soft outline pulse.

**What the player should do:**
- Look around using the camera (right mouse drag to rotate, mouse wheel to zoom).
- Move toward Rook Vance using WASD or click-to-move.

**System triggers:**
- `onboarding.spawned` event fires.
- Tutorial hint "Talk to Rook Vance" appears if player hesitates for 20+ seconds.
- First movement triggers the movement tutorial hint (if not dismissed).

---

### Scene 2: First Contact with Rook Vance

**What the player sees:**
- Approaching Rook highlights the interaction prompt.
- Clicking Rook opens a dialogue panel (not a full-screen modal).

**Dialogue beat (Rook Vance):**
> "You're the new signal. Good—Latchpoint needs hands.
>
> I've got work if you want it. Low burn, low risk. Just enough to prove you're not static.
>
> There's daemon interference bleeding into the local mesh. Clear it, and we'll call it even for the intro."

**What the player should do:**
- Read the dialogue.
- Select "Accept" to take the Clear job.
- (Optional) Select risk tier if presented: Low / Medium / High.

**System triggers:**
- `onboarding.rook_intro` event fires on interaction.
- `onboard.clear.offered` flag set when dialogue presents the job.
- `onboard.clear.accepted` flag set when player accepts.
- Quest `onboard-clear-daemon` (Q001) starts.
- Movement and camera tutorial hints fire in sequence after acceptance.

---

### Scene 3: Heading to the Clear Objective

**What the player sees:**
- A subtle objective marker appears at the edge of the yard (or beyond a gate if transition is required).
- Atmospheric cue: "Interference peaks ahead. Follow the static."
- The environment shifts slightly—more static, glitchy particle effects, faint red lighting.

**What the player should do:**
- Navigate toward the objective marker.
- If a gate transition is required, approach the gate and interact to enter the encounter zone.

**System triggers:**
- Objective marker becomes visible.
- Tutorial hint "Interact: approach and click objects" fires on first hover/click.

---

### Scene 4: The Clear Encounter

**What the player sees:**
- A localized area with daemon interference (represented as glitching geometry, static overlays, or hostile markers).
- One or more daemon targets to neutralize.
- Visual/audio feedback on damage and progress.

**What the player should do:**
- Engage the daemon(s) using the available combat/hack actions.
- Complete the encounter (neutralize all targets or reach the objective threshold).

**Encounter parameters (by risk tier):**
| Risk Tier | Daemon Count | Damage Modifier | Reward Multiplier |
|-----------|--------------|-----------------|-------------------|
| Low       | 1            | 0.5×            | 1.0×              |
| Medium    | 2            | 1.0×            | 1.5×              |
| High      | 3            | 1.5×            | 2.0×              |

**System triggers:**
- `onboard.clear.progress` updates as daemons are neutralized.
- `onboard.clear.complete` fires when encounter is finished.
- Loot drop (data fragments, creds) appears.

---

### Scene 5: Return to Latchpoint Yard

**What the player sees:**
- "Job complete. Return to Rook Vance." hint appears.
- The player can backtrack to the hub (or use exit portal if interior).
- Latchpoint Yard loads back in; Rook is waiting at his usual spot.

**What the player should do:**
- Return to Latchpoint Yard.
- Talk to Rook Vance.

**System triggers:**
- Player position persists on hub return (same spot they entered from).
- Rook's dialogue state updates to "check-in" mode.

---

### Scene 6: Check-In and Reward

**What the player sees:**
- Rook Vance dialogue panel opens.

**Dialogue beat (Rook Vance):**
> "Clean signal. You didn't fry yourself—that's better than most.
>
> Here's your cut. It's not much, but it's yours.
>
> When you're ready for more work, check the board. I'll have something with more teeth."

**What the player should do:**
- Acknowledge the dialogue.
- Collect the reward (auto-granted or manual pickup).
- (Optional) Visit the Mission Board for the next quest.

**System triggers:**
- `onboarding.quest.clear.complete` event fires.
- Rewards granted per `docs/loot-cred-reward-tables.md`:
  - Base: 75 creds, 50 XP
  - Multiplied by risk tier if applicable.
- Quest `onboard-collect-caches` (Q002) unlocks on the Mission Board.
- Work Ledger contract offer triggers if not already active.

---

### Scene 7: Mission Board Introduction (Optional)

**What the player sees:**
- The Mission Board terminal is visible in the hub (near Rook or at a kiosk).
- Interacting opens a job list showing available quests.
- Q002 "Collect" is now listed.

**What the player should do:**
- Approach and interact with the Mission Board.
- Review available jobs.
- Select Q002 to accept the next onboarding quest (or browse freely).

**System triggers:**
- `workledger.offered` fires on first Mission Board interaction.
- Client work order (Vibe Work) becomes visible if the 75/25 integration is active.

---

## Walkthrough End State

At the end of this walkthrough, the player has:
- ✅ Learned basic controls (movement, camera, interaction).
- ✅ Met their primary contact (Rook Vance).
- ✅ Accepted and completed their first job (Clear).
- ✅ Received their first reward.
- ✅ (Optional) Discovered the Mission Board for future jobs.

**Next walkthrough:** Continue to Q002 "Collect" or explore the hub freely.

---

## Implementation Checklist (For Agents)

- [ ] Ensure Rook Vance NPC is spawned at Relay Spire entrance in hub scene.
- [ ] Implement dialogue panel system for NPC conversations.
- [ ] Implement quest acceptance flow with risk tier selection.
- [ ] Create Clear encounter zone with daemon targets.
- [ ] Implement hub return logic that preserves player position.
- [ ] Connect reward granting to quest completion event.
- [ ] Add Mission Board interaction for job browsing.
- [ ] Fire all event hooks listed in this walkthrough.

---

## Event Hooks Reference

| Event ID | Trigger Point |
|----------|---------------|
| `onboarding.spawned` | Player arrives at Latchpoint Yard |
| `onboarding.rook_intro` | Player interacts with Rook Vance |
| `onboard.clear.offered` | Job dialogue presented |
| `onboard.clear.accepted` | Player accepts job |
| `onboard.clear.progress` | Daemon neutralized |
| `onboard.clear.complete` | Encounter finished |
| `onboarding.quest.clear.complete` | Player returns to Rook |
| `workledger.offered` | Mission Board first interaction |

---

## Notes

- This walkthrough assumes the world realization plan's interior/exterior transitions are implemented.
- If gate transitions are not yet functional, the Clear encounter can occur in the hub perimeter.
- All dialogue is diegetic; no "tutorial pop-up" interrupts the narrative flow.
