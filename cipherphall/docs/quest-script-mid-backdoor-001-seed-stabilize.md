# Quest Script (Midgame) — `mid-backdoor-001-seed-stabilize`

Status: Draft (content spec for implementation agents)  
Category: midgame / cluster-plant-backdoor  
Archetype: stabilize / align / defend  
Primary contact: Ops terminal (auto-offer) with optional NULL whisper lane  
Entry requirement: `backdoor_seed_planted` (Act 2 Q006 complete)

Related docs:
- `docs/quest-data-model.md`
- `docs/questline-master-outline.md`
- `docs/quest-script-midgame-cluster-plant-backdoor.md`

---

## 1) High Concept
Planting the seed was the easy part. Now the city tries to reject it.

Stabilizing the backdoor is a two-surface job:
- physical: anchor the seed at a real seam so it can’t be garbage-collected
- Ether: hold pressure while it “sets”

This quest makes the `backdoor_seed_planted` flag feel like a living thing.

---

## 2) Quest Template (stable keys)
### QuestTemplate
- slug: `mid-backdoor-001-seed-stabilize`
- title: `Stabilize: Backdoor Seed`
- description (diegetic brief):
  - “Hold the seam long enough for the seed to grow roots.”
- npc_giver_id: `npc_ops_terminal` (conceptual)
- location_tags: `["District", "Seam", "Ether"]`
- repeatable: false

### ObjectiveTemplates (ordered)
1) `obj_seed_reach_anchor_site`
   - type: reach
   - diegetic: “Reach the anchor site.”
   - success: player enters seam anchor volume
2) `obj_seed_place_anchor`
   - type: interact / place
   - diegetic: “Place the anchor.”
   - success: anchor placed (flag)
3) `obj_seed_jack_in`
   - type: enter
   - diegetic: “Jack in and hold the line.”
   - success: enter Ether defense instance
4) `obj_seed_hold_until_set`
   - type: defend / survive
   - diegetic: “Hold until the seed sets.”
   - success: timer completes with Trace < 100%
5) `obj_seed_confirm_stability`
   - type: confirm
   - diegetic: “Confirm stability.”
   - success: receipt posted; persistent flag set

---

## 3) Optional NULL Lane (debt echo)
If the player made the promise to NULL (`onboard.retrieve.whisper_pact_made`):
- NULL can whisper a stabilization “word” that:
  - slightly reduces trace speed, OR
  - gives one “free spike cancel” during the hold phase.

If the player later honors the promise (seals the watcher instead of deleting it):
- the stabilization word becomes permanent for future backdoor interactions.

---

## 4) Mechanics Notes
This is a defense/timer job, not a kill-all job.

Pressure knobs:
- trace speed
- spike frequency
- enemy count/aggression (optional)

Fail-forward:
- failure increases “heat” at the seam but does not remove `backdoor_seed_planted`.
- allow retry after cooldown or after buying a stabilizer module.

---

## 5) Rewards
Primary reward:
- persistent modifier: `backdoor_seed_stable`

Secondary reward:
- XP: 160
- Creds: 300

Optional reward (choose one):
- a traversal shortcut flag: `backdoor_lane_01`
- a deck module unlock flag: `module_backdoor_socket_mk1`

---

## 6) Flags, Events, and Unlocks
Suggested flags:
- `mid.backdoor.seed.stabilize.offered`
- `mid.backdoor.seed.anchor_placed`
- `mid.backdoor.seed.hold_complete`
- `mid.backdoor.seed.stable`
- `mid.backdoor.seed.complete`

Unlock:
- unlock next quest: `mid-backdoor-002-confirm-and-exfil`

---

## 7) Agent Build Checklist
- [ ] Add a seam anchor site POI.
- [ ] Add Ether hold/defend instance with trace pressure.
- [ ] Persist `backdoor_seed_stable`.
- [ ] Add optional NULL whisper lane for one-time assistance.

