# Quest Script (Q001) — `onboard-clear-daemon`

Status: Draft (content spec for implementation agents)  
Category: onboarding  
Archetype: clear / stabilize  
Primary contact: Rook Vance (`npc_rook_vance`)  
Related docs:
- `docs/quest-data-model.md`
- `docs/onboarding-first-contact-hub.md`
- `docs/onboarding-flow-state-machine.md`
- `docs/onboarding-quest-branching-rules.md`
- `docs/loot-cred-reward-tables.md`

---

## 1) High Concept
Something is chewing on the Relay Spire’s low-band comms: a small “daemon nest” that keeps reasserting itself. Rook Vance asks the player to do a proof-of-work job: go to the source, break the loop, and return with a stabilization trace.

The intent is to teach:
- how to move and look (controls tutorial beats)
- how to accept a quest (risk tier choice)
- how to reach a marked objective zone
- how to interact with an in-world objective to resolve it (hack/stabilize/clear)
- how to return to a contact for reward + next quest unlock

---

## 2) Quest Template (stable keys)
### QuestTemplate
- slug: `onboard-clear-daemon`
- title: `Clear: Noise in the Spire`
- description (diegetic brief):
  - “Somebody’s running a loop through the yard’s relay. Find the noise, cut it clean, bring me proof.”
- narrative beats (tags / short):
  - “First contact”
  - “Proof of work”
  - “Touch the wire”
  - “Bring back the trace”
- npc_giver_id: `npc_rook_vance`
- location_tags: `["Latchpoint", "RelaySpire", "YardOutskirts"]`
- repeatable: false

### ObjectiveTemplates (ordered)
1) `obj_clear_daemon_reach_zone`
   - type: scout / reach
   - diegetic: “Follow the interference to its source.”
   - success: player enters objective volume
2) `obj_clear_daemon_stabilize_node`
   - type: hack / clear
   - diegetic: “Stabilize the relay node long enough to break the loop.”
   - success: objective interaction resolves (minigame success / clear state reached)
3) `obj_clear_daemon_return_to_rook`
   - type: retrieve / return
   - diegetic: “Bring the stabilization trace back to Rook.”
   - success: interact with Rook after stabilization

---

## 3) Current World Assumptions (so agents can implement today)
The current 3D world has:
- a hub scene (`hub`) and three interiors (clinic/vendor/ops)
- an in-world NPC spot for Rook (hub NPC interactable)
- terminals that open apps (mission board, city scan, etc.)
- interactables with approach radius + click-to-activate logic

If “district travel” is not available yet, this quest can be completed entirely within the hub’s walkable bounds by placing the objective zone near a visible landmark (e.g., near the “Repo District Gate” region).

Suggested objective zone placement (hub coordinates; adjust as needed):
- objective center: `[0, 0.6, 14]`
- objective radius: `2.2`

---

## 4) Risk Tier Branch (content, not code)
Risk tier should be chosen before the player leaves Rook (or at first approach to the objective zone if you want to keep the intro tight).

### Risk knobs (Q001 tuning targets)
These are intentionally simple “first quest” knobs so agents can implement quickly and iterate.

- Enemy count (Sentry ICE instances)
- Enemy aggression (AI pressure / frequency of attacks)
- Trace meter speed (how fast trace accumulates)
- Time limit (how long you can stay in the Ether instance before the run auto-fails)

### Low risk
- Threat framing: “Static + a weak loop.”
- Mechanical expectation: short/easy stabilization.
- Rewards multiplier: 1.0x

Suggested numbers:
- Enemy count: 1
- Aggression: low
- Trace speed multiplier: 1.0x
- Time limit: 180s

### Medium risk (recommended default)
- Threat framing: “Loop fights back, trace spikes.”
- Mechanical expectation: medium stabilization.
- Rewards multiplier: 1.2x

Suggested numbers:
- Enemy count: 2
- Aggression: medium
- Trace speed multiplier: 1.2x
- Time limit: 120s

### High risk
- Threat framing: “Loop has a watcher; you’ll feel it.”
- Mechanical expectation: longer stabilization or higher chance of failure.
- Rewards multiplier: 1.5x

