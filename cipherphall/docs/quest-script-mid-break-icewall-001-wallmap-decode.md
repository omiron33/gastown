# Quest Script (Midgame) — `mid-break-icewall-001-wallmap-decode`

Status: Draft (content spec for implementation agents)  
Category: midgame / cluster-break-icewall  
Archetype: decode / probe / survive-trace  
Primary contact: Lira Voss (`npc_lira_voss`) or Analysis Terminal  
Entry requirement: `containment_shard_01` acquired (Act 2 Q005)

Related docs:
- `docs/quest-data-model.md`
- `docs/questline-master-outline.md`
- `docs/quest-script-midgame-cluster-break-icewall.md`
- `docs/loot-cred-reward-tables.md`

---

## 1) High Concept
The containment shard isn’t a key; it’s a sentence. Corp telemetry encodes routes as policy language. You need to translate it into something you can walk: an ICE Wall segment map, verified by a probe run.

Theme rule:
- Corp language reads like spellcasting; the mechanics are still trace + timing + positioning.

---

## 2) Quest Template (stable keys)
### QuestTemplate
- slug: `mid-break-icewall-001-wallmap-decode`
- title: `Decode: Wall Map Shard`
- description (diegetic brief):
  - “Turn their policy into a path. Then prove the path exists.”
- npc_giver_id: `npc_lira_voss` (recommended) OR mission board auto-offer when shard is obtained
- location_tags: `["Clinic", "Ops", "Ether", "IceWall"]`
- repeatable: false

### ObjectiveTemplates (ordered)
1) `obj_wallmap_present_shard`
   - type: present / analyze
   - diegetic: “Bring the shard to an analysis surface.”
   - success: interact with Lira or the analysis terminal while shard is in inventory
2) `obj_wallmap_choose_decode`
   - type: choose
   - diegetic: “Choose how you’ll decode the shard.”
   - success: player selects a decode approach (class-flavored)
3) `obj_wallmap_probe_segment`
   - type: run / survive
   - diegetic: “Probe the segment. Keep Trace below the burn line.”
   - success: probe completes with Trace < 100%
4) `obj_wallmap_return_proof`
   - type: return
   - diegetic: “Return with proof the segment is real.”
   - success: interact with giver/terminal after probe success

---

## 3) Current World Assumptions (implementation-friendly)
- Clinic interior exists (Lira contact surface) OR an analysis terminal exists (mission board / ops terminal).
- Ether “probe” can be implemented as:
  - a short Ether arena with trace pressure, or
  - a terminal minigame with a trace meter and a timer.
- Inventory item `containment_shard_01` exists as quest evidence (or a placeholder item can be spawned by flag).

---

## 4) Decode Approaches (class flavored, same outcome)
Each approach results in the same quest output: `icewall_segment_map_01`.

### Decker — “Brute translation”
- Fastest decode.
- Downside: produces a “hot” map (higher trace density during probe).

### Fixer — “Acquire the missing words”
- Requires a trade step (optional micro-objective):
  - pay creds OR spend a contact favor
- Upside: produces a “clean” map (lower trace density during probe).

### Architect — “Stabilize the grammar”
- Adds a preparation action:
  - place a small “anchor” construct that smooths spike behavior in the probe
- Upside: probe is more defensible; trace spikes are less bursty.

Fail-forward rule:
- If the player chooses a “bad” decode (or fails the probe), they can still proceed after retry.
- Failure should increase “heat” but not block the cluster.

---

## 5) Dialogue Beats (short, diegetic)
### Lira (Clinic)
1. “This shard isn’t a file. It’s a confession.”
2. “They write routes as rules. It’s a ward with legal teeth.”
3. “Pick your method. I can’t pick your shape for you.”

Decode choice prompt (diegetic):
- “Brute it.” (Decker)
- “Buy the missing words.” (Fixer)
- “Stabilize it.” (Architect)

After probe success:
- “Good. Now it’s not a rumor. It’s a route.”

---

## 6) Probe Run (mechanics)
Recommended probe runtime:
- short (60–120s)
- goal is survival under trace pressure, not combat victory

Pressure knobs:
- Trace speed multiplier
- Spike frequency
- Enemy count (optional; can be 0 for a pure trace/timer probe)

Success:
- probe timer completes AND Trace < 100%

Failure:
- Trace reaches 100% OR probe timer fails (treated as trace overflow)

Fail-forward:
- On first failure, add a hint:
  - “The shard is noisy. Clean it or brace for spikes.”
- Allow immediate retry, optionally after a small prep step.

---

## 7) Rewards
Primary reward (cluster progression):
- Quest evidence: `icewall_segment_map_01`

Secondary rewards (tunable):
- XP: 120
- Creds: 200

Optional class-flavored micro-reward (pick one; not mandatory):
- Decker: `program_trace_shear_mk1` (minor trace reduction burst)
- Fixer: `contact_token_yard_vendor` (discount flag)
- Architect: `module_anchor_lattice_mk1` (construct durability up)

---

## 8) Flags, Events, and Unlocks
Suggested flags:
- `mid.icewall.wallmap.offered`
- `mid.icewall.wallmap.presented`
- `mid.icewall.wallmap.decode_method` (`decker`|`fixer`|`architect`)
- `mid.icewall.wallmap.probe_started`
- `mid.icewall.wallmap.probe_complete`
- `mid.icewall.wallmap.complete`

Suggested events:
- `quest.offered` (slug=`mid-break-icewall-001-wallmap-decode`)
- `quest.updated`
- `quest.completed`
- `reward.granted`

Unlock:
- unlock next quest: `mid-break-icewall-002-power-relay-weakpoint`

---

## 9) Agent Build Checklist
- [ ] Add an analysis interaction surface (Lira or terminal) that consumes `containment_shard_01` as proof.
- [ ] Add decode-choice UI (diegetic) and store `decode_method`.
- [ ] Implement Ether probe instance with trace pressure.
- [ ] Emit quest evidence `icewall_segment_map_01` on success.

