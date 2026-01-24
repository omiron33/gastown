# Gastown + Cipherphall Architecture

## Overview

This document describes the proper architecture for running Cipherphall with Gastown orchestration. It serves as the canonical reference for all agents, concierges, and future sessions.

---

## The Gastown Vision (from Steve Yegge)

**Source:** [Welcome to Gas Town](https://steve-yegge.medium.com/welcome-to-gas-town-4f25ee16dd04) | [GitHub](https://github.com/steveyegge/gastown)

### Core Principles

1. **GUPP (Gas Town Universal Propulsion Principle):** "If there is work on your Hook, YOU MUST RUN IT."
   - Drives autonomous operation
   - Agents proceed without waiting for external input
   - Work persists across session restarts

2. **MEOW (Molecular Expression of Work):** Breaking large goals into trackable, atomic units that agents can execute.

3. **NDI (Nondeterministic Idempotence):** Useful outcomes through orchestration of potentially unreliable processes. Persistent oversight ensures eventual completion.

### Architecture Levels

**Town Level** (~/Code/gt/):
- **Mayor**: Chief orchestrator, initiates Convoys, coordinates work
- **Deacon**: Daemon watchdog, continuous Patrol cycles, health monitoring
- **Dogs**: Maintenance agents (Boot checks Deacon every 5 min)

**Rig Level** (~/Code/gt/cipherphall/):
- **Polecats**: Ephemeral workers, produce Merge Requests, isolated worktrees
- **Refinery**: Manages Merge Queue, handles conflicts, code quality
- **Witness**: Oversees Polecats and Refinery, triggers recovery
- **Crew**: Long-lived named agents for persistent collaboration

### Key Terms

| Term | Definition |
|------|------------|
| **Bead** | Git-backed atomic work unit (JSONL) |
| **Formula** | TOML workflow template |
| **Molecule** | Durable chained Bead workflow |
| **Wisp** | Ephemeral Bead (destroyed after run) |
| **Hook** | Agent's pinned work queue |
| **Convoy** | Work-order grouping related Beads |
| **Handoff** | Session refresh via `/handoff` |
| **Seance** | Query previous sessions via `gt seance` |

---

## System Components

### 1. Gastown CLI (`gt`)

**What it is:** The orchestration command-line tool built from [steveyegge/gastown](https://github.com/steveyegge/gastown).

**Installation:**
```bash
# Homebrew (recommended)
brew install steveyegge/gastown/gt

# Or npm
npm install -g @gastown/gt

# Or from source
git clone https://github.com/omiron33/gastown ~/Code/gastown
cd ~/Code/gastown && make install
```

**Current version:** Check with `gt version`
**Latest version:** v0.5.0 (as of 2026-01-22)

### 2. Gastown Workspace (`~/Code/gt/`)

**What it is:** The "Town" - the operational workspace where gt commands run. NOT the gastown source code.

**Structure:**
```
~/Code/gt/                    # THE TOWN
├── .beads/                   # Town-level beads database
│   ├── beads.db              # SQLite database
│   ├── config.yaml           # Town config (prefix: hq-)
│   ├── formulas/             # Workflow formulas
│   └── issues.jsonl          # Exported issues
├── mayor/                    # Mayor session directory
├── deacon/                   # Deacon session directory
├── daemon/                   # Daemon runtime files
├── config/                   # Town configuration
├── plugins/                  # Town-level plugins
└── cipherphall/              # THE RIG (see below)
```

### 3. Cipherphall Rig (`~/Code/gt/cipherphall/`)

**What it is:** The cipherphall project as a Rig within the Gastown Town. This IS the cipherphall game/engine code.

**Structure:**
```
~/Code/gt/cipherphall/        # THE RIG = THE PROJECT
├── .beads/                   # Rig-level beads (prefix: ci-)
├── cipherphall-engine/       # TUI layer (Rust crate)
│   └── src/
│       └── engine/
│           └── gastown.rs    # gt CLI integration
├── src/                      # Game code (React/R3F)
├── src-tauri/                # Tauri backend (Rust)
├── plans/                    # Planning documents
├── scripts/                  # Build/dev scripts
└── ...                       # Rest of cipherphall
```

### 4. Cipherphall Engine (TUI)

**What it is:** The Terminal User Interface that wraps Gastown, providing a custom experience for the cipherphall workflow.

**Key files:**
- `cipherphall-engine/src/engine/gastown.rs` (105KB) - gt CLI wrapper
- `cipherphall-engine/src/tui/` - Terminal UI components
- `cipherphall-engine/src/bin/` - Binary entry point

**Relationship to gt:**
- Cipherphall Engine calls `gt` commands via subprocess
- Parses JSON output from gt
- Presents data in custom TUI format
- Does NOT modify gt behavior, only wraps it

### 5. Gastown Source (for customizations)

**What it is:** Fork of steveyegge/gastown for making CLI customizations.

**Location:** `~/Code/gastown/` (if needed for modifications)

**When to use:**
- Only if modifying the gt CLI itself
- For contributing back to upstream
- Most users don't need this

---

## Directory Layout (Canonical)

```
~/Code/
├── gt/                       # GASTOWN TOWN (workspace)
│   ├── .beads/               # Town beads
│   └── cipherphall/          # CIPHERPHALL RIG (the actual project)
│       ├── .beads/           # Rig beads
│       ├── cipherphall-engine/   # TUI wrapper
│       ├── src/              # Game code
│       └── ...
│
└── gastown/                  # GASTOWN SOURCE (optional, for CLI mods)
    ├── cmd/                  # Go CLI code
    ├── internal/             # Go internals
    └── ...
```

**IMPORTANT:** There should be NO `~/Code/cipherphall/` directory. The cipherphall project lives ONLY at `~/Code/gt/cipherphall/`.

---

## Running the System

### Starting Gastown

```bash
# Always run from town root
cd ~/Code/gt

# Start the daemon
gt daemon start

# Check status
gt status

# View mail
gt mail inbox
```

### The `gtrun` Alias

```bash
# Defined in ~/.zshrc
alias gtrun='cd /Users/shanefisher/Code/gt && \
  GT_TOWN_ROOT=/Users/shanefisher/Code/gt \
  GT_ROOT=/Users/shanefisher/Code/gt \
  /Users/shanefisher/Code/gt/cipherphall/target/release/cipherphall \
  --grid-dir /Users/shanefisher/Code/gt/.grid'
```

**Key environment variables:**
- `GT_TOWN_ROOT`: Points to the town (~/Code/gt)
- `GT_ROOT`: Same as GT_TOWN_ROOT
- `--grid-dir`: Grid state directory

### Running gt Commands

**From town level (for mayor/town operations):**
```bash
cd ~/Code/gt
gt mail inbox          # Mayor's mail
gt convoy list         # Town-wide convoys
gt status              # Full town status
```

**From rig level (for rig operations):**
```bash
cd ~/Code/gt/cipherphall
gt mail inbox          # Rig-level mail
gt rig status          # This rig's status
```

---

## Beads Configuration

### Town Level: `~/Code/gt/.beads/`

```yaml
# config.yaml
prefix: hq-
# ... full town config
```

- Database: `beads.db` (town-wide, ~40MB)
- Stores: convoys, town agents, cross-rig coordination

### Rig Level: `~/Code/gt/cipherphall/.beads/`

```yaml
# config.yaml
prefix: ci-
```

- Database: `beads.db` (rig-specific, ~2MB)
- Stores: molecules, polecat work, rig-level issues

### NO Other .beads/

There should be NO `.beads/` directory anywhere else. Specifically:
- NO `~/Code/cipherphall/.beads/` (this directory shouldn't exist)
- NO symlinked beads databases

---

## Troubleshooting

### "Wrong inbox" / "Mail not appearing"

**Cause:** Running gt from wrong directory context.

**Fix:**
```bash
cd ~/Code/gt          # For town mail
gt mail inbox

cd ~/Code/gt/cipherphall  # For rig mail
gt mail inbox cipherphall/rust
```

### "Beads prefix mismatch"

**Cause:** Multiple .beads/ directories or stale symlinks.

**Fix:**
1. Ensure only two .beads/ exist: town and rig
2. Remove any symlinked .beads/
3. Restart daemon: `gt daemon restart`

### "gt commands hang"

**Cause:** Stale bd daemon or database lock.

**Fix:**
```bash
pkill -f "bd daemon"
gt daemon restart
```

### "Context confusion"

**Symptoms:** gt thinks you're in a different town/rig.

**Fix:** Always be explicit:
```bash
GT_TOWN_ROOT=~/Code/gt gt status
```

---

## Version Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| gt CLI | v0.2.6 | v0.5.0+ |
| Rust | 1.70+ | latest stable |
| Node.js | 18+ | 20+ |
| bd CLI | 0.47+ | latest |

---

## References

- [Gastown GitHub](https://github.com/steveyegge/gastown)
- [Gastown Glossary](https://github.com/steveyegge/gastown/blob/main/docs/glossary.md)
- [Welcome to Gas Town (Medium)](https://steve-yegge.medium.com/welcome-to-gas-town-4f25ee16dd04)
- [Cipherphall Engine README](../cipherphall/cipherphall-engine/README.md)

---

*Document created: 2026-01-24*
*Last updated: 2026-01-24*
