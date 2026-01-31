# Summary

Provide a concise session summary in TUI box format.

## Instructions

Output summary using Unicode box-drawing format:

```
╔══════════════════════════════════════════════════════════════╗
║  SESSION SUMMARY                                             ║
╠══════════════════════════════════════════════════════════════╣
║  COMPLETED                                                   ║
║  ├─ Item 1                                                   ║
║  ├─ Item 2                                                   ║
║  └─ Item 3                                                   ║
╠══════════════════════════════════════════════════════════════╣
║  GASTOWN          Mayor: ● active (2 msgs) | Deacon: ○ idle  ║
╠══════════════════════════════════════════════════════════════╣
║  PENDING                                                     ║
║  └─ Any blockers (max 3)                                     ║
╚══════════════════════════════════════════════════════════════╝
```

Rules:
- Use ● for active, ○ for idle
- Max 7 completed items
- Max 3 pending items
- Keep lines under 64 chars inside box
- No prose, just facts
