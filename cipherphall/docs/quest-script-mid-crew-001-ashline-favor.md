# Quest Script (Midgame) — `mid-crew-001-ashline-favor`

Status: Draft (content spec for implementation agents)  
Category: midgame / cluster-raise-crew  
Archetype: favor / retrieval / social-contract  
Primary contact: Ashline (Fixer rep) (`npc_ashline`)  
Entry requirement: Act 2 contracts underway (recommended after Q004)

Related docs:
- `docs/quest-data-model.md`
- `docs/questline-master-outline.md`
- `docs/quest-script-midgame-cluster-raise-crew.md`

---

## 1) High Concept
You don’t break the city alone. To raise a crew, you need a first ally and a first debt paid cleanly.

Ashline offers access to “people who can walk where you can’t” — but not for free. The favor is a small job that teaches:
- social contracts as gameplay,
- choosing between clean and loud outcomes,
- and how Fixer power feels different without being mandatory.

---

## 2) Quest Template (stable keys)
### QuestTemplate
- slug: `mid-crew-001-ashline-favor`
- title: `Favor: Ashline’s Quiet Request`
- description (diegetic brief):
  - “A crew is a network. Pay in motion, not promises.”
- npc_giver_id: `npc_ashline`
- location_tags: `["Latchpoint", "Vendor", "Clinic", "District"]`
- repeatable: false

### ObjectiveTemplates (ordered)
1) `obj_ashline_meet`
   - type: talk
   - diegetic: “Find Ashline and hear the request.”
   - success: interact with Ashline
2) `obj_ashline_choose_approach`
   - type: choose
   - diegetic: “Choose your approach: quiet, trade, or force.”
   - success: player selects approach path
3) `obj_ashline_complete_favor`
   - type: retrieve / resolve
   - diegetic: “Deliver the favor’s outcome.”
   - success: required proof item/flag obtained
4) `obj_ashline_return`
   - type: return
   - diegetic: “Return to Ashline.”
   - success: interact with Ashline after proof

---

## 3) Favor Variants (three valid resolutions)
All variants pay the same “entry” reward: access to the next crew quest.

### Variant A — Quieting (“seal, don’t burn”)
- A minor watcher is causing heat on a contact.
- Resolve by sealing it (a mini echo of NULL’s promise theme).
- Best for players who learned the Quieting fantasy.

### Variant B — Trade (“pay the toll”)
- Deliver a small amount of creds/items to smooth a route.
- Best for players who enjoy economy/fixer play.

### Variant C — Force (“break the lock”)
- Short Ether or physical clash to remove pressure.
- Best for players who want direct action.

Fail-forward:
- If the player fails the “quiet” method, they can still finish via trade or force.

---

## 4) Dialogue Beats (Ashline)
Tone: friendly with teeth; never an exposition dump.

Ashline:
1. “You’re breathing like you think you’re alone.”
2. “You want a crew? You pay the entry fee.”
3. “Pick how you pay: quiet, trade, or force. Don’t lie to me with posture.”

On return:
- “Good. That’s not a favor. That’s a receipt.”

---

## 5) Rewards
- Unlock: `mid-crew-002-yarrow-access`
- XP: 120
- Creds: 200

Optional reward (Fixer synergy, but not exclusive):
- `contact_token_ashline` (enables later discounts / optional dialogue lanes)

---

## 6) Flags, Events, and Unlocks
Suggested flags:
- `mid.crew.ashline.offered`
- `mid.crew.ashline.approach` (`quiet`|`trade`|`force`)
- `mid.crew.ashline.favor_complete`
- `mid.crew.ashline.complete`

---

## 7) Agent Build Checklist
- [ ] Add Ashline NPC contact surface (hub or vendor interior).
- [ ] Implement a 3-variant resolution (quiet/trade/force) as flags + minimal interactions.
- [ ] Unlock next quest on completion.

