# Quest Script (Act 2 / Q005) — `act2-extract-containment-shard`

Status: Draft (content spec for implementation agents)  
Category: act2  
Archetype: extraction (physical recon → Ether pull → physical turn-in)  
Quest giver: Mission Board terminal (cold contract text)  
Tone: grounded; fantasy remains subtle (corp language reads like magic)  
Related docs:
- `docs/quest-data-model.md`
- `docs/questline-design-interview.md`
- `docs/onboarding-plot-frame-midgame-objectives.md`

---

## 1) High Concept
Contract 001 proved you can break a ward. Contract 002 proves you can steal from the system without being named by it.

The Mission Board posts a cold extraction job: pull a **containment shard** (a memo fragment / map piece) from a telemetry buffer in the Ether. It’s valuable because it’s the first tangible evidence that the corp is running a living containment policy around Latchpoint — without revealing the director by name yet.

This contract reinforces:
- stealth/burst vs defense vs logistics as equally valid approaches
- that the district gate is real travel (you’re not only running hub loops)
- that inventory/loadout affects outcomes (you can bring a specialized tool)

---

## 2) Mission Board Posting (cold contract text)
Title: `CONTRACT: EXTRACTION / CONTAINMENT SHARD`

Body:
> TARGET: Buffer Segment (“Containment Shard”)  
> SOURCE: Telemetry overflow spool  
> REQUIREMENT: Extract and return. Leave minimal echo.  
> NOTICE: Correction will occur if signature persists.  
> PAYMENT: premium (plus map value)

---

## 3) Quest Template (stable keys)
### QuestTemplate
- slug: `act2-extract-containment-shard`
- title: `Extract: Containment Shard`
- npc_giver_id: null (Mission Board)
- location_tags: `["DistrictGate", "Hub", "Ops", "Ether", "CorpTelemetry"]`
- repeatable: true (later), but treat as “Contract 002” in the initial chain

### ObjectiveTemplates (ordered)
1) `obj_act2_002_accept_and_route`
   - type: accept / choose
   - diegetic: “Accept contract. Choose risk. Route to the buffer.”
2) `obj_act2_002_travel_to_district_gate`
   - type: reach
   - diegetic: “Use the district gate. Find the relay shed.”
3) `obj_act2_002_physical_recon`
   - type: scout / interact
   - diegetic: “Confirm the buffer source. Mark its seam.”
4) `obj_act2_002_enter_ops_and_jack_in`
   - type: reach / enter
   - diegetic: “Return to Ops. Jack in.”
5) `obj_act2_002_ether_pull_shard`
   - type: extract / survive-trace
   - diegetic: “Pull the shard before you’re named.”
6) `obj_act2_002_turn_in`
   - type: return
   - diegetic: “Return to the Mission Board for payment.”

---

## 4) Staging Notes (show gate travel early)
This contract should explicitly require district gate travel to validate the unlock:
- The physical recon target lives on the far side of the gate.
- The Ether target is only reachable once the seam is marked.

---

## 5) Risk Tier Branch
Risk tier modulates:
- trace speed
- time limit
- enemy aggression (pressure during extraction)

Keep enemy count small; the focus is “extract under pressure”.

Suggested defaults:
- Low: trace 1.0x, 180s, aggression low
- Medium: trace 1.2x, 120s, aggression medium
- High: trace 1.4x, 60s, aggression high

---

## 6) “Spare a watcher” Promise Payoff (availability)
Contract 001 already paid off immediately. For Contract 002, keep the promise payoff subtle:
- If the player honored the promise, include a hidden corridor that reduces travel distance inside the Ether buffer.
- It does *not* hand out the reward for free; it just makes the pull cleaner.

---

## 7) Class Solution Emphasis (equal viability)
### Decker
- Best path: clean extraction by timing `Veil Protocol` around the pull window.
- Optional perk: bonus payout if trace stays below a low threshold for the entire run.

### Fixer
- Best path: use `Smuggler Slot` to bring a “buffer hook” tool alongside combat/defense tools.
- Optional perk: higher payout by finding an extra cache marker during physical recon.

### Architect
- Best path: use `Aegis Construct` to stabilize the pull zone while the shard is extracted.
- Optional perk: defensive play makes the “perfect pull” easier (less spike damage).

---

## 8) Rewards
Baseline:
- Creds: premium (act2 contract)
- XP: act2 baseline
- Item: `containment_shard_01` (story evidence / map fragment)

Narrative payoff:
- The shard contains partial containment language (no director name yet).
- This shard becomes the first breadcrumb toward “Break the ICE Wall” (Act 3 Objective 1).

---

## 9) Agent Build Checklist
- [ ] Mission Board contract text and acceptance flow.
- [ ] Require district gate travel and add a “relay shed” recon interactable.
- [ ] Gate Ether instance behind physical seam marking.
- [ ] Implement a timed extraction interaction (pull window) with trace pressure.
- [ ] Turn-in at Mission Board yields payment and records shard as evidence item/flag.

