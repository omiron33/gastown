---
title: Sonnet Agent Tiering
formula: sonnet-agent-tiering
type: plan
version: 1
convoy:
  name: "Sonnet Agent Tiering"
  threat_level: elevated
phases:
  - id: phase-1
    parallel: false
  - id: phase-2
    needs: [phase-1]
    parallel: false
---

# Sonnet Agent Tiering

> Status: Backlog
> Priority: P1

## Goals
- Define when low-skill tasks can use Sonnet to save cost/time
- Keep critical concierge and Gastown flows on Opus unless explicitly downgraded
- Add guardrails to prevent accidental provider downgrades for high-risk tasks

## Non-Goals
- Rewriting core orchestration or convoy execution
- Changing persona prompts or core concierge behaviors

## Phase 1: Discovery & Policy {#phase-1}
- [ ] Audit current provider selection paths (CLI + UI + engine defaults)
- [ ] Define task taxonomy: low-skill vs high-skill vs critical
- [ ] Draft provider routing rules and env/config overrides
- [ ] Identify candidate workflows for Sonnet (linting, file scans, formatting, basic edits)
- [ ] Update docs with initial policy and override guidance

## Phase 2: Implementation & Validation {#phase-2}
- [ ] Implement provider routing (default Opus, allow Sonnet tier on safe tasks)
- [ ] Add configuration flags for per-rig overrides
- [ ] Add tests for provider selection behavior
- [ ] Validate no regression in concierge or convoy flows
- [ ] Update docs with final rules + examples

## Outcomes
- Clear policy for when Sonnet is allowed
- Configurable provider routing with safe defaults
- Verified no accidental Claude/Codex misrouting

## Parallel / Unblock Options
- Policy drafting can run in parallel with code audit
- Tests can be written while routing changes are implemented
