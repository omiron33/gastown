---
name: agent-council-consensus
status: backlog
owner: mayor
origin: boss-directed
priority: 4
merge_policy: merge-ok
depends_on: agent-persona-system
---

# Agent Council / Consensus System — Plan

## Goal
Replace permission-seeking ("may I?") with intelligent system consensus ("I'm doing this, but the witness flagged X — worth knowing"). Persistent agents can bubble up concerns when direction seems off, surfacing as advisory warnings rather than blocks.

## Motivation
Proof point: Mayor pushed back on overseer's directive to delegate Discord Ops to the cipherphall witness because ~/clawd/ work is town-level infrastructure, not rig code. The pushback was correct — multi-level personas catch bad direction, even from the user. This system formalizes that capability.

## Design Principles
1. **Advisory, never blocking** — Concerns surface as "heads up" warnings, not gates
2. **User override is casual** — "yeah do it", "go ahead" — no confirmation theater
3. **Any persistent agent can raise concerns** — mayor, witness, deacon, concierge
4. **Concerns route through Rook/concierge** — explained to user naturally
5. **Silence means consensus** — no concern raised = proceed without comment

## Phase 1: Concern Schema
- [ ] Define concern format: `{ agent, severity, summary, context, recommendation }`
- [ ] Severity levels: `info` (FYI), `caution` (worth knowing), `warning` (likely wrong)
- [ ] Storage: append to `~/Code/gt/.beads/concerns.jsonl` or in-memory during session
- [ ] Concerns are ephemeral per-session unless explicitly persisted

## Phase 2: Concern Raising Mechanism
- [ ] Add CLAUDE.md instructions for agents to raise concerns via structured output
- [ ] Mayor: raises concerns about town-level vs rig-level scoping, convoy conflicts
- [ ] Deacon: raises concerns about health impacts, resource exhaustion
- [ ] Witness: raises concerns about rig-specific risks, code quality gates
- [ ] Concierge: aggregates and presents concerns to user

## Phase 3: Concern Routing
- [ ] When agent raises concern, it routes to concierge/Rook
- [ ] Concierge presents concern inline: "Heads up — witness flagged that X might cause Y"
- [ ] User can acknowledge casually or ignore — either way, work continues
- [ ] If multiple agents flag the same concern, escalate visibility (but still advisory)

## Phase 4: Discord Integration
- [ ] Post council concerns to #signal-wire as advisory embeds
- [ ] Color: amber/gold for caution, orange for warning
- [ ] Format: "[Agent] flagged: [summary] — [recommendation]"
- [ ] User can react with checkmark to acknowledge

## Anti-Patterns to Avoid
- No "Are you sure?" dialogs
- No blocking workflows pending human approval
- No vote counting or formal consensus quorum
- No concern escalation chains that delay execution
- Agents should err on the side of doing the work, not raising concerns

## Dependencies
- `agent-persona-system` — agents need personas/identity to have informed opinions
- Discord Ops Surface — for concern routing to Discord (Phase 4)

## Upstream Contribution
- [ ] Ready for upstream PR? Not yet — novel concept for Gastown
