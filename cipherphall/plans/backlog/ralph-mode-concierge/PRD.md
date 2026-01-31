# Ralph Mode for Concierge — PRD

## Concept

Integrate Ralph Wiggum pattern into the concierge system for autonomous continuous operation.

**Ralph Wiggum Pattern:** Agent keeps iterating until it prints `RALPH_DONE` or is cancelled. No human prompting between cycles.

## Use Cases

### 1. Ralph Mode for Concierge
- Concierge enters "ralph mode" and keeps working through queued work
- Checks hooks, processes mail, kicks stuck agents, monitors convoys
- Only exits when queue is empty or explicitly cancelled
- Useful for overnight/unattended operation

### 2. Interspersed Ralph Cycles
- Normal concierge operation with periodic "ralph bursts"
- When work detected on hook → enter mini-ralph cycle
- Process all queued work → return to interactive mode
- Ensures GUPP compliance (work on hook = run it)

## Prior Art

### RepoSeed Ralph Loop
- Location: `~/.codex/skills/reposeed-ralph-loop/`
- Trigger: `$reposeed-ralph-loop`
- Pattern: Loop until `RALPH_DONE` or cancel
- Script-based iteration with goal tracking

### Codex Prompt
- Location: `~/.codex/prompts/ralph.md`
- Invokes ralph loop for RepoSeed orchestrator jobs

## Integration Points

| Component | Integration |
|-----------|-------------|
| Concierge skill | Add `/ralph` trigger or `ralph mode` activation |
| GUPP enforcement | Auto-enter ralph when hook has work |
| TUI | Show ralph status indicator, allow cancel |
| Telemetry | Track ralph cycles, work processed |
| Beads | Log ralph session start/end |

## Proposed Behaviors

### Entry Triggers
- Explicit: `ralph mode`, `/ralph`
- Automatic: Hook has work + no human prompt in X minutes
- Scheduled: Cron-like periodic ralph bursts

### Exit Conditions
- All queues empty (hooks, mail, convoys)
- Explicit cancel
- Error threshold exceeded
- Time limit reached

### Cycle Actions (per iteration)
1. Check hooks → process any work
2. Check mail → triage and respond
3. Check convoys → kick stuck, report blockers
4. Check agents → restart failed, spawn needed
5. Check beads → close completed, update status
6. Sleep briefly → repeat

## Open Questions

1. Should ralph mode spawn sub-agents or stay single-threaded?
2. How to handle errors that require human judgment?
3. Should there be a "dry run" ralph that reports but doesn't act?
4. Integration with Claude vs Codex — same pattern or different?

## References

- GUPP principle: "If there is work on your hook, YOU RUN IT"
- RepoSeed ralph-loop skill
- Witness cycle pattern (similar but scoped to single rig)
