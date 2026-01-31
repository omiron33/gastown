---
title: Cipherphall Engine — Standalone Agent Orchestrator
formula: cipherphall-engine
type: plan
version: 1
convoy:
  name: "Cipherphall Engine Convoy"
  threat_level: hot
gates:
  - after: phase-4
    type: build
    command: "cargo build --release"
  - after: phase-6
    type: build
    command: "cargo build --release"
  - after: phase-10
    type: build
    command: "cargo build --release && pnpm build"
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-1]
  - id: phase-4
    needs: [phase-2, phase-3]
  - id: phase-5
    needs: [phase-4]
  - id: phase-6
    needs: [phase-5]
  - id: phase-7
    needs: [phase-6]
  - id: phase-8
    needs: [phase-7]
  - id: phase-9
    needs: [phase-6]
  - id: phase-10
    needs: [phase-9]
---

# Cipherphall Engine — Standalone Agent Orchestrator

> Status: 🟡 In Progress — Core engine complete (All 10 Phases Implemented). Gastown/TUI + late‑game cyberdeck integration active.

## Overview

Build the **Cipherphall Engine** — a standalone, terminal-native orchestration system for AI coding agents. Inspired by Gas Town, built for the shadows.

**Key Design Goals:**
1. **Standalone binary** - Run independently, no Tauri required
2. **Library crate** - Embed in other Rust projects
3. **IPC server** - External CLIs (Claude Code, Codex) connect and claim work
4. **TUI interface** - Full terminal UI with ratatui
5. **Integrated** - Part of Cipherphall but extractable to other projects

*"The street finds its own uses for things."*

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         CIPHERPHALL ENGINE                                   │
│                      (standalone Rust crate)                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  CORE ENGINE                                                                │
│  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐ ┌───────────────┐   │
│  │    Ledger     │ │  Dispatcher   │ │     Swarm     │ │   Recovery    │   │
│  │   (JSONL)     │ │  (Spawner)    │ │  (Parallel)   │ │   (Crash)     │   │
│  └───────────────┘ └───────────────┘ └───────────────┘ └───────────────┘   │
│                                                                             │
│  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐ ┌───────────────┐   │
│  │ Plan Parser   │ │Prompt Builder │ │   Providers   │ │  Checkpoints  │   │
│  │  (Markdown)   │ │  (Templates)  │ │(Claude/Codex) │ │  (DataCache)  │   │
│  └───────────────┘ └───────────────┘ └───────────────┘ └───────────────┘   │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│  INTERFACES                                                                 │
│                                                                             │
│  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐ ┌───────────────┐   │
│  │      TUI      │ │  IPC Server   │ │   CLI Tool    │ │  Rust Library │   │
│  │  (ratatui)    │ │(Unix Socket)  │ │    (clap)     │ │    (API)      │   │
│  └───────────────┘ └───────────────┘ └───────────────┘ └───────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
          ↑                    ↑                    ↑                ↑
          │                    │                    │                │
     Human in TUI         Claude Code           Codex CLI        Rust apps
                          (external)           (external)        (embedded)
