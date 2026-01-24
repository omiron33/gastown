# Quest Cluster Script — Plant the Backdoor (Midgame)

Status: Draft (content spec for implementation agents)  
Category: midgame cluster  
Purpose: expand Act 2’s `backdoor_seed_planted` into a persistent advantage that changes how future Ether runs work.

Related docs:
- `docs/onboarding-plot-frame-midgame-objectives.md`
- `docs/questline-master-outline.md`
- `docs/quest-script-act2-003-recover-backdoor-seed.md`
- Per-quest scripts:
  - `docs/quest-script-mid-backdoor-001-seed-stabilize.md`
  - `docs/quest-script-mid-backdoor-002-confirm-and-exfil.md`

---

## Cluster Thesis
The seed is not the backdoor. The backdoor is what survives attention.

This cluster is about:
- stabilizing the planted seed under repeated correction pressure
- turning a one-time success into a persistent traversal advantage
- creating the first “your actions changed the world” moment that isn’t just a contract receipt

---

## Cluster Entry Requirements
- Act 2 Contract 003 complete (`backdoor_seed_planted` set).
- Player has a class selection and at least one class module upgrade.

---

## Quest 1 — `mid-backdoor-001-seed-stabilize`
Working title: `Stabilize: Seed Drift`

High concept:
- The backdoor seed drifts; correction tries to scrape it out. Stabilize it with a patch and a ritual-like procedure.

Structure:
- Physical: consult Lira for a stabilizer patch (she hates it, but she can do it).
- Ether: short stabilization instance; survive trace and apply the patch at the right moment.

Class expression:
- Decker: timing windows; stealth during patch application.
- Fixer: better consumables/tools; reduces friction and cost.
- Architect: defensive hold; keep the zone stable while patch applies.

Reward:
- Seed stability level increases (world-state).

---

## Quest 2 — `mid-backdoor-002-confirm-and-exfil`
Working title: `Confirm: Door Holds`

High concept:
- The system notices something “off” and sends a heavier correction. Confirm the door holds by using it under pressure.

Structure:
- Ether: enter via the backdoor route; complete an objective while trace pressure escalates.
- Exfil: leave with proof (logs, token, or “echo sample”).

Promise echo (optional):
- If the player honored NULL’s “Spare a watcher” promise, the backdoor route is cleaner (less initial trace).

Reward:
- Persistent backdoor route becomes a selectable entry vector for future runs (implementation decision).

---

## Agent Build Checklist (cluster-level)
- [ ] Represent backdoor stability as a persisted numeric/enum state.
- [ ] Add an alternate entry vector for Ether instances gated by stability.
- [ ] Add Lira consult/patch loop (terminal or NPC) to keep it diegetic.
- [ ] Ensure failure increases friction but does not delete the seed.
