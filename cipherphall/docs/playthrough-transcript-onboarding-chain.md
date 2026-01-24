# Playthrough Transcript: Onboarding Chain (Ideal Run)

Status: Draft (narrative playthrough transcript for implementation validation)
Quests Covered: Q001 Clear → Q002 Collect → Q003 Retrieve

---

## Purpose

This transcript documents an **ideal playthrough** of the complete onboarding chain. It serves as:
- A validation reference for implementation agents.
- A narrative consistency check for quest scripts.
- A timing baseline for pacing adjustments.

The transcript follows a single player session from first spawn to class specialization unlock.

---

## Session Parameters

- **Risk Tier**: Medium (default for ideal run)
- **Playstyle**: Exploration-forward, reads all dialogue
- **Estimated Duration**: 15–20 minutes
- **Work Ledger**: Skipped (can be done in parallel)

---

## Transcript

### [00:00] — Spawn at Latchpoint Yard

**Player perspective:**
The screen fades in. I'm standing in a scrapyard-market area—neon signs flicker, salvage crates are stacked nearby. A massive derelict tower (the Relay Spire) rises ahead. There's a figure standing near the ramp. He's got a subtle glow around him.

**System state:**
- `onboarding.spawned` fired
- Tutorial hints queued

---

### [00:15] — Movement Tutorial

**Player perspective:**
I try WASD. A small hint card appears: "Move: WASD / Sprint: Shift / Jump: Space". It fades after a moment. I move toward the tower.

**System state:**
- `tutorial.movement.shown` flagged

---

### [00:30] — Camera Tutorial

**Player perspective:**
I right-click and drag to rotate the camera. Another hint: "Look / rotate camera: Right mouse drag / Zoom: Mouse wheel". I zoom out to see more of the yard.

**System state:**
- `tutorial.camera.shown` flagged

---

### [00:45] — Approach Rook Vance

**Player perspective:**
I walk up to the glowing figure. An interaction prompt appears. I click.

**Dialogue (Rook Vance):**
> "You're the new signal. Good—Latchpoint needs hands.
>
> I've got work if you want it. Low burn, low risk. Just enough to prove you're not static.
>
> There's daemon interference bleeding into the local mesh. Clear it, and we'll call it even for the intro."

**Player action:** I select "Accept".

**Dialogue (Rook Vance):**
> "Risk tier?"

**Player action:** I select "Medium".

**Dialogue (Rook Vance):**
> "Medium burn. Understood. The interference is near the yard edge—follow the static."

**System state:**
- `onboarding.rook_intro` fired
- `onboard.clear.offered` → `onboard.clear.accepted`
- Quest Q001 active

---

### [01:30] — Navigate to Clear Objective (Q001)

**Player perspective:**
A marker appears at the edge of the yard. The atmosphere shifts—more static, red-tinged lighting. I head toward the marker.

**Ambient hint:**
> "Interference peaks ahead. Follow the static."

---

### [02:00] — Clear Encounter

**Player perspective:**
Two daemon targets materialize (glitchy floating constructs). I engage them. Combat is straightforward—click to attack, avoid their pulses. The first one shatters. The second follows. Loot drops: data fragments and a small cred chit.

**System state:**
- `onboard.clear.progress` updates (1/2, 2/2)
- `onboard.clear.complete` fired
- Loot granted: 15 creds, 2 data fragments

---

### [02:45] — Return to Rook

**Player perspective:**
"Job complete. Return to Rook Vance." I backtrack to the Relay Spire.

**Dialogue (Rook Vance):**
> "Clean signal. You didn't fry yourself—that's better than most.
>
> Here's your cut. When you're ready for more, check the board—or I've got another lead if you want it now."

**Reward popup:** +112 creds, +75 XP (Medium tier multiplier applied)

**Dialogue (Rook Vance):**
> "There are data caches scattered around the perimeter. Old runner stashes. Collect what you can—finders fee is yours."

**Player action:** I accept.

**System state:**
- `onboarding.quest.clear.complete` fired
- Quest Q002 active

---

### [03:30] — Collect Data Caches (Q002)

**Player perspective:**
Three markers appear around the yard perimeter. I head to the first one.

**Cache 1 (near vendor stalls):**
A glowing container sits behind a salvage pile. I interact. It opens. Data shard collected.

**Cache 2 (near a rusted gantry):**
This one is up a small ramp. Click. Collected.

**Cache 3 (at the yard boundary):**
Near a flickering sign. There's a minor obstacle—a fence gap I have to navigate. Click. Collected.

**System state:**
- `onboard.collect.progress` updates (1/3, 2/3, 3/3)
- `onboard.collect.complete` fired

---

### [05:00] — Return to Rook (Q002 Complete)

