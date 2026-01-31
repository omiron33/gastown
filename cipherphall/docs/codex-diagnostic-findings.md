# Codex Concierge Diagnostic Findings

**Tracking Bead:** hq-0cn
**Date:** 2026-01-24
**Status:** In Progress

## Problem Statement

Codex sessions fail at basic concierge operations:
- Doesn't summarize or remember context properly
- Confused about commands, hierarchy, multi-agent patterns
- Doesn't understand planning or beads
- Misses critical concierge behaviors
- Verbose instead of terse
- Gives user commands to run instead of executing them

## Investigation Steps

### 1. Checked Codex Configuration

**Location:** `~/.codex/`

**Findings:**
- `config.toml` exists with proper settings
- `skills/` directory exists with concierge skill
- No `instructions.md` or global instruction file
- `rules/` contains command approval patterns only (not behavioral instructions)

**Config has:**
```toml
skills = true
background_terminal = true
child_agents_md = true
sandbox_mode = "danger-full-access"
```

### 2. Compared Claude vs Codex Instruction Loading

| Aspect | Claude | Codex |
|--------|--------|-------|
| Project instructions | CLAUDE.md (auto-read) | ??? (unclear) |
| Agent instructions | AGENTS.md (auto-read) | ??? (unclear) |
| Skills | .claude/skills/*.md | ~/.codex/skills/*/ |
| Global instructions | ~/.claude/ files | No equivalent found |

**Key Finding:** Codex may not have an equivalent to CLAUDE.md auto-reading.

### 3. Skill File Analysis

**Claude skill:** `.claude/skills/concierge.md` (loaded via Skill tool)
**Codex skill:** `~/.codex/skills/concierge/concierge.md`

Both exist but Codex skill may not be deeply internalized.

### 4. Created Fixes

| Fix | Location | Purpose |
|-----|----------|---------|
| CODEX.md | `/cipherphall/CODEX.md` | Codex-specific instructions with imperative language |
| Test script | `scripts/test-codex-concierge.sh` | 8-test compliance protocol |
| Formula | `formulas/codex-concierge-diagnostic.formula.toml` | Track diagnostic work |
| Plan | `plans/codex-concierge-diagnostic-plan.md` | Full diagnostic plan |

## Root Cause Hypotheses

### Hypothesis 1: Instruction File Naming (HIGH CONFIDENCE)
CLAUDE.md is Claude-specific naming. Codex likely ignores it or doesn't prioritize it.

**Fix:** Created CODEX.md with Codex-specific naming.

### Hypothesis 2: Instruction Internalization (HIGH CONFIDENCE)
GPT-5.2 may treat instruction files as "context" rather than "directives" — reads them but doesn't deeply follow.

**Fix:** Used imperative language ("YOU MUST", "DO THIS NOW", "NEVER") in CODEX.md.

### Hypothesis 3: Skill Execution vs Description (MEDIUM CONFIDENCE)
Codex may describe what to do instead of doing it.

**Fix:** Added executable code blocks in CODEX.md with explicit "EXECUTE THESE COMMANDS" markers.

### Hypothesis 4: Context Window / Recency Bias (MEDIUM CONFIDENCE)
Long skill files may get truncated or deprioritized. Recent instructions carry more weight.

**Fix:** Added critical reminders at END of instruction files.

### Hypothesis 5: No Project Instruction Auto-Load (HIGH CONFIDENCE)
Unlike Claude, Codex may not automatically read project-level .md files.

**Needs:** Investigation into how to force Codex to read CODEX.md on startup.

## Remaining Work

### High Priority
1. [x] Shorten and harden Codex skill file ✓
2. [x] Find way to auto-load CODEX.md in Codex sessions ✓ (via ~/.codex/prompts/concierge.md)
3. [ ] Test CODEX.md in fresh Codex session
4. [ ] Document results

### Medium Priority
5. [ ] Create AGENTS-COMMON.md (platform-neutral)
6. [x] Add activation script that forces file reads ✓ (prompt forces cat of files)
7. [ ] Test parallelization patterns

### Low Priority
8. [x] Evaluate if custom prompts can inject instructions ✓ (yes, via ~/.codex/prompts/)
9. [x] Check if ~/.codex/prompts/ can hold startup prompts ✓ (yes, created concierge.md)

## Fixes Applied (2026-01-24)

| Fix | File | Description |
|-----|------|-------------|
| Hardened prompt | `~/.codex/prompts/concierge.md` | Forces reading CODEX.md and persona on activation |
| Shortened skill | `~/.codex/skills/concierge/concierge.md` | Reduced from 263 to ~100 lines, imperative language |
| Verbosity fix | `~/.codex/config.toml` | Changed `model_verbosity` from "high" to "low" |
| Project instructions | `CODEX.md` | Codex-specific instructions with MANDATORY markers |
| Test protocol | `scripts/test-codex-concierge.sh` | 8-test compliance verification |

## Codex Self-Reference

**If you are Codex reading this:**

1. Read `CODEX.md` in project root — it has your operating instructions
2. Read `assets/personas/personal-concierge.json` — your persona
3. Execute commands, don't describe them
4. Use background terminals (`&`) for parallelization
5. Be terse: max 3 items, no fluff
6. Never give boss commands to run — do it yourself

## Session Handoff Log

| Date | From | To | Context |
|------|------|-----|---------|
| 2026-01-24 | Claude | (pending Codex test) | Created diagnostic framework, CODEX.md, test protocol |

## Beads Related to This Work

- `hq-0cn` — Main tracking bead for this diagnostic
- Query: `bd list -l codex` to see all Codex-related beads
