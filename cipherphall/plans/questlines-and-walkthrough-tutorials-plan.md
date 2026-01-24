---
title: Questlines & Walkthrough Tutorials Plan
formula: questlines-and-walkthrough-tutorials
type: plan
version: 1
convoy:
  name: "Questlines & Walkthroughs"
  threat_level: standard
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
---

# Questlines & Walkthrough Tutorials Plan (Content-First)

## Intent
We are **not implementing code** in this plan. We are authoring **Markdown quest scripts and walkthrough tutorials** that implementation agents can use to build the quest engine, UI beats, and in-world triggers.

## Outcomes
- A complete onboarding quest chain (clear → collect → retrieve) authored as **quest scripts** with stable IDs, objectives, dialogue, risk branches, and fail-forward paths.
- Walkthrough tutorials authored as **player-facing scripts** (controls + first hub loop), with concrete trigger points tied to existing in-world POIs (mission board, Rook, terminals, interiors).
- A consistent quest scripting format that agents can mechanically translate into quest templates, objective templates, and event hooks.

## Scope
### In scope
- Author quest scripts in `docs/` for:
  - `onboard-clear-daemon` (Q001)
  - `onboard-collect-caches` (Q002)
  - `onboard-retrieve-token` (Q003)
- Author walkthrough tutorial scripts in `docs/` for:
  - Core controls + camera + interaction model
  - First hub “first contact” flow (Rook → mission board → first job)
- Define per-quest:
  - stable IDs/slugs and state flags
  - objective flow + success/failure criteria
  - risk tiers (low/medium/high) and reward multipliers
  - dialogue beats + optional VO/UX notes
  - implementation checklist for agents

### Out of scope
- Writing or changing gameplay code.
- Balancing beyond onboarding defaults.
- Adding new assets/models specifically for quests (we reference existing categories/IDs where possible).

## Dependencies (existing docs)
- `docs/quest-data-model.md`
- `docs/onboarding-first-contact-hub.md`
- `docs/onboarding-flow-state-machine.md`
- `docs/onboarding-quest-branching-rules.md`
- `docs/loot-cred-reward-tables.md`
- `docs/onboarding-character-roster.md`
- `docs/input-navigation-overlays.md`

## Content Conventions (Required)
- Every quest script must include:
  - `QuestTemplate.slug` and stable `ObjectiveTemplate` IDs (human-readable)
  - Objectives written as **diegetic intents** (avoid “checklist UI” phrasing)
  - A fail-forward branch that does **not** hard-block onboarding progression
  - Emitted events (names only) and suggested quest flag keys
  - Rewards aligned with `docs/loot-cred-reward-tables.md`
- Every tutorial script must include:
  - “What the player sees” + “what the game should do” (triggers)
  - Exact control prompts (WASD, Shift, Space, RMB drag, scroll wheel, LMB click-to-move)

## Execution Phases
### Phase 1 — Discovery {#phase-1} ✅
- [x] Inventory existing onboarding/quest docs and unify naming for the onboarding chain.
- [x] Confirm which POIs, terminals, and NPCs exist in the current hub and interiors.
- [x] Establish a standard quest-script template section order.

### Phase 2 — Quest Script Authoring {#phase-2} ✅
- [x] Q001: `onboard-clear-daemon` quest script drafted (complete).
- [x] Q002: `onboard-collect-caches` quest script drafted (complete).
- [x] Q003: `onboard-retrieve-token` quest script drafted (complete).
- [x] Cross-quest "handoff" continuity pass (dialogue + flags + rewards).

### Phase 3 — Walkthrough Tutorials {#phase-3} ✅
- [x] Controls tutorial script: movement + camera + interaction.
- [x] "First contact" walkthrough: Rook → first job acceptance → first completion → return.
  → `docs/walkthrough-first-contact-hub-loop.md`
- [x] "Streetdeck purchase" walkthrough (Lira Voss, 500 creds gate).
  → `docs/walkthrough-streetdeck-purchase.md`

### Phase 4 — Agent Handoff & Validation {#phase-4} ✅
- [x] Add a per-quest implementation checklist ("what to build") for agents.
- [x] Add a "playthrough transcript" for the onboarding chain (ideal run).
  → `docs/playthrough-transcript-onboarding-chain.md`
- [x] Ensure all IDs are stable and non-conflicting with existing docs.

## Risks & Mitigations
- **Risk:** Scripts drift from what exists in the current world scene.  
  **Mitigation:** Each quest script includes a “Current World Assumptions” section and a “Fallback Implementation” mode.

## Open Questions
- Exact names/IDs for consumables, gear, and programs referenced in onboarding rewards.
- Whether Q001 should be completed entirely in the hub perimeter, or require a gate transition.

## Task Backlog
- [ ] Author per-act progression gate spec tying into Work Creds (75/25) without “tutorial UI”.
- [ ] Expand midgame clusters into fully scripted quest docs (per-quest scripts, not only cluster docs).
- [ ] Add optional “expert fast-track” tutorial beats (minimal prompts, proof-based).

## Parallel / Unblock Options
- Use the existing internal tutorial beats doc as the “controls” reference while agents wire input.
- Author the “first contact” walkthrough transcript in parallel with implementation of Mission Board acceptance flow.
