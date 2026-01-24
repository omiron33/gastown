# Quest Cluster Script — Break the ICE Wall (Midgame)

Status: Draft (content spec for implementation agents)  
Category: midgame cluster  
Purpose: define a 3-quest arc that turns Act 2 breadcrumbs into a true midgame objective.

Related docs:
- `docs/onboarding-plot-frame-midgame-objectives.md`
- `docs/questline-master-outline.md`
- `docs/questline-design-interview.md`
- Per-quest scripts:
  - `docs/quest-script-mid-break-icewall-001-wallmap-decode.md`
  - `docs/quest-script-mid-break-icewall-002-power-relay-weakpoint.md`
  - `docs/quest-script-mid-break-icewall-003-decoy-trace-and-spike.md`

---

## Cluster Thesis
The ICE Wall is not a firewall; it’s a living containment pattern that decides who gets to exist where. The player doesn’t “beat” it once — they learn to breach it, piece by piece, by changing how the system sees them.

Tone rule:
- Keep fantasy subtle: corp telemetry phrasing reads like spellcasting, but systems remain grounded.

Primary pressure:
- Trace is the axis of failure and consequence.

---

## Cluster Entry Requirements
- Act 2 Contract chain progressed through Q005 (`containment_shard_01` acquired) and ideally Q006 (`backdoor_seed_planted`).
- Player has a class choice (Decker/Fixer/Architect).
- Streetdeck is available for purchase; possession may be required for deep runs (implementation decision).

---

## Quest 1 — `mid-break-icewall-001-wallmap-decode`
Working title: `Decode: Wall Map Shard`

High concept:
- The containment shard contains a partial map, but it’s “encoded” in telemetry phrasing. The player needs to decode it into a usable route segment.

Structure:
- Physical: Clinic consult (Lira) and/or Mission Board analysis terminal.
- Ether: short probe run to validate the decoded segment.

Objectives (diegetic):
1) Bring shard to analysis surface (Lira or terminal).
2) Choose one of three decode approaches (class flavored).
3) Run a probe segment; survive trace; return with confirmed route.

Class solutions:
- Decker: brute decode fast; stealth probe.
- Fixer: trade for missing piece; get a cleaner map.
- Architect: stabilize the segment; reduce spike density in probe.

Fail-forward:
- A bad decode doesn’t block; it produces a “noisy segment” that is harder but still passable.

Reward:
- `icewall_segment_map_01` (unlocks Quest 2).

---

## Quest 2 — `mid-break-icewall-002-power-relay-weakpoint`
Working title: `Sabotage: Relay Weakpoint`

High concept:
- The ICE Wall segment is held up by a physical weakpoint (power relay / anchor). Break it to lower trace density.

Structure:
- Physical: travel to a district relay site; perform prep.
- Ether: short sabotage run to collapse the segment’s reinforcement.

Objectives:
1) Find relay site and expose seam.
2) Jack into Ether and sabotage reinforcement node.
3) Exfil under pressure.

Class solutions:
- Decker: faster sabotage; clean exit.
- Fixer: prep gear to reduce time pressure; better payout.
- Architect: defensive hold while sabotage completes.

Promise hook:
- If the player honored “Spare a watcher,” a hidden corridor can offer a safer approach lane (optional).

Reward:
- `icewall_trace_density_down` modifier on one segment.

---

## Quest 3 — `mid-break-icewall-003-decoy-trace-and-spike`
Working title: `Breach: Decoy and Spike`

High concept:
- The first true breach: create a decoy trace to pull the watcher’s attention, then spike the segment and cross.

Structure:
- Two-phase Ether job:
  1) Decoy phase (survive; manage trace)
  2) Spike phase (short timing window; cross before correction)

Objectives:
1) Prepare a decoy (tool/program/loadout choice).
2) Run decoy; keep trace below burn line long enough to complete.
3) Execute spike; cross into the newly accessible corridor.
4) Confirm breach and return with proof.

Class solutions:
- Decker: best at timing windows and stealth repositioning.
- Fixer: best at preparation (decoy tools, consumables, extra slot).
- Architect: best at holding pressure during decoy.

Fail-forward:
- Failure doesn’t consume the spike; it increases “heat” and requires either cooldown or additional prep.

Rewards:
- Unlock access to the next Ether region (new corridor segment).
- Escalation breadcrumb: telemetry begins to hint at a director signature (still unnamed).

---

## Agent Build Checklist (cluster-level)
- [ ] Represent shards/map pieces as inventory items or quest evidence.
- [ ] Provide a decode interaction surface (terminal or NPC).
- [ ] Add at least one “ICE Wall segment” Ether arena with trace density knobs.
- [ ] Support two-phase job structure (decoy + spike).
- [ ] Persist segment modifiers to world state (breached/not, trace density lowered).