```

---

## File Structure

```
cipherphall/
├── Cargo.toml                      # Workspace root
├── cipherphall-engine/             # Standalone engine crate
│   ├── Cargo.toml
│   ├── README.md
│   ├── src/
│   │   ├── lib.rs                  # Library exports
│   │   │
│   │   ├── engine/                 # Core engine logic
│   │   │   ├── mod.rs
│   │   │   ├── ledger.rs           # JSONL work tracking (.grid/ledger.jsonl)
│   │   │   ├── dispatcher.rs       # Spawn CLI agents, manage lifecycle
│   │   │   ├── swarm.rs            # Parallel execution manager
│   │   │   ├── recovery.rs         # Crash recovery, checkpoint resume
│   │   │   ├── checkpoint.rs       # Data caching system
│   │   │   └── types.rs            # Core types (Job, Runner, Operation)
│   │   │
│   │   ├── plan/                   # Plan parsing and execution
│   │   │   ├── mod.rs
│   │   │   ├── parser.rs           # Markdown plan → PlanTask[]
│   │   │   ├── prompt.rs           # Task → Claude/Codex prompt
│   │   │   └── templates.rs        # Prompt templates
│   │   │
│   │   ├── provider/               # AI provider abstraction
│   │   │   ├── mod.rs
│   │   │   ├── claude.rs           # Claude Code CLI integration
│   │   │   ├── codex.rs            # Codex CLI integration
│   │   │   └── traits.rs           # Provider trait definition
│   │   │
│   │   ├── ipc/                    # Inter-process communication
│   │   │   ├── mod.rs
│   │   │   ├── server.rs           # Unix socket server
│   │   │   ├── client.rs           # Client for external CLIs
│   │   │   ├── protocol.rs         # Message format (JSON)
│   │   │   └── handler.rs          # Message handlers
│   │   │
│   │   ├── tui/                    # Terminal UI
│   │   │   ├── mod.rs
│   │   │   ├── app.rs              # Main TUI application
│   │   │   ├── state.rs            # UI state management
│   │   │   ├── input.rs            # Keyboard/input handling
│   │   │   ├── views/
│   │   │   │   ├── mod.rs
│   │   │   │   ├── deck.rs         # The Deck (command input)
│   │   │   │   ├── ops.rs          # Operations board
│   │   │   │   ├── feed.rs         # Street feed
│   │   │   │   ├── runners.rs      # Runner grid
│   │   │   │   └── help.rs         # Help overlay
│   │   │   └── widgets/
│   │   │       ├── mod.rs
│   │   │       ├── progress.rs     # Progress bars
│   │   │       ├── job_row.rs      # Job board rows
│   │   │       ├── runner_slot.rs  # Runner status slots
│   │   │       └── chatter.rs      # Feed messages
│   │   │
│   │   └── bin/
│   │       ├── cipherphall.rs      # Main TUI binary
│   │       └── ch.rs               # Quick CLI commands (ch run, ch status)
│   │
│   └── tests/
│       ├── ledger_test.rs
│       ├── dispatcher_test.rs
│       └── integration_test.rs
│
├── src-tauri/                      # Existing Tauri app
│   ├── Cargo.toml                  # Add cipherphall-engine as dependency
│   └── src/
│       └── orchestration/          # Thin wrapper around engine
│           └── mod.rs              # Re-export + Tauri command wrappers
│
└── plans/
    └── cipherphall-engine-plan.md  # This plan
```

---

## Core Concepts

### 1. The Grid (`.grid/`)

All engine state lives in `.grid/` at the project root:

```
.grid/
├── ledger.jsonl          # Append-only work log
├── runners/              # Runner state files
│   ├── razor.json
│   ├── ghost.json
│   └── spike.json
├── operations/           # Active operations
│   └── shadow_auth.json
├── checkpoints/          # Data caches
│   └── job-abc123.json
└── socket                # Unix socket for IPC
```

### 2. IPC Protocol

External CLIs communicate via Unix socket at `.grid/socket`:

```rust
// Inbound (CLI → Engine)
enum Request {
    // Runner lifecycle
    JackIn { callsign: String, provider: String, capabilities: Vec<String> },
    JackOut { runner_id: String },

    // Work management (GUPP)
    RequestWork { runner_id: String },
    ClaimJob { runner_id: String, job_id: String },

    // Progress reporting
    Progress { job_id: String, percent: f32, message: String },
    CacheData { job_id: String, step: u32, state: Value },

    // Completion
    Extracted { job_id: String, summary: String, artifacts: Vec<String> },
    Flatlined { job_id: String, error: String, recoverable: bool },

    // Queries
    GetJobBoard {},
    GetOperations {},
    GetMyJobs { runner_id: String },
}

// Outbound (Engine → CLI)
enum Response {
    // Acknowledgments
    JackedIn { runner_id: String, callsign: String },
    Ack { request_id: String },

