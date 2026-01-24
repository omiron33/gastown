# Quest Script (Q003) — `onboard-retrieve-token`

Status: Draft (content spec for implementation agents)  
Category: onboarding  
Archetype: retrieve / hack / survive-trace  
Primary antagonist: Corp presence (Director Ilya Vale shadow)  
Location: Ops Ether vault instance  
Related docs:
- `docs/quest-data-model.md`
- `docs/onboarding-first-contact-hub.md`
- `docs/onboarding-flow-state-machine.md`
- `docs/onboarding-quest-branching-rules.md`
- `docs/loot-cred-reward-tables.md`
- `docs/questline-design-interview.md`

---

## 1) High Concept
The shards weren’t the problem — they were the map. The player returns to Ops, jacks into the Ether, and pulls an **access token** from a vault that’s actively watched. This is the onboarding capstone: it forces the player to confront Trace pressure and learn that loadout choices and class direction matter.

This quest unlocks (on success):
- agent runs
- class selection
- district gate travel
- inventory/loadout becomes meaningful
 - (parallel track) Work Ledger onboarding contract is offered (Codex/Claude) to satisfy the 25% progression requirement (see `docs/quest-script-vibework-onboarding-chain.md`)

Note on Streetdeck:
- The Streetdeck is not automatically granted here; completing Q003 should make the player eligible (and funded) to purchase it.

---

## 2) Quest Template (stable keys)
### QuestTemplate
- slug: `onboard-retrieve-token`
- title: `Retrieve: Vault Key`
- description (diegetic brief):
  - “There’s a key in the Ether. Not yours. Not theirs. Pull it before the watcher notices it’s missing.”
- narrative beats (tags / short):
  - “Vault run”
  - “Corp shadow”
  - “Trace is real”
  - “First real key”
- npc_giver_id: `npc_rook_vance` (Rook frames the job; Lira provides prep context)
- location_tags: `["Ops", "Ether", "Vault"]`
- repeatable: false

### ObjectiveTemplates (ordered)
1) `obj_retrieve_brief_and_prep`
   - type: talk / prepare
   - diegetic: “Get the vault brief. Choose your risk. Set your loadout.”
   - success: accept quest + select risk tier
2) `obj_retrieve_enter_ops`
   - type: reach
   - diegetic: “Get to Ops. Jack in.”
   - success: enter Ops interior
3) `obj_retrieve_jack_in`
   - type: hack / enter
   - diegetic: “Cross into the Ether.”
   - success: activate the Ops standing terminal and enter Ether instance
4) `obj_retrieve_open_vault`
   - type: hack / survive
   - diegetic: “Open the vault while holding trace below the burn line.”
   - success: access vault node before Trace=100% and before timer expires
5) `obj_retrieve_extract_token`
   - type: retrieve
   - diegetic: “Take the token. Leave no echo.”
   - success: token obtained
6) `obj_retrieve_whisper_choice`
   - type: choose / pact
   - diegetic: “Something in the Ether offers you a shape. Choose carefully.”
   - success: player selects a class path (presented by the whisper contact)
7) `obj_retrieve_return_to_rook`
   - type: return
   - diegetic: “Return to Rook with the key.”
   - success: interact with Rook after token retrieval (and after the Ether choice)

---

## 3) Current World Assumptions
- Ops interior exists and includes a terminal interaction surface.
- Ether instance can be represented with:
  - a dedicated combat/minigame scene, OR
  - a terminal app flow until the 3D Ether arena exists.
- Corp presence can be represented as:
  - ICE enemy variants, UI warnings, and/or environmental changes.

---

## 4) Risk Tier Branch (difficulty knobs)
Risk tier should modulate:
- enemy count (Sentry ICE)
- enemy aggression
- trace speed
- time limit

Suggested defaults (agents can tune):
- Low: fewer sentries, slower trace, longer time
- Medium: baseline
- High: more sentries, faster trace, shorter time

Additionally, feed forward Q002 taint:
- Higher `onboard.collect.taint_level` increases trace speed and/or decreases time limit in this quest.

---

## 5) Corp Presence (antagonist flavor)
Director Ilya Vale is not a “boss fight” here — it’s a shadow:
- UI/VO copy uses corporate language described like sorcery.
- The vault “notices” you; Trace feels like being named.

Corp copy fragments (short, used sparingly):
- “UNAUTHORIZED PATTERN”
- “SIGNATURE DRIFT DETECTED”
- “CORRECTION IN PROGRESS”

---

## 6) Quest Start: Dialogue Script

### Briefing (Rook)
Rook:
1. “Those shards weren’t loot. They’re a map.”
2. “Ops has a door into the Ether. You open it, you don’t blink.”
3. “There’s a key in a vault that doesn’t want to be real.”
4. “Trace hits the top — you’re done. Not dead. Marked.”

Risk prompt:
- “Pick your risk. Then commit.”

Optional mention of loadout:
- “Bring what you’ve got. After this, what you carry starts to matter.”

Optional mention of Streetdeck (permission vs ownership):
- “Key gets you clearance. Hardware costs creds.”

### If player has been trace-burned before (Q001 failure branch)
Rook:
- “Don’t pretend you didn’t feel it last time.”
- “If you’re clean, you move. If you’re dirty, you get hunted.”

---

## 7) Objective Flow (what the player does)
### Objective 1 — Brief & prep
- Player accepts quest and chooses risk tier.
- System encourages the idea of loadout (even if loadout UI is minimal).

### Objective 2–3 — Enter Ops and jack in
- Player walks into Ops interior and activates the standing terminal.
- Ether avatar becomes glyph-wrapped silhouette.

