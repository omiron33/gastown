# Quest Cluster Script — Raise a Crew (Midgame)

Status: Draft (content spec for implementation agents)  
Category: midgame cluster  
Purpose: define a 3-quest arc that introduces allies and makes social/economy play meaningful without breaking diegesis.

Related docs:
- `docs/onboarding-character-roster.md`
- `docs/onboarding-plot-frame-midgame-objectives.md`
- `docs/questline-master-outline.md`
- Per-quest scripts:
  - `docs/quest-script-mid-crew-001-ashline-favor.md`
  - `docs/quest-script-mid-crew-002-yarrow-access.md`
  - `docs/quest-script-mid-crew-003-recruit-first-ally.md`

---

## Cluster Thesis
Solo runs hit a ceiling. A crew isn’t “companions”; it’s leverage: someone watching your exits, someone making calls, someone holding a line while you work.

This cluster introduces:
- faction reps (as contacts and quest givers)
- a first recruitable ally (lightweight companion or perk slot)
- rivalry pressure (Jax) without hard-blocking

---

## Cluster Entry Requirements
- Player has completed Act 2 contracts (at least Q004) and has a class choice.
- District gate travel is available.

---

## Quest 1 — `mid-crew-001-ashline-favor`
Working title: `Favor: Yard Ledger`

High concept:
- Ashline offers an introduction in exchange for a favor: settle a problem without making it loud.

Structure:
- Physical: meet Ashline in hub or district edge.
- Objective: retrieve or sabotage a small target that proves competence.

Class solutions:
- Decker: silent access; minimal trace footprint.
- Fixer: best payout; bargain for better terms.
- Architect: protect the meet; hold a space.

Reward:
- Contact unlocked: “crew candidate lead” + minor perk token.

---

## Quest 2 — `mid-crew-002-yarrow-access`
Working title: `Access: Safe Route`

High concept:
- Yarrow trades infrastructure access for help stabilizing a route segment.

Structure:
- Physical: stabilize a relay/route in a district.
- Ether: optional short stabilization instance (if implemented).

Class solutions:
- Decker: quick in/out, uses stealth to avoid pressure.
- Fixer: sources parts/tools cheaper; reduces friction.
- Architect: shines—defensive stabilization and route shaping.

Reward:
- “Safe route” modifier: reduced travel friction in one district segment (world-state).

---

## Quest 3 — `mid-crew-003-recruit-first-ally`
Working title: `Recruit: First Pair of Hands`

High concept:
- The crew candidate is competent but compromised; you get them out clean.

Structure:
- Physical escort/exfil beat (no need for deep combat systems initially).
- Optional rivalry interference: Jax shows up as pressure.

Success outcome:
- Ally slot/perk unlocked (first crew member).

Fail-forward:
- If Jax interferes successfully, recruitment is delayed but not blocked; the candidate relocates and can be approached again via an alternate lead.

---

## Agent Build Checklist (cluster-level)
- [ ] Implement contact unlocks and a minimal “crew perk” system (even if it’s passive).
- [ ] Implement one recruitable ally as a persistent perk/slot (combat bonus, trace reduction, or loot).
- [ ] Add rivalry event hooks (Jax) that can modify outcomes without hard failure.
