# /focus

Check current focus and redirect rabbitholes.

## Usage

- `/focus` - Check if current work aligns with MVP goals
- `/focus set` - Update the focus top 3
- `/focus add <item>` - Add item to focus list
- `/focus done <item>` - Mark item complete
- `/focus drift` - Acknowledge intentional tangent

## On Invocation

1. Read `~/Code/gt/.focus/current.md`
2. Compare current conversation against focus items
3. Provide guidance (on track / drifting / rabbithole)

## If Drifting

```
Focus check: Potential rabbithole.

Current: [what we're doing]
MVP Top 3:
1. [item 1]
2. [item 2]
3. [item 3]

Options:
- Continue if < 15 min and valuable
- Defer - capture in backlog, return to focus
- Abort - not worth the detour
```

See `.claude/skills/focus.md` for full documentation.
