# Quest Script (Act 2 / Q004) — `act2-sabotage-telemetry-ward`

Status: Draft (content spec for implementation agents)  
Category: act2  
Archetype: sabotage (physical prep → Ether strike → physical exfil)  
Quest giver: Mission Board terminal (diegetic job board)  
Tone: cold contract text; fantasy remains subtle (corp language reads like magic)  
Related docs:
- `docs/quest-data-model.md`
- `docs/onboarding-quest-branching-rules.md`
- `docs/questline-design-interview.md`
- `docs/vibe-work-integration.md`

---

## 1) High Concept
A high-value sabotage contract hits the Mission Board: a corporate telemetry ward has been threaded through local traffic. It isn’t a camera or a guard. It’s a pattern. Disable it before it locks down movement and starts naming people.

This is the first post-onboarding quest intended to prove:
- the world can stage multi-part objectives (physical + Ether)
- class choice matters via multiple valid solutions
- inventory/loadout matters immediately
- the “Spare a watcher” promise can pay off as a hidden route

Vibe work integration note (75/25 progression):
- This is a good moment to surface (or re-surface) the Work Ledger onboarding contract if the player has ignored it.
- Keep it optional in-the-moment (don’t interrupt the contract); deliver it as a parallel Mission Board posting with “WORK CREDIT POSTED” receipts.

---

## 2) Mission Board Posting (cold contract text)
Title: `CONTRACT: WARD DISABLE / TELEMETRY ANCHOR`

Body:
> TARGET: Telemetry Anchor (Ward Node)  
> EFFECT: Pattern capture escalation / route denial  
> REQUIREMENT: Disable Anchor and confirm collapse in Ether  
> NOTICE: Unauthorized signatures will be corrected.  
> PAYMENT: premium (module-class upgrade eligible)

Optional footer hint (subtle, only if player spared watcher):
> NOTE: Some doors open for those who seal, not delete.

---

## 3) Quest Template (stable keys)
### QuestTemplate
- slug: `act2-sabotage-telemetry-ward`
- title: `Sabotage: Telemetry Ward`
- description (diegetic brief):
  - “Disable the Anchor. Stop it from learning names.”
- npc_giver_id: null (Mission Board)
- location_tags: `["Latchpoint", "Ops", "Ether", "CorpTelemetry"]`
- repeatable: true (later), but for now treat as a one-shot “first contract”

### ObjectiveTemplates (ordered)
1) `obj_act2_accept_and_brief`
   - type: accept / choose
   - diegetic: “Accept the contract. Choose risk. Prep your loadout.”
2) `obj_act2_physical_prep`
   - type: reach / interact
   - diegetic: “Acquire the kit. Expose the seam.”
3) `obj_act2_enter_ops`
   - type: reach
   - diegetic: “Get to Ops. Jack in.”
4) `obj_act2_ether_disable_anchor`
   - type: sabotage / survive-trace
   - diegetic: “Collapse the ward from inside the Ether.”
5) `obj_act2_confirm_collapse`
   - type: verify
   - diegetic: “Confirm the Anchor is blind.”
6) `obj_act2_exfil_and_collect`
   - type: return
   - diegetic: “Exit clean. Collect payment and the upgrade.”

---

## 4) Location + Staging
This quest is intentionally split (C):
- Physical prep: hub exterior (a “maintenance panel” near a landmark)
- Ether execution: Ops interior → Ether instance
- Physical exfil: return to hub, claim on Mission Board

Physical prep requirement (your chosen structure):
- The player must first visit the Vendor interior to acquire a “kit” needed to sabotage the Anchor.
- After acquiring the kit, the player returns to the hub and can expose the Anchor housing seam.

Suggested physical Anchor housing placements (hub; pick one):
- Near gate area
- Near Relay Spire base
- Near the Ops door facade

---

## 5) Risk Tier Branch (difficulty knobs)
Risk tier modulates:
- trace speed
- enemy aggression
- time limit

Keep enemy count minimal for this first Act 2 contract; focus on pressure and time.

Suggested defaults:
- Low: trace 1.0x, aggression low, 180s
- Medium: trace 1.2x, aggression medium, 120s
- High: trace 1.4x, aggression high, 60s

---

## 6) “Spare a watcher” Promise Payoff (immediate)
If the player honored NULL’s promise in onboarding (sealed the watcher instead of deleting it):
- A hidden room/route becomes available in the Ether instance.
- That hidden room contains the **upgrade module** for this contract.
- This effectively “skips half the objectives” in terms of difficulty:
  - the player can secure the module early,
  - the remaining goal is to complete the sabotage and get paid.

If the player did not honor the promise:
- The module is awarded only on contract completion.

---

## 7) Class-Specific Solution Paths (shared quest, different approaches)
All classes complete the same objectives, but have distinct “best” approaches.

