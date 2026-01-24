# System Reset Checkpoint - 2026-01-24T02:46:50-06:00

## Purpose
This document captures the complete system state before the Gastown/Cipherphall architecture restructuring. Use this to understand the "before" state or to diagnose issues.

---

## Executive Summary

**Problem:** Gastown (gt) and Cipherphall have become entangled with:
- 3+ copies of the cipherphall repo consuming ~65GB
- Symlinked .beads causing context confusion
- GT workspace with no upstream remote (untethered)
- Agents receiving mail to wrong inboxes
- Recurring beads/prefix/database issues

**Solution:** Consolidate to single-source-of-truth architecture where:
- GT (gastown) is properly forked and tracked
- Cipherphall lives ONLY at `~/Code/gt/cipherphall/`
- No symlinks for beads - proper hierarchy
- Clear separation: GT = town infrastructure, Cipherphall Engine = TUI layer

---

## Directory Structure (Before)

```
~/Code/
├── cipherphall/                    # 30GB - STANDALONE REPO (PROBLEM)
│   ├── .beads/                     # Symlinked to gt/cipherphall/.beads
│   │   ├── beads.db → gt/cipherphall/.beads/beads.db
│   │   └── config.yaml → gt/cipherphall/.beads/config.yaml
│   ├── cipherphall-engine/         # TUI code (Rust)
│   ├── src/                        # Game code
│   ├── src-tauri/                  # Tauri backend
│   └── ...
│
└── gt/                             # 35GB - GASTOWN TOWN
    ├── .beads/                     # Town-level beads (40MB db)
    │   └── beads.db                # Main town database
    ├── mayor/                      # Mayor session dir
    ├── deacon/                     # Deacon session dir
    └── cipherphall/                # 22GB - RIG CONTAINER (NOT THE REPO)
        ├── .beads/                 # Rig-level beads (2.3MB db)
        ├── .repo.git/              # Bare repo
        ├── mayor/rig/              # Mayor's clone of cipherphall
        ├── refinery/rig/           # Refinery's clone of cipherphall
        ├── polecats/               # Polecat working dirs
        └── witness/                # Witness dir
```

---

## Git Remotes (Before)

| Repo | Remote | URL |
|------|--------|-----|
| ~/Code/gt | **NONE** | Untethered - no upstream tracking! |
| ~/Code/cipherphall | origin | https://github.com/omiron33/cipherphall.git |
| ~/Code/gt/cipherphall/mayor/rig | (worktree) | Linked to .repo.git |
| ~/Code/gt/cipherphall/refinery/rig | (worktree) | Linked to .repo.git |

**Critical Issue:** GT has no remote. Changes are not tracked against upstream steveyegge/gastown.

---

## Beads Configuration (Before)

### Town Level: ~/Code/gt/.beads/
- **Database:** beads.db (40MB)
- **Prefix:** hq-
- **Config:** Full config.yaml

### Rig Level: ~/Code/gt/cipherphall/.beads/
- **Database:** beads.db (2.3MB) - SEPARATE from town
- **Prefix:** ci-
- **Formulas:** Symlinked to town formulas

### Standalone (PROBLEM): ~/Code/cipherphall/.beads/
- **Database:** Symlink → gt/cipherphall/.beads/beads.db
- **Config:** Symlink → gt/cipherphall/.beads/config.yaml
- **Issue:** gt commands from here see "cipherphall" as a standalone town, not as rig within gt town

---

## Running Processes (Before)

| Process | PID | Description |
|---------|-----|-------------|
| cipherphall TUI | 8541 | Running from ~/Code/cipherphall/target/release |
| gt daemon | 54235 | Gastown daemon |
| bd daemon (gt) | 33205 | Beads daemon for gt town |
| bd daemon (cipherphall) | 10796 | Beads daemon for rig |
| deacon | 7112 | Deacon session in tmux |

---

## Disk Usage (Before)

| Location | Size | Notes |
|----------|------|-------|
| ~/Code/cipherphall | 30GB | Standalone repo with node_modules, target, dist |
| ~/Code/gt | 35GB | Town + rig container |
| ~/Code/gt/cipherphall | 22GB | Rig with mayor/rig + refinery/rig clones |
| **TOTAL** | ~65GB | ~45GB is duplicate data |

---

## gtrun Alias (Before)

