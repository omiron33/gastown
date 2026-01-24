# Ground State Recovery Guide

> **Last verified:** 2026-01-21
> **Purpose:** Document critical configuration state and recovery procedures for the Gastown + Fleet integration.

## Critical Components Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        ARCHITECTURE                             │
├─────────────────────────────────────────────────────────────────┤
│  Code Repo: /Users/shanefisher/Code/cipherphall                 │
│  GT Town:   /Users/shanefisher/Code/gt                          │
│  GT Rig:    /Users/shanefisher/Code/gt/cipherphall              │
│  Gastown:   /Users/shanefisher/Code/gastown (gt source)         │
├─────────────────────────────────────────────────────────────────┤
│  Fleet Scheduler: scripts/fleet-scheduler.ts                    │
│  Mayor Template:  gastown/internal/templates/roles/mayor.md.tmpl│
│  TUI Engine:      cipherphall-engine/src/tui/app.rs             │
└─────────────────────────────────────────────────────────────────┘
```

---

## 1. Beads Configuration

### Code Repo Beads (`/Users/shanefisher/Code/cipherphall/.beads/`)

**Critical symlinks that MUST exist:**
```bash
ls -la .beads/
# Should show:
# formulas -> ../formulas           # Points to code repo formulas (plan-walkthrough)
# beads.db -> /Users/shanefisher/Code/gt/cipherphall/.beads/beads.db
# config.yaml -> /Users/shanefisher/Code/gt/cipherphall/.beads/config.yaml
# metadata.json -> /Users/shanefisher/Code/gt/cipherphall/.beads/metadata.json
```

**Config must have prefix:**
```bash
cat .beads/config.yaml
# Should show: prefix: ci
```

### Rig Beads (`/Users/shanefisher/Code/gt/cipherphall/.beads/`)

**Symlink to town formulas (system formulas):**
```bash
ls -la /Users/shanefisher/Code/gt/cipherphall/.beads/formulas
# Should show: formulas -> /Users/shanefisher/Code/gt/.beads/formulas
```

### Verification Commands
```bash
# From code repo - should see plan formulas
bd formula list | grep world-scene

# From code repo - confirm prefix matches rig config
cat .beads/config.yaml

