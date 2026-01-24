# Internal Tutorial Beats 001 — First Contact + Controls

Status: Draft (content spec for implementation agents; not player-facing)  
Primary quest: `onboard-clear-daemon` (see `docs/quest-script-onboard-clear-daemon.md`)

---

## Purpose
Provide a scripted, diegetic tutorial spec that introduces:
- movement + sprint + jump
- camera control (right mouse drag)
- zoom (mouse wheel)
- click-to-move (left click)
- interacting with an NPC contact (Rook Vance)
- accepting the first onboarding quest with a risk tier selection

The goal is to teach controls without turning the game into a checklist UI.

---

## Tutorial Delivery Style (rules)
- Short prompts (“toasts” or “hint cards”), never a numbered task list.
- Show each prompt at most once per player profile, unless the player explicitly opens “Controls” in settings later.
- Prompts should appear when the player is safe (hub), not mid-combat/minigame.

---

## Trigger Conditions (suggested)
The tutorial begins when:
- The player is in the hub scene AND
- The player has no onboarding quest flags set (`onboard.start` or equivalent) AND
- The player has not dismissed the tutorial previously.

Optional accelerator:
- Begin tutorial upon first interaction with Rook, rather than immediately on spawn.

---

## Scripted Walkthrough (player perspective + system cues)

### Step 0 — Arrival framing (ambient cue)
Player sees:
- A stable hub shot (Latchpoint Yard), Relay Spire landmark visible.
- Rook Vance highlighted subtly (outline/pulse, not a big arrow).

System does:
- Sets a soft focus target: Rook Vance.
- Enables “first contact” highlight.

### Step 1 — NPC interaction hint (only if player hesitates)
If the player has not interacted with Rook within ~20 seconds:

Player sees:
- A small hint: “Talk to Rook Vance”

System does:
- Does NOT open quest UI automatically.
- Does NOT force camera.

### Step 2 — First contact conversation
Player does:
- Approaches Rook and interacts.

Player sees:
- A short dialogue panel.
- A risk tier choice (Low / Medium / High) after accepting.

System does:
- Sets `onboard.clear.offered` on offer.
- Sets `onboard.clear.accepted` on accept.
- Starts quest `onboard-clear-daemon`.

### Step 3 — Movement prompt (immediately after accepting the quest)
Player sees (single card, fades):
- “Move: WASD”
- “Sprint: Shift”
- “Jump: Space”

System does:
- Marks “movement tutorial shown” flag.

### Step 4 — Camera prompt (after first movement OR after 3 seconds)
Player sees:
- “Look / rotate camera: Right mouse drag”
- “Zoom: Mouse wheel”

System does:
- Marks “camera tutorial shown” flag.
- Suppresses context menu in-world (so RMB drag isn’t interrupted).

### Step 5 — Interaction prompt (first time player hovers/clicks ground or an object)
Player sees:
- “Click-to-move: Left click”
- “Interact: approach and click objects”

System does:
- Marks “interaction tutorial shown” flag.

### Step 6 — Objective hint (diegetic; once)
When the quest objective marker becomes visible:

Player sees:
- “Interference peaks ahead. Follow the static.”

System does:
- No checklist UI; keep it atmospheric.

---

## Prompt Copy (exact strings, for consistency)
Agents should reuse these strings verbatim unless narrative tone changes.
- “Move: WASD”
- “Sprint: Shift”
- “Jump: Space”
- “Look / rotate camera: Right mouse drag”
- “Zoom: Mouse wheel”
- “Click-to-move: Left click”
- “Interact: approach and click objects”
- “Interference peaks ahead. Follow the static.”

---

## Failure / Recovery
If the player disables or dismisses tutorials:
- No further prompts appear.
- The Controls info should remain accessible from a diegetic “AR Settings” terminal later.

---

## Agent Build Checklist (what to implement later)
- [ ] Add tutorial gating flags (shown/dismissed per category).
- [ ] Add a lightweight “toast/hint card” renderer for tutorial prompts.
- [ ] Fire tutorial prompts from quest transitions (offer/accept) and first input usage.
- [ ] Ensure right mouse drag camera control does not open the browser context menu in-world.
