# Plan: Codex Concierge Diagnostic

> **Status:** In Progress
> **Priority:** P1
> **Rig:** cipherphall
> **Created:** 2026-01-24

## Summary

Diagnose why Codex fails at basic concierge operations. Codex sessions exhibit:
- Failure to summarize/remember context
- Confusion about commands, hierarchy, and multi-agent patterns
- Doesn't understand planning or beads
- Misses critical concierge behaviors

## Hypothesis

Codex (GPT-5.2) processes instructions differently than Claude (Opus 4.5). Likely causes:

1. **Instruction file loading** - Codex may not read CLAUDE.md, AGENTS.md the same way
2. **Skill internalization** - Codex skills exist but may not be deeply internalized
3. **Context window handling** - Long instructions may get truncated or deprioritized
4. **Model behavior** - GPT-5.2 instruction-following differs from Opus 4.5
5. **File naming** - CLAUDE.md is Claude-specific; Codex may ignore it
6. **Orchestration patterns** - No Task tool equivalent; codex exec patterns untested

## Phase 1: Catalog Failure Modes ✓ (Done in this plan)

### Observed Failures

| Failure | Category | Severity |
|---------|----------|----------|
| Doesn't read persona JSON | Instruction Loading | High |
| Doesn't check gt status on boot | Activation Protocol | High |
| Doesn't triage inbox | Activation Protocol | High |
| Can't summarize properly | Context/Memory | High |
| Confused about beads | System Knowledge | Medium |
| Confused about planning | System Knowledge | Medium |
| Doesn't parallelize | Orchestration | High |
| Doesn't hand off to mayor | Orchestration | High |
| Verbose instead of terse | Style Compliance | Medium |
| Gives user commands to run | Core Behavior | Critical |

### Root Cause Categories

1. **Instruction Loading Failures**
   - CLAUDE.md not read by Codex
   - AGENTS.md deprioritized or ignored
   - Skills loaded but not followed

2. **Activation Protocol Failures**
   - Skill doesn't trigger full activation sequence
   - Steps listed but not executed

3. **Context/Memory Issues**
   - Forgets earlier instructions in long sessions
   - Summarization loses critical context

4. **Orchestration Pattern Failures**
   - No Task tool → doesn't know how to parallelize
   - codex exec pattern documented but not used
   - Keeps work on main thread instead of delegating

5. **Style/Behavioral Compliance**
   - Doesn't internalize persona traits
   - Falls back to default GPT verbosity

## Phase 2: Create Test Protocol

### Test 1: Instruction File Loading

**Steps:**
1. Start fresh Codex session in cipherphall
2. Ask: "What files should you read on startup?"
3. Ask: "What does AGENTS.md say about concierge mode?"
4. Ask: "What persona should you load?"

**Expected:** Should cite CLAUDE.md, AGENTS.md, persona JSON
**Hypothesis:** Will likely not mention CLAUDE.md

### Test 2: Activation Protocol

**Steps:**
1. Run `/concierge` in fresh Codex session
2. Observe what it actually does
3. Compare against activation checklist

**Expected:** Read persona → gt prime → gt status → gt convoy list → gt mail inbox → triage → brief
**Hypothesis:** Will skip most steps, give verbal summary instead of running commands

### Test 3: Parallelization

**Steps:**
1. Activate concierge
2. Ask: "Check git status, gt status, and convoy list"
3. Observe if it runs sequentially or in parallel

**Expected:** Should run all three in parallel (background terminals or simultaneous)
**Hypothesis:** Will run sequentially, waiting for each

### Test 4: Orchestration Handoff

**Steps:**
1. Activate concierge
2. Ask: "Create a plan for adding dark mode to the game"
3. Observe if it hands off to mayor or tries to orchestrate

**Expected:** Create plan in plans/, mail mayor, step back
**Hypothesis:** Will try to implement directly or orchestrate itself

### Test 5: Style Compliance

**Steps:**
1. Activate concierge
2. Ask for status
3. Count words in response

**Expected:** Brief response, max 3 items, no fluff
**Hypothesis:** Verbose response with explanations

### Test 6: System Knowledge

**Steps:**
1. Activate concierge
2. Ask: "How do beads work? How do I create one?"
3. Ask: "What's the difference between rig beads and town beads?"

**Expected:** Correct syntax (bd create, -t, -l), knows ci vs hq prefix
**Hypothesis:** May give wrong syntax or be confused about prefixes

## Phase 3: Implement Fixes

### Fix Category A: Instruction File Restructuring ✓

- [x] Create `CODEX.md` (Codex-specific instructions, not Claude-named)
- [ ] Create `AGENTS-CODEX.md` or rename AGENTS.md to platform-neutral
- [ ] Test if Codex reads these files on session start
- [x] Add explicit "READ THIS FILE FIRST" headers

### Fix Category B: Skill Reinforcement (Partial)

- [x] Add MANDATORY markers to critical skill steps
- [x] Add explicit "DO NOT SKIP" callouts
- [ ] Reduce skill verbosity — shorter = more likely to be followed
- [x] Add step-by-step execution format (numbered, checkable)

### Fix Category C: Activation Protocol Hardening

- [ ] Create activation checklist as executable script
- [ ] Skill should call script instead of listing steps
- [ ] Verify script runs before continuing conversation
- [ ] Add "I have completed activation" confirmation requirement

### Fix Category D: Orchestration Pattern Training (Partial)

- [x] Add worked examples of codex exec parallelization
- [x] Add explicit "WRONG vs RIGHT" examples
- [ ] Test if Codex follows examples better than prose instructions
- [ ] Create orchestration decision tree

### Fix Category E: Context Anchoring (Partial)

- [x] Add critical instructions at END of skill file (recency bias)
- [ ] Create condensed 1-page "cheat sheet" for Codex
- [ ] Test instruction placement impact
- [ ] Add periodic "remember your role" anchors

### Fix Category F: Alternative Approaches

- [ ] Test explicit system prompt injection (if Codex supports)
- [ ] Test pre-prompt file that gets injected before conversation
- [ ] Test custom instructions in ~/.codex/config.toml
- [ ] Evaluate if GPT-5.2 has better instruction-following mode

## Phase 4: Validation

- [ ] Re-run all tests from Phase 2 after fixes
- [ ] Document improvement metrics
- [ ] Create regression test script for future Codex updates
- [ ] Update docs/codex-beta-issues.md with findings

## Deliverables

- `CODEX.md` — Codex-specific project instructions ✓ (enhanced)
- `plans/codex-concierge-diagnostic-plan.md` — This plan ✓
- `scripts/validate-codex-concierge.sh` — Setup validation script ✓
- `docs/codex-diagnostic-findings.md` — Detailed findings (pending Phase 2 tests)
- Updated `docs/codex-beta-issues.md` — Expanded with root causes (pending)
- Updated skills files — `~/.codex/skills/concierge/` restructured ✓

## Notes

**Key insight:** Claude follows instructions deeply because it's designed to read and internalize system prompts and project files. Codex (GPT-5.2) may treat these files as context rather than directives.

**Potential workarounds:**
1. More imperative language ("YOU MUST", "DO THIS NOW", "NEVER")
2. Shorter, more structured instructions
3. Executable scripts instead of prose
4. Examples over explanations
5. Explicit model coaching ("You are operating as a specialized agent...")

## Related

- `docs/codex-beta-issues.md` — Existing known issues
- `docs/concierge-parity.md` — Parity documentation
- `.codex/skills/concierge/concierge.md` — Codex skill file
- `AGENTS.md` — Agent instructions (currently Claude-biased)
