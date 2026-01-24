# Quest Script (Midgame) — `mid-crew-003-recruit-first-ally`

Status: Draft (content spec for implementation agents)  
Category: midgame / cluster-raise-crew  
Archetype: recruit / choose / ally-introduction  
Primary contact: Yarrow (`npc_yarrow`)  
Entry requirement: `route_yarrow_access` unlocked

Related docs:
- `docs/quest-data-model.md`
- `docs/questline-master-outline.md`
- `docs/quest-script-midgame-cluster-raise-crew.md`

---

## 1) High Concept
Your first ally is not “a party member”; it’s a door that walks with you.

Yarrow offers three candidates (or three “crew modules” if NPCs aren’t ready yet). The player chooses one. The choice should:
- be meaningful,
- be reversible later (recruit others), but
- matter immediately (a new ability or passive).

---

## 2) Quest Template (stable keys)
### QuestTemplate
- slug: `mid-crew-003-recruit-first-ally`
- title: `Recruit: First Ally`
- description (diegetic brief):
  - “Pick who walks with you. Then prove you can keep them alive.”
- npc_giver_id: `npc_yarrow`
- location_tags: `["District", "Safehouse", "Ether"]`
- repeatable: false

### ObjectiveTemplates (ordered)
1) `obj_recruit_choose_candidate`
   - type: choose
   - diegetic: “Choose your first ally.”
   - success: candidate selected (flag)
2) `obj_recruit_trial`
   - type: trial / survive
   - diegetic: “Run the trial. Keep your ally standing.”
   - success: trial completes (trace pressure or small skirmish)
3) `obj_recruit_confirm`
   - type: confirm
   - diegetic: “Confirm the recruit.”
   - success: ally is added to crew roster (flag)

---

## 3) Candidates (class-synergy but not locked)
Implementation can use NPCs, deck modules, or abstract “crew perks”.

Candidate A — “Runner”
- mobility / scouting perks
- helps in physical traversal

Candidate B — “Breaker”
- sabotage / extraction perks
- helps in Ether runs

Candidate C — “Warder”
- defensive / trace smoothing perks
- helps in survival phases

Rule:
- allow any class to pick any candidate
- but add small synergy bonuses for matching playstyles

---

## 4) Rewards
- World unlock: `crew_member_01` (with sub-flag for chosen candidate)
- XP: 180
- Creds: 300

---

## 5) Flags, Events, and Unlocks
Suggested flags:
- `mid.crew.recruit.offered`
- `mid.crew.recruit.candidate` (`runner`|`breaker`|`warder`)
- `mid.crew.recruit.trial_complete`
- `mid.crew.recruit.complete`

---

## 6) Agent Build Checklist
- [ ] Implement a crew roster flag store + selection UI.
- [ ] Implement a short trial encounter (trace/timer/skirmish).
- [ ] Apply ally perk effects (even if minimal for MVP).

