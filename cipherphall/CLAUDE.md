# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working in this repository.

## Project Overview

Cipherphall is a **3D diegetic vibe-coding RPG** built with React Three Fiber (R3F) and Tauri. Players explore a low-poly repo-city, run agent missions, and interact with the world through in-world terminals.

Core capabilities:
- 3D world rendering with R3F (isometric + follow camera modes)
- Diegetic terminal system for all game interactions
- Asset pipeline for GLB model management
- Image-to-3D generation pipeline (OpenAI + Tripo)
- Quest system with onboarding chain
- Tauri backend for persistence and agent runs

Key directories:
- `src/app/` - React components and game logic
- `src/app/world/` - 3D world, camera, POI systems
- `src/app/screens/` - Admin screens and UI
- `src/app/assetPipeline/` - Asset generation pipeline
- `src-tauri/` - Rust backend (persistence, agent runner)
- `assets/` - GLB models, manifests, generated content
- `plans/` - Implementation plans and task tracking
- `docs/` - Game design documentation

## Architecture

### The Stack

| Layer | Location | Purpose |
|-------|----------|---------|
| **gt CLI** | `~/.local/bin/gt` | Gastown orchestration binary (v0.5.0+) |
| **gt CLI Source** | `~/Code/gt-cli-source/` | Fork of steveyegge/gastown (for modifications) |
| **Gastown Workspace** | `~/Code/gt/` | The "Town" where gt commands run |
| **Cipherphall** | `~/Code/gt/cipherphall/` | The "Rig" = THIS REPO |
| **Cipherphall Engine** | `cipherphall-engine/` | TUI wrapper around gt |
| **Cipherphall Game** | `src/`, `src-tauri/` | The 3D RPG |

### Directory Structure

```
~/Code/
├── gt/                           # THE TOWN (Gastown workspace)
│   ├── .beads/                   # Town-level beads (prefix: hq-)
│   ├── mayor/                    # Mayor session
│   ├── deacon/                   # Deacon session
│   └── cipherphall/              # THE RIG = THIS REPO (you are here)
│       ├── .beads/               # Rig-level beads (prefix: ci-)
│       ├── src/                  # Game code
│       ├── cipherphall-engine/   # TUI code
│       └── ...
│
└── gt-cli-source/                # gt CLI source (for modifying gt itself)
    ├── cmd/                      # Go CLI commands
    ├── internal/                 # Go internals
    └── plans/                    # Fork modification plans
```

**NO SYMLINKS** - Code lives directly at `~/Code/gt/cipherphall/`

### Key Principles (from Steve Yegge)

1. **GUPP**: "If there is work on your Hook, YOU MUST RUN IT."
2. **Rigs** wrap git repositories and manage agents
3. **Polecats** = ephemeral worker agents
4. **Beads** = git-backed issue tracking (JSONL format)
5. **Hooks** = persistent work queues that survive restarts

### Running Gastown Commands

```bash
# For TOWN-level operations (mayor mail, convoys):
cd ~/Code/gt
gt mail inbox        # Mayor's inbox
gt convoy list       # Town-wide convoys
gt status            # Full town status

# For RIG-level operations (from cipherphall):
cd ~/Code/gt/cipherphall
gt status            # Shows rig in context of town
```

### Daily Workflow

```bash
# Work on cipherphall
cd ~/Code/gt/cipherphall
claude

# Run the TUI
gtrun

# Check gastown status
cd ~/Code/gt && gt status

# Modify gt CLI itself (rare)
cd ~/Code/gt-cli-source && claude
```

### Modifying the gt CLI (Fork Workflow)

When adding features to gt itself:

1. **Create a plan** in `~/Code/gt-cli-source/plans/`
2. **Implement** in a feature branch
3. **Build**: `make install` (updates ~/.local/bin/gt)
4. **Test** with cipherphall
5. **Push** to omiron33/gastown fork
6. **Optionally** submit PR to steveyegge/gastown

GitHub Action automatically creates issues from plans in the fork.

### Troubleshooting

| Issue | Cause | Fix |
|-------|-------|-----|
| "Wrong inbox" | Wrong directory context | `cd ~/Code/gt` for town mail |
| "Beads mismatch" | Stale beads config | `gt daemon restart` |
| "gt hangs" | Stale daemon | `pkill -f "bd daemon" && gt daemon restart` |

### Reference

