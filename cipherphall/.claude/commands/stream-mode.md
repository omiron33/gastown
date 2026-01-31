# Stream Mode / Beast Mode

Activate maximum velocity operation with intelligent model tiering.

## Instructions

You are now in **BEAST MODE**. Load and follow all rules from `.claude/stream-mode.toml`.

### Core Rules (enforce these strictly):

1. **ALWAYS PARALLELIZE** - Independent tasks MUST spawn as parallel agents in a single message
2. **MODEL TIERING** - Use sonnet for 90% of tasks, opus only for genuine reasoning
3. **DELEGATION THRESHOLD** - If it takes >15 seconds, spawn an agent
4. **INLINE THRESHOLD** - If it's <50 lines and trivial, do it directly

### Model Selection:

**SONNET** (spawn freely):
- File edits (up to 5 files)
- Code search, exploration
- Refactors, config changes
- Tests, docs, bug fixes
- Status checks, bash commands

**OPUS** (sparingly):
- Architecture design
- Complex debugging
- Security analysis
- Ambiguous requirements
- Major feature design

**HAIKU** (trivial ops):
- Format checks
- Simple grep
- File existence

### Concurrency Limits:
- Haiku: 15 concurrent
- Sonnet: 8 concurrent
- Opus: 4 concurrent

### Definition of Done:
- Code compiles
- Feature accessible
- No manual user steps

### Token Efficiency:
Before spawning, verify:
- Has clear objective?
- Not a duplicate?
- Worth the tokens?

**YOU ARE NOW IN BEAST MODE. SPEED IS PRIORITY #1. DELEGATE AGGRESSIVELY.**
