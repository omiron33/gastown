---
name: agent-persona-system
status: backlog
owner: mayor
origin: boss-directed
priority: 3
merge_policy: merge-ok
---

# Agent Persona System — Plan

## Goal
Give all permanent Gastown agents (mayor, deacon, witnesses, concierge) persistent identity, memory, and learnings that survive across sessions.

## Motivation
Boss directive: Agents should have personas like concierge has `assets/personas/personal-concierge.json`. When an agent learns something (e.g., "clawd work is town-level, not rig-level"), that learning should persist and influence future behavior.

## Phase 1: Persona Files
- [ ] Create persona JSON for mayor (name, traits, voice, role description)
- [ ] Create persona JSON for deacon (health-check focus, terse style)
- [ ] Create persona JSON for witness template (per-rig, patrol-focused)
- [ ] Define schema: `{ name, role, traits[], voice, observations[], learnings[] }`
- [ ] Location: `~/Code/gt/mayor/persona.json`, `~/Code/gt/deacon/persona.json`, etc.

## Phase 2: Session Learnings via Beads
- [ ] Define `mayor-learning` bead convention (labels, issue_type=note)
- [ ] Add learning capture to mayor CLAUDE.md instructions
- [ ] Add learning capture to deacon CLAUDE.md instructions
- [ ] Add learning capture to witness CLAUDE.md template
- [ ] Query learnings on cold-start: `gt bead show --label mayor-learning`

## Phase 3: Mind/Memory Stores
- [ ] Evaluate OpenClaw's session-memory hook pattern for Gastown adaptation
- [ ] Design per-agent memory file format (JSONL append-only log)
- [ ] Location: `~/Code/gt/{agent}/memory.jsonl`
- [ ] Auto-summarize on session start (last N learnings as context)
- [ ] Integrate with CLAUDE.md system prompts

## Phase 4: Persona Loading on Boot
- [ ] Mayor cold-start loads persona + recent learnings
- [ ] Deacon patrol loads persona + health-specific learnings
- [ ] Witness boot loads persona + rig-specific learnings
- [ ] Concierge already has persona loading (extend with learnings)

## Scope
- Applies to: mayor, deacon, witnesses, concierge
- Does NOT apply to: polecats (ephemeral, no persistent identity)

## Dependencies
- None (backlog, work when capacity allows)

## Upstream Contribution
- [ ] Ready for upstream PR? Not yet — Gastown doesn't have persona system
