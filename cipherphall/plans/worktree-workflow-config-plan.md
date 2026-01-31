---
title: Worktree Workflow Configuration
formula: worktree-workflow-config
type: plan
version: 1
status: active
convoy:
  name: "Worktree Workflow Config"
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
---

# Worktree Workflow Configuration

> Status: Active
> Priority: P1 - System Infrastructure

## Overview

Configure how polecats and agents handle git branching. Two modes:

1. **Worktree Mode (Default)** - Isolated worktrees per polecat, clean merges
2. **Main Branch Maniac Mode** - Direct main branch work, faster but risky

## Current State

Polecats already use worktrees by default:
- Each polecat gets isolated worktree at `~/gt/gastown/polecats/<name>/`
- Work pushed to branch, merged via Refinery
- Cleanup happens via `gt polecat nuke`

**Gap:** No explicit mode configuration, no maniac mode option.

---

## Phase 1: Mode Configuration {#phase-1}

**Goal:** Add explicit workflow mode to rig and town config
**Autonomy:** autonomous

### Config Schema

Add to `rig.toml` or `.beads/config.yaml`:

```toml
[workflow]
mode = "worktree"  # "worktree" | "maniac"

[workflow.worktree]
auto_cleanup = true      # Nuke worktree when polecat done
branch_prefix = "polecat/"  # Branch naming: polecat/<name>/<task>

[workflow.maniac]
# WARNING: All agents work directly on main
# Merge conflicts are YOUR problem
confirm_required = true  # Must confirm before enabling
```

### Implementation

- [ ] Add workflow config schema to gt CLI
- [ ] Default to `mode = "worktree"` everywhere
- [ ] Validate config on rig load
- [ ] Surface mode in `gt status`

---

## Phase 2: Maniac Mode Warning System {#phase-2}

**Goal:** Adequate warning when enabling dangerous mode
**Autonomy:** autonomous

### Warning Flow

When `mode = "maniac"` is detected:

1. **On rig load:**
   ```
   ⚠️  WARNING: Main Branch Maniac Mode Active
   All agents work directly on main. Merge conflicts likely.
   To disable: Set workflow.mode = "worktree" in rig.toml
   ```

2. **On convoy start:**
   ```
   ⚠️  MANIAC MODE: This convoy will modify main directly.
   Multiple polecats may cause conflicts.
   Proceed? [y/N]
   ```

3. **In gt status:**
   ```
   Workflow: MANIAC 🔥 (direct main)
   ```

### Implementation

- [ ] Add warning banner to rig load
- [ ] Add confirmation prompt on convoy start in maniac mode
- [ ] Add maniac indicator to gt status output
- [ ] Log mode to beads for audit trail

---

## Phase 3: Worktree Cleanup Automation {#phase-3}

**Goal:** Ensure clean worktree cleanup after polecats complete
**Autonomy:** autonomous

### Cleanup Flow

When polecat completes (`gt done`):

1. Push branch to remote
2. Add to Refinery merge queue
3. If `auto_cleanup = true`:
   - Wait for merge confirmation
   - Delete local worktree
   - Delete remote branch (if merged)
4. If `auto_cleanup = false`:
   - Keep worktree for inspection
   - Flag for manual cleanup

### Implementation

- [ ] Add post-done cleanup hook
- [ ] Track worktree state in polecat metadata
- [ ] Add `gt worktree list` command for inspection
- [ ] Add `gt worktree cleanup` for manual batch cleanup
- [ ] Surface orphaned worktrees in `gt status`

---

## Mode Comparison

| Aspect | Worktree (Default) | Maniac |
|--------|-------------------|--------|
| Branch strategy | Isolated branches | Direct main |
| Merge conflicts | Refinery handles | Manual resolution |
| Parallel polecats | Safe | Dangerous |
| Cleanup | Automatic | N/A |
| Speed | Slightly slower (merge queue) | Faster |
| Risk | Low | High |

---

## Migration

For existing rigs:

1. No change needed - already using worktrees
2. Mode will default to "worktree" on first config load
3. Maniac mode only available via explicit opt-in

---

## Backlog Items

- [ ] Hybrid mode (worktrees but skip Refinery queue)
- [ ] Per-polecat mode override
- [ ] Worktree reuse for repeat tasks
- [ ] Branch protection rules integration
