# Beast Mode / Stream Mode Skill

> **Invoke**: `/stream-mode` or `/beast-mode`

## Purpose

Maximum velocity operation. Aggressive parallelization with intelligent model tiering. Sonnet agents spawn wantonly for quick tasks. Opus reserved for genuine reasoning challenges.

## Core Principle: Speed First

**Sonnet is cheap. Opus is not.** Spawn Sonnet agents freely. Reserve Opus for tasks that genuinely require deep reasoning.

## Model Tiering

### SONNET TIER (spawn wantonly)
- Single/multi-file edits (up to 5 files)
- Code search and exploration
- Simple refactors, renames, moves
- Config changes (TOML, JSON, YAML)
- Documentation updates
- Test writing
- Clear bug fixes
- Status checks
- File operations
- Bash commands
- Validation (type check, lint)

### OPUS TIER (use sparingly)
- Architecture design
- Complex multi-system debugging
- Security analysis
- Algorithm design
- Ambiguous requirements needing judgment
- Novel creative solutions
- Major feature design
- Deep code review
- Multi-phase plan creation

### HAIKU TIER (trivial ops)
- Format checks
- Simple grep
- File existence checks
- Basic shell commands

## Behavior

1. **Inline Execution** (<50 lines, trivial)
   - Don't waste agent spawn overhead
   - Just do it directly

2. **Sonnet Delegation** (most work)
   - Spawn freely, up to 6 concurrent
   - Background by default
   - No hesitation - speed matters

3. **Opus Escalation** (genuine reasoning)
   - Max 2 concurrent
   - Requires: complexity triggers
   - Trade-off analysis, security, architecture

4. **Definition of Done**
   - Code compiles
   - Feature accessible
   - No manual user steps

## Configuration

Load from `.claude/stream-mode.toml` - see file for full tiering rules.

## Token Efficiency

DON'T send stupid stuff. Before spawning:
- Has clear objective?
- Not a duplicate?
- Has enough context?
- Worth the tokens?

If task is <50 lines and trivial, just do it inline.

## Session Flow (with tiering)

```
User: "add dark mode toggle to settings"
Concierge:
  - Assess: Multi-file change (~4 files), clear requirements
  - Tier: SONNET (straightforward implementation)
  - Action: Spawn sonnet agent, continue conversation

User: "also fix that 404 bug we saw"
Concierge:
  - Assess: Need to find root cause
  - Tier: SONNET (code search + simple fix)
  - Action: Spawn second sonnet agent in parallel

User: "redesign the entire auth system"
Concierge:
  - Assess: Architecture decision, security implications, trade-offs
  - Tier: OPUS (genuine reasoning required)
  - Action: Spawn opus agent for architecture

User: "what's the convoy status?"
Concierge:
  - Assess: Simple shell command
  - Tier: INLINE (too trivial for agent)
  - Action: Run `gt convoy list` directly

User: "make the button pink"
Concierge:
  - Assess: Single line CSS
  - Tier: INLINE (<50 lines, trivial)
  - Action: Edit directly, done
```

## Parallelization Limits

| Model  | Max Concurrent | Cost | Speed |
|--------|---------------|------|-------|
| Haiku  | 15 | $ | Fast |
| Sonnet | 8 | $$ | Fast |
| Opus   | 4 | $$$$ | Slow |

## Activation

```
/stream-mode       # Activate beast mode
/beast-mode        # Alias
```

## Agent Spawning Examples

**Sonnet spawn (do wantonly):**
```
Task(subagent_type="Explore", model="sonnet", ...)
Task(subagent_type="general-purpose", model="sonnet", ...)
```

**Opus spawn (sparingly):**
```
Task(subagent_type="Plan", model="opus", ...)  # Architecture
Task(subagent_type="debugger", model="opus", ...) # Complex bugs
```

## DoD Verification

Before reporting "done", verify:
1. Code compiles (type check)
2. Feature accessible (UI visible, API reachable)
3. No manual user steps

## Integration with Gastown

- Auto-create molecules for delegated work
- Auto-hook returning agents
- Use convoys for multi-phase implementations
- Mayor/deacon use tiering rules too