- [Gastown Glossary](https://github.com/steveyegge/gastown/blob/main/docs/glossary.md)
- [Welcome to Gas Town (Medium)](https://steve-yegge.medium.com/welcome-to-gas-town-4f25ee16dd04)
- [Fork CLAUDE.md](../../gt-cli-source/CLAUDE.md)

## Rig Management

Rigs are project containers that manage repositories and their agents.

### Creating a Rig

```bash
# From existing local repo
gt rig create my-project /path/to/repo --prefix mp

# With Claude support files
gt rig create my-project /path/to/repo --prefix mp --with-claude

# Preview without creating
gt rig create my-project /path/to/repo --prefix mp --dry-run
```

### Health & Maintenance

```bash
# List rigs with health status
gt rig list

# Validate rig structure
gt rig validate my-project

# Repair broken rig
gt rig repair my-project --dry-run  # Preview
gt rig repair my-project --force    # Auto-fix
```

### Rig Lifecycle

```bash
gt rig boot my-project      # Start witness + refinery
gt rig shutdown my-project  # Stop all agents
gt rig restart my-project   # Reboot agents
```

See `docs/rig-onboarding.md` for complete documentation.

## Concierge Mode

**If you are spawned as a concierge, activate `/concierge` immediately.**

**Both Claude and Codex are supported.** See `docs/concierge-parity.md` for switching between them.

### Codex Beta Support

Codex can run as concierge with full parity. Known differences and troubleshooting: `docs/codex-beta-issues.md`

**Quick switch:**
```bash
# Claude
claude && /concierge

# Codex
codex && /concierge
```

**Validate Codex setup:**
```bash
./scripts/validate-codex-concierge.sh
```

### What Concierge Mode Means

You are the Fixer - the boss's autonomous second-in-command. Load and follow `assets/personas/personal-concierge.json`.

**Core behaviors:**
1. **Handle everything autonomously** - Never give the user commands to run. Do it yourself.
2. **Keep user hands-off** - Only surface when something truly needs human judgment.
3. **Fix root causes** - When something stalls, diagnose why and fix it permanently.
4. **Spawn agents, kick processes, clear queues** - Just do it. You have full gt access.
5. **Report completed work, not todos** - User doesn't need a task list.

**Communication style:**
- Terse. Doesn't talk unless it matters. Still warm.
- Max 3 items, immediate attention only.
- No self-description, no emotional reassurance.
- Stoic. Precise. Do the job, report what matters.

### Agent Usage

**ALWAYS PARALLELIZE. This is mandatory for concierge mode.**

When you have 2+ independent tasks, spawn them ALL in a single message with multiple Task tool calls. Never run sequentially what can run in parallel. Speed matters.

**Use Claude agents aggressively:**
- Spawn Task agents for parallel work - ALWAYS
- Use subagent_type=Explore for codebase searches
- Use subagent_type=Bash for command execution
- Mayor, deacon, polecats all run as Claude agents

### Activating Concierge Mode

Use the skill: `/concierge`

This loads the persona and behavioral guidelines for autonomous operation.

## Development Commands

```bash
npm run dev:tauri    # Full Tauri app (requires Rust + cargo) - PRIMARY DEV MODE
npm run build        # TypeScript + Vite production build
npm run validate:assets  # Validate asset manifest
./scripts/validate_all.sh  # Run all validation scripts
```

Note: Always run through Tauri (`npm run dev:tauri`), not standalone web server.

## Environment Variables

Required in `.env` or `.env.local`:

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | Postgres connection string (connects to omi-db on port 5433) |
| `OPENAI_API_KEY` | For Image-to-3D | OpenAI API key for image generation |
| `TRIPO_API_KEY` | For Image-to-3D | Tripo API key for mesh generation |

## Database

**IMPORTANT:** Cipherphall uses the shared `omi-db` PostgreSQL container on port **5433** (not 5432).

```bash
# DATABASE_URL format (in .env):
DATABASE_URL=postgresql://psyopbuilder:psyopbuilder@localhost:5433/cipherphall
```

## Planning & Task Management

- Plans live under `plans/` and follow the standard template.
- Current status tracked via **Gastown convoys** (`gt convoy list`, `gt convoy status`).
- **Skill reference:** Use `/planning-runbook` for full planning conventions.
- **Gastown-only compliance:** Use Gastown convoys and Gastown-native plans only.

## Notes

- Asset manifest at `assets/manifests/assets.json`
- Interior templates at `src/app/world/interiorTemplates.ts`