```bash
gtrun='cd /Users/shanefisher/Code/gt && \
  cargo build --release --manifest-path /Users/shanefisher/Code/cipherphall/cipherphall-engine/Cargo.toml && \
  GT_TOWN_ROOT=/Users/shanefisher/Code/gt \
  GT_ROOT=/Users/shanefisher/Code/gt \
  CIPHERPHALL_GASTOWN_TOWN_ROOT=/Users/shanefisher/Code/gt \
  CIPHERPHALL_DEBUG=1 \
  /Users/shanefisher/Code/cipherphall/target/release/cipherphall --grid-dir /Users/shanefisher/Code/gt/.grid'
```

**Note:** Builds from ~/Code/cipherphall but runs in context of ~/Code/gt

---

## Uncommitted Changes (Before)

### Cipherphall (~/Code/cipherphall)
```
M assets/standees/junkyard-prophet/mesh_index.json
M docs/standee-generation.md
M plans/hex-world-rebuild-plan.md
M scripts/blender_large_asset_pipeline.py
M scripts/blender_standee_full.py
M scripts/gen-standees.ts
M src/app/world/HubBoardHUD.css
M src/app/world/HubBoardHUD.tsx
M src/app/world/IsometricCamera.tsx
M src/app/world/StandeeEntity.tsx
M src/app/world/WorldScene.tsx
M src/app/world/movement/HexMovementController.tsx
?? assets/exported/glb/standees/junkyard-prophet/
?? assets/personas/
?? plans/concierge-persona-system-plan.md
?? src/lib/
?? src/types/
```

### GT (~/Code/gt)
```
M .beads/issues.jsonl
M cipherphall/.beads/issues.jsonl
?? .beads/formulas/
?? .beads/routes.jsonl
?? .cipherphall-telemetry.json
```

---

## Current Commits (Before)

### Cipherphall
- `ede90051` Summary: Add standee asset outputs...
- `63323b2a` fix: TUI telemetry persistence + generic rig support
- `94551070` Merge branch 'recover-standee-cutout'

### GT
- `60ab48f` chore: Identity update shanefisher -> omiron + add LICENSE/README/SECURITY
- `fe1a89b` bd sync: 2026-01-21 21:39:34

---

## Key Configuration Files

### ~/Code/gt/.beads/config.yaml
```yaml
prefix: hq-
# (full town config)
```

### ~/Code/gt/cipherphall/.beads/config.yaml
```yaml
prefix: cipherphall
```

### ~/Code/gt/cipherphall/config.json
```json
{
  "name": "cipherphall",
  "prefix": "ci-"
}
```

---

## Mail State (Before)

| Inbox | Unread | Notes |
|-------|--------|-------|
| mayor/ (gt town) | 50 | Main mayor inbox with rig messages |
| mayor/ (cipherphall standalone) | 2 | Orphaned messages |
| cipherphall/rust | 4 | Polecat inbox |
| overseer | 1 | Human inbox |

---

## Known Issues (Before)

1. **Context confusion:** Running `gt mail inbox` from ~/Code/cipherphall shows different results than from ~/Code/gt
2. **Mail routing:** Messages to cipherphall/rust go to gt town mayor inbox, not visible from standalone cipherphall
3. **Duplicate repos:** 3+ copies of cipherphall codebase
4. **Untethered GT:** No upstream tracking for gastown changes
5. **Symlink fragility:** .beads symlinks break gt context detection

---

## Recovery Instructions

If migration fails and you need to restore this state:

1. This checkpoint document captures the full state
2. Git commits are preserved (ede90051 for cipherphall, 60ab48f for gt)
3. Beads databases are at the paths listed above
4. Recreate symlinks if needed:
   ```bash
   cd ~/Code/cipherphall/.beads
   ln -sf /Users/shanefisher/Code/gt/cipherphall/.beads/beads.db beads.db
   ln -sf /Users/shanefisher/Code/gt/cipherphall/.beads/config.yaml config.yaml
   ```

---

## Target Architecture (After Migration)

See: `ARCHITECTURE.md` (to be created)

```
~/Code/
├── gastown/                    # FORKED from steveyegge/gastown (NEW)
│   └── (gastown CLI source)    # For customizations, tracked upstream
│
└── gt/                         # THE TOWN
    ├── .beads/                 # Town-level beads ONLY
    └── cipherphall/            # THE RIG = THE REPO (consolidated)
        ├── .beads/             # Rig-level beads
        ├── cipherphall-engine/ # TUI layer
        ├── src/                # Game code
        └── ...                 # Single source of truth
```

No ~/Code/cipherphall/ - it will be removed or symlinked to ~/Code/gt/cipherphall/

---

*Checkpoint created: 2026-01-24T02:46:50-06:00*
*Created by: Claude Code (mayor concierge)*