Suggested numbers:
- Enemy count: 4
- Aggression: high
- Trace speed multiplier: 1.4x
- Time limit: 60s

---

## 5) Quest Start: Dialogue Script (Rook Vance)
Tone: calm, short lines, tactical framing, no exposition dumps.

### Scene: First contact (player interacts with Rook)
Rook:
1. “You new here or just playing quiet?”
2. “Relay’s got a loop in it. Not ours.”
3. “You want work, you earn it. You cut the noise. Clean.”
4. “Bring me proof and I’ll keep your name from drifting.”

Player choice (diegetic, minimal UI):
- “What’s the noise?” (optional)
- “I’ll handle it.” (accept)
- “Not today.” (decline)

If player asks “What’s the noise?”:
Rook:
- “A daemon nest. Small. Dumb. Persistent.”
- “Doesn’t matter why it’s there. Matters it’s chewing our band.”

If player accepts:
Rook:
- “Pick your risk. Don’t posture — pick what you can finish.”
- “When you get close, you’ll hear it. Follow that.”
- “And don’t come back empty-handed.”
- “Magic’s just a protocol you don’t understand yet. Treat it with respect.”

Optional cameo (Jax “Chrome” Ivers, if you want a sting):
- Jax (overheard, not interactive):
  - “If you don’t want it, I’ll take it. Easy creds.”
  - (He leaves; no new objective, just pressure.)

---

## 6) Tutorial Beats (walkthrough cues)
These are **player-facing prompts** that should appear contextually.

### Tutorial beat A — Movement (immediately after accepting)
Prompt copy (short):
- “Move: WASD”
- “Sprint: Shift”
- “Jump: Space”

### Tutorial beat B — Camera + interaction (immediately after movement prompt, or first time player drags)
Prompt copy:
- “Look / rotate camera: Right mouse drag”
- “Zoom: Mouse wheel”
- “Click-to-move: Left click”

### Tutorial beat C — Objective hint (only once)
Prompt copy (diegetic):
- “Interference peaks ahead. Follow the static.”

---

## 7) Objective Flow (what the player does)
### Objective 1 — Reach the interference
Player experience:
- subtle beacon/marker at the objective zone
- ambient audio/visual “static” increases near zone

Success criteria:
- player enters objective radius

On success:
- immediate transition to Objective 2
- show a single prompt: “Stabilize the relay node.”

### Objective 2 — Stabilize the relay node (clear)
Representation:
- in-world object: “Relay Node” (can be a prop, terminal-like object, or an ICE sentinel proxy)
- interaction: approach + activate

Resolution options (choose one for MVP; others are optional future branches):
1) Ether combat instance (required for this quest):
   - player must jack into the Ops rig (standing terminal) and confront Sentry ICE
   - primary failure mode is Trace, not HP
2) Simple fallback (only if Ether combat is not yet implemented):
   - player holds interact for N seconds without leaving the zone
   - treat “leaving zone” as trace overflow equivalent

Success criteria:
- stabilization completes successfully

Failure criteria (fail-forward; pick one):
- Trace reaches 100% (player is “burned” / “marked” / “dumped”)

On failure:
- award failure rewards (see rewards section)
- apply a “corrupted / noisy” modifier tag to the objective zone
- open an alternate lead that becomes mandatory for completing Q001:
  - a whispered contact pings the player to cleanse the mark in the Clinic interior
  - after cleansing, the player can attempt the Ether combat again with improved odds

### Objective 3 — Return to Rook
Player experience:
- marker back at Rook (subtle)
- on approach/interact, a short handoff line + reward

Success criteria:
- interact with Rook after stabilization success

---

## 8) Rewards (aligned with `docs/loot-cred-reward-tables.md`)
Base rewards for Q001:
- XP: 60
- Creds: 150
- Loot: 1x common consumable

Quest-specific onboarding reward (fantasy-tech):
- Program/Sigil: `Quieting` (first “spell-protocol”)

Apply risk multiplier:
- Low: 1.0x
- Medium: 1.2x
- High: 1.5x

