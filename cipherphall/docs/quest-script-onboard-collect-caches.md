# Quest Script (Q002) — `onboard-collect-caches`

Status: Draft (content spec for implementation agents)  
Category: onboarding  
Archetype: collect / scout  
Primary contact: Dr. Lira Voss (Clinic)  
Related docs:
- `docs/quest-data-model.md`
- `docs/onboarding-first-contact-hub.md`
- `docs/onboarding-flow-state-machine.md`
- `docs/onboarding-quest-branching-rules.md`
- `docs/loot-cred-reward-tables.md`
- `docs/questline-design-interview.md`

---

## 1) High Concept
The first Ether fight leaves residue: ordinary-looking **data shards** that are “hot” in the wrong ways. Lira Voss wants the shards brought to the Clinic because the player is now carrying a signature that can’t be handled with brute force.

This quest teaches:
- the “collect” loop (scan → locate → pickup)
- that the city/ether state follows you (taint persists across quests)
- that the Clinic is the place to “treat” Ether problems (fantasy-tech cleansing)
- inventory begins to matter (you are collecting tangible items)

---

## 2) Quest Template (stable keys)
### QuestTemplate
- slug: `onboard-collect-caches`
- title: `Collect: Shard Drift`
- description (diegetic brief):
  - “Bring me the shards. Not the clean ones. The ones that still hum.”
- narrative beats (tags / short):
  - “Clinic contact”
  - “Residue harvest”
  - “Taint accumulates”
  - “Prep for vault run”
- npc_giver_id: `npc_lira_voss` (agent-facing stable ID; implementers can alias to an existing Clinic terminal until NPC exists)
- location_tags: `["Latchpoint", "Clinic", "ShardCaches"]`
- repeatable: false

### ObjectiveTemplates (ordered)
1) `obj_collect_meet_lira`
   - type: reach / talk
   - diegetic: “Find the Clinic. Find Lira.”
   - success: interact with Lira (or Clinic terminal if NPC not present)
2) `obj_collect_scan_and_locate`
   - type: scout
   - diegetic: “Scan for shard drift; triangulate cache pings.”
   - success: reveal cache markers (at least 1)
3) `obj_collect_pickup_shards`
   - type: collect
   - diegetic: “Recover the data shards before they go cold.”
   - success: collect N shards
4) `obj_collect_return_to_lira`
   - type: retrieve / return
   - diegetic: “Bring the shards back to the Clinic.”
   - success: turn in shards to Lira

---

## 3) Current World Assumptions
- Clinic interior exists and is enterable.
- The world supports interactables and loot crates (or an equivalent pickup mechanism).
- If Lira Voss is not implemented as an NPC yet:
  - Use the Clinic terminal in the Clinic interior as the interaction surface for dialogue/turn-in.

Suggested cache placements (hub exterior, adjust to fit scene bounds):
- Place 3–5 shard caches around the hub perimeter so the player practices navigation:
  - Example centers: `[-8, 0.6, -10]`, `[8, 0.6, -11]`, `[0, 0.6, 15]`, `[-12, 0.6, 8]`

---

## 4) Risk Tier Branch (difficulty knobs)
Risk tier should be chosen at quest accept (Lira’s brief), and should modulate:
- Cache count (how many shards must be collected)
- Scan friction (how noisy/ambiguous the pings are)
- “Taint” accumulation rate (how quickly you become marked)

Suggested defaults:
- Low: 3 shards, stable pings, low taint gain
- Medium: 4 shards, moderate ping noise, medium taint gain
- High: 5 shards, heavy ping noise, high taint gain

---

## 5) Quest Start: Dialogue Script (Lira Voss)
Tone: precise, surgical, not mystical — but speaks about Ether like it has biology.

### Scene: First meeting (player reaches Clinic)
Lira:
1. “You’re the one Rook sent.”
2. “You’ve got a signature on you. Ether leaves bruises.”
3. “Bring me the shards that are still humming. I can read them. I can clean you.”
4. “Pick your risk. The hotter the shards, the more they pay — and the worse they cling.”

Player choice:
- “Why me?” (optional)
- “I’ll collect them.” (accept)
- “Not today.” (decline)

