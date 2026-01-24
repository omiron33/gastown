# Quest Script (Midgame) — `mid-break-icewall-002-power-relay-weakpoint`

Status: Draft (content spec for implementation agents)  
Category: midgame / cluster-break-icewall  
Archetype: sabotage / expose-seam / exfil  
Primary contact: Mission Board (Ops contract) with optional Rook framing  
Entry requirement: `icewall_segment_map_01` acquired

Related docs:
- `docs/quest-data-model.md`
- `docs/questline-master-outline.md`
- `docs/quest-script-midgame-cluster-break-icewall.md`
- `docs/loot-cred-reward-tables.md`

---

## 1) High Concept
The ICE Wall segment you decoded is held in place by a real anchor: a relay site that keeps the containment pattern “powered” and coherent. You don’t break the wall yet — you lower its teeth by cutting the relay’s reinforcement node.

This is the first time the “city is physical” and “the Ether is physical” are explicitly the same job.

---

## 2) Quest Template (stable keys)
### QuestTemplate
- slug: `mid-break-icewall-002-power-relay-weakpoint`
- title: `Sabotage: Relay Weakpoint`
- description (diegetic brief):
  - “Find the anchor. Cut the reinforcement. Leave before the correction arrives.”
- npc_giver_id: `npc_mission_board` (conceptual)
- location_tags: `["District", "RelaySite", "Ops", "Ether", "IceWall"]`
- repeatable: false

### ObjectiveTemplates (ordered)
1) `obj_relay_reach_site`
   - type: reach
   - diegetic: “Reach the relay site marked by the map.”
   - success: player enters relay site volume (district travel)
2) `obj_relay_expose_seam`
   - type: interact / prep
   - diegetic: “Expose the seam. Create a jack-in point.”
   - success: interact with physical relay panel; seam marked
3) `obj_relay_jack_in`
   - type: enter
   - diegetic: “Jack into the seam.”
   - success: enter Ether instance from relay seam
4) `obj_relay_sabotage_node`
   - type: sabotage / timer
   - diegetic: “Sabotage the reinforcement node before Trace names you.”
   - success: sabotage completes before Trace=100% and before time limit
5) `obj_relay_exfil`
   - type: exfil / survive
   - diegetic: “Exfil under pressure. Leave no echo.”
   - success: exit volume reached (or Ether exfil gate cleared)

---

## 3) Promise Hook (NULL debt payoff lane)
If the player honored “Spare a watcher” (future flag: `null.promise.honored`):
- reveal a hidden approach corridor to the relay site OR a hidden Ether lane during sabotage.

This should be:
- optional (never required),
- meaningful (reduces trace pressure or bypasses one sentry wave),
- and diegetic (a door that “was always there” once you know the word).

---

## 4) Mechanics: Relay Sabotage Run
Pressure knobs:
- Trace speed
- Enemy count / aggression (Sentry ICE)
- Time limit for sabotage interaction

Recommended structure:
- physical prep is short and safe
- Ether portion is short and sharp
- exfil is a brief “hold the line” or “run to the exit” beat

Fail-forward:
- If the sabotage fails, do not consume the map.
- Increase “heat” on the relay site and require either:
  - a cooldown timer, or
  - a prep purchase (vendor) to reduce trace, or
  - a different entry lane (if promise honored).

---

## 5) Rewards
Primary reward (world modifier):
- `icewall_trace_density_down` applied to one segment (the segment from `icewall_segment_map_01`)

Secondary rewards (tunable):
- XP: 140
- Creds: 250

Optional loot:
- 1x uncommon module or consumable

---

## 6) Flags, Events, and Unlocks
Suggested flags:
- `mid.icewall.relay.offered`
- `mid.icewall.relay.seam_exposed`
- `mid.icewall.relay.sabotage_complete`
- `mid.icewall.relay.complete`

Suggested events:
- `quest.offered` (slug=`mid-break-icewall-002-power-relay-weakpoint`)
- `quest.updated`
- `quest.completed`
- `world.modifier.applied` (modifier=`icewall_trace_density_down`)

Unlock:
- unlock next quest: `mid-break-icewall-003-decoy-trace-and-spike`

---

## 7) Agent Build Checklist
- [ ] Add relay site POI + seam interaction surface.
- [ ] Add Ether sabotage instance (reinforcement node + trace pressure).
- [ ] Persist segment modifier state for later runs.
- [ ] Add optional promise lane reveal (if `null.promise.honored`).

