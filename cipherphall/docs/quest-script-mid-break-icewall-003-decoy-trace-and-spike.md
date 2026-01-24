# Quest Script (Midgame) — `mid-break-icewall-003-decoy-trace-and-spike`

Status: Draft (content spec for implementation agents)  
Category: midgame / cluster-break-icewall  
Archetype: two-phase run (decoy + spike)  
Primary contact: Mission Board (Ops contract)  
Entry requirement: `icewall_trace_density_down` applied OR equivalent completion of `mid-break-icewall-002-power-relay-weakpoint`

Related docs:
- `docs/quest-data-model.md`
- `docs/questline-master-outline.md`
- `docs/quest-script-midgame-cluster-break-icewall.md`
- `docs/loot-cred-reward-tables.md`

---

## 1) High Concept
This is the first true breach. You don’t “hack” the ICE Wall; you convince it to look away.

Phase 1: create a decoy trace loud enough to pull attention.  
Phase 2: spike a narrow window and cross before correction snaps shut.

The Ether is a corridor you can only walk while nobody is watching the door.

---

## 2) Quest Template (stable keys)
### QuestTemplate
- slug: `mid-break-icewall-003-decoy-trace-and-spike`
- title: `Breach: Decoy and Spike`
- description (diegetic brief):
  - “Make noise on purpose. Then move in the silence it creates.”
- npc_giver_id: `npc_mission_board`
- location_tags: `["Ops", "Ether", "IceWall", "Corridor"]`
- repeatable: false

### ObjectiveTemplates (ordered)
1) `obj_breach_select_decoy`
   - type: choose / prepare
   - diegetic: “Choose your decoy method.”
   - success: player selects a decoy tool/program/loadout
2) `obj_breach_run_decoy_phase`
   - type: survive / hold
   - diegetic: “Run the decoy. Keep Trace below burn long enough to complete it.”
   - success: decoy completes before Trace=100%
3) `obj_breach_execute_spike`
   - type: timer / traverse
   - diegetic: “Spike the segment and cross the corridor before correction.”
   - success: cross completes within spike window
4) `obj_breach_confirm_proof`
   - type: confirm / return
   - diegetic: “Bring proof of breach.”
   - success: interact with mission board receipt surface

---

## 3) Decoy Methods (class flavor, same structure)
All methods do the same thing: create a “window” for the spike phase.

### Decker — “Ghost burst”
- shorter decoy time, higher risk spikes
- best for players who can reposition quickly

### Fixer — “Lure kit”
- requires a prep purchase or consumable
- longer decoy time, more forgiving spikes

### Architect — “Anchor decoy”
- drop a defensive construct that “holds” attention
- lower HP pressure; still trace-driven

---

## 4) Spike Phase (timing window)
Spike is a short window (example: 10–20 seconds) where:
- trace speed is temporarily reduced
- the corridor gate is open

Failure:
- if window expires, the corridor shuts and the player is dumped out (treated as failure)

Fail-forward:
- failure increases “heat” but does not consume the spike.
- allow retry after either:
  - short cooldown, or
  - additional prep, or
  - promise lane (if honored) that makes window slightly longer once.

---

## 5) Rewards
Primary reward (cluster progression):
- unlock access to a new Ether corridor segment (new “district lane” / new mission tier)
- add world flag: `icewall_breach_01`

Secondary rewards (tunable):
- XP: 180
- Creds: 350

Escalation breadcrumb:
- telemetry begins to hint at a director signature, still unnamed (“VALE-LIKE CORRECTION SIGNATURE” as flavor only).

---

## 6) Flags, Events, and Unlocks
Suggested flags:
- `mid.icewall.breach.offered`
- `mid.icewall.breach.decoy_method`
- `mid.icewall.breach.decoy_complete`
- `mid.icewall.breach.cross_complete`
- `mid.icewall.breach.complete`

Suggested events:
- `quest.offered` (slug=`mid-break-icewall-003-decoy-trace-and-spike`)
- `quest.updated`
- `quest.completed`
- `progression.updated` (unlock=`icewall_breach_01`)

---

## 7) Agent Build Checklist
- [ ] Implement decoy selection (diegetic) and store method flag.
- [ ] Implement two-phase Ether run (decoy phase + spike phase).
- [ ] Implement a corridor gate + timed window.
- [ ] Persist unlock flag `icewall_breach_01` to world state.
