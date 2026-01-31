---
title: Agent Orchestration Enhancement (Gastown-Inspired)
formula: agent-orchestration-gastown
type: plan
version: 1
convoy:
  name: "Agent Orchestration"
phases:
  - id: phase-1
  - id: phase-2
  - id: phase-3
  - id: phase-4
  - id: phase-5
  - id: phase-6
---

# Agent Orchestration Enhancement (Gastown-Inspired)

> Status: Complete

## Overview

Enhance Cipherphall's agent system with Gastown-inspired patterns for reliability, crash recovery, and multi-agent coordination. Cipherphall is **dual-mode**:

1. **Game Mode**: RPG experience where agent work happens in the background tied to quests
2. **Vibe Coding Mode**: Direct terminal-based AI interaction - a 3D UI for vibe coding, game systems optional

Users can play the full game, OR use Cipherphall purely as a vibe coding environment with a cyberpunk 3D interface. The agent orchestration must support both.

**Source Inspiration:**
- [Gastown Repository](https://github.com/steveyegge/gastown)
- [Beads Repository](https://github.com/steveyegge/beads)

---

## Gastown Reference (From Medium Article)

This section captures the key concepts from Steve Yegge's Gastown system so implementing agents have full context.

### Core Philosophy

> "Claude Code sessions are the cattle that Gas Town throws at persistent work."

Gastown treats AI agents as disposable workers. They can crash, timeout, or fail - the system doesn't care. What matters is that **work persists** and **eventually completes**.

### The Three Principles

#### 1. GUPP — Gastown Universal Propulsion Principle
> "If there's work on your hook, you MUST run it."

- Work is assigned to "hooks" (persistent queues)
- Workers check their hooks on startup and periodically
- If work exists, worker must process it
- Work survives worker crashes because it lives in the ledger, not the worker

#### 2. MEOW — Molecular Expression of Work
Work is decomposed into a hierarchy:
- **Beads**: Atomic work units (single agent task)
- **Epics**: Collection of related beads
- **Molecules**: Smallest independently completable unit
- **Formulas**: Templates for generating molecules

Each level can checkpoint independently. A crashed worker resumes from the last checkpoint, not from scratch.

#### 3. NDI — Nondeterministic Idempotence
> "Workflows complete eventually through crash-resilient state."

- Operations are designed to be safely re-runnable
- Partial completion is tracked via checkpoints
- Re-running a completed step is a no-op
- The system converges to completion despite failures

### Gastown Worker Roles

| Role | Responsibility | Cipherphall Equivalent |
|------|----------------|------------------------|
| **Mayor** | Orchestrates work distribution | Work Dispatcher |
| **Polecats** | Scout for new work, triage | Quest scanner, contract finder |
| **Refinery** | Transform raw work into molecules | Task decomposition |
| **Witness** | Observe and record outcomes | Event bus, ledger writer |
| **Deacon** | Handle failures, retries | Recovery system |
| **Dogs** | Guard against runaway processes | Timeout/kill handlers |
| **Crew** | The actual AI agents doing work | Claude Code / Codex CLI |

### Key Gastown Patterns

#### Convoys
Multiple agents working on related tasks, coordinated but independent:
```
Convoy "feature-auth":
  - Agent 1: Write auth module
  - Agent 2: Write auth tests
  - Agent 3: Update docs
```
Each agent has its own checkpoint. Convoy completes when all agents complete.

#### Wisps
Lightweight status checks that don't consume full agent sessions:
- "Is this work still valid?"
- "Has the prerequisite completed?"
- Quick queries before committing to expensive agent runs.

#### Hooks
Persistent work assignments:
```jsonl
{"hook": "agent-1", "work_id": "wu-001", "assigned_at": "..."}
{"hook": "agent-2", "work_id": "wu-002", "assigned_at": "..."}
```
On startup, each agent checks: "Is there work on my hook?" If yes, run it.

#### Mail
Asynchronous communication between workers:
- Agent completes subtask → sends mail to coordinator
- Coordinator receives mail → updates convoy status
- No synchronous waiting; everything is event-driven

### Beads Persistence (Git-backed JSONL)

From the Beads repository - work state stored as append-only JSONL:

```jsonl
{"id":"bead-001","status":"queued","created":"2026-01-15T10:00:00Z"}
{"id":"bead-001","status":"running","started":"2026-01-15T10:01:00Z"}
{"id":"bead-001","status":"checkpoint","step":3,"progress":0.4}
{"id":"bead-001","status":"done","completed":"2026-01-15T10:15:00Z"}
```

Benefits:
- **Append-only**: No data loss from partial writes
- **Git-backed**: Full history, easy recovery, can rewind
- **Human-readable**: Debug by reading the file
- **Atomic**: Write to `.tmp`, rename on success

### Crash Recovery Pattern

```
on_startup():
    ledger = read_ledger()

    for work in ledger.get_by_status("running"):
        # Was running when we crashed
        if work.has_checkpoint():
            resume_from_checkpoint(work)
        else:
            # No checkpoint = start over
            restart_work(work)

    for work in ledger.get_by_status("queued"):
        dispatch(work)
```

### Spawn Model (CLI over API)

Gastown spawns CLI processes, not API calls:

```python
# Gastown approach (what we adopt)
subprocess.run(["claude", "--prompt", task])

# NOT this (direct API)
anthropic.messages.create(...)
```

Why CLI:
1. **Existing auth** - Users already logged into `claude`/`codex`
2. **Tool access** - CLI agents use filesystem, git, terminal
3. **Session state** - CLI maintains context across commands
4. **Isolation** - Each spawn is independent, can be killed cleanly

### Checkpoint Format

```json
{
  "work_id": "wu-001",
  "step": 3,
  "progress": 0.6,
  "state": {
    "files_modified": ["src/auth.ts", "src/auth.test.ts"],
    "last_output": "Implemented login function...",
    "context_summary": "Working on auth module, login complete, starting logout"
  },
  "checkpoint_at": "2026-01-15T10:05:00Z"
}
```

Checkpoints should capture enough state to resume meaningfully, but not so much that they're slow to write.

### Concurrency Control

For swarm/parallel execution:
- **Optimistic**: Let agents work, merge results
- **Pessimistic**: Lock files/resources before work
- **Gastown default**: Optimistic with conflict detection

```jsonl
{"id":"wu-001","status":"running","agent":"claude-1","files":["src/a.ts"]}
{"id":"wu-002","status":"running","agent":"claude-2","files":["src/b.ts"]}
# No conflict - different files

{"id":"wu-003","status":"blocked","reason":"file_conflict","conflicting":"wu-001"}
# Conflict detected - wait for wu-001
```

---

## Vision

The existing agent system spawns a single CLI agent process (Codex CLI or Claude Code). This works but has limitations:
- Crashes lose all state
- No recovery from interruptions
- Single agent at a time
- No work queuing
- Single provider lock-in
- No direct vibe coding mode

Gastown solves these with three core principles we adopt:
1. **GUPP** (Work Hooks): "If there's work on your hook, you MUST run it" - persistent work queues that survive crashes
2. **MEOW** (Molecular Work): Break work into atomic units with checkpoints
3. **NDI** (Nondeterministic Idempotence): Workflows complete eventually through crash-resilient state

### Dual-Mode Experience

**Game Mode** (quest-driven):
- Agent work tied to contracts/quests
- Background execution, narrative wrapper
- Rewards flow through progression system

**Vibe Coding Mode** (direct interaction):
- Standard terminal-based AI interaction
- User talks directly to Claude/Codex
- 3D world as ambient UI, game systems optional
- Full Gastown-style workflow: sling work, track runs, swarm tasks

## Scope

### In Scope
- Persistent work queue (JSONL + Git, following Beads pattern)
- Checkpoint/recovery system for long-running agent tasks
- Work unit decomposition for existing agent runner
- State persistence for crash recovery
- Multiple parallel agent runs (swarm capability)
- Integration with existing `agent_ops` terminal
- **Vibe Coding Mode**: Direct terminal interaction with Claude/Codex
- Mode toggle between Game Mode and Vibe Coding Mode

### Out of Scope
- NPC personality/dialogue changes
- Player progression systems
- New terminal apps beyond `agent_ops` enhancements

## Constraints

### Game Mode Constraints
- Agent work invisible to players (PRD: "If a player feels like they are 'prompting an AI,' the product has failed")
- Work tied to quest/contract narrative wrapper
- Progress shown through in-world feedback, not raw AI output

### Vibe Coding Mode Constraints
- Direct, transparent AI interaction (user explicitly talks to Claude/Codex)
- Full terminal output visible (no narrative wrapper)
- Game systems optional - can be completely bypassed

### Shared Constraints
- Must work with both Codex CLI and Claude Code
- Uses existing CLI auth (Codex/Claude Code login) or API keys (OpenAI/Anthropic) if configured
- Same underlying orchestration infrastructure serves both modes

## Agent Provider Support

Following Gastown's approach: **agents are spawned as CLI subprocess**, not direct API calls. This lets us leverage existing CLI auth, session management, and tool ecosystems.

From Gastown blog:
> "Claude Code sessions are the cattle that Gas Town throws at persistent work."

The system supports multiple agent providers with a unified interface:

| Provider | CLI Command | Auth Method | Env Vars (fallback) |
|----------|-------------|-------------|---------------------|
| **Claude Code** | `claude` | OAuth login (default) | `ANTHROPIC_API_KEY` |
| **Codex CLI** | `codex` | OAuth login (default) | `OPENAI_API_KEY` |

### Spawn Model
```
Cipherphall
    │
    ├──▶ spawn("claude", ["--prompt", task])  ──▶ Claude Code CLI
    │         └── uses ~/.claude auth or ANTHROPIC_API_KEY
    │
    └──▶ spawn("codex", ["--task", task])     ──▶ Codex CLI
              └── uses codex login or OPENAI_API_KEY
```

### Provider Selection
- User selects provider in settings (persisted in `.env.local` or app config)
- Default: Claude Code (if `claude` binary found), else Codex CLI
- Fallback chain: configured provider → other provider → error

### Environment Variables
```bash
# .env or .env.local
AGENT_PROVIDER=claude      # or "codex"
ANTHROPIC_API_KEY=sk-...   # optional, uses claude login if not set
OPENAI_API_KEY=sk-...      # optional, uses codex login if not set
```

### Why CLI over API?
1. **Existing auth** - Users already have `claude`/`codex` logged in
2. **Tool access** - CLI agents can use file system, git, terminal
3. **Session state** - CLI maintains context across commands
4. **Gastown compatible** - Same spawn model, easy to adopt patterns

---

## Technical Architecture

### Current System (Limitations)

```
┌─────────────────────────────────────────────────────────────────────────┐
│  Current Agent Runner (src-tauri/src/agent/runner.rs)                   │
│                                                                         │
│  ┌─────────────┐     ┌─────────────┐     ┌─────────────┐               │
│  │ Tauri Cmd   │────▶│ Spawn CLI   │────▶│ Stream Out  │               │
│  │ start_run   │     │ (codex/     │     │ to Events   │               │
│  └─────────────┘     │  claude)    │     └─────────────┘               │
│                      └─────────────┘                                    │
│                             │                                           │
│                             ▼                                           │
│                      [Process Dies]                                     │
│                             │                                           │
│                      ❌ State Lost                                      │
│                      ❌ No Recovery                                     │
│                      ❌ Work Abandoned                                  │
└─────────────────────────────────────────────────────────────────────────┘
```

### Enhanced System (Gastown Patterns)

```
┌─────────────────────────────────────────────────────────────────────────┐
│  Enhanced Agent Orchestration                                           │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  Work Ledger (.grid/ledger.jsonl) - Git-backed persistence      │    │
│  │                                                                 │    │
│  │  WorkUnit { id, type, mode, status, checkpoint, created_at }    │    │
│  │  - type: "agent_run" | "quest_task" | "contract" | "vibe"       │    │
│  │  - mode: "game" | "vibe_coding"                                 │    │
│  │  - status: "queued" | "running" | "checkpointed" | "done"       │    │
│  │  - checkpoint: { step, state, progress }                        │    │
│  └─────────────────────────────────────────────────────────────────┘    │
│                              │                                          │
│                              ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  Work Dispatcher (new: orchestration/dispatcher.rs)             │    │
│  │                                                                 │    │
│  │  on_startup():                                                  │    │
│  │    for work in ledger.get_incomplete():                         │    │
│  │      if work.status == "running": recover(work)                 │    │
│  │      elif work.status == "queued": dispatch(work)               │    │
│  │                                                                 │    │
│  │  dispatch(work):                                                │    │
│  │    mark_running(work)                                           │    │
│  │    spawn_agent(work)                                            │    │
│  │    on_checkpoint: update_ledger(work, checkpoint)               │    │
│  │    on_complete: mark_done(work)                                 │    │
│  └─────────────────────────────────────────────────────────────────┘    │
│                              │                                          │
│                              ▼                                          │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  Agent Runner (enhanced: agent/runner.rs)                       │    │
│  │                                                                 │    │
│  │  Changes:                                                       │    │
│  │  - Accept work_unit_id parameter                                │    │
│  │  - Emit checkpoint events periodically                          │    │
│  │  - Support resume from checkpoint                               │    │
│  └─────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
```

### Ledger Format (Beads-style JSONL)

```jsonl
# Game Mode work units (quest-tied)
{"id":"wu-001","type":"agent_run","mode":"game","quest_id":"Q007","provider":"claude","status":"done","created":"2026-01-15T10:00:00Z"}
{"id":"wu-002","type":"agent_run","mode":"game","quest_id":"Q008","provider":"codex","status":"running","checkpoint":{"step":3,"progress":0.6},"created":"2026-01-15T11:00:00Z"}

# Vibe Coding Mode work units (direct interaction, no quest)
{"id":"wu-003","type":"vibe","mode":"vibe_coding","prompt":"refactor the auth module","provider":"claude","status":"running","created":"2026-01-15T11:30:00Z"}
{"id":"wu-004","type":"vibe","mode":"vibe_coding","prompt":"add tests for user service","provider":"codex","status":"queued","created":"2026-01-15T11:45:00Z"}
```

### Provider Abstraction

```rust
// src-tauri/src/orchestration/provider.rs

pub enum AgentProvider {
    ClaudeCode,
    CodexCli,
}

pub struct ProviderConfig {
    pub provider: AgentProvider,
    pub command: String,        // "claude" or "codex"
    pub args: Vec<String>,
    pub api_key: Option<String>, // from env if set
}

impl ProviderConfig {
    pub fn from_env() -> Self {
        let provider = match std::env::var("AGENT_PROVIDER").as_deref() {
            Ok("codex") => AgentProvider::CodexCli,
            _ => AgentProvider::ClaudeCode, // default
        };
        // ... build config with appropriate command and auth
    }
}
```

---

## Execution Phases

### Phase 1 — Provider Abstraction ✅
- [x] Create `AgentProvider` enum (ClaudeCode, CodexCli)
- [x] Create `ProviderConfig` struct with command, args, auth
- [x] Implement provider detection (check for `claude`/`codex` binaries)
- [x] Read `AGENT_PROVIDER` from env, fallback to detected provider
- [x] Support `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` if CLI auth unavailable
- [x] Modify existing runner to use provider abstraction

**Files:**
- `src-tauri/src/orchestration/mod.rs` (new module)
- `src-tauri/src/orchestration/provider.rs`
- `src-tauri/src/agent/runner.rs` (modify to use provider)

### Phase 2 — Work Ledger Foundation ✅
- [x] Create `.grid/` directory structure on first agent run
- [x] Implement `WorkUnit` struct with serialization (includes provider field)
- [x] Implement ledger append (JSONL write)
- [x] Implement ledger read (get incomplete work)
- [x] Git commit on ledger changes (optional, can be batched)

**Files:**
- `src-tauri/src/orchestration/ledger.rs`
- `src-tauri/src/orchestration/types.rs`

### Phase 3 — Checkpoint System ✅
- [x] Define checkpoint event type
- [x] Modify agent runner to emit checkpoints (provider-agnostic)
- [x] Store checkpoints in work unit
- [x] Implement checkpoint serialization

**Files:**
- `src-tauri/src/agent/runner.rs` (modify)
- `src-tauri/src/agent/event_bus.rs` (modify)

### Phase 4 — Recovery on Startup ✅
- [x] Add orchestration health check to app startup
- [x] Detect incomplete work units
- [x] Resume from last checkpoint (with correct provider)
- [x] Mark abandoned work (no checkpoint, too old)

**Files:**
- `src-tauri/src/lib.rs` (add orchestration init)
- `src-tauri/src/orchestration/recovery.rs`

### Phase 5 — Work Queue ✅
- [x] Implement work queue (multiple pending units)
- [x] Sequential dispatch (one at a time initially)
- [x] Queue status reporting
- [x] Integration with `agent_ops` terminal
- [x] Provider selection per work unit (can mix Claude/Codex)

**Files:**
- `src-tauri/src/orchestration/dispatcher.rs`
- `src-tauri/src/commands/mod.rs` (add queue commands)

### Phase 6 — Parallel Execution (Swarm) ✅
- [x] Support multiple concurrent agent runs
- [x] Configurable concurrency limit
- [x] Work stealing / load balancing (simple)
- [x] Aggregate progress reporting
- [x] Mixed provider swarms (e.g., 2 Claude + 1 Codex)

**Files:**
- `src-tauri/src/orchestration/swarm.rs`

---

## Integration Points

### Existing Systems
- **Quest System**: Work units link to quest IDs; completion triggers quest advancement
- **Event Bus**: Checkpoints and completion emit events to frontend
- **Terminal (agent_ops)**: Queue status, manual retry commands
- **Progression**: No changes - existing XP/cred rewards flow unchanged

### New Tauri Commands
```rust
#[tauri::command]
fn get_work_queue() -> CommandResult<Vec<WorkUnit>>;

#[tauri::command]
fn retry_work(work_id: String) -> CommandResult<WorkUnit>;

#[tauri::command]
fn cancel_work(work_id: String) -> CommandResult<()>;
```

### Terminal Extensions (agent_ops)
```
agent_ops :: queue commands
  queue              List pending/running work
  queue retry <id>   Retry failed work unit
  queue cancel <id>  Cancel queued work
```

---

## Verification Plan

### Phase 1 Verification (Provider Abstraction)
```bash
# Check provider detection
AGENT_PROVIDER=claude npm run dev:tauri
# Should use Claude Code

AGENT_PROVIDER=codex npm run dev:tauri
# Should use Codex CLI

# Test API key fallback
ANTHROPIC_API_KEY=sk-... npm run dev:tauri
# Should work without claude login
```

### Phase 2-3 Verification (Ledger + Checkpoints)
```bash
# Start agent run
agent_ops> run start

# Check ledger created
cat .grid/ledger.jsonl  # Should show work unit with provider

# Force-quit app mid-run
# Restart app
# Check work unit shows "running" status with checkpoint
```

### Phase 4 Verification (Recovery)
```bash
# Start run, force-quit, restart
# Work should auto-resume from checkpoint
# Quest should complete eventually
```

### Phase 5-6 Verification (Queue + Swarm)
```bash
# Queue multiple runs
agent_ops> queue  # Shows 3 pending

# Runs execute sequentially (phase 5) or in parallel (phase 6)
# All complete and update quest states

# Test mixed providers
agent_ops> run start --provider claude
agent_ops> run start --provider codex
agent_ops> queue  # Shows both providers
```

---

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Checkpoint too frequent = slow | Checkpoint every N seconds, not every event |
| Ledger grows unbounded | Retention: archive completed work after 7 days |
| Git commits spam history | Batch commits, or make Git optional |
| Crash during checkpoint | Atomic write (write to .tmp, rename) |
| Provider CLI not installed | Detect on startup, show setup instructions in terminal |
| API key auth fails | Fall back to CLI login prompt, cache auth state |
| Provider output format differs | Normalize events in provider abstraction layer |

---

## Success Criteria

### Shared (Both Modes)
- Agent runs survive app restart
- No work is lost to crashes
- Checkpoints enable resume from interruption
- Multiple providers (Claude Code, Codex CLI) work interchangeably

### Game Mode Success
- Players notice faster/more reliable quest completion
- Players do NOT notice any new UI or prompts (invisible improvement)
- Quest narrative wrapper hides raw AI interaction

### Vibe Coding Mode Success
- Users can interact directly with Claude/Codex via terminal
- Full output streaming visible in real-time
- Work queue and swarm features accessible via terminal commands
- Game systems can be completely bypassed - 3D world serves as ambient UI only

---

## Vibe Coding Mode UX

In Vibe Coding Mode, the `agent_ops` terminal becomes a direct interface to the AI:

```
agent_ops :: vibe coding mode

  vibe <prompt>          Start a vibe coding session with prompt
  vibe --provider codex  Use specific provider
  vibe --continue        Continue last session

  swarm <prompt>         Start parallel agents on task
  swarm --count 3        Spawn 3 agents

  queue                  Show all work (game + vibe)
  queue --vibe-only      Show only vibe coding work

  mode game              Switch to game mode (quest wrapper)
  mode vibe              Switch to vibe coding mode (direct)
```

### Visual Indicators
- **Game Mode**: Terminal shows quest context, narrative text
- **Vibe Coding Mode**: Terminal shows raw AI output, code blocks, direct prompts

The 3D world remains visible as ambient cyberpunk UI in both modes, but has no functional impact in Vibe Coding Mode unless the user chooses to engage with game systems.

---

## Definition of Done

### Phase 1 — Provider Abstraction ✅ when:
- [x] `AGENT_PROVIDER=claude` spawns Claude Code CLI successfully
- [x] `AGENT_PROVIDER=codex` spawns Codex CLI successfully
- [x] Missing CLI binary detected with helpful error message
- [x] API key fallback works when CLI auth unavailable
- [x] Existing agent runner tests pass with provider abstraction

### Phase 2 — Work Ledger Foundation ✅ when:
- [x] `.grid/ledger.jsonl` created on first agent run
- [x] Work units persist across app restarts
- [x] `mode` field correctly distinguishes game vs vibe_coding work
- [x] Ledger can be read and incomplete work identified
- [x] No data loss on normal or abrupt shutdown

### Phase 3 — Checkpoint System ✅ when:
- [x] Checkpoints written every 30 seconds during agent run
- [x] Checkpoints include step number and progress percentage
- [x] Checkpoints are provider-agnostic (same format for Claude/Codex)
- [x] Checkpoint file survives app crash

### Phase 4 — Recovery on Startup ✅ when:
- [x] App detects incomplete work on startup
- [x] "Running" work units resume from last checkpoint
- [x] Resume uses correct provider from work unit
- [x] Stale work (>24h, no checkpoint) marked as abandoned
- [x] Recovery doesn't duplicate work

### Phase 5 — Work Queue ✅ when:
- [x] Multiple work units can be queued
- [x] Sequential dispatch works (one at a time)
- [x] `agent_ops> queue` shows pending/running work
- [x] Mixed providers in queue work correctly
- [x] Queue survives app restart

### Phase 6 — Parallel Execution (Swarm) ✅ when:
- [x] 3 concurrent agents run without interference
- [x] Concurrency limit is configurable (default: 3)
- [x] Aggregate progress shown for swarm tasks
- [x] Mixed provider swarm (2 Claude + 1 Codex) works
- [x] Swarm checkpointing doesn't corrupt ledger

### Vibe Coding Mode ✅ when:
- [x] `agent_ops> vibe "prompt"` starts direct AI session
- [x] Raw AI output streams to terminal in real-time
- [x] `mode vibe` / `mode game` toggles work correctly
- [x] Vibe work units tracked in ledger with `mode: "vibe_coding"`
- [x] Game systems can be completely bypassed

### Integration Complete ✅ when:
- [x] Game Mode: Quest completion triggers from checkpointed agent work
- [x] Vibe Coding Mode: Full terminal interaction without game wrapper
- [x] Both modes use same underlying orchestration infrastructure
- [x] All existing agent_ops tests pass
- [x] Documentation updated in CLAUDE.md

---

## Parallel / Unblock Options

- Ledger format can be designed while recovery logic is being planned
- Terminal queue commands can be added after basic dispatcher works
- Swarm (Phase 6) is independent enhancement, can be deferred
- Vibe Coding Mode terminal UX can be developed in parallel with backend phases

---

## Cipherphall Personalities (Future Enhancement) (Partial)

> Status: In Progress (Partial)

The Gastown roles can be personified with Cipherphall-themed entities that appear in the TUI and game world. These are **cyberpunk-themed AIs/bots** that players/users can interact with.

### Personality Mapping

| Gastown Role | Cipherphall Personality | Visual | Description |
|--------------|------------------------|--------|-------------|
| **Mayor** | **The Grid Master** | Holographic figure | Central dispatch AI that orchestrates work. Appears in the TUI header. Speaks in formal, calculated tones. "Work unit queued. Estimated completion: nominal." |
| **Polecats** | **Data Runners** | Sleek courier drones | Small flying scout drones that scan for new contracts, quest opportunities, and code tasks. Multiple can be active. "New contract detected in sector 7G..." |
| **Refinery** | **The Forge** | Industrial terminal | A massive virtual construct that breaks down complex tasks into atomic work units. "Decomposing task into 4 molecules..." |
| **Witness** | **The Chronicler** | Ancient-looking AI face | Records all events to the ledger. Speaks in archaic terms. "It has been witnessed. The record shall endure." |
| **Deacon** | **Phoenix Protocol** | Rising bird hologram | Handles failures and recovery. Activates when things crash. "Initiating recovery sequence. Prior state: preserved." |
| **Boot (Dogs)** | **B.O.O.T.** | Small security robot | **B**ehavior **O**versight and **O**perations **T**racker - a small hovering security bot that monitors processes and kills runaways. "Process exceeded time limit. Terminating." |
| **Crew (Agents)** | **Fixers** | Provider-specific | Ms. Claude (🔮) and Mr. Codex (📟) - the actual AI agents. Each has distinct personality. |

### Fixer Personalities (Already Implemented)

**Ms. Claude** (Claude Code CLI)
- Icon: 🔮 (crystal ball)
- Personality: Thoughtful, thorough, explains reasoning
- Voice: Professional but warm

**Mr. Codex** (Codex CLI)
- Icon: 📟 (pager)
- Personality: Direct, efficient, code-focused
- Voice: Terse, technical

### Future TUI Integration

These personalities can appear in:
1. **Header**: Show Grid Master status
2. **Feed/Chatter**: Messages attributed to personalities
3. **Modals**: B.O.O.T. appears for timeout warnings
4. **Transcripts**: Show which personality generated output

### Example Feed Messages (With Personalities)

```
[GRID MASTER] Dispatching job to Ms. Claude...
[DATA RUNNER] New work detected: "implement auth module"
[THE FORGE] Breaking task into 3 work units...
[MS. CLAUDE] Analyzing codebase structure...
[B.O.O.T.] Process health: nominal (45s elapsed)
[THE CHRONICLER] Work unit WU-001 recorded: status=complete
[PHOENIX] Recovery complete. Resuming from checkpoint 3.
```

### Implementation Tasks (Future Phase)

- [ ] Create personality trait system in Rust (`engine/personality.rs`)
- [ ] Add personality attribution to feed messages
- [ ] Update TUI to show personality icons
- [ ] Add personality avatar rendering in game world (3D assets)
- [ ] Create personality voice/tone templates for generated messages
- [ ] Add B.O.O.T. timeout warning modal with robot visual
- [x] Implement Grid Master status indicator in TUI header

**Updates:**
- Added B.O.O.T. status panel + town log feed in the TUI grid/chatter (2026-01-17)
- Added Mayor input protocol + awaiting-input job color + auto/Enter Mayor prompt modal (2026-01-17)

### Design Notes

- Personalities are **cosmetic layer** - underlying orchestration unchanged
- All personalities use same underlying Gastown patterns
- Personalities disabled in "minimal mode" for pure CLI experience
- Personality messages should be **brief** and **thematic**, not verbose