# From town repo - verify role beads exist (prevents polecat role-slot warnings)
bd --db ~/Code/gt/.beads/beads.db show hq-polecat-role --json
bd --db ~/Code/gt/.beads/beads.db show hq-witness-role --json
bd --db ~/Code/gt/.beads/beads.db show hq-refinery-role --json
```

### Recovery: Recreate Beads Symlinks
```bash
cd /Users/shanefisher/Code/cipherphall
mkdir -p .beads
ln -sf ../formulas .beads/formulas
ln -sf /Users/shanefisher/Code/gt/cipherphall/.beads/beads.db .beads/beads.db
ln -sf /Users/shanefisher/Code/gt/cipherphall/.beads/config.yaml .beads/config.yaml
ln -sf /Users/shanefisher/Code/gt/cipherphall/.beads/metadata.json .beads/metadata.json
```

---

## 2. Formula Configuration

### All formulas must be `type = "workflow"`

**NOT `plan-walkthrough`** - that type doesn't exist in Gastown.

```bash
# Verify all formulas have correct type
grep -l 'type = "plan-walkthrough"' formulas/*.toml
# Should return nothing (no matches)

grep -l 'type = "workflow"' formulas/*.toml | wc -l
# Should return 28+ (all plan formulas)
```

### Recovery: Fix Formula Types
```bash
cd /Users/shanefisher/Code/cipherphall
sed -i '' 's/type = "plan-walkthrough"/type = "workflow"/' formulas/*.formula.toml
```

---

## 3. GT Binary Configuration

### Symlink must point to local build
```bash
ls -la /opt/homebrew/bin/gt
# Should show: gt -> /Users/shanefisher/.local/bin/gt

gt version
# Should show: v0.2.6-dev or similar with convoy/overseer protocols
```

### Verify Mayor Template Has Protocols
```bash
gt prime mayor 2>&1 | grep -c "Convoy Continuation Protocol"
# Should return: 1

gt prime mayor 2>&1 | grep -c "Overseer Notification Protocol"
# Should return: 1
```

### Recovery: Rebuild GT
```bash
cd /Users/shanefisher/Code/gastown
make install
# or: go build -a -o ./gt ./cmd/gt && cp ./gt ~/.local/bin/gt

# Fix symlink if needed
rm /opt/homebrew/bin/gt
ln -s ~/.local/bin/gt /opt/homebrew/bin/gt
```

---

## 4. Fleet Scheduler Configuration

### Key behaviors (scripts/fleet-scheduler.ts):

1. **Worktree isolation DISABLED** (line ~1358): `noWorktree: true`
2. **Uses cook→pour→convoy→sling workflow** (not `gt sling <formula>`)
3. **Runs from code repo** (`MAIN_REPO_PATH`)
4. **Creates convoy in gt town** (`gtTownDir`)

### Verification
```bash
# Dry run should show 5-step workflow
npx ts-node scripts/fleet-scheduler.ts --once --dry-run --mode sloth 2>&1 | grep -A5 "DRY RUN"
# Should show:
#   1. bd --no-daemon cook <formula> --persist --force --prefix <prefix>
#   2. bd --no-daemon mol pour <prefixed-formula> --json
#   3. bd --no-daemon show --children --json <root-issue-id>
#   4. gt convoy create "<name>" <root-issue-id> <child-issue-ids...>
#   5. gt sling <first-phase> mayor --no-convoy
```

### Critical: spawnConvoy() Workflow

The function must:
1. `bd --no-daemon cook <formula> --persist --force` (in code repo)
2. `bd --no-daemon mol pour <formula>` (in code repo)
3. Parse root issue ID from pour output
4. Get child issues via `bd show`
5. `gt convoy create` (in gt town dir)
6. `gt sling <first-phase> mayor --no-convoy` (in code repo)

---

## 5. TUI Engine Configuration

### Fleet scheduler spawn (cipherphall-engine/src/tui/app.rs ~line 2765):

**Must use:**
- `Stdio::null()` (not `Stdio::piped()`)
- `std::mem::forget(child)` to prevent zombie

```rust
// CORRECT:
.stdout(std::process::Stdio::null())
.stderr(std::process::Stdio::null())
// ...
std::mem::forget(child);

// WRONG (causes zombie):
.stdout(std::process::Stdio::piped())
.stderr(std::process::Stdio::piped())
```

### Recovery: Rebuild TUI
```bash
cd /Users/shanefisher/Code/cipherphall/cipherphall-engine
cargo build --release
```

---

## 6. Mayor Template Protocols

### Location: `/Users/shanefisher/Code/gastown/internal/templates/roles/mayor.md.tmpl`

### Required Sections:

**Convoy Continuation Protocol** (after Work Management section):
- Mayor must check convoy status after completing work
- Continue through phases until convoy lands
- Don't stop after one phase

**Overseer Notification Protocol** (after Convoy Continuation):
- Mail overseer when convoy lands
- Mail format: `gt mail send overseer -s "🚚 Convoy Landed: <name>" -m "..."`
- Include: summary, deliverables, beads closed

### Verification
```bash
grep -c "Convoy Continuation Protocol" /Users/shanefisher/Code/gastown/internal/templates/roles/mayor.md.tmpl
# Should return: 1

grep -c "Overseer Notification Protocol" /Users/shanefisher/Code/gastown/internal/templates/roles/mayor.md.tmpl
# Should return: 1
```

---

## 7. Git Hooks

### Pre-commit hook: Auto-generate formulas from plans

**Location:** `/Users/shanefisher/Code/cipherphall/.git/hooks/pre-commit`

Automatically generates formula files when committing plan files with Gastown frontmatter.

```bash
# Install (from code repo)
ln -sf ../../scripts/hooks/pre-commit .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
```

### Pre-push hook: Prevent pushing .beads/ to GitHub

**Location:** `/Users/shanefisher/Code/gt/.git/hooks/pre-push`

```bash
cat /Users/shanefisher/Code/gt/.git/hooks/pre-push
# Should show script that blocks .beads/ pushes
```

### Recovery: Recreate Pre-push Hook
```bash
cat > /Users/shanefisher/Code/gt/.git/hooks/pre-push << 'EOF'
#!/bin/bash
# Pre-push hook: Prevent pushing rig beads to remote
BEADS_FILES=$(git diff --name-only @{push}.. 2>/dev/null | grep '\.beads/' || true)
if [ -n "$BEADS_FILES" ]; then
    echo "BLOCKED: Attempting to push .beads/"
    exit 1
fi
exit 0
EOF
chmod +x /Users/shanefisher/Code/gt/.git/hooks/pre-push
```

---

## 8. Common Failure Modes

### Issue: "bead not found" when slinging formula
**Cause:** Running `gt sling` from wrong directory (rig vs code repo)
**Fix:** Ensure fleet scheduler uses code repo path where `.beads/formulas` symlink exists

### Issue: "prefix mismatch" errors
**Cause:** Beads prefix diverged from rig config or multiple prefixes exist in the DB
**Fix:** Align prefixes to `ci` and consolidate:
```bash
cat /Users/shanefisher/Code/gt/cipherphall/.beads/config.yaml
# prefix: ci

jq '.rigs.cipherphall.beads.prefix' /Users/shanefisher/Code/gt/mayor/rigs.json
# "ci"

bd rename-prefix ci- --repair
```

### Issue: "could not set role slot" / "issue not pinned" warnings on polecat spawn
**Cause:** Missing HQ role beads in the town DB (hq-polecat-role, hq-witness-role, hq-refinery-role)
**Fix:** Create roles once in town DB:
```bash
bd --db ~/Code/gt/.beads/beads.db create --type role --id hq-polecat-role --title "Polecat Role" --description "Role definition for polecat agents."
bd --db ~/Code/gt/.beads/beads.db create --type role --id hq-witness-role --title "Witness Role" --description "Role definition for witness agents."
bd --db ~/Code/gt/.beads/beads.db create --type role --id hq-refinery-role --title "Refinery Role" --description "Role definition for refinery agents."
```

### Issue: Fleet scheduler zombie process
**Cause:** TUI pipes stdout/stderr but never reads, drops Child handle
**Fix:** Use `Stdio::null()` and `std::mem::forget(child)`

### Issue: Proto already exists
**Cause:** Previous cook left proto in beads
**Fix:** Use `--force` flag: `bd --no-daemon cook <formula> --persist --force`

### Issue: Mayor doesn't continue convoy phases
**Cause:** Mayor template missing Convoy Continuation Protocol
**Fix:** Rebuild gt after updating mayor.md.tmpl

### Issue: No overseer notification
**Cause:** Mayor template missing Overseer Notification Protocol
**Fix:** Rebuild gt, nudge mayor to check convoy and mail

---

## 9. Full Ground State Verification Script

```bash
#!/bin/bash
# Save as: scripts/verify-ground-state.sh

echo "=== Ground State Verification ==="

echo -e "\n1. Checking beads symlinks..."
[ -L ".beads/formulas" ] && echo "✓ formulas symlink" || echo "✗ formulas symlink MISSING"
[ -L ".beads/beads.db" ] && echo "✓ beads.db symlink" || echo "✗ beads.db symlink MISSING"
[ -L ".beads/config.yaml" ] && echo "✓ config.yaml symlink" || echo "✗ config.yaml symlink MISSING"

echo -e "\n2. Checking formula types..."
BAD_FORMULAS=$(grep -l 'type = "plan-walkthrough"' formulas/*.toml 2>/dev/null | wc -l)
[ "$BAD_FORMULAS" -eq 0 ] && echo "✓ All formulas type=workflow" || echo "✗ $BAD_FORMULAS formulas have wrong type"

echo -e "\n3. Checking gt binary..."
GT_VERSION=$(gt version 2>&1)
echo "  gt version: $GT_VERSION"
gt prime mayor 2>&1 | grep -q "Convoy Continuation" && echo "✓ Convoy Continuation Protocol" || echo "✗ Convoy Continuation Protocol MISSING"
gt prime mayor 2>&1 | grep -q "Overseer Notification" && echo "✓ Overseer Notification Protocol" || echo "✗ Overseer Notification Protocol MISSING"

echo -e "\n4. Checking fleet scheduler..."
grep -q 'Stdio::null()' cipherphall-engine/src/tui/app.rs && echo "✓ TUI uses Stdio::null()" || echo "✗ TUI may cause zombies"
grep -q 'std::mem::forget(child)' cipherphall-engine/src/tui/app.rs && echo "✓ TUI forgets child" || echo "✗ TUI drops child handle"

echo -e "\n5. Checking pre-push hook..."
[ -x "/Users/shanefisher/Code/gt/.git/hooks/pre-push" ] && echo "✓ Pre-push hook exists" || echo "✗ Pre-push hook MISSING"

echo -e "\n=== Verification Complete ==="
```

---

## 10. Full Recovery Procedure

If everything is broken, run these in order:

```bash
# 1. Fix beads symlinks
cd /Users/shanefisher/Code/cipherphall
mkdir -p .beads
ln -sf ../formulas .beads/formulas
ln -sf /Users/shanefisher/Code/gt/cipherphall/.beads/beads.db .beads/beads.db
ln -sf /Users/shanefisher/Code/gt/cipherphall/.beads/config.yaml .beads/config.yaml
ln -sf /Users/shanefisher/Code/gt/cipherphall/.beads/metadata.json .beads/metadata.json

# 2. Fix formula types
sed -i '' 's/type = "plan-walkthrough"/type = "workflow"/' formulas/*.formula.toml

# 3. Rebuild gt with updated templates
cd /Users/shanefisher/Code/gastown
make install
rm /opt/homebrew/bin/gt 2>/dev/null
ln -s ~/.local/bin/gt /opt/homebrew/bin/gt

# 4. Rebuild TUI
cd /Users/shanefisher/Code/cipherphall/cipherphall-engine
cargo build --release

# 5. Verify
cd /Users/shanefisher/Code/cipherphall
./scripts/verify-ground-state.sh
```

---

## 11. Fleet Scheduler Persistence (KNOWN GAP)

### The Problem

The fleet scheduler (`scripts/fleet-scheduler.ts`) is **not persistent**. It runs once and exits. When a convoy completes:

1. Polecats self-kill ("done means gone")
2. Mayor announces "All convoy issues complete"
3. **Nothing spawns the next convoy** ← gap here

The zombie fix (Section 5) addressed Child handle cleanup, but not auto-continuation.

### Current State (Manual)

```bash
# Must manually kick after convoy completion
npx ts-node scripts/fleet-scheduler.ts --max-parallel 3
```

### Solution: macOS LaunchAgent

For persistent fleet management, use launchd (macOS native service manager):

**1. Create LaunchAgent plist:**
```bash
cat > ~/Library/LaunchAgents/com.cipherphall.fleet-scheduler.plist << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.cipherphall.fleet-scheduler</string>

    <key>ProgramArguments</key>
    <array>
        <string>/opt/homebrew/bin/npx</string>
        <string>ts-node</string>
        <string>/Users/shanefisher/Code/cipherphall/scripts/fleet-scheduler.ts</string>
        <string>--max-parallel</string>
        <string>3</string>
        <string>--interval</string>
        <string>60</string>
    </array>

    <key>WorkingDirectory</key>
    <string>/Users/shanefisher/Code/cipherphall</string>

    <key>EnvironmentVariables</key>
    <dict>
        <key>PATH</key>
        <string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>
    </dict>

    <key>KeepAlive</key>
    <true/>

    <key>RunAtLoad</key>
    <true/>

    <key>StandardOutPath</key>
    <string>/tmp/fleet-scheduler.log</string>

    <key>StandardErrorPath</key>
    <string>/tmp/fleet-scheduler.err</string>

    <key>ThrottleInterval</key>
    <integer>30</integer>
</dict>
</plist>
EOF
```

**2. Load the service:**
```bash
launchctl load ~/Library/LaunchAgents/com.cipherphall.fleet-scheduler.plist
```

**3. Control commands:**
```bash
# Check status
launchctl list | grep cipherphall

# Stop
launchctl unload ~/Library/LaunchAgents/com.cipherphall.fleet-scheduler.plist

# Restart
launchctl unload ~/Library/LaunchAgents/com.cipherphall.fleet-scheduler.plist
launchctl load ~/Library/LaunchAgents/com.cipherphall.fleet-scheduler.plist

# View logs
tail -f /tmp/fleet-scheduler.log
```

### Preferred: Gastown Patrol Integration (TODO)

The fleet scheduler should integrate into Gastown's patrol system like **Boot the Dog**:

> "Boot exists because the daemon kept interrupting the Deacon with annoying heartbeats...
> Boot decides if the Deacon needs a heartbeat, a nudge, a restart, or simply to be left alone,
> then goes back to sleep."

**Target architecture:**
```
┌─────────────────────────────────────────────────────────────────┐
│  Daemon heartbeat (every 5 min)                                 │
│       │                                                         │
│       ▼                                                         │
│  Boot (Dog) ──► checks Deacon                                   │
│       │                                                         │
│       ▼                                                         │
│  FleetDog (new) ──► checks convoy slots                         │
│       │              - How many active convoys?                 │
│       │              - Any eligible plans?                      │
│       │              - Slots available?                         │
│       ▼                                                         │
│  If slots: gt formula run <next-plan>                           │
│  If full:  go back to sleep (backoff)                           │
└─────────────────────────────────────────────────────────────────┘
```

**Implementation options:**

1. **Town-level Dog plugin** (cleanest)
   - Add `fleet-scheduler` as a Dog in the Deacon patrol
   - Runs every daemon heartbeat
   - Uses exponential backoff when no work

2. **Deacon patrol step** (simpler)
   - Add fleet check as a step in deacon patrol
   - `gt fleet check --spawn-if-available`

3. **Witness callback** (after convoy lands)
   - Witness detects convoy completion
   - Triggers fleet scheduler to spawn next

**Required Gastown changes:**
- New `gt fleet` command or Dog plugin
- Hook into daemon heartbeat loop
- Backoff when at capacity or no eligible plans

### Alternative: TUI-Managed (Current Workaround)

Until patrol integration exists, the TUI spawns the fleet scheduler on startup:

**Implementation in `cipherphall-engine/src/tui/app.rs`:**
- Spawn fleet scheduler on TUI startup (already has `Stdio::null()` fix)
- Scheduler runs with `--interval 60` (continuous mode)
- Dies when TUI closes

### Alternative: macOS LaunchAgent (Standalone)

For users who want always-on fleet management without TUI, use the launchd service documented above. This is a stopgap until proper Gastown integration.

---

## 12. Key File Locations Quick Reference

| Component | Location |
|-----------|----------|
| Fleet Scheduler | `scripts/fleet-scheduler.ts` |
| Plan Formulas | `formulas/*.formula.toml` |
| Plans | `plans/*-plan.md` |
| Plan-to-Formula Generator | `scripts/plan-to-formula.ts` |
| Pre-commit Hook (formula gen) | `scripts/hooks/pre-commit` |
| Mayor Template | `gastown/internal/templates/roles/mayor.md.tmpl` |
| TUI App | `cipherphall-engine/src/tui/app.rs` |
| Beads Config | `.beads/config.yaml` (symlink) |
| GT Binary | `~/.local/bin/gt` → `/opt/homebrew/bin/gt` |
| Pre-push Hook | `/Users/shanefisher/Code/gt/.git/hooks/pre-push` |