Failure rewards (fail-forward):
- Creds: 25% of base creds (risk multiplier optional; decide once)
- XP: 0
- Loot: none
- World modifier: corruption tag on the objective zone

### Quieting Sigil (concept spec)
Intent: blend high fantasy with trace mechanics; make “magic” feel like a protocol.

- Passive: converts trace spikes into “mana”.
- Mana use (single action for MVP): spend mana to trigger a short “Quieting” state that reduces trace accumulation for a brief window.
- Notes:
  - The sigil can be granted as a temporary loaner on first failure (via the whisper contact), and granted permanently on first success (via Rook).
  - Exact mana numbers are tuning; keep it readable and teachable in onboarding.

Reward handoff VO (Rook):
- Success:
  - “That’s proof.”
  - “You didn’t panic. That matters.”
  - “Next one’s not so clean. You still in?”
- Failure (fail-forward, not blocking):
  - “You felt it, didn’t you.”
  - “Come back when you can hold the line. I’ll keep the job warm.”

---

## 9) Quest Flags, Events, and Unlocks (names only)
### Suggested quest flags
- `onboard.clear.offered` (true when Rook offers)
- `onboard.clear.accepted` (true when accepted)
- `onboard.clear.zone_reached` (true when Objective 1 complete)
- `onboard.clear.stabilized` (true when Objective 2 success)
- `onboard.clear.complete` (true when quest completed)
 - `onboard.clear.trace_burned` (true when Trace hits 100% at least once)
 - `onboard.clear.clinic_cleansed` (true when the player completes the cleansing lead)

### Suggested events emitted
- `quest.offered` (slug=`onboard-clear-daemon`)
- `quest.accepted` (slug=`onboard-clear-daemon`, risk_tier)
- `quest.updated` (objective progress)
- `quest.completed` (slug=`onboard-clear-daemon`, outcome=`success`)
- `quest.failed` (slug=`onboard-clear-daemon`, outcome=`failure`, reason)
- `reward.granted` (xp/creds/items)

### Unlocks triggered on completion
- Offer next quest: `onboard-collect-caches`
- Optional: unlock “City Scan” terminal hint (if not already visible)

### Failure alternate lead (mandatory recovery path)
On first trace burn, open a recovery lead:
- “Clinic cleansing” (diegetic: purge the mark / scrub the signature)
- Source: unknown whisper contact (anonymous), not Rook
- Location: Clinic interior
- Outcome: removes/softens the trace mark and makes the next Ether attempt viable

---

## 10) Agent Build Checklist (what to implement later)
Agents implementing this quest should be able to check these off.

### Data / templates
- [ ] Create `QuestTemplate` for `onboard-clear-daemon` with three ordered objectives.
- [ ] Add stable objective template IDs exactly as named above.
- [ ] Add reward bundle aligned to onboarding reward table.

### World / interactions
- [ ] Ensure player can interact with Rook (`npc_rook_vance`) to offer/accept the quest.
- [ ] Spawn/enable an objective zone marker at the specified hub coordinates (or nearest valid spot).
- [ ] Add a “Relay Node” interactable inside the objective zone that starts the resolution interaction.

### UI / tutorial beats
- [ ] Show movement + camera tutorial prompts once, after accepting Q001.
- [ ] Show minimal diegetic objective hint (“Follow the static”) without checklist UI.

### Progression hooks
- [ ] Emit quest events on offer/accept/progress/complete/fail.
- [ ] Apply rewards and set flags.
- [ ] Unlock the next onboarding quest offer after completion.

---

## 11) Walkthrough Transcript (ideal player run)
1. Spawn in hub; sees Rook highlighted near Relay Spire.
2. Interacts with Rook; accepts “Noise in the Spire”; chooses Medium risk.
3. Sees prompts: WASD / Shift / Space; RMB drag; wheel zoom; LMB click-to-move.
4. Walks toward objective beacon near the outskirts; hears interference.
5. Enters zone; sees “Stabilize the relay node.”
6. Interacts with relay node; completes stabilization.
7. Returns to Rook; receives creds/XP; unlocks next quest.
