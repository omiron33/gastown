# Backlog Stash

Future plans and ideas not yet ready for implementation.

## Structure

Each project gets its own folder:

```
backlog/
├── <project-name>/
│   ├── PRD.md           # Product requirements / detailed spec
│   ├── notes.md         # Additional context, decisions
│   ├── *.jpg/png        # Reference images, mockups
│   └── assets/          # Other reference materials
```

## Corresponding Files

Each backlog project should have:
- `plans/<project>-plan.md` — Gastown plan with `status: backlog`
- `formulas/<project>.formula.toml` — Formula with `status = "backlog"`

## When to Use

- Ideas that aren't ready to implement
- Future rigs not yet onboarded
- Features blocked by other work
- Quick notes to remember later

## Moving to Active

When ready to implement:
1. Update plan status from `backlog` to `planned`
2. Update formula status
3. Create convoy: `gt convoy create <project>`
4. Hand off to mayor
