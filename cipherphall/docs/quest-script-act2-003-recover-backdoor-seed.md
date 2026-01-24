# Quest Script (Act 2 / Q006) — `act2-recover-backdoor-seed`

Status: Draft (content spec for implementation agents)  
Category: act2  
Archetype: recovery + plant (physical intercept → Ether plant → confirm)  
Quest giver: Mission Board terminal (cold contract text)  
Tone: grounded, tense; fantasy remains subtle  
Related docs:
- `docs/quest-data-model.md`
- `docs/questline-design-interview.md`
- `docs/onboarding-plot-frame-midgame-objectives.md`

---

## 1) High Concept
Contract 003 turns evidence into leverage: recover a **Backdoor Seed** and plant it where the system can’t easily scrape it out.

The seed is not a magic item; it’s a persistent pattern — a small, stubborn “spell-protocol” that becomes real only after it’s planted and stabilized. This is the end of Act 2 and the bridge into midgame Objective 3 (“Plant the Backdoor”).

This contract teaches:
- physical world interception matters (you can’t hack what you don’t have)
- Ether planting is a timed window under trace pressure
- success creates a persistent world-state modifier (backdoor exists)

---

## 2) Mission Board Posting (cold contract text)
Title: `CONTRACT: RECOVERY / BACKDOOR SEED`

Body:
> TARGET: Backdoor Seed (pattern carrier)  
> SOURCE: Courier cache / dead-drop relay  
> REQUIREMENT: Recover seed. Plant seed. Confirm stability.  
> NOTICE: Correction will occur if the seed is detected.  
> PAYMENT: premium (plus ongoing access)

---

## 3) Quest Template (stable keys)
### QuestTemplate
- slug: `act2-recover-backdoor-seed`
- title: `Recover: Backdoor Seed`
- npc_giver_id: null (Mission Board)
- location_tags: `["Hub", "DistrictGate", "Ops", "Ether", "CourierCache"]`
- repeatable: false (treat as Act 2 chain capstone)

### ObjectiveTemplates (ordered)
1) `obj_act2_003_accept_and_prep`
   - type: accept / choose
   - diegetic: “Accept contract. Choose risk. Prep for intercept.”
2) `obj_act2_003_intercept_seed`
   - type: retrieve / chase
   - diegetic: “Find the drop. Recover the seed before it goes cold.”
3) `obj_act2_003_return_to_ops`
   - type: reach
   - diegetic: “Get to Ops with the seed.”
4) `obj_act2_003_ether_plant`
   - type: plant / timed
   - diegetic: “Plant the seed. Hold the window.”
5) `obj_act2_003_confirm_stability`
   - type: verify
   - diegetic: “Confirm it’s anchored.”
6) `obj_act2_003_turn_in`
   - type: return
   - diegetic: “Collect payment. Keep the door.”

---

## 4) Staging
Split structure:
- Physical intercept happens outside (hub or district edge).
- Ether plant happens via Ops jack-in.

Prefer placing the courier cache on the far side of the district gate to keep gate travel relevant.

---

## 5) Risk Tier Branch
Risk modulates:
- trace speed during planting
- time window length
- exfil pressure (enemy aggression)

Suggested defaults:
- Low: longer plant window, slower trace, mild pressure
- Medium: baseline
- High: short window, fast trace, heavy pressure

---

## 6) Class Solution Expression
### Decker
- Best path: use `Veil Protocol` to reposition during the plant window and avoid getting pinned.
- “Burst” play: finish the plant fast and escape before the system responds.

### Fixer
- Best path: use `Smuggler Slot` to carry a specialized stabilizer tool (or a consumable) that extends the plant window.
- “Logistics” play: intercept route planning + better prep reduces the chance of needing retries.

### Architect
- Best path: use `Aegis Construct` to hold the planting zone, flattening spike pressure during the timed window.
- “Defense” play: survive the window reliably even when trace pressure is high.

---

## 7) “Spare a watcher” Promise Payoff (post-capstone hook)
Act 2 Contract 001 already provided the big immediate payoff. Here, the promise can echo quietly:
- If the player honored the promise, a hidden corridor can provide a safer plant approach lane.
- This is optional; it should not invalidate the contract if missed.

---

## 8) Rewards
Baseline:
- Creds: premium
- XP: act2 baseline

Persistent world-state reward:
- World modifier: `backdoor_seed_planted` (or equivalent)
- Effect: later ICE wall segments have an alternate entry route / reduced trace density on first breach attempt.

Story reward:
- Backdoor “door” becomes a diegetic affordance (“you can touch things you couldn’t before”).

---

## 9) Fail-forward (onboarding-safe, but Act 2 stakes)
Failure conditions:
- plant window collapses (timeout) OR trace burns to 100%

Fail-forward:
- The seed is not consumed on failure (or is recoverable).
- A retry is offered, but each failure should increase:
  - hub/district “noise” (more sentries), or
  - planting friction (shorter window), unless a prep step is taken.

---

## 10) Agent Build Checklist
- [ ] Mission Board contract posting + acceptance.
- [ ] Courier cache/dropped seed retrieval interaction staged in the world.
- [ ] Ops jack-in and Ether plant instance (timed window).
- [ ] Persistent world modifier on success (`backdoor_seed_planted`).
- [ ] Implement fail-forward retry loop with meaningful consequences.

