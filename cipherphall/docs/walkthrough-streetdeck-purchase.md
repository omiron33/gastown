# Walkthrough: Streetdeck Purchase

Status: Complete
Prerequisite: Onboarding chain (Q001-Q003) complete, class selected
Trigger: Player has < 500 creds and wants to unlock agent ops

---

## Purpose

This walkthrough covers the "Streetdeck purchase" gate—the first real progression gate after onboarding. Players must accumulate 500 creds to purchase a Streetdeck from Dr. Lira Voss, which unlocks:
- Agent Ops terminal access
- Full mission board capabilities
- Work Ledger contracts

---

## Scene 1 — The Gate Discovery

### What the player sees

After completing onboarding and selecting a class, Rook mentions the Streetdeck:

> "You've got your class. You've got your creds. Now you need your deck.
>
> Dr. Lira Voss runs the med stall. She's got a Streetdeck with your name on it—500 creds. That's your license to run for real."

The player checks their cred balance: **367 creds** (from onboarding rewards).

They need **133 more creds**.

### What the game should do

- Display current cred balance in HUD (subtle, corner position)
- Mission Board should show available jobs
- Work Ledger (if introduced) should show available contracts
- Clinic should be accessible but Streetdeck purchase should show "Insufficient creds"

---

## Scene 2 — Earning the Gap

### Option A: Mission Board Jobs

**What the player sees:**

Player approaches Mission Board terminal in hub.

Available jobs:
- "Data Recovery" - 80 creds (Low risk)
- "Signal Trace" - 120 creds (Medium risk)
- "Cache Sweep" - 60 creds (Low risk)

Player selects "Signal Trace" (120 creds).

**What the game should do:**

- Mark job as accepted
- Add objective marker
- Track progress in quest log
- On completion: grant 120 creds + XP

### Option B: Work Ledger Contracts (Vibe Work)

**What the player sees:**

If Work Ledger is unlocked, player can access it from any terminal:

Available contracts:
- "Initialize Project" - 50 Work Creds (first-time bonus)
- "Create Plan" - 30 Work Creds
- "Execute First Task" - 40 Work Creds

Player completes "Initialize Project" by creating a folder and git repo.

**What the game should do:**

- Verify artifact creation (folder exists, .git directory present)
- Grant Work Creds
- Convert Work Creds to spendable creds at 1:1 rate (or configured rate)

---

## Scene 3 — Return to Clinic

### What the player sees

Player now has 487+ creds. They walk to the Clinic (exterior portal).

**Interaction prompt:** "Enter Clinic"

Player enters. Interior loads—medical bay with examination terminal and Dr. Lira Voss NPC.

### What the game should do

- Scene transition to clinic_interior
- Spawn player at interior entry point
- Dr. Lira Voss positioned near terminal

---

## Scene 4 — Meeting Dr. Lira Voss

### What the player sees

Player approaches Dr. Lira Voss (NPC with subtle glow indicating interaction).

**Dialogue (Dr. Lira Voss):**

> "You're the new signal Rook mentioned. I've been expecting you.
>
> A Streetdeck isn't just hardware—it's your license to operate. Without it, you're just another ghost in the mesh.
>
> 500 creds. Standard rate. I don't do discounts."

**Options:**
- [Purchase Streetdeck - 500 creds]
- [Not yet]

If insufficient creds:

> "Come back when you've got the creds. I don't run charity here."

### What the game should do

- Check player cred balance
- If >= 500: enable purchase option
- If < 500: disable with tooltip "Insufficient creds (need 500)"

---

## Scene 5 — The Purchase

### What the player sees

Player selects "Purchase Streetdeck".

**Dialogue (Dr. Lira Voss):**

> "Smart choice. Hold still."

*Brief animation: holographic scan effect around player*

> "Neural handshake confirmed. Your Streetdeck is synced.
>
> You've got access to the full mesh now. Don't waste it.
>
> One more thing—the Ops terminal is live for you now. Rook's got real work waiting."

**Reward popup:** Streetdeck acquired! -500 creds

### What the game should do

- Deduct 500 creds
- Set `player.hasStreetdeck = true`
- Unlock Ops terminal access
- Fire `streetdeck.purchased` event
- Update quest state if tracking

---

## Scene 6 — Unlocked: Agent Ops

### What the player sees

Player exits Clinic, returns to hub.

**Ambient notification:**
> "Agent Ops terminal now accessible."

Player walks to Ops building, enters through portal.

Inside Ops interior, the terminal now responds to interaction:

**Ops Terminal:**

> "Streetdeck verified. Welcome, runner.
>
> Agent operations are now available. Select a mission to begin."

### What the game should do

- Ops terminal interaction should check `player.hasStreetdeck`
- If true: show full Ops interface
- If false: show "Streetdeck required" message
- First Ops access should trigger `ops.first_access` event

---

## Implementation Checklist

For agents implementing this walkthrough:

### Prerequisites
- [ ] Onboarding chain complete flag check
- [ ] Class selection complete flag check
- [ ] Cred balance tracking functional

### Clinic Interior
- [ ] Dr. Lira Voss NPC spawned at correct position
- [ ] NPC has interaction prompt
- [ ] Dialogue system supports conditional options

### Purchase Flow
- [ ] Cred check before showing purchase option
- [ ] Cred deduction on purchase
- [ ] Streetdeck flag persistence
- [ ] Reward popup display
- [ ] Event emission for analytics

### Ops Unlock
- [ ] Ops terminal checks Streetdeck flag
- [ ] First access event fires correctly
- [ ] Full Ops UI loads after purchase

### Edge Cases
- [ ] Player with exactly 500 creds can purchase
- [ ] Player cannot purchase twice
- [ ] Streetdeck persists across save/load
- [ ] Cred display updates immediately after purchase

---

## Notes

- The 500 cred gate ensures players have engaged with either Mission Board jobs or Work Ledger contracts before accessing full agent capabilities.
- Dr. Lira Voss is an Elf (per character roster) with ex-corporate researcher background.
- The Streetdeck is both a narrative device and a progression gate—it represents the player's "operating license" in the mesh.
- This purchase is one-time; the Streetdeck cannot be lost or sold.