### Objective 4–5 — Vault run
Core loop (MVP-friendly):
- The “vault” is a node guarded by Sentry ICE.
- Player must keep Trace < 100% until:
  - they defeat/evade guards AND
  - they interact with the vault node AND
  - the extraction timer completes.

Success criteria:
- Token acquired before time limit and before Trace=100%.

Failure criteria:
- Trace reaches 100% (primary)
- Time limit expires (secondary; treated as trace overflow in narrative)

### Objective 6 — Return to Rook
### Objective 6 — Whisper choice (class selection in-Ether)
After the token is obtained (still in-Ether), the whisper contact appears.

Intent:
- The player is offered class selection as a “shape” or “pact” in the Ether.
- This is not presented as a menu from Rook; it is a moment of consequence.

Whisper stance:
- The whisper entity identifies itself as `NULL`.
- It demands a promise (debt) in exchange for the door it opens:
  - “Spare a watcher.”
- Lira warns not to trust it, but it is not optional here.

Promise fulfillment hook (so “Spare a watcher” can matter later):
- The “watcher” is a bound Ether spirit trapped inside a corp system.
- “Spare” means sealing it (using Quieting/mana) instead of deleting it.
- The reward for honoring the promise is not immediate power; it unlocks a hidden door/route later.

NULL class pitches (imperative; street ops tone):
- Decker:
  - “Breach. Extract. Vanish.”
  - “Trace is a leash. Cut it.”
- Fixer:
  - “Know who pays.”
  - “Never fight for free.”
- Architect:
  - “Own the grid.”
  - “Turn terrain into weapon.”

Class mechanics (what this choice means behind the scenes):
- Decker: burst extraction + stealth/veil.
- Fixer: rewards economy + smuggling loadouts.
- Architect: constructs + defensive play.

Starter skills granted immediately on class selection (first taste):
- Decker — `Veil Protocol`
  - Short Ether stealth window; reduces trace visibility and enables cleaner extraction repositioning.
- Fixer — `Smuggler Slot`
  - Unlock a temporary extra loadout slot / hot-swap pocket (inventory becomes meaningful immediately).
- Architect — `Aegis Construct`
  - Summon a defensive construct that draws pressure and mitigates incoming trace spikes briefly.

Then:
- Player returns to body in Ops and goes back to Rook for payout and onboarding completion unlocks.

---

## 8) Fail-forward Rules (onboarding-safe)
Failure should not hard-block onboarding completion. Use one of:
- Grant partial rewards + re-offer with a different entry vector (alternate lead), OR
- Allow retry but add a world modifier that makes the hub “noisier”, OR
- Add a “prep” sub-objective (clinic cleanse / loadout upgrade) that’s achievable.

Agents should treat Q003 as the onboarding capstone: retries are allowed, but each failure should change something (world state, taint, or dialogue).

---

## 9) Rewards (aligned with `docs/loot-cred-reward-tables.md`)
Base rewards for Q003:
- XP: 100
- Creds: 250
- Loot: 1x uncommon program or module

Risk multiplier applies:
- Low: 1.0x
- Medium: 1.2x
- High: 1.5x

Quest completion unlock bundle (core onboarding completion):
- Agent runs unlocked (permission / license issued)
- Class selection performed (whisper contact moment)
- District gate travel unlocked
- Inventory/loadout becomes meaningful (enable loadout/slotting loop)

Streetdeck purchase gate:
- On completion, the player has “permission” and enough creds to buy a Streetdeck, but must still purchase it to execute agent runs.

Work Ledger gate (75/25 progression accounting):
- The player should be able to explore freely after Q003, but progression into “deep runs” should enforce the Work ledger threshold described in `docs/vibe-work-integration.md`.

Rook handoff VO (success):
- “That key changes what you can touch.”
- “You’re in the system now. Welcome.”

---

## 10) Quest Flags, Events, and Unlocks
### Suggested quest flags
- `onboard.retrieve.offered`
- `onboard.retrieve.accepted`
- `onboard.retrieve.ops_entered`
- `onboard.retrieve.jacked_in`
- `onboard.retrieve.vault_opened`
- `onboard.retrieve.token_obtained`
- `onboard.retrieve.whisper_pact_made`
- `onboard.retrieve.class_selected`
- `onboard.retrieve.complete`

### Suggested events emitted
- `quest.offered` (slug=`onboard-retrieve-token`)
- `quest.accepted` (risk_tier)
- `quest.updated`
- `quest.completed` (outcome=`success`)
- `quest.failed` (outcome=`failure`, reason=`trace_burn`|`timeout`)
- `reward.granted`
- `progression.updated` (unlock bundle)

---

## 11) Agent Build Checklist
- [ ] Implement the quest template + objective templates.
- [ ] Implement an Ops “jack-in” interaction surface.
- [ ] Implement an Ether vault instance with:
  - trace meter pressure
  - time limit
  - Sentry ICE enemies
  - token extraction interaction
- [ ] Apply Q002 taint as a modifier to Q003 difficulty.
- [ ] On success, flip the progression unlocks:
  - agent runs
  - class selection
  - district gate travel
  - loadout/inventory loop

---

## 12) Walkthrough Transcript (ideal run)
1. Player completes Q002 and returns to Rook.
2. Rook briefs: vault key pull. Player chooses risk.
3. Player enters Ops, jacks into Ether.
4. Player survives the vault pressure, keeps trace below burn line, extracts token.
5. Player returns to Rook; onboarding unlock bundle triggers and free exploration begins.