    // Work assignment
    JobAssigned { job: Job },
    NoWork {},

    // Data
    JobBoard { jobs: Vec<JobSummary> },
    Operations { ops: Vec<OperationSummary> },

    // Errors
    Error { code: String, message: String },
}
```

### 3. GUPP Implementation

**Gastown Universal Propulsion Principle**: If there's work on your hook, you MUST run it.

```rust
// Runner connects and requests work
let response = client.send(Request::JackIn {
    callsign: "RAZOR".into(),
    provider: "claude".into(),
    capabilities: vec!["rust", "typescript", "react"],
})?;

// Engine assigns work based on capabilities and queue
loop {
    match client.send(Request::RequestWork { runner_id })? {
        Response::JobAssigned { job } => {
            // Work the job
            execute_job(&job)?;
        }
        Response::NoWork {} => {
            // Idle - wait for nudge or poll
            sleep(Duration::from_secs(5));
        }
    }
}
```

---

## Implementation Phases

### Phase 1: Core Engine Foundation {#phase-1} ✅
**Goal:** Standalone engine with ledger and types

- [x] Create `cipherphall-engine` crate with workspace setup (workspace: `Cargo.toml`, `cipherphall-engine/Cargo.toml`)
- [x] Implement `engine/types.rs` (in `cipherphall-engine/src/engine/types.rs`):
  - `Job`, `JobStatus`, `JobType`
  - `Runner`, `RunnerStatus`
  - `Operation`, `OperationStatus`
  - `Checkpoint`
- [x] Implement `engine/ledger.rs` (in `cipherphall-engine/src/engine/ledger.rs`):
  - JSONL append-only log
  - Atomic writes (temp + rename)
  - Query methods (by status, by runner, by operation)
- [x] Implement `engine/checkpoint.rs` (in `cipherphall-engine/src/engine/checkpoint.rs`):
  - Save/load checkpoint state
  - Checkpoint cleanup

**Deliverables:**
- `cipherphall-engine/Cargo.toml` ✓
- `cipherphall-engine/src/lib.rs` ✓
- `cipherphall-engine/src/engine/types.rs` ✓
- `cipherphall-engine/src/engine/ledger.rs` ✓
- `cipherphall-engine/src/engine/checkpoint.rs` ✓

### Phase 2: Plan Parser & Prompt Builder {#phase-2} ✅
**Goal:** Convert markdown plans to executable tasks

- [x] Implement `plan/parser.rs` (in `cipherphall-engine/src/plan/parser.rs`):
  - Parse markdown plan files
  - Extract phases and tasks from `- [ ]` items
  - Extract deliverables sections
  - Handle phase dependencies
- [x] Implement `plan/prompt.rs` (in `cipherphall-engine/src/plan/prompt.rs`):
  - Build prompts from tasks
  - Include context (CLAUDE.md, file paths)
  - Template system for different task types
- [x] Implement `plan/templates.rs` (in `cipherphall-engine/src/plan/templates.rs`):
  - Implementation task template
  - Review task template
  - Test task template

**Deliverables:**
- `cipherphall-engine/src/plan/parser.rs` ✓
- `cipherphall-engine/src/plan/prompt.rs` ✓
- `cipherphall-engine/src/plan/templates.rs` ✓

### Phase 3: Provider Abstraction {#phase-3} ✅
**Goal:** Spawn and manage Claude Code / Codex CLI

- [x] Implement `provider/traits.rs` (in `cipherphall-engine/src/provider/traits.rs`):
  - `Provider` trait with spawn, status, kill methods
  - `ProviderConfig` for CLI paths and args
- [x] Implement `provider/claude.rs` (in `cipherphall-engine/src/provider/claude.rs`):
  - Spawn `claude` CLI with prompt
  - Capture stdout/stderr
  - Handle completion detection
- [x] Implement `provider/codex.rs` (in `cipherphall-engine/src/provider/codex.rs`):
  - Spawn `codex` CLI
  - Same interface as Claude
- [x] Provider detection (which CLIs are available) (in `cipherphall-engine/src/provider/mod.rs`)

**Deliverables:**
- `cipherphall-engine/src/provider/traits.rs` ✓
- `cipherphall-engine/src/provider/claude.rs` ✓
- `cipherphall-engine/src/provider/codex.rs` ✓

### Phase 4: Dispatcher & Swarm {#phase-4} ✅
**Goal:** Execute work with parallel support

- [x] Implement `engine/dispatcher.rs` (in `cipherphall-engine/src/engine/dispatcher.rs`):
  - Dispatch job to provider
  - Stream output to callback
  - Handle checkpointing (periodic save)
  - Detect completion/failure
- [x] Implement `engine/swarm.rs` (in `cipherphall-engine/src/engine/swarm.rs` + queue priority in `cipherphall-engine/src/engine/ledger.rs`):
  - Manage multiple concurrent runners
  - Work queue with priority
  - Load balancing across runners
  - Configurable concurrency limit
- [x] Implement `engine/recovery.rs` (in `cipherphall-engine/src/engine/recovery.rs`):
  - Analyze incomplete work on startup
  - Resume from checkpoints
  - Mark abandoned work

**Deliverables:**
- `cipherphall-engine/src/engine/dispatcher.rs` ✓
- `cipherphall-engine/src/engine/swarm.rs` ✓
- `cipherphall-engine/src/engine/recovery.rs` ✓

### Phase 5: IPC Server {#phase-5} ✅
**Goal:** External CLIs can connect and work

- [x] Implement `ipc/protocol.rs` (in `cipherphall-engine/src/ipc/protocol.rs`):
  - Request/Response enums
  - JSON serialization
  - Message framing (length-prefixed)
- [x] Implement `ipc/server.rs` (in `cipherphall-engine/src/ipc/server.rs`):
  - Unix socket listener
  - Connection handling (async)
  - Runner registration/tracking
- [x] Implement `ipc/handler.rs` (in `cipherphall-engine/src/ipc/handler.rs`):
  - Handle each request type
  - Integrate with ledger and dispatcher
- [x] Implement `ipc/client.rs` (in `cipherphall-engine/src/ipc/client.rs`):
  - Client library for external CLIs
  - Reconnection logic

**Deliverables:**
- `cipherphall-engine/src/ipc/protocol.rs` ✓
- `cipherphall-engine/src/ipc/server.rs` ✓
- `cipherphall-engine/src/ipc/handler.rs` ✓
- `cipherphall-engine/src/ipc/client.rs` ✓

### Phase 6: TUI Foundation {#phase-6} ✅
**Goal:** Basic terminal UI with ratatui

- [x] Implement `tui/app.rs` (in `cipherphall-engine/src/tui/app.rs`):
  - Main application loop
  - Event handling (keyboard, resize)
  - State management
- [x] Throttle Gastown refresh + compute stats from cached snapshots for responsive tabbing (background snapshot refresh).
- [x] Cache provider availability checks to avoid CLI lookups every tick.
- [x] Gastown prompts sling to Mayor (auto-convoy) for hands-off orchestration.
- [x] Auto-initialize beads DB on first Gastown command if missing.
- [x] Preflight tmux requirement for Mayor sling (clear error if missing).
- [x] Add `/flush` command to close all open queued jobs from the TUI.
- [x] Auto-start Mayor session before slinging in Gastown mode.
- [x] Add `/masterplan` command to queue the master plan operation prompt.
- [x] Implement `tui/state.rs` (in `cipherphall-engine/src/tui/state.rs`):
  - UI state (selected view, scroll positions)
  - Engine state subscription
- [x] Implement `tui/input.rs` (in `cipherphall-engine/src/tui/input.rs`):
  - Keyboard shortcuts
  - Command input mode
  - Vi-style navigation
- [x] Ensure fixer selection modal is accessible even in Gastown mode (with mode note).

**Deliverables:**
- `cipherphall-engine/src/tui/app.rs` ✓
- `cipherphall-engine/src/tui/state.rs` ✓
- `cipherphall-engine/src/tui/input.rs` ✓

### Phase 7: TUI Views {#phase-7} ✅
**Goal:** Full cyberpunk-themed TUI

- [x] Implement `tui/views/deck.rs` (inline in `cipherphall-engine/src/tui/app.rs`):
  - Command input area
  - Command history
  - Output display
- [x] Implement `tui/views/ops.rs` (inline in `cipherphall-engine/src/tui/app.rs`):
  - Operations list with tree view
  - Progress bars
  - Threat level indicators
- [x] Implement `tui/views/runners.rs` (inline in `cipherphall-engine/src/tui/app.rs`):
  - Runner grid (5 slots)
  - Status indicators
  - Callsign display
- [x] Implement `tui/views/feed.rs` (inline in `cipherphall-engine/src/tui/app.rs`):
  - Scrolling chatter feed
  - Color-coded by type
  - Timestamps

**Note:** Views implemented inline in `tui/app.rs` rather than separate files.

**Deliverables:**
- `cipherphall-engine/src/tui/views/deck.rs` [N/A] (implemented inline in `cipherphall-engine/src/tui/app.rs`)
- `cipherphall-engine/src/tui/views/ops.rs` [N/A] (implemented inline in `cipherphall-engine/src/tui/app.rs`)
- `cipherphall-engine/src/tui/views/runners.rs` [N/A] (implemented inline in `cipherphall-engine/src/tui/app.rs`)
- `cipherphall-engine/src/tui/views/feed.rs` [N/A] (implemented inline in `cipherphall-engine/src/tui/app.rs`)

### Phase 8: TUI Widgets {#phase-8} ✅
**Goal:** Reusable themed widgets

- [x] Implement `tui/widgets/progress.rs` (inline in `cipherphall-engine/src/tui/app.rs`):
  - ASCII progress bars with neon colors
  - Percentage and ETA display
- [x] Implement `tui/widgets/job_row.rs` (inline in `cipherphall-engine/src/tui/app.rs`):
  - Job board row with status icon
  - Fixer badge
  - Trace indicator
- [x] Implement `tui/widgets/runner_slot.rs` (inline in `cipherphall-engine/src/tui/app.rs`):
  - Runner slot with metatype icon
  - Status ring
  - Callsign
- [x] Implement `tui/widgets/chatter.rs` (inline in `cipherphall-engine/src/tui/app.rs`):
  - Feed message with icon
  - Nuyen display
  - Timestamp

**Note:** Widgets implemented inline in `tui/app.rs` rather than separate files.

**Deliverables:**
- `cipherphall-engine/src/tui/widgets/progress.rs` [N/A] (implemented inline in `cipherphall-engine/src/tui/app.rs`)
- `cipherphall-engine/src/tui/widgets/job_row.rs` [N/A] (implemented inline in `cipherphall-engine/src/tui/app.rs`)
- `cipherphall-engine/src/tui/widgets/runner_slot.rs` [N/A] (implemented inline in `cipherphall-engine/src/tui/app.rs`)
- `cipherphall-engine/src/tui/widgets/chatter.rs` [N/A] (implemented inline in `cipherphall-engine/src/tui/app.rs`)

### Phase 9: CLI Binaries {#phase-9} ✅
**Goal:** Runnable commands

- [x] Implement `bin/cipherphall.rs` (in `cipherphall-engine/src/bin/cipherphall.rs`):
  - Main TUI application
  - Args: `--grid-dir`, `--socket`, `--config`
  - Auto-start IPC server
- [x] Implement `bin/ch.rs` (in `cipherphall-engine/src/bin/ch.rs`):
  - Quick CLI commands:
    - `ch run <plan> [--phase N]` - Execute plan
    - `ch status` - Show current state
    - `ch jobs` - List job board
    - `ch ops` - List operations
    - `ch abort <job-id>` - Abort job
    - `ch retry <job-id>` - Retry failed job

**Deliverables:**
- `cipherphall-engine/src/bin/cipherphall.rs` ✓
- `cipherphall-engine/src/bin/ch.rs` ✓

### Phase 10: Tauri Integration {#phase-10} ✅
**Goal:** Cipherphall uses engine as library

- [x] Add `cipherphall-engine` as workspace dependency (workspace: `Cargo.toml`)
- [x] Create `tauri.rs` module with command wrappers (in `cipherphall-engine/src/tauri.rs`)
- [x] Expose engine functionality via Tauri commands (optional feature) (in `src-tauri/src/commands/mod.rs`, `src-tauri/src/main.rs`)
- [x] Library functions for non-Tauri use (in `cipherphall-engine/src/tauri.rs`)

**Deliverables:**
- Updated `Cargo.toml` (workspace) ✓
- Updated `src-tauri/Cargo.toml` ✓
- Updated `src-tauri/src/orchestration/mod.rs` ✓
- `src-tauri/src/orchestration/engine.rs` ✓ (added)

---

## Gastown + TUI Orchestration Addendum (Active)

This is the live Gastown workflow and operator‑facing visibility work that is still in progress.

### Completed (Addendum)

- [x] Gastown backend integration (gt/bd adapters, roster, operations, jobs)
- [x] Throttled/async Gastown snapshot refresh (no UI stalls)
- [x] Mayor auto‑slinging from TUI (`/` prompt → mayor)
- [x] `/flush` and `/masterplan` TUI commands
- [x] Boot (B.O.O.T.) status panel + town log feed
- [x] Mayor online status in TUI header
- [x] Awaiting‑input job detection + orange status indicator
- [x] Mayor input protocol appended to prompts (`[INPUT NEEDED]`, `ch:input`, `hooked`)
- [x] Mayor prompt modal (auto‑opens on new input + Enter on awaiting job)
- [x] Sending response updates bead to `in_progress` + `ch:job`
- [x] Plan/phase tracker panel (reads Gastown convoy status)
- [x] Active hooks panel (gt hook show per agent when hooks exist)
- [x] Convoy status panel (mini progress view of operations)
- [x] Mirror Mayor output into Chatter feed for visibility
- [x] Runtime visibility (reads `settings/config.json` and shows in header)
- [x] Formula commands in TUI (`/formula list|show|run`)
- [x] Workflow progress surfaced in Job Details (gt mol progress)
- [x] Convoy tree view + gate wait indicators (tracked issues nested under ops)
- [x] Convoy filter (all/active/waiting/complete) in Ops view
- [x] Activity feed filters + scoped focus commands (`/activity`, `v/V`)
- [x] Mail inbox + reply actions in TUI
- [x] Hook lifecycle labels + stale markers
- [x] Patrol status (Boot/Deacon/Witness/Refinery) in Grid view
- [x] Formulas catalog view + detail modal
- [x] Formula runner prompt (guided var entry)
- [x] Ops hotkeys for convoy/gate checks
- [x] Error banner (last-error details)
- [x] Molecule tracking panel (formula runs)
- [x] Cipherphall formula pack (release/plan/masterplan) + installer script
- [x] Prompt input supports multi-line paste + scroll (Shift+Enter, PgUp/PgDn)
- [x] Molecule list parsing resilient to non-JSON output
- [x] Mayor prompt guardrails for destructive actions outside allowed roots
- [x] Guardrails include `~/Code` + `~/Code/gt` roots and instruct Mayor to run `gt rig add` for new rigs
- [x] Auto-register current rig in Gastown before slinging jobs
- [x] Flush stops running Gastown jobs (abort + Mayor interrupt) and kills local provider process
- [x] Resolve rig root via town registry (rigs.json) to avoid split beads databases
- [x] Mayor prompt focuses on bead only + pre-sling context reset message
- [x] `M` hotkey opens Mayor prompt for current hook (even if job not flagged)
- [x] Reduce false “input needed” by only treating labeled jobs as awaiting input
- [x] Fallback town root detection for `gt status --json --fast` + longer timeout
- [x] Boot status/spawn uses town root (avoids stale rig-local boot status)
- [x] Deck job filter hides archived jobs + /jobs toggle
- [x] Job details show workspace file list after completion
- [x] Deck active filter hides ephemeral system jobs by default
- [x] Mayor live console modal (`y`) with tailing output + input box
- [x] `y` console refresh pulls latest Mayor output before opening
- [x] Run `gt sling` from rig root (fixes “issue not found” + stuck queued jobs)
- [x] Auto-ack Mayor permission prompts (Claude Code “bypass permissions”)
- [x] Auto-close beads when Mayor prints completion banner (Bead/Work Complete)
- [x] Header refresh flash (“Updating…”) on manual refresh
- [x] `/retry <job-id>` command + Deck retry feedback
- [x] Retry hotkey moved to `b/B` + retry header flash + diagnostics
- [x] Retry now reopens + slings bead to Mayor (with status diagnostics)
- [x] Retry detects stale bead IDs and auto-refreshes job list
- [x] Fix bd update label flags (--add-label vs --labels) for retry/cancel/respond
- [x] Prefer canonical rig root from rigs.json to prevent split beads DBs
- [x] Unified beads DB (imported gt/cipherphall issues into repo + symlinked rig .beads)

### Active Follow‑ups (Reopened)

- [ ] Per‑job Mayor transcript threading (currently showing latest Mayor output)
- [ ] Badge/notification persistence (if modal dismissed, show “Mayor needs input” banner until resolved)
- [ ] Surface Mayor output in the Transcripts tab (first‑class transcript source)
- [ ] Integrate TUI into late‑game cyberdeck (in‑game UI entrypoint + data bridge)

---

## TUI Layout

```
╔══════════════════════════════════════════════════════════════════════════════╗
║  CIPHERPHALL ENGINE v0.1.0                           [F1 Help] [Tab] [Q Quit]║
╠═══════════════════════════════════════╦══════════════════════════════════════╣
║  RUNNER POOL                          ║  OPERATIONS                          ║
║  ┌─────┬─────┬─────┬─────┬─────┐      ║                                      ║
║  │  ◉  │  ◉  │  ◉  │  ○  │  ○  │      ║  ▼ SHADOW_AUTH        ████████░░ 80% ║
║  │RAZOR│GHOST│SPIKE│     │     │      ║    Threat: ██░░ STANDARD             ║
║  │ 67% │ 48% │ 32% │     │     │      ║    ├─ job-001 ✓ RAZOR   extracted    ║
║  └─────┴─────┴─────┴─────┴─────┘      ║    ├─ job-002 ▶ GHOST   67% schema   ║
║  Deployed: 3/5 │ Board: 12            ║    └─ job-003 ○ SPIKE   queued       ║
║  Extracted: 47 │ Flatlined: 2         ║                                      ║
║                                       ║  ▶ CHROME_FIST         ░░░░░░░░░░ 0% ║
║  FIXERS                               ║    Threat: █░░░ MILK RUN             ║
║  Ms.Claude ◉ online                   ║    └─ 5 contracts pending            ║
║  Mr.Codex  ◉ online                   ║                                      ║
╠═══════════════════════════════════════╩══════════════════════════════════════╣
║  STREET FEED                                                                 ║
║  12:34:56 ✓ RAZOR extracted auth-crack payload            ¥2,450             ║
║  12:33:21 ⏸ GHOST cached data @ checkpoint 3/5                               ║
║  12:32:15 ▶ SPIKE jacked in targeting database-schema                        ║
║  12:31:00 ✗ BLADE flatlined BLACK ICE on node CORE-07                        ║
║  12:30:45 + Contract posted: memory-optimization (MILK RUN)                  ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  THE DECK                                                                    ║
║  > /team 3 implement phase 1 of plans/vibe-terminal-ui-plan.md               ║
╚══════════════════════════════════════════════════════════════════════════════╝
```

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Tab` | Cycle focus between panels |
| `j/k` or `↑/↓` | Navigate lists |
| `Enter` | Select/expand |
| `/` | Open command input (The Deck) |
| `Esc` | Close command input / back |
| `F1` | Help overlay |
| `q` | Quit |
| `r` | Retry selected job |
| `x` | Abort selected job |
| `o` | Expand/collapse operation |