**Dialogue (Rook Vance):**
> "Not bad. Three for three.
>
> Here's the thing—one of those caches had a reference to a courier drop. Old token, probably dead, but if it's still there, it's worth checking.
>
> Interested?"

**Player action:** Accept.

**Reward popup:** +90 creds, +60 XP

**Dialogue (Rook Vance):**
> "The drop is in a locked relay shed on the yard edge. Key's probably rusted, but you'll figure it out."

**System state:**
- `onboarding.quest.collect.complete` fired
- Quest Q003 active

---

### [06:00] — Retrieve Token (Q003)

**Player perspective:**
A single marker appears at a relay shed structure. I head there. The door is locked.

**Interaction prompt:** "Locked. Find the access panel."

I look around. There's a small panel on the side of the shed (highlighted). I interact.

**Mini-puzzle:** A simple sequence input (match the pattern). I solve it. The door clicks open.

**Inside the shed:**
A single glowing container. I interact. Token retrieved.

**System state:**
- `onboard.retrieve.token.obtained` fired

---

### [07:00] — Return to Rook (Q003 Complete)

**Dialogue (Rook Vance):**
> "You got it. That token's worth more than you know.
>
> Listen—there's someone who wants to talk to you. A voice in the mesh. Call it a job interview.
>
> When you're ready, jack in at the terminal. They'll find you."

**Reward popup:** +150 creds, +100 XP

**System state:**
- `onboarding.quest.retrieve.complete` fired
- Class specialization unlock pending

---

### [07:30] — Ether Entry and NULL Encounter

**Player perspective:**
I approach the terminal Rook indicated. I interact. Screen flickers—I'm pulled into the Ether (digital plane).

**Ether environment:**
A void-grid space. Geometric pathways. A figure materializes—wireframe, shifting, androgynous. This is NULL.

**Dialogue (NULL):**
> "You've proven you can move data.
>
> Now it's time to decide how you move.
>
> Choose a path. Each opens different doors."

**Class selection UI appears:**
- **Infiltrator**: Stealth + access-focused. Bypass over brute force.
- **Netrunner**: Code manipulation + daemon exploitation. Programs over presence.
- **Operator**: Tactical coordination + asset deployment. Support over solo.

**Player action:** I select "Netrunner".

**Dialogue (NULL):**
> "The code bends for you. Good.
>
> Find me when you're ready to learn more. For now—return. Your contact is waiting."

**System state:**
- `onboarding.class.unlocked` fired
- Class: Netrunner applied
- First class skill unlocked

---

### [08:30] — Return to Hub (Post-Onboarding)

**Player perspective:**
I exit the Ether. Back at Latchpoint Yard. Rook is nearby.

**Dialogue (Rook Vance):**
> "Different look in your eyes. Good.
>
> You've got your class. You've got your creds. Now you need your deck.
>
> Dr. Lira Voss runs the med stall. She's got a Streetdeck with your name on it—500 creds. That's your license to run for real.
>
> When you're ready, check the Mission Board. Real work pays real money."

**System state:**
- Onboarding chain complete
- Streetdeck purchase available (requires 500 creds)
- Mission Board unlocked for agent-run jobs

---

### [09:00] — (Optional) Streetdeck Purchase

**Player perspective:**
I have 367 creds total. I need 133 more for the Streetdeck. I'll check the Mission Board for more work.

**System state:**
- Player can grind side jobs or accept a Work Ledger contract (Vibe Work) to earn remaining creds.

---

## Session Summary

| Quest | Duration | Reward | Status |
|-------|----------|--------|--------|
| Q001 Clear | ~2 min | 112 creds, 75 XP | ✅ |
| Q002 Collect | ~1.5 min | 90 creds, 60 XP | ✅ |
| Q003 Retrieve | ~1.5 min | 150 creds, 100 XP | ✅ |
| Class Selection | ~1 min | Netrunner skill | ✅ |

**Total Creds Earned**: 367 (133 short of Streetdeck)
**Total XP Earned**: 235
**Total Time**: ~9 minutes (excluding exploration)

---

## Validation Checklist

For implementation agents to verify:

- [ ] All dialogue appears in-world (no web-modal overlays).
- [ ] Tutorial hints fire at appropriate moments and respect dismiss state.
- [ ] Quest objectives update correctly at each stage.
- [ ] Rewards are granted per the loot tables with tier multipliers.
- [ ] Ether transition is seamless (no route change, visual transition only).
- [ ] Class selection persists and unlocks the correct skill.
- [ ] Player can freely explore between objectives.
- [ ] Music/ambience shifts appropriately per zone (hub, encounter, Ether).

---

## Notes

- This transcript assumes Medium risk tier. Low tier would be shorter (1 daemon), High tier longer (3 daemons).
- The Streetdeck purchase gate ensures players have engaged with the Mission Board before unlocking agent runs.
- Work Ledger contracts can be completed in parallel at any point after Q001 acceptance.
