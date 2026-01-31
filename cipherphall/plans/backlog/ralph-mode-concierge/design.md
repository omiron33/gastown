# Ralph Mode for Concierge — Design Document

> **Status:** Draft
> **Created:** 2026-01-28
> **Phase:** 1 (Research & Design)

## Overview

Integrate the Ralph Wiggum continuous operation pattern into concierge. Two modes:
1. **Explicit Ralph Mode** — `/ralph` trigger, runs until empty or cancelled
2. **Auto-Intersperse** — Automatic mini-ralph cycles when work detected

## Prior Art Analysis

### RepoSeed Ralph Loop

**Location:** `~/.codex/skills/reposeed-ralph-loop/scripts/reposeed-ralph.mjs`

**Pattern:**
```
1. Start run with mode=ralph
2. Poll API for run status
3. Print incremental output
4. Exit on: completed, failed, blocked, or SIGINT/SIGTERM
```

**Key behaviors:**
- External process polling (not in-agent loop)
- Cancellable via signals
- Status tracking: completed, failed, blocked
- Incremental output streaming

### Witness Cycle Pattern

The witness already implements a similar pattern:
- Periodic health checks
- Mail-based alerts
- Rig-scoped operation

## Design: Concierge Ralph Mode

### Entry Triggers

| Trigger | Behavior |
|---------|----------|
| `/ralph` | Explicit entry, full ralph mode |
| `ralph mode` | Alias for /ralph |
| Auto (future) | Hook has work + no prompt in X min |

### Exit Conditions

| Condition | Exit Code | Message |
|-----------|-----------|---------|
| All queues empty | 0 | `RALPH_DONE: queues clear` |
| Explicit cancel | 130 | `RALPH_CANCELLED` |
| Error threshold (3) | 1 | `RALPH_ERROR: exceeded threshold` |
| Time limit (optional) | 0 | `RALPH_TIMEOUT: limit reached` |

### Cycle Actions (Per Iteration)

```
1. CHECK HOOKS
   - gt hook → process if work present
   - Mark work in_progress, execute, mark done

2. CHECK MAIL
   - gt mail inbox → triage unread
   - Completions → archive
   - Actionable → process or escalate
   - Errors → log + count toward threshold

3. CHECK CONVOYS
   - gt convoy list → find stalled
   - Kick stuck polecats
   - Report blockers (don't auto-escalate)

4. CHECK AGENTS
   - gt polecat stale → identify stuck
   - Restart failed agents
   - Spawn needed agents

5. CHECK BEADS
   - Find completed work → close beads
   - Update status on in_progress

6. SLEEP
   - 30 seconds between cycles
   - Configurable via env/setting

7. REPEAT or EXIT
```

### State Machine

```
[IDLE] --/ralph--> [RALPH_ACTIVE]
                        |
                        v
                  [CYCLE_START]
                        |
                        v
              +--[CHECK_HOOKS]
              |         |
              |         v
              |   [CHECK_MAIL]
              |         |
              |         v
              | [CHECK_CONVOYS]
              |         |
              |         v
              |  [CHECK_AGENTS]
              |         |
              |         v
              |  [CHECK_BEADS]
              |         |
              |         v
              |    [SLEEP]
              |         |
              +----<----+
                        |
                  (exit condition?)
                        |
                        v
                  [RALPH_EXIT]
```

### Implementation Approach

**Option A: Single-Threaded Loop (Recommended for v1)**
- Concierge runs cycle actions inline
- No sub-agent spawning during ralph
- Simpler state management
- Lower context consumption

**Option B: Sub-Agent Spawning**
- Spawn Task agents for each check
- More parallel but more complex
- Risk of context explosion
- Better for heavy workloads

**Recommendation:** Start with Option A, add Option B as enhancement.

### Markers

```
RALPH_CYCLE: n=<cycle_number> hooks=<count> mail=<count> convoys=<count>
RALPH_DONE: cycles=<total> processed=<items>
RALPH_CANCELLED: cycles=<total> reason=<user|signal>
RALPH_ERROR: cycles=<total> errors=<count> last=<error_msg>
```

### TUI Integration

**Status Bar:**
```
[RALPH: cycle 5 | 12 processed | 0 errors]
```

**Keybinds:**
- `Ctrl+R` — Toggle ralph mode
- `Esc` — Cancel ralph (with confirmation)

**Telemetry:**
```json
{
  "ralph_sessions": 15,
  "ralph_total_cycles": 234,
  "ralph_items_processed": 567,
  "ralph_avg_cycle_time_ms": 4500,
  "ralph_error_rate": 0.02
}
```

### Concierge Skill Changes

Add to `.claude/skills/concierge.md`:

```markdown
## Ralph Mode (Continuous Operation)

**Trigger:** `/ralph`, `ralph mode`

Enter continuous autonomous operation. Cycles through:
- Hooks → Mail → Convoys → Agents → Beads

**Exit:** `RALPH_DONE` when queues empty, or cancel with Ctrl+C.

**During ralph:**
- No human prompting needed
- Errors logged but don't stop cycle (unless threshold)
- Status updates via markers

**Best for:**
- Overnight operation
- Unattended processing
- Catching up on backlog
```

## Open Questions (Resolved)

| Question | Decision |
|----------|----------|
| Single vs multi-threaded? | Single-threaded for v1 |
| Sub-agent spawning? | No for v1, enhancement later |
| Dry run mode? | Yes, add `--dry-run` flag |
| Claude vs Codex? | Same pattern, platform-agnostic |

## Phase 2 Deliverables

Based on this design:

1. Add `/ralph` trigger to concierge skill
2. Implement cycle loop with all 6 check stages
3. Implement exit conditions
4. Add markers for tracking
5. Test manual activation

## References

- PRD: `plans/backlog/ralph-mode-concierge/PRD.md`
- Plan: `plans/ralph-mode-concierge-plan.md`
- RepoSeed ralph: `~/.codex/skills/reposeed-ralph-loop/`
- Concierge skill: `.claude/skills/concierge.md`
