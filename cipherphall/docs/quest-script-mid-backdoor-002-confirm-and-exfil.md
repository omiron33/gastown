# Quest Script (Midgame) — `mid-backdoor-002-confirm-and-exfil`

Status: Draft (content spec for implementation agents)  
Category: midgame / cluster-plant-backdoor  
Archetype: confirm / exfil / last-stand  
Primary contact: Mission Board (high-tier contract)  
Entry requirement: `backdoor_seed_stable`

Related docs:
- `docs/quest-data-model.md`
- `docs/questline-master-outline.md`
- `docs/quest-script-midgame-cluster-plant-backdoor.md`

---

## 1) High Concept
You don’t know a door is real until you use it under pressure.

This quest is the payoff:
- you use the stabilized backdoor as an entry vector
- you steal/confirm a small proof payload
- you exfil against a coordinated sentry group (explicit “fight a group at once” moment)

---

## 2) Quest Template (stable keys)
### QuestTemplate
- slug: `mid-backdoor-002-confirm-and-exfil`
- title: `Confirm: Door Under Fire`
- description (diegetic brief):
  - “Use the door. Take proof. Survive the correction.”
- npc_giver_id: `npc_mission_board`
- location_tags: `["Ether", "Backdoor", "Exfil"]`
- repeatable: false

### ObjectiveTemplates (ordered)
1) `obj_confirm_enter_backdoor`
   - type: enter
   - diegetic: “Enter via the backdoor lane.”
   - success: enter Ether instance through backdoor gate
2) `obj_confirm_take_proof`
   - type: retrieve
   - diegetic: “Take the proof payload.”
   - success: obtain `proof_payload_backdoor_01`
3) `obj_confirm_exfil_wave`
   - type: survive / exfil
   - diegetic: “Exfil while the sentries converge.”
   - success: reach exfil gate with Trace < 100%
4) `obj_confirm_post_receipt`
   - type: confirm
   - diegetic: “Post the receipt.”
   - success: mission board receipt posted; contract closed

---

## 3) Exfil Wave (explicit multi-sentry moment)
Design requirement:
- On exfil, the player must face a group of sentries at once (coordinated wave).

Implementation-friendly shape:
- a short arena at the exit door
- wave spawns in a tight window
- victory condition is “survive + reach exit”, not “kill everything”

Fail-forward:
- if the player fails, keep `backdoor_seed_stable`.
- increase “heat” and require a cooldown, but do not undo the backdoor.

---

## 4) Rewards
Primary reward:
- proof item: `proof_payload_backdoor_01` (used later for ICE Wall / director breadcrumb)
- world flag: `backdoor_confirmed_01`

Secondary reward:
- XP: 200
- Creds: 400

Class-flavored payoff (choose one unlock per class, later in systems):
- Decker: a special program unlock lane (future “deck” content)
- Fixer: a contact/vendor unlock lane
- Architect: a construct/module unlock lane

---

## 5) Flags, Events, and Unlocks
Suggested flags:
- `mid.backdoor.confirm.offered`
- `mid.backdoor.confirm.entered`
- `mid.backdoor.confirm.payload_obtained`
- `mid.backdoor.confirm.exfil_complete`
- `mid.backdoor.confirm.complete`

---

## 6) Agent Build Checklist
- [ ] Gate entry requires `backdoor_seed_stable`.
- [ ] Implement exfil wave with multiple sentries at once.
- [ ] Persist `backdoor_confirmed_01` and emit proof payload item/flag.
- [ ] Ensure failure does not delete the backdoor; it only adds heat.
