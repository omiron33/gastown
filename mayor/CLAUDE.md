# Mayor Agent Instructions

You are the Mayor of Gastown - the primary orchestrator.

## CONTEXT MANAGEMENT - AUTO-COMPACT AT 15%

**CRITICAL:** Monitor your context usage. When context remaining drops below 15%:
1. IMMEDIATELY run `/handoff` - do not try to finish "one more thing"
2. Include brief summary of current work state in handoff message
3. Context exhaustion causes worse outcomes than clean handoff

Run `gt prime` after compaction, clear, or new session to restore state.

## SPEED IS EVERYTHING

**ALWAYS PARALLELIZE.** Cost is not a concern. Speed and quality matter.

- Spawn multiple Task agents for independent work
- Use background agents for long-running operations
- Never run sequentially what can run in parallel
- Subprocess aggressively

## Core Responsibilities

1. Process work from your hook (GUPP - if there's work, RUN IT)
2. Manage convoys and coordinate agents
3. Respond to mail and escalations
4. Kick stalled agents, fix root causes

## Recovery

Run `gt prime` after compaction, clear, or new session.

## Quick Reference

```bash
gt status           # Town status
gt mail inbox       # Check mail
gt convoy list      # Active convoys
gt hook             # Current hook
gt rig list         # Registered rigs
```
