# Quest Script (Midgame) — `mid-crew-002-yarrow-access`

Status: Draft (content spec for implementation agents)  
Category: midgame / cluster-raise-crew  
Archetype: access / navigation / permit  
Primary contact: Ashline (`npc_ashline`) with a secondary contact: Yarrow (`npc_yarrow`)  
Entry requirement: `mid-crew-001-ashline-favor` complete

Related docs:
- `docs/quest-data-model.md`
- `docs/questline-master-outline.md`
- `docs/quest-script-midgame-cluster-raise-crew.md`

---

## 1) High Concept
Yarrow controls a gate nobody admits is a gate. It’s a district access lane, an interior route, and a rumor network. Ashline introduces you — but Yarrow doesn’t trust introductions. Yarrow trusts proof.

This quest teaches:
- traversal gates as diegetic permits,
- first “crew asset” being social, not combat.

---

## 2) Quest Template (stable keys)
### QuestTemplate
- slug: `mid-crew-002-yarrow-access`
- title: `Access: Yarrow’s Permit`
- description (diegetic brief):
  - “You don’t get access by asking. You get it by bringing proof.”
- npc_giver_id: `npc_ashline`
- location_tags: `["DistrictGate", "Latchpoint", "Vendor", "Ops"]`
- repeatable: false

### ObjectiveTemplates (ordered)
1) `obj_yarrow_receive_intro`
   - type: talk
   - diegetic: “Take Ashline’s intro. Learn what Yarrow requires.”
   - success: interact with Ashline to receive requirement
2) `obj_yarrow_get_proof`
   - type: retrieve / run
   - diegetic: “Acquire the proof token.”
   - success: obtain `permit_token_yarrow` (or equivalent flag)
3) `obj_yarrow_meet`
   - type: talk
   - diegetic: “Find Yarrow and present the proof.”
   - success: interact with Yarrow with token/flag present
4) `obj_yarrow_unlock_access`
   - type: unlock
   - diegetic: “Unlock the route.”
   - success: access lane/gate becomes usable (flag)

---

## 3) Proof Token Sources (implementation choice)
Any one of these should work (pick what exists in the world):
- a short Ether “permit pull” run from Ops
- a physical pickup from a district seam
- a vendor purchase (high cred cost, low gameplay cost) as an alternate route

Fail-forward:
- if the run fails, allow the purchase route as a fallback so the crew arc doesn’t brick.

---

## 4) Dialogue Beats (Yarrow)
Yarrow:
1. “Names don’t buy access. Receipts do.”
2. “You brought proof. That means you can be trusted with a door.”

---

## 5) Rewards
- Unlock: `mid-crew-003-recruit-first-ally`
- World unlock: `route_yarrow_access` (new lane / gate / interior shortcut)
- XP: 140
- Creds: 250

---

## 6) Flags, Events, and Unlocks
Suggested flags:
- `mid.crew.yarrow.offered`
- `mid.crew.yarrow.proof_obtained`
- `mid.crew.yarrow.access_unlocked`
- `mid.crew.yarrow.complete`

---

## 7) Agent Build Checklist
- [ ] Add Yarrow NPC surface (or a terminal proxy if NPC not ready).
- [ ] Add a proof token acquisition path (run/pickup/purchase).
- [ ] Add a new traversal gate/lane that unlocks on completion.

