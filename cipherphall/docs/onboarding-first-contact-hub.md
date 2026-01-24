# Onboarding First Contact + Hub Definition

## First Contact NPC: Rook Vance
Role: primary onboarding guide, quest broker, and recurring contact.

### Profile
- Handle: Rook Vance
- Archetype: low-burn fixer with street-level credibility
- Presentation: calm, practical, dry humor, never rushes the player
- Motivation: keep Latchpoint stable, recruit capable runners, settle a quiet debt
- Voice notes: short sentences, tactical framing, avoids exposition dumps

### Function in Onboarding
- Anchors the first contact scene at the hub.
- Sets the expectation of the clear -> collect -> retrieve chain.
- Frames Streetdeck purchase as the first real "license" to run.
- Class specialization choice is presented in-Ether (by NULL) at the end of the Retrieve quest (Q003), not by Rook.

### Interaction Beats
- First meeting: offers "proof-of-work" jobs, tags the player with a soft debt marker.
- Between quests: checks in after each job, highlights next objective.
- Post-purchase: unlocks agent-run access and points to class specialization.

## Hub Location: Latchpoint Yard (Relay Spire)

### Location Summary
- Fixed spawn hub regardless of repo count.
- Visual anchor: Relay Spire (derelict comms tower) at the yard center.
- Mood: scrapyard-market hybrid, neon salvage, improvised networks.

### Hub Functions
- Spawn point and safe zone.
- Rook Vance stands near the Relay Spire entrance ramp.
- Dr. Lira Voss vendor stall for Streetdeck purchase.
- Access to first travel routes for clear/collect/retrieve quests.

### Hub Layout Notes
- Entry: Yard gate -> Relay Spire concourse.
- Vendor strip: decksmith stall, med bay, barter kiosk.
- Mission board: Rook's holo board with quest log sync.

## Onboarding Trigger Points

### Trigger 1: First Arrival (Latchpoint Spawn)
- Condition: new player session or no onboarding quest history.
- Action: spawn at Latchpoint Yard; force camera focus on Relay Spire.
- Result: Rook Vance visible and highlighted as the first interaction.

### Trigger 2: First Contact Dialogue
- Condition: player interacts with Rook Vance.
- Action: deliver onboarding intro, assign "Clear" quest.
- Result: quest status set to active; map marker for daemon nest.

### Trigger 3: Post-Clear Check-In
- Condition: clear quest completed.
- Action: Rook follow-up line and reward handoff.
- Result: unlock "Collect" quest; add data shard markers.

### Trigger 4: Post-Collect Check-In
- Condition: collect quest completed.
- Action: Rook follow-up line and reward handoff.
- Result: unlock "Retrieve" quest; courier stash marker.

### Trigger 5: Streetdeck Purchase Gate
- Condition: player has >= 500 creds and interacts with Dr. Lira Voss.
- Action: Streetdeck purchase UI; apply deck to inventory.
- Result: unlock ability to *execute* agent runs; auto-approve becomes available.

### Trigger 5B: Work Ledger Contract Offer (Vibe Work, 25%)
- Condition: player uses the Mission Board for the first time OR completes the Retrieve quest (Q003).
- Action: Mission Board posts a “client work order” and Ops terminal offers provider choice (Codex / Claude).
- Result: Work ledger is initialized; player can earn Work Creds/XP “in the background” to satisfy the 75/25 progression model.

### Trigger 6: Class Specialization Unlock
- Condition: retrieve quest completed (token obtained).
- Action: class path choice is presented by the whisper contact (NULL) in-Ether, not by Rook.
- Result: add first class skill and unlock faction-aligned contact.

## Event/State Hooks (Suggested IDs)
- onboarding.spawned
- onboarding.rook_intro
- onboarding.quest.clear.complete
- onboarding.quest.collect.complete
- onboarding.quest.retrieve.complete
- onboarding.streetdeck.purchased
- onboarding.class.unlocked
- workledger.offered
- workledger.provider.selected
- workledger.receipt.posted
