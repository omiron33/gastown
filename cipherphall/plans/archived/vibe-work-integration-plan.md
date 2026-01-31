---
title: Vibe Work Integration Plan
formula: vibe-work-integration
type: plan
version: 1
convoy:
  name: "Vibe Work Integration"
  threat_level: standard
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
  - id: phase-5
    needs: [phase-4]
---

# Vibe Work Integration Plan (25% Real-World Coding)

## Intent
Integrate real “vibe coding” work into Cipherphall’s narrative and progression:
- **75%** of progression creds/XP come from in-game scripted interactions.
- **25%** come from completing **real-world tasks** in a Codex *or* Claude session (user chooses provider).

This plan is **content + systems spec**, not implementation code.

## Outcomes
- A coherent narrative wrapper for real-world tasks (clients/contracts, terminals, receipts).
- A “task library” of real-world actions (filesystem + git + planning).
- A skippable/fast-track path for expert users.
- A clear progression accounting model guaranteeing the 75/25 split without forcing users to reveal secrets.
- Quest scripts authored for the “vibe work onboarding chain” and the first post-onboarding client contract.

## Scope
### In scope
- Real-world tasks (examples):
  - create a folder/project
  - initialize git repo
  - add remote and connect (local-only default; GitHub optional)
  - create first plan for a vibe app
  - execute the first task from that plan (“first prompt”)
- Provider selection: Codex or Claude.
- Verification rules (how the game/agent knows a task is complete).
- Reward mapping and gating: 75/25 credit requirement.

### Out of scope
- Implementing the provider integrations.
- Shipping a production-grade auth/token flow for GitHub.
- Writing the code that performs verification (we specify it).

## Constraints
- Must not require users to share secrets (API keys, tokens).
- Must support an offline path (no GitHub required).
- Must be safe: avoid destructive tasks and allow using a sandbox/workspace.
- Expert users can skip guided tasks if they demonstrate competence.

## Execution Phases
### Phase 1 — Model & Contracts {#phase-1} ✅
- [x] Define the progression accounting model (75/25) and how it applies per act.
- [x] Define “client contract” narrative wrapper for vibe work tasks.
- [x] Define the provider selection model (Codex vs Claude).

### Phase 2 — Task Library {#phase-2} ✅
- [x] Define a canonical set of vibe work tasks (IDs, descriptions, verification).
- [x] Define optional advanced tasks (GitHub remote, PR workflow).
- [x] Define failure recovery rules (redo, partial credit).

### Phase 3 — Quest Scripts {#phase-3} ✅
- [x] Write the Vibe Work Onboarding quest chain script (3–5 tasks).
- [x] Write the first client-driven contract that uses the task library.
- [x] Write advanced client contracts (remote link, branch/merge) for expert flow.
- [x] Integrate Work Cred gating into the main questline scripts (Act 1–2 handoff).
- [x] Define how rewards are granted “in the background”.

### Phase 4 — Skip / Fast-Track {#phase-4} ✅
- [x] Define skill-check or evidence-based skip rules.
- [x] Define “expert mode” questline path that bypasses walkthrough beats while still granting the 25% progression requirement via a single proof task.

### Phase 5 — Handoff to Implementation {#phase-5} ✅
- [x] Provide an implementation checklist for agents (what to build later).

## Risks & Mitigations
- **Feels like “homework”** → keep tasks client-driven and pay via diegetic receipts; never force GitHub.
- **Double-counting work** → receipts include a fingerprint; only “new artifact” work credits count.
- **Provider mismatch (Codex vs Claude)** → define artifact-based verification only; don’t depend on provider APIs.

## Open Questions
- Should Work Creds map to spendable creds, XP, or a separate “ledger-only” currency?
- What’s the earliest gate where the 25% requirement should first be enforced (after Q003 vs after first Act 2 contract)?
- Do we want a “daily work order” cadence later, or keep it strictly story-driven?

## Task Backlog
- [ ] Add “CI proof” optional work order (run build/test locally) for advanced users.
- [ ] Add a small “rollbacks” contract (revert commit / reset changes) as a safety tutorial.

## Parallel / Unblock Options
- Author additional client contracts while implementation agents build the Mission Board receipt UI.
- Validate verification rules using a sample “training repo” fixture in a scratch directory.
