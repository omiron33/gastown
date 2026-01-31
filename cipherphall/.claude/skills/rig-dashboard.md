# Rig Dashboard Skill

**Trigger:** `/rigs`, "rig dashboard", "show rigs", "what can I work on", "rig status"

Outputs a CLI dashboard showing all beaded repos, their MVP status, production readiness, and suggestions for autonomous or concierge-directed work.

## On Invocation

1. Gather state from all beaded repos
2. Classify each by rig status and MVP progress
3. Output formatted dashboard
4. Log to telemetry

## Data Sources

```bash
# All beaded repos
ls ~/Code/gt/*/.beads/config.yaml 2>/dev/null
ls ~/Code/*/.beads/config.yaml 2>/dev/null

# MVP plans
ls ~/Code/gt/*/mvp-plan.md 2>/dev/null
ls ~/Code/*/mvp-plan.md 2>/dev/null

# Rig status
gt rig list

# Current focus
cat ~/Code/gt/.focus/current.md
```

## Dashboard Output Format

```
╔══════════════════════════════════════════════════════════════════╗
║                        RIG DASHBOARD                             ║
╠══════════════════════════════════════════════════════════════════╣

ACTIVE RIGS
───────────────────────────────────────────────────────────────────
  cipherphall     ████████░░  75%   P0   needs-guidance
  │ MVP: Playable 3D vibe-coding RPG with diegetic terminals
  │ Next: Cyberdeck GLB integration

  perbot          █████████░  85%   P1   autonomous
  │ MVP: Stable image generation with prompt tuning
  │ Next: Queue edge cases, UI redesign (delegated)

PAUSED RIGS
───────────────────────────────────────────────────────────────────
  musicgenie      ██████░░░░  60%   --   PAUSED
  │ MVP: End-to-end song generation from lyrics
  │ Reason: Focusing on higher priorities

BEADED (NON-RIG)
───────────────────────────────────────────────────────────────────
  gt-cli-source   ██████████ 100%   --   stable
  │ Purpose: Gastown CLI fork

  omi-db          ██████████ 100%   --   stable
  │ Purpose: Shared PostgreSQL infrastructure

WORK SUGGESTIONS
───────────────────────────────────────────────────────────────────
  When generation queue is idle:

  AUTONOMOUS (agents can handle):
  • perbot: Queue edge case handling
  • perbot: Prompt telemetry integration
  • cipherphall: Asset validation scripts

  NEEDS GUIDANCE (requires boss):
  • cipherphall: Cyberdeck camera lock UX
  • perbot: UI redesign direction

╚══════════════════════════════════════════════════════════════════╝
```

## Production Readiness Levels

| Level | Bar | Meaning |
|-------|-----|---------|
| 0-25% | ██░░░░░░░░ | Scaffolded, early development |
| 26-50% | █████░░░░░ | Core features in progress |
| 51-75% | ███████░░░ | Most features done, integration phase |
| 76-90% | █████████░ | Polish, edge cases, testing |
| 91-100% | ██████████ | Production ready / stable |

## Work Suggestion Logic

When queue is idle or generation output is low:

1. **Check autonomous backlog** - items marked `autonomous` in MVP plans
2. **Check blocked items** - see if blockers have cleared
3. **Check deferred items** - anything ready to promote
4. **Surface guidance-needed** - items waiting on boss decision

Priority order:
1. Items in current focus top 3
2. Items blocking other work
3. Quick wins (< 1 phase)
4. Backlog items by rig priority

## Telemetry Integration

On each dashboard invocation, log:
```bash
# Log dashboard view event
gt telemetry log --event=dashboard_view --data='{"rigs": [...], "suggestions": [...]}'
```

Track:
- Dashboard view count
- Which suggestions are acted on
- Time between dashboard and next work start

## Commands

### `/rigs` - Full dashboard
Show complete rig hierarchy with MVP status and suggestions.

### `/rigs <name>` - Single rig detail
Deep dive on one rig's MVP progress, phases, and blockers.

### `/rigs suggest` - Just suggestions
Skip hierarchy, show only work suggestions for current state.

### `/rigs idle` - Idle work
What to do when waiting on generation queues.

## Integration

- **TUI:** Dashboard data feeds into TUI rig panel
- **Telemetry:** All views logged for tracking
- **Focus:** Suggestions align with focus top 3
- **MVP Plans:** Reads progress from rig MVP plans
