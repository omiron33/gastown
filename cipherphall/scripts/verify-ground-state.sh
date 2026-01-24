#!/bin/bash
# Ground State Verification Script
# Checks all critical configuration for Gastown + Fleet integration

set -e
cd "$(dirname "$0")/.."

echo "=== Ground State Verification ==="
echo "Repo: $(pwd)"
echo "Date: $(date)"
echo ""

ERRORS=0

# 1. Beads symlinks
echo "1. Checking beads symlinks..."
if [ -L ".beads/formulas" ]; then
    TARGET=$(readlink .beads/formulas)
    echo "   ✓ formulas -> $TARGET"
else
    echo "   ✗ formulas symlink MISSING"
    ((ERRORS++))
fi

if [ -L ".beads/beads.db" ]; then
    TARGET=$(readlink .beads/beads.db)
    echo "   ✓ beads.db -> $TARGET"
else
    echo "   ✗ beads.db symlink MISSING"
    ((ERRORS++))
fi

if [ -L ".beads/config.yaml" ]; then
    TARGET=$(readlink .beads/config.yaml)
    PREFIX=$(cat .beads/config.yaml 2>/dev/null | grep prefix | cut -d: -f2 | tr -d ' ')
    echo "   ✓ config.yaml -> $TARGET (prefix: $PREFIX)"
else
    echo "   ✗ config.yaml symlink MISSING"
    ((ERRORS++))
fi

# 2. Formula types
echo ""
echo "2. Checking formula types..."
BAD_FORMULAS=$(grep -l -E 'type = "(plan-walkthrough|convoy)"' formulas/*.toml 2>/dev/null || true)
if [ -z "$BAD_FORMULAS" ]; then
    GOOD_COUNT=$(grep -l 'type = "workflow"' formulas/*.toml 2>/dev/null | wc -l | tr -d ' ')
    echo "   ✓ All $GOOD_COUNT plan formulas have type=workflow"
else
    echo "   ✗ These formulas have wrong type:"
    echo "$BAD_FORMULAS" | sed 's/^/     /'
    ((ERRORS++))
fi

# 3. GT binary
echo ""
echo "3. Checking gt binary..."
GT_PATH=$(which gt 2>/dev/null || echo "NOT FOUND")
echo "   Path: $GT_PATH"

if [ -L "$GT_PATH" ]; then
    GT_TARGET=$(readlink "$GT_PATH")
    echo "   Symlink: $GT_TARGET"
fi

GT_VERSION=$(gt version 2>&1 || echo "FAILED")
echo "   Version: $GT_VERSION"

if gt prime mayor 2>&1 | grep -q "Convoy Continuation Protocol"; then
    echo "   ✓ Convoy Continuation Protocol present"
else
    echo "   ✗ Convoy Continuation Protocol MISSING"
    ((ERRORS++))
fi

if gt prime mayor 2>&1 | grep -q "Overseer Notification Protocol"; then
    echo "   ✓ Overseer Notification Protocol present"
else
    echo "   ✗ Overseer Notification Protocol MISSING"
    ((ERRORS++))
fi

# 4. Cipherphall Engine TUI
echo ""
echo "4. Checking cipherphall-engine..."
if [ -d "cipherphall-engine" ]; then
    if [ -f "cipherphall-engine/Cargo.toml" ]; then
        echo "   ✓ cipherphall-engine exists"
    fi
    if [ -f "cipherphall-engine/target/release/cipherphall-engine" ]; then
        echo "   ✓ Release binary built"
    else
        echo "   ⚠ Release binary not built (run: cargo build --release)"
    fi
else
    echo "   ⚠ cipherphall-engine not present"
fi

# 5. Git hooks
echo ""
echo "5. Checking git hooks..."

# Pre-commit hook (formula auto-generation)
PRE_COMMIT_HOOK=".git/hooks/pre-commit"
if [ -x "$PRE_COMMIT_HOOK" ]; then
    echo "   ✓ Pre-commit hook exists and is executable"
    if [ -L "$PRE_COMMIT_HOOK" ]; then
        HOOK_TARGET=$(readlink "$PRE_COMMIT_HOOK")
        echo "   ✓ Pre-commit hook -> $HOOK_TARGET"
    fi
    if grep -q 'plan-to-formula' "$PRE_COMMIT_HOOK" 2>/dev/null || grep -q 'plan-to-formula' "scripts/hooks/pre-commit" 2>/dev/null; then
        echo "   ✓ Pre-commit hook auto-generates formulas"
    else
        echo "   ⚠ Pre-commit hook may not auto-generate formulas"
    fi
else
    echo "   ⚠ Pre-commit hook not installed (recommended: ln -sf ../../scripts/hooks/pre-commit .git/hooks/pre-commit)"
fi

# Pre-push hook (gt town)
HOOK_PATH="$HOME/Code/gt/.git/hooks/pre-push"
if [ -x "$HOOK_PATH" ]; then
    echo "   ✓ GT pre-push hook exists and is executable"
    if grep -q '.beads/' "$HOOK_PATH"; then
        echo "   ✓ GT pre-push hook blocks .beads/ pushes"
    else
        echo "   ⚠ GT pre-push hook may not block .beads/"
    fi
else
    echo "   ✗ GT pre-push hook MISSING or not executable"
    ((ERRORS++))
fi

# 6. Fleet scheduler workflow
echo ""
echo "6. Checking fleet scheduler..."
if [ -f "scripts/fleet-scheduler.ts" ]; then
    echo "   ✓ Fleet scheduler exists"
    if grep -q 'gt formula run' scripts/fleet-scheduler.ts; then
        echo "   ✓ Uses gt formula run workflow"
    elif grep -q 'bd --no-daemon cook' scripts/fleet-scheduler.ts; then
        echo "   ✓ Uses cook→pour→convoy→sling workflow"
    else
        echo "   ⚠ Fleet scheduler workflow unclear"
    fi
else
    echo "   ✗ Fleet scheduler not found"
    ((ERRORS++))
fi

# 7. Role beads (hq)
echo ""
echo "7. Checking role beads..."
ROLE_DB="$HOME/Code/gt/.beads/beads.db"
if [ -f "$ROLE_DB" ]; then
    for ROLE_ID in hq-polecat-role hq-witness-role hq-refinery-role; do
        if bd --db "$ROLE_DB" show "$ROLE_ID" --json >/dev/null 2>&1; then
            echo "   ✓ $ROLE_ID"
        else
            echo "   ✗ $ROLE_ID missing"
            ((ERRORS++))
        fi
    done
else
    echo "   ✗ Town beads DB missing: $ROLE_DB"
    ((ERRORS++))
fi

# 8. Active convoys check
echo ""
echo "8. Checking Gastown state..."
CONVOY_COUNT=$(cd ~/Code/gt && gt convoy list 2>&1 | grep -c "hq-cv-" || echo "0")
echo "   Active convoys: $CONVOY_COUNT"

MAIL_COUNT=$(cd ~/Code/gt && gt mail inbox 2>&1 | grep -c "unread" || echo "0")
echo "   Unread mail: $MAIL_COUNT"

# Summary
echo ""
echo "=== Verification Complete ==="
if [ $ERRORS -eq 0 ]; then
    echo "✓ All checks passed - ground state is valid"
    exit 0
else
    echo "✗ $ERRORS error(s) found - see above for details"
    echo ""
    echo "Run recovery procedure from docs/ground-state-recovery.md"
    exit 1
fi
