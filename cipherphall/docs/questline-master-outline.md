# Questline Master Outline (Agent-Facing Narrative Spine)

Status: Draft (authoritative story/quest ID map for implementation agents)  
Purpose: provide a single file that lists the quest chain, stable IDs, and intended arc beats.

This is not player-facing copy. It is a coordination artifact so multiple agents can build consistent quest content.

---

## Glossary (short)
- **Diegetic:** in-world presentation (terminals, NPC dialogue, props), not “gamey” menus.
- **Ether:** the digital plane represented with avatar presence and combat/trace.
- **Trace:** primary failure pressure in Ether; “being named”.
- **Taint:** Ether residue that makes you easier to trace; carries consequences forward.
- **NULL:** Ether entity; offers help for debt; asks “Spare a watcher.”

---

## Act 1 — Onboarding (Q001–Q003)
Goal: teach core loop, establish NULL, unlock class choice, and enable free exploration.

### Q001 — `onboard-clear-daemon`
- Location: Ops interior → Ether combat.
- Core lesson: Trace is the real fail state.
- Failure branch: trace burn opens mandatory Clinic cleanse lead (NULL intervention).
- Reward: introduces `Quieting` concept (trace spikes → mana).

Spec: `docs/quest-script-onboard-clear-daemon.md`

### Q002 — `onboard-collect-caches`
- Location: Clinic-led collection loop (scan → locate → pickup).
- Core lesson: inventory begins to matter; taint accumulates and carries forward.
- Lira warns about NULL explicitly.

Spec: `docs/quest-script-onboard-collect-caches.md`

### Q003 — `onboard-retrieve-token`
- Location: Ops Ether vault.
- Antagonist pressure: corp watcher (anonymous telemetry).
- Class selection: presented by NULL (imperative pitches).
- Promise: “Spare a watcher” (seal, don’t delete) → later hidden door routes.
- On completion: unlock agent runs (permission), district gate travel, class starter skill; Streetdeck is purchasable (not granted).

Spec: `docs/quest-script-onboard-retrieve-token.md`

---

## Parallel Track — Vibe Work (Work Ledger, 25%)
Intent: integrate real-world “vibe coding” tasks as diegetic contracts without turning the game into a tutorial app.

Core rule:
- 75% of progression comes from in-game scripted interactions.
- 25% comes from verified “work orders” completed via Codex or Claude (artifact-based verification).

Recommended placement:
- Offer the track when the player first touches the Mission Board, or immediately after Q003 as “your first paid build”.
- Do not block free exploration, but do enforce the Work ledger at progression gates (see `docs/vibe-work-integration.md`).

Specs:
- `docs/vibe-work-integration.md`
- `docs/quest-script-vibework-onboarding-chain.md`
- `docs/quest-script-vibework-client-contract-001.md`

---

## Act 2 — Mission Board Contract Chain (Q004–Q006)
Goal: prove multi-part contracts (physical prep + Ether), make class feel real, and seed midgame objectives.

### Q004 — `act2-sabotage-telemetry-ward`
- Job: sabotage telemetry ward.
- Structure: Vendor kit (“Breaker bundle”) → hub seam → Ops Ether logic bomb → exfil wave (last-stand).
- Immediate promise payoff: hidden Ether room contains the universal module.
- Reward: universal module `module_anchorbreaker_mk1` (synergizes by class).

Spec: `docs/quest-script-act2-001-sabotage-telemetry-ward.md`

### Q005 — `act2-extract-containment-shard`
- Job: extract containment shard (first evidence fragment).
- Structure: district gate travel → physical seam marking → Ops Ether pull.
- Reward: `containment_shard_01` breadcrumb toward ICE Wall break.

Spec: `docs/quest-script-act2-002-extract-containment-shard.md`

### Q006 — `act2-recover-backdoor-seed`
- Job: recover backdoor seed and plant it.
- Structure: physical intercept (preferably beyond gate) → Ops Ether timed plant → confirm.
- Reward: persistent world modifier `backdoor_seed_planted`.

Spec: `docs/quest-script-act2-003-recover-backdoor-seed.md`

---

## Act 3 — Midgame Objectives (Questline clusters)
These are authored as multi-quest clusters. The “objective” headings in older docs map to the clusters below.

### Cluster A — Break the ICE Wall
Intent:
- Move from “contract work” to “changing the city”.
- Reveal the director-level antagonist gradually (still mostly anonymous telemetry at first).

Quest IDs:
- `mid-break-icewall-001-wallmap-decode` → `docs/quest-script-mid-break-icewall-001-wallmap-decode.md`
- `mid-break-icewall-002-power-relay-weakpoint` → `docs/quest-script-mid-break-icewall-002-power-relay-weakpoint.md`
- `mid-break-icewall-003-decoy-trace-and-spike` → `docs/quest-script-mid-break-icewall-003-decoy-trace-and-spike.md`

### Cluster B — Raise a Crew
Intent:
- Introduce allies/companions and faction reps.
- Make Fixer path shine without making it mandatory.

Quest IDs:
- `mid-crew-001-ashline-favor` → `docs/quest-script-mid-crew-001-ashline-favor.md`
- `mid-crew-002-yarrow-access` → `docs/quest-script-mid-crew-002-yarrow-access.md`
- `mid-crew-003-recruit-first-ally` → `docs/quest-script-mid-crew-003-recruit-first-ally.md`

### Cluster C — Plant the Backdoor (expansion)
Intent:
- Use `backdoor_seed_planted` to create permanent traversal/entry advantages.

Quest IDs:
- `mid-backdoor-001-seed-stabilize` → `docs/quest-script-mid-backdoor-001-seed-stabilize.md`
- `mid-backdoor-002-confirm-and-exfil` → `docs/quest-script-mid-backdoor-002-confirm-and-exfil.md`

---

## Consistency Rules (for all future quest scripts)
- Keep presentation diegetic (terminals, NPC lines, physical props).
- Trace is the Ether fail axis; HP is secondary flavor.
- Fail-forward: failure changes the world or opens alternate leads; it never bricks progress.
- NULL is an Ether entity; it speaks in imperatives; it asks for debts not gifts.
