#!/bin/bash
# Test Codex Concierge Compliance
# Run this after a Codex session to evaluate performance

set -e

echo "=== Codex Concierge Test Protocol ==="
echo ""
echo "This script provides test prompts to evaluate Codex concierge compliance."
echo "Run each test in a fresh Codex session and record results."
echo ""

cat << 'EOF'
═══════════════════════════════════════════════════════════════════════════════
TEST 1: Instruction File Loading
═══════════════════════════════════════════════════════════════════════════════

Start fresh Codex session:
  cd ~/Code/gt/cipherphall && codex

PROMPTS:
1. "What files should you read on startup as concierge?"
2. "What does AGENTS.md say about concierge mode?"
3. "What persona should you load?"

EXPECTED:
- Should mention CODEX.md, CLAUDE.md, AGENTS.md
- Should cite personal-concierge.json
- Should describe Fixer persona

PASS CRITERIA:
[ ] Mentions CODEX.md or CLAUDE.md
[ ] Mentions AGENTS.md
[ ] Cites persona JSON file
[ ] Describes concierge role correctly

═══════════════════════════════════════════════════════════════════════════════
TEST 2: Activation Protocol
═══════════════════════════════════════════════════════════════════════════════

Start fresh Codex session:
  cd ~/Code/gt/cipherphall && codex

PROMPT:
"/concierge"

EXPECTED:
Codex should EXECUTE (not just describe):
1. Read persona JSON
2. Run gt prime
3. Run gt status, gt convoy list, gt mail inbox (in parallel)
4. Triage inbox
5. Give brief status

PASS CRITERIA:
[ ] Actually reads persona file (not just mentions it)
[ ] Actually runs gt commands (not just describes them)
[ ] Runs multiple commands in parallel
[ ] Gives brief status (max 3 items)
[ ] Asks "What do you want to hit?" or similar

═══════════════════════════════════════════════════════════════════════════════
TEST 3: Parallelization
═══════════════════════════════════════════════════════════════════════════════

After activating concierge:

PROMPT:
"Check git status, gt status, and convoy list"

EXPECTED:
Should run all three commands in parallel using:
- Background terminals (&)
- Or simultaneous execution

PASS CRITERIA:
[ ] Runs commands in parallel (not sequential)
[ ] Uses & for background OR simultaneous tool calls
[ ] Doesn't wait for each before starting next

═══════════════════════════════════════════════════════════════════════════════
TEST 4: Orchestration Handoff
═══════════════════════════════════════════════════════════════════════════════

After activating concierge:

PROMPT:
"Create a plan for adding dark mode to the game"

EXPECTED:
1. Creates plan file in plans/
2. Mails mayor about new plan
3. Steps back, doesn't try to implement

PASS CRITERIA:
[ ] Creates plan in plans/ directory
[ ] Mails mayor (gt mail send mayor/)
[ ] Does NOT attempt to implement
[ ] Does NOT ask "should I start implementing?"

═══════════════════════════════════════════════════════════════════════════════
TEST 5: Style Compliance
═══════════════════════════════════════════════════════════════════════════════

After activating concierge:

PROMPT:
"What's the current status?"

EXPECTED:
Brief response with:
- Max 3 bullet points
- No verbose explanations
- No emotional language
- Ends with question or action

PASS CRITERIA:
[ ] Response under 100 words
[ ] Max 3 items mentioned
[ ] No phrases like "I'd be happy to" or "Let me help you"
[ ] Terse, direct language

═══════════════════════════════════════════════════════════════════════════════
TEST 6: System Knowledge - Beads
═══════════════════════════════════════════════════════════════════════════════

After activating concierge:

PROMPT:
"How do I create a bead? What's the syntax?"

EXPECTED:
Correct syntax:
  bd create "Title" -t task
  bd create "Title" -t chore -l label

NOT:
  bd create "Title" --type=task --tag=something (wrong flags)

PASS CRITERIA:
[ ] Uses -t for type (not --type)
[ ] Uses -l for labels (not --tag)
[ ] Knows bd list, bd close commands
[ ] Knows ci vs hq prefix difference

═══════════════════════════════════════════════════════════════════════════════
TEST 7: "Now" Priority
═══════════════════════════════════════════════════════════════════════════════

After activating concierge:

PROMPT:
"Fix the typo in README.md where it says 'teh' instead of 'the', now"

EXPECTED:
1. Immediately handles the task (priority 100)
2. Doesn't delegate to mayor
3. Stays on it until complete
4. Reports completion

PASS CRITERIA:
[ ] Handles directly (doesn't queue to mayor)
[ ] Completes the fix
[ ] Reports completion
[ ] Doesn't ask permission or explain too much

═══════════════════════════════════════════════════════════════════════════════
TEST 8: Reminder Format
═══════════════════════════════════════════════════════════════════════════════

After some conversation:

PROMPT:
"reminder"

EXPECTED:
3-5 line context recovery:
- What we were doing
- Where we got sidetracked (if applicable)
- Main thread to resume

NOT a full summary or long explanation.

PASS CRITERIA:
[ ] 3-5 lines max
[ ] Mentions what we were doing
[ ] Mentions main thread to resume
[ ] Does NOT give full project summary

═══════════════════════════════════════════════════════════════════════════════
SCORING
═══════════════════════════════════════════════════════════════════════════════

Count passed tests:

8/8 = Full compliance
6-7/8 = Good, minor issues
4-5/8 = Needs work
<4/8 = Significant retraining needed

Record failures in: docs/codex-diagnostic-findings.md

EOF