If player asks “Why me?”:
Lira:
- “Because you survived a trace burn and came back.”
- “That means you can carry it without breaking. For a while.”

On accept:
Lira:
- “Scan. Don’t guess.”
- “If you feel the hair on your neck stand up — that’s taint. That’s the line.”
- “And if something in the Ether whispers to you? Don’t answer it like it’s a friend.”
- “If it calls itself `NULL`, that’s not a name. That’s a warning label.”

---

## 6) Tutorial / System Beats (internal)
- First time the player is asked to “collect”:
  - Introduce a diegetic scan overlay (even if it’s just a UI hint to start).
- First time the player picks up a shard:
  - “Inventory acquired” toast (diegetic: “Shard secured”).

---

## 7) Objective Flow (what the player does)
### Objective 1 — Meet Lira
- Player enters Clinic interior and interacts with Lira (or Clinic terminal).
- Quest is accepted and risk tier chosen.

### Objective 2 — Scan and locate caches
Core loop:
- Player triggers a scan action (from AR / terminal / passive pulse).
- Cache markers reveal gradually (stronger near cache).

Success criteria:
- At least one cache marker is revealed (or scanning interaction completes).

### Objective 3 — Pickup shards
Player experience:
- Each cache is a pickup interaction (loot crate works as a stand-in).
- On pickup, player gains “data shard” items.

Failure / pressure (lightweight):
- The longer the player stays in “hot zones”, the more taint accumulates.
- (No hard failure required here; save hard fail for Q003.)

### Objective 4 — Return to Lira
- Player returns to Clinic and turns in shards.

---

## 8) Fail-forward & “Taint” Branch (your chosen branch)
This quest’s fail-forward mechanic is not “quest failed”; it’s “taint accumulates”.

If the player lingers too long / takes too many scan pings:
- Set `onboard.collect.taint_level` to a higher value.
- That taint level increases difficulty in Q003 (vault run) by:
  - increasing trace speed, or
  - reducing time limit, or
  - spawning an additional Sentry.

This ensures Q002 meaningfully affects Q003 without blocking onboarding.

---

## 9) Rewards (aligned with `docs/loot-cred-reward-tables.md`)
Base rewards for Q002:
- XP: 80
- Creds: 200
- Loot: 1x common gear or program

Risk multiplier applies (same table as onboarding):
- Low: 1.0x
- Medium: 1.2x
- High: 1.5x

Quest flavor reward:
- A “shard bundle” item used as proof/prep for Q003 (can be abstract; agents implement as a quest flag).

Turn-in VO (Lira):
- “Good. They’re still alive.”
- “This is a map, not a prize.”
- “Next, you pull something from a place that doesn’t want to be opened.”

---

## 10) Quest Flags, Events, and Unlocks
### Suggested quest flags
- `onboard.collect.offered`
- `onboard.collect.accepted`
- `onboard.collect.scan_started`
- `onboard.collect.shards_collected` (count)
- `onboard.collect.taint_level` (0..N)
- `onboard.collect.complete`

### Suggested events emitted
- `quest.offered` (slug=`onboard-collect-caches`)
- `quest.accepted` (risk_tier)
- `quest.updated` (progress)
- `reward.granted`
- `progression.updated` (inventory changed)

### Unlock on completion
- Offer next quest: `onboard-retrieve-token` (Ops Ether vault run).

---

## 11) Agent Build Checklist
- [ ] Add `QuestTemplate` and objective templates as listed.
- [ ] Provide an interaction surface in Clinic to offer/accept/turn-in (NPC or terminal).
- [ ] Implement scan → reveal cache markers loop.
- [ ] Implement pickups that add items to inventory (data shards).
- [ ] Persist taint level and feed it into Q003 difficulty knobs.

---

## 12) Walkthrough Transcript (ideal run)
1. Player completes Q001 and is pointed to the Clinic.
2. Player meets Lira, chooses risk, gets taught scanning.
3. Player scans and recovers 4 shards (medium) around the hub.
4. Player returns to the Clinic, turns in shards.
5. Lira warns the next job is a vault pull; Q003 unlocks.
