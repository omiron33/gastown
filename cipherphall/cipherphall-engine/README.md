# Cipherphall Engine

A standalone, terminal-native orchestration system for AI coding agents. Inspired by Gas Town, built for the shadows.

*"The street finds its own uses for things."*

## Features

- **Standalone binary** - Run independently, no Tauri required
- **Library crate** - Embed in other Rust projects
- **IPC server** - External CLIs (Claude Code, Codex) connect and claim work
- **TUI interface** - Full terminal UI with ratatui (coming in Phase 6-8)

## Quick Start

```bash
# Initialize grid
ch init

# Check status
ch status

# Launch TUI (Phase 6-8)
cipherphall
```

## Core Concepts

### The Grid (`.grid/`)

All engine state lives in `.grid/` at the project root:

```
.grid/
├── ledger.jsonl          # Append-only work log
├── runners/              # Runner state files
├── operations/           # Active operations
├── checkpoints/          # Data caches
└── socket                # Unix socket for IPC
```

### Cyberpunk Terminology

| Engine Term | Cyberpunk Term | Description |
|-------------|----------------|-------------|
| Work Unit | Job / Run / Contract | A task to be executed |
| Agent | Runner / Decker | An AI that executes work |
| Provider | Fixer | AI backend (Ms. Claude, Mr. Codex) |
| Swarm | Runner Team / Crew | Multiple parallel agents |
| Queue | Job Board | Pending work items |
| Convoy | Operation | A collection of related jobs |
| Checkpoint | Data Cache | Saved progress for recovery |
| Completed | Extracted / Payday | Successfully finished |
| Failed | Flatlined / Burned | Execution failed |

## Implementation Status

### Phase 1: Core Engine Foundation ✅
- [x] Workspace setup
- [x] Core types (Job, Runner, Operation, Checkpoint)
- [x] JSONL ledger with append-only writes
- [x] Checkpoint manager for crash recovery
- [x] CLI binaries (ch, cipherphall)

### Phase 2: Plan Parser & Prompt Builder 🔲
- [ ] Markdown plan parser
- [ ] Task extraction from checkboxes
- [ ] Prompt templates

### Phase 3: Provider Abstraction 🔲
- [ ] Provider trait
- [ ] Claude Code CLI integration
- [ ] Codex CLI integration

### Phase 4: Dispatcher & Swarm 🔲
- [ ] Job dispatcher
- [ ] Parallel execution
- [ ] Recovery system

### Phase 5: IPC Server 🔲
- [ ] Unix socket server
- [ ] Request/Response protocol
- [ ] Client library

### Phases 6-8: TUI 🔲
- [ ] Main app loop
- [ ] Views (Deck, Ops, Runners, Feed)
- [ ] Widgets

### Phase 9: CLI Binaries 🔲
- [ ] Full ch implementation
- [ ] All commands working

### Phase 10: Tauri Integration 🔲
- [ ] Workspace dependency
- [ ] Command wrappers

## Usage

### As a Library

```rust
use cipherphall_engine::{Ledger, Job, Runner, Callsign, Provider};
use std::path::PathBuf;

// Initialize ledger
let ledger = Ledger::new(&PathBuf::from(".grid"))?;

// Create a runner
let runner = Runner::new(
    Callsign::new("RAZOR"),
    Provider::Claude,
    vec!["rust".into(), "typescript".into()],
);
ledger.runner_jacked_in(runner)?;

// Queue a job
let job = Job::new(
    "Implement authentication".into(),
    "Please implement user authentication...".into(),
    PathBuf::from("."),
);
ledger.queue_job(job)?;

// Check stats
let stats = ledger.stats();
println!("Jobs queued: {}", stats.jobs_queued);
```

### CLI Commands

```bash
# Initialize
ch init

# Status
ch status

# List jobs
ch jobs
ch jobs --status running

# List operations
ch ops
ch ops --active

# List runners
ch runners
ch runners --available

# Execute plan (Phase 2+)
ch run plans/my-plan.md
ch run plans/my-plan.md --phase 1
```

## License

MIT
