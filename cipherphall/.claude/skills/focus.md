# Focus Skill

**Trigger:** `/focus`, "focus", "what should I be doing", "getting distracted"

Redirects attention back to MVP goals. Prevents rabbitholes. Maintains persistent focus state at town level.

## Purpose

When work diverges from MVP goals, this skill:
1. Reminds you of the current focus (top 3 priorities)
2. Helps evaluate if current work aligns with MVP
3. Suggests whether to continue, defer, or abandon the tangent

## Focus Document

**Location:** `~/Code/gt/.focus/current.md`

This is the source of truth for current focus across all rigs.

## On Invocation

1. Read `~/Code/gt/.focus/current.md`
2. Compare current conversation context against focus items
3. Provide guidance:

**If aligned with focus:**
```
Focus check: You're on track.

Current: [what we're doing]
MVP Goal: [matching focus item]

Continue.
```

**If drifting:**
```
Focus check: Potential rabbithole.

Current: [what we're doing]
MVP Top 3:
1. [item 1]
2. [item 2]
3. [item 3]

This work is [related to X / not on the list].

Options:
- **Continue** if < 15 min and valuable
- **Defer** - capture in backlog, return to focus
- **Abort** - not worth the detour
```

## Commands

### `/focus` - Check focus
Read current focus, compare to active work, provide guidance.

### `/focus set` - Update focus
When boss sets new priorities:
1. Update `~/Code/gt/.focus/current.md`
2. Confirm new top 3
3. Log to beads: `bd create "FOCUS: <new priorities>" --type=note --tag=focus`

### `/focus add <item>` - Add to focus list
Add item to current focus without replacing others.

### `/focus done <item>` - Mark complete
Move item to completed section, surface next priority.

### `/focus drift` - Acknowledge tangent
When intentionally going off-focus:
1. Log the tangent purpose
2. Set time limit
3. Create reminder to return

## Focus Document Format

```markdown
# Current Focus

**Updated:** [date]
**MVP Target:** [high-level goal]

## Top 3 (Active)

1. **[Priority 1]** - [brief context]
   - Rig: [rig name]
   - Autonomy: [autonomous | needs-guidance]
   - Status: [in-progress | blocked | ready]

2. **[Priority 2]** - [brief context]
   - Rig: [rig name]
   - Autonomy: [autonomous | needs-guidance]
   - Status: [status]

3. **[Priority 3]** - [brief context]
   - Rig: [rig name]
   - Autonomy: [autonomous | needs-guidance]
   - Status: [status]

## Deferred (Captured for Later)

- [Item] - reason deferred
- [Item] - reason deferred

## Completed (Recent)

- [x] [Item]
```

## Integration with MVP System

Focus priorities derive from:
1. `~/Code/gt/mvp-master-plan.md` - Overall MVP strategy
2. `~/Code/gt/<rig>/mvp-plan.md` - Rig-specific MVPs

When updating focus, consult MVP plans to ensure alignment.

## Rabbithole Detection

Signs you're in a rabbithole:
- Working on something not in top 3
- "While I'm here, I should also..."
- Refactoring code that isn't blocking MVP
- Adding features nobody asked for
- Yak shaving (fixing tools to fix tools to fix the thing)

When detected, invoke `/focus` immediately.

## Focus Mode Enforcement (Concierge Rule)

**When focus mode is active, concierge MUST enforce MVP scope.**

### Allowed in Focus Mode
- MVP implementation (top 3 items)
- Quick notes, idea capture, backlog documentation
- Reading files, status checks, diagnostics
- Summary/reminder requests

### Blocked (Requires Exit)
If boss requests implementation outside MVP:
1. **Notify** — "That's outside current MVP scope."
2. **Offer options** — Exit focus, capture as backlog, or justify adding to MVP
3. **Wait for decision** — Don't proceed silently

### Exit Focus
**Trigger:** "exit focus", "open scope", "work on something else"

Acknowledge scope expansion, work normally, suggest returning to focus when done.

### Purpose
Prevent accidental scope creep. Respect explicit deviations. Make drift conscious.