### TUI Commands (The Deck)

| Command | Description |
|---------|-------------|
| `/run <plan> [--phase N]` | Execute plan (or specific phase) |
| `/team <N> <task>` | Swarm N runners on task |
| `/abort <job-id>` | Abort running job |
| `/retry <job-id>` | Retry failed job |
| `/fixer <name>` | Set preferred fixer |
| `/status` | Show engine status |
| `/clear` | Clear feed |
| `/help` | Show help |

---

## External CLI Integration

### For Claude Code / Codex instances to connect:

```bash
# 1. Engine creates socket at .grid/socket
# 2. External CLI connects and registers

# Example: Claude Code connecting as a runner
# (This would be built into claude-code or as a wrapper)

cipherphall-client jack-in --callsign RAZOR --provider claude

# Then the runner loop:
# - Request work
# - Execute
# - Report progress
# - Complete or fail
# - Repeat
```

### Client Library Usage (Rust):

```rust
use cipherphall_engine::ipc::Client;

let client = Client::connect(".grid/socket")?;

// Register as runner
let runner_id = client.jack_in("RAZOR", "claude", vec!["rust", "typescript"])?;

// GUPP loop
loop {
    match client.request_work(&runner_id)? {
        Some(job) => {
            // Do the work
            for progress in 0..100 {
                client.progress(&job.id, progress as f32, "working...")?;
            }
            client.extracted(&job.id, "completed successfully", vec![])?;
        }
        None => {
            tokio::time::sleep(Duration::from_secs(5)).await;
        }
    }
}
```

