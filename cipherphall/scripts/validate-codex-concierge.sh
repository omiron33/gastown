#!/bin/bash
# Validate Codex Concierge Setup
# Run this to ensure Codex can operate as concierge with Claude parity

set -e

echo "=== Codex Concierge Validation ==="
echo ""

# 1. Check codex is installed
echo "1. Checking codex CLI..."
if command -v codex &> /dev/null; then
    echo "   ✓ codex found at $(which codex)"
else
    echo "   ✗ codex not found in PATH"
    exit 1
fi

# 2. Check config exists
echo "2. Checking codex config..."
if [ -f ~/.codex/config.toml ]; then
    echo "   ✓ config.toml exists"
else
    echo "   ✗ ~/.codex/config.toml not found"
    exit 1
fi

# 3. Check skills enabled
echo "3. Checking skills feature..."
if grep -q "skills = true" ~/.codex/config.toml; then
    echo "   ✓ skills enabled"
else
    echo "   ✗ skills not enabled in config"
    exit 1
fi

# 4. Check concierge skill exists
echo "4. Checking concierge skill..."
if [ -f ~/.codex/skills/concierge.md ]; then
    echo "   ✓ concierge.md exists"
else
    echo "   ✗ ~/.codex/skills/concierge.md not found"
    exit 1
fi

if [ -f ~/.codex/skills/concierge/concierge.md ]; then
    echo "   ✓ concierge/concierge.md exists (full skill)"
else
    echo "   ✗ ~/.codex/skills/concierge/concierge.md not found"
    exit 1
fi

# 4b. Check parity skills
echo "4b. Checking Claude parity skills..."
PARITY_SKILLS=("focus" "mvp-planner" "persona-evolution" "rig-dashboard" "rig-onboarding-audit" "rig-pause")
for skill in "${PARITY_SKILLS[@]}"; do
    if [ -f ~/.codex/skills/$skill/SKILL.md ]; then
        echo "   ✓ $skill skill exists"
    else
        echo "   ✗ $skill skill MISSING"
    fi
done

# 5. Check background_terminal enabled
echo "5. Checking multi-agent features..."
if grep -q "background_terminal = true" ~/.codex/config.toml; then
    echo "   ✓ background_terminal enabled"
else
    echo "   ✗ background_terminal not enabled"
fi

if grep -q "child_agents_md = true" ~/.codex/config.toml; then
    echo "   ✓ child_agents_md enabled"
else
    echo "   ⚠ child_agents_md not enabled (optional)"
fi

if grep -q "collab = true" ~/.codex/config.toml; then
    echo "   ✓ collab enabled"
else
    echo "   ⚠ collab not enabled (optional)"
fi

# 6. Check beads CLI
echo "6. Checking beads CLI..."
if command -v bd &> /dev/null; then
    echo "   ✓ bd found at $(which bd)"
    echo "   ✓ bd version: $(bd --version 2>/dev/null | head -1)"
else
    echo "   ✗ bd (beads) not found in PATH"
    exit 1
fi

# 7. Check gastown CLI
echo "7. Checking Gastown CLI..."
if command -v gt &> /dev/null; then
    echo "   ✓ gt found at $(which gt)"
else
    echo "   ✗ gt not found in PATH"
    exit 1
fi

# 8. Check beads access
echo "8. Checking beads access from cipherphall..."
cd ~/Code/gt/cipherphall
if bd list --limit=1 &> /dev/null; then
    echo "   ✓ beads accessible (ci prefix)"
else
    echo "   ✗ beads not accessible"
    exit 1
fi

# 9. Check gastown access
echo "9. Checking Gastown access..."
cd ~/Code/gt
if gt status &> /dev/null; then
    echo "   ✓ gt status works"
else
    echo "   ✗ gt status failed"
    exit 1
fi

# 10. Check persona file
echo "10. Checking persona file..."
if [ -f ~/Code/gt/cipherphall/assets/personas/personal-concierge.json ]; then
    echo "    ✓ personal-concierge.json exists"
else
    echo "    ✗ persona file not found"
    exit 1
fi

echo ""
echo "=== All Checks Passed ==="
echo ""
echo "Codex concierge is ready. To activate:"
echo "  cd ~/Code/gt/cipherphall"
echo "  codex"
echo "  > /concierge"
echo ""
echo "Or start with prompt:"
echo "  codex 'Activate concierge mode'"