### Decker (burst extraction + stealth/veil)
Primary strength: finish fast, avoid pressure.
- Use `Veil Protocol` windows to cross danger lanes and interact with the Anchor quickly.
- Play pattern: “Breach → disable → vanish” under time limit.
- Class expression: route choice + timing, not raw damage.

### Fixer (rewards economy + smuggling loadouts)
Primary strength: bring the right thing, profit, reduce friction.
- Use `Smuggler Slot` to carry a specialized tool/program just for this contract.
- Play pattern: “prep better → smoother disable → cleaner payout”.
- Class expression: loadout planning and turning risk into reward.

### Architect (constructs + defensive play)
Primary strength: endure pressure, create space.
- Use `Aegis Construct` to draw heat and flatten trace spikes during disable windows.
- Play pattern: “stabilize → hold → rewrite” while staying alive under trace pressure.
- Class expression: survivability and control in constrained arenas.

---

## 8) Concrete Mechanics Beats (so agents implement the same quest)

### Physical prep (Vendor → Hub)
Step intent:
- Teach that contracts can require physical world preparation (not just Ether).
- Make loadout meaningful immediately.

Implementation shape:
1) Go to Vendor interior and acquire: `kit_anchorbreaker` (placeholder item ID).
   - The Vendor can be a terminal interaction until a real vendor NPC exists.
   - In-world name: “Breaker bundle”.
2) Return to the hub and interact with the Anchor housing to “expose the seam”.
   - This gates the Ether instance (you can’t disable the ward until the seam is exposed).

### Ether disable (Logic bomb + timed escape)
Disable is not “kill everything”; it’s sabotage.

Core loop:
1) Reach the ward node in Ether.
2) Plant a logic bomb (start an extraction/detonation timer).
3) Escape to the exit corridor before detonation completes.

### Exfil fight (wave at once)
On the way out (or at the Ether exit), the player must fight a group of sentries at once:
- Spawn a simultaneous wave (count scales by risk).
- The wave exists to punctuate the escape and make the timer feel meaningful.
- Winning the wave is required to exit cleanly and claim payment.
 - Arena framing: last-stand at the exit door (clear the wave, then leave).

Risk scaling suggestion for the wave:
- Low: 2 sentries
- Medium: 4 sentries
- High: 6 sentries

---

## 9) Rewards (first class deck/module upgrade)
This quest awards a **universal** upgrade module (your choice A):
- Every class receives the same module,
- but it synergizes differently depending on class.

Placeholder module (stable ID for agents; tune later):
- `module_anchorbreaker_mk1` — “Telemetry Anchorbreaker Mk I”

Synergy notes:
- Decker: pairs with stealth/burst to reduce time-to-disable.
- Fixer: increases value of loadout choices (module makes the right tool better).
- Architect: boosts construct durability or reduces spike damage during holds.

Standard rewards:
- Creds: premium (act2 contract)
- XP: act2 baseline (tune later)

---

## 10) Completion + Payment Delivery
Payment is collected via Mission Board (not NPC):
- After exfil, the Mission Board shows a “Contract Completed” receipt.
- The receipt uses cold corp phrasing (still diegetic).

---

## 11) Quest Flags, Events, and Hooks
Suggested flags:
- `act2.contract.telemetry_ward.accepted`
- `act2.contract.telemetry_ward.kit_acquired`
- `act2.contract.telemetry_ward.physical_seam_exposed`
- `act2.contract.telemetry_ward.jacked_in`
- `act2.contract.telemetry_ward.logic_bomb_armed`
- `act2.contract.telemetry_ward.anchor_disabled`
- `act2.contract.telemetry_ward.exfil_wave_defeated`
- `act2.contract.telemetry_ward.module_acquired`
- `act2.contract.telemetry_ward.complete`

Promise payoff flag:
- `onboard.promise.spare_watcher_honored` (or equivalent)

Suggested events:
- `quest.offered` / `quest.accepted` / `quest.updated` / `quest.completed`
- `reward.granted`
- `module.unlocked` (module id)

---

## 12) Agent Build Checklist
- [ ] Add Mission Board posting and acceptance flow (cold contract text).
- [ ] Add Vendor “kit pickup” interaction (Vendor interior).
- [ ] Add physical “Anchor housing” interactable in the hub gated by the kit.
- [ ] Add Ops jack-in and Ether instance for the ward.
- [ ] Add hidden-room branch gated by `spare watcher` promise, containing the module.
- [ ] Award the universal module on completion if not already acquired.
- [ ] Implement logic bomb arm + timed escape.
- [ ] Implement simultaneous exfil wave (group of sentries at once) and gate exit on victory.
- [ ] Ensure each class’s starter skill provides a viable advantage path.
