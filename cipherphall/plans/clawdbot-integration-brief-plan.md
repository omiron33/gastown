---
title: Clawdbot Integration Proposal Brief
formula: clawdbot-integration-brief
type: plan
version: 1
convoy:
  name: "Clawdbot Integration Brief"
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

# Clawdbot Integration Proposal Brief

> Status: **IN PROGRESS**
> Priority: P2
> Owner: mayor
> Target Rig: cipherphall (Gastown core)

## Goal
Produce a full proposal brief on how https://github.com/clawdbot/clawdbot could integrate with Cipherphall + Gastown (running on the same Mac mini), including deep research, integration concepts, pros/cons, pitfalls/rabbit holes, and a go/no‑go recommendation.

## Non-Goals
- Implementing Clawdbot integration
- Shipping new features in Cipherphall/Gastown
- Modifying production workflows

## Phase 1: Deep Research & Repo Analysis {#phase-1}
- [x] Review Clawdbot repo, docs, architecture, dependencies, licensing
  - MIT License (permissive)
  - 55k stars, 464 issues, 244 PRs (active development)
- [x] Identify runtime requirements and compatibility with Mac mini host
  - Node 22.12.0+, pnpm 10.23.0+
  - Mac mini: EXCELLENT compatibility (ARM64, LaunchAgent)
- [x] Extract feature list and intended usage patterns
  - 11 messaging channels, AI agents (Claude/OpenAI), voice mode
  - Built-in tools: shell, browser automation, web search, file ops
- [x] Summarize key APIs/entrypoints and extensibility points
  - Gateway WebSocket API (ws://127.0.0.1:18789)
  - Plugin system, hook system, CLI exports
- [x] Capture known limitations, open issues, and maintenance status
  - Active maintenance, some platform-specific issues
  - Memory plugin needs MCP setup
  - Output: `docs/clawdbot-research-summary.md`

## Phase 2: Integration Mapping (Cipherphall + Gastown) {#phase-2}
- [ ] Map Clawdbot capabilities to Gastown concepts (convoys, hooks, bd, gt)
- [ ] Identify possible integration points (TUI, queue, agent orchestration, asset pipeline)
- [ ] Propose system architecture on the Mac mini (process layout, ports, storage, logs)
- [ ] Note required adapters or glue code (CLI wrappers, REST bridges, event hooks)

## Phase 3: Evaluation (Pros/Cons + Risks) {#phase-3}
- [ ] Pros/cons with operational impact (reliability, speed, complexity, cost)
- [ ] Pitfalls + rabbit holes (maintenance overhead, dependency drift, security, UX)
- [ ] Failure modes and fallback plan if integration under-delivers
- [ ] Rough effort estimate (MVP pilot vs full integration)

## Phase 4: Proposal Brief & Recommendation {#phase-4}
- [ ] Draft proposal brief (executive summary + technical appendix)
- [ ] Clear go/no‑go recommendation with criteria and rationale
- [ ] If “pilot,” define minimal proof-of-value and success metrics

## Deliverables
- `docs/clawdbot-integration-brief.md`
- `docs/clawdbot-integration-appendix.md` (optional)

## Outcomes
- Clear recommendation: adopt, pilot, or skip
- Integration map and architecture sketch for Mac mini deployment
- Enumerated risks and mitigations

## Parallel / Unblock Options
- Phase 1 research can parallelize by topic (repo scan, deps, usage, licensing)
- Phase 2 mapping can proceed after initial feature summary