---

## Configuration

`cipherphall.toml`:

```toml
[engine]
grid_dir = ".grid"
max_concurrent = 5
checkpoint_interval_secs = 30
stale_threshold_hours = 24

[providers.claude]
command = "claude"
args = ["--print", "-p"]
available = true

[providers.codex]
command = "codex"
args = []
available = true

[tui]
theme = "neon"  # neon, matrix, minimal
show_nuyen = true
feed_max_lines = 100

[runners]
callsigns = ["RAZOR", "GHOST", "SPIKE", "BLADE", "NOVA", "CHROME", "ZERO", "FLUX"]
metatypes = ["human", "elf", "dwarf", "ork", "troll"]
```

---

## Success Criteria ✅

- [x] `cipherphall` TUI launches and displays status
- [x] External CLI can connect via Unix socket
- [x] Jobs flow: queued → assigned → running → extracted
- [x] Checkpoints save and restore correctly
- [x] Swarm executes N jobs in parallel
- [x] Plan parser extracts tasks from markdown
- [x] Prompts generated include proper context
- [x] Recovery handles crashed jobs on startup
- [x] Tauri app uses engine as library

---

## Dependencies

```toml
[dependencies]
# Core
tokio = { version = "1", features = ["full"] }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
chrono = { version = "0.4", features = ["serde"] }
uuid = { version = "1", features = ["v4", "serde"] }
thiserror = "1"
anyhow = "1"

# TUI
ratatui = "0.28"
crossterm = "0.28"

# CLI
clap = { version = "4", features = ["derive"] }

# IPC
tokio-util = { version = "0.7", features = ["codec"] }

# Plan parsing
pulldown-cmark = "0.11"
regex = "1"
```

---

## References

- Gas Town by Steve Yegge (GUPP, MEOW, NDI)
- Beads (Git-backed issue tracking)
- Cyberpunk aesthetic and terminology
- ratatui examples (TUI patterns)
