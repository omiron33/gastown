---
title: Fleet Daemon Patrol Integration (Gastown PR)
formula: fleet-daemon-patrol-integration
type: plan
version: 1
priority: 45
convoy:
  name: "Fleet Daemon Integration"
  threat_level: standard
phases:
  - id: phase-a
    title: Quick Fix (Deacon Patrol Steps)
    tasks:
      - Add stale-hooks-cleanup step to Deacon patrol
      - Add feed-stranded-convoys step to Deacon patrol
      - Fix Boot to use mechanical (degraded) triage
      - Remove redundant daemon inline checks
  - id: phase-1
    title: Design (Fleet Dog)
    needs: [phase-a]
    tasks:
      - Review Gastown Dog/patrol architecture
      - Design fleet dog plugin interface
      - Define backoff/wake behavior
  - id: phase-2
    title: Implementation (Fleet Dog)
    needs: [phase-1]
    tasks:
      - Implement gt fleet command or Dog plugin
      - Integrate with daemon heartbeat
      - Add convoy slot checking
      - Add plan eligibility checking
  - id: phase-3
    title: PR and Integration
    needs: [phase-2]
    tasks:
      - Create PR to Gastown repo
      - Wire into Deacon patrol or as standalone Dog
      - Test with multi-convoy scenarios
      - Document for end users
---

# Fleet Daemon Patrol Integration (Gastown PR)

> **Status:** In Progress (Phase A complete)
> **Priority:** 45
> **Created:** 2026-01-21
> **Updated:** 2026-01-22
> **Upstream:** Requires PR to github.com/anthropics/gastown (or fork)

## Context

The fleet scheduler (`scripts/fleet-scheduler.ts`) works but requires manual kick or TUI launch. For true autonomy, it should integrate into Gastown's patrol system like Boot the Dog.

**Current state (2026-01-22):**
- Phase A complete: Added Deacon patrol steps for autonomous work
- TUI can launch fleet scheduler with `F` key (now runs in continuous mode with 60s interval)
- Manual kick: `npx ts-node scripts/fleet-scheduler.ts --max-parallel 3`
- LaunchAgent: `./scripts/fleet-daemon.sh install`

**Quick fix (Phase A):** Deacon patrol steps for stale-hooks and convoy-feeding.
**Proper solution (Phases 1-3):** Native Gastown Dog that lives alongside Boot.

## Phase A: Quick Fix (Complete)

Instead of waiting for a full Fleet Dog implementation, we added Deacon patrol steps:

### Changes Made (in gastown-boot-rework branch)

1. **Boot uses mechanical triage** (`internal/daemon/daemon.go`)
   - Always runs degraded mode (no Claude session that could block)
   - Checks both session existence AND heartbeat staleness
   - Removed redundant `checkDeaconHeartbeat()` (Boot now handles it)

2. **Stale hooks cleanup** (`mol-deacon-patrol.formula.toml` v9→v10)
   - Added `stale-hooks-cleanup` step
   - Runs `gt deacon stale-hooks` to clear stuck beads
   - Prevents cascading stalls from crashed agents

3. **Convoy feeding** (`mol-deacon-patrol.formula.toml` v10)
   - Added `feed-stranded-convoys` step
   - Uses `gt convoy stranded` to find convoys with ready work
   - Dispatches `mol-convoy-feed` to dogs for each stranded convoy
   - Rate-limited to 1 convoy per patrol cycle

- [x] Add stale-hooks-cleanup step to Deacon patrol
- [x] Add feed-stranded-convoys step to Deacon patrol
- [x] Fix Boot to use mechanical (degraded) triage
- [x] Remove redundant daemon inline checks

## Phase 1: Design

- [ ] Review Gastown Dog architecture in `gastown/internal/`
- [ ] Understand how Boot integrates with daemon heartbeat
- [ ] Design fleet dog behavior:
  - Wake trigger (daemon heartbeat vs convoy completion)
  - Slot checking logic (`gt convoy list --json`)
  - Plan eligibility (parse plan frontmatter, check deps)
  - Backoff when at capacity or no work
- [ ] Decide: Dog plugin vs `gt fleet` subcommand vs patrol step
- [ ] Name the dog (SHEPHERD? HOUND? SCRAPPER? something else?)

## Phase 2: Implementation (Go code)

- [ ] Create `gt fleet check` command (read-only status)
- [ ] Create `gt fleet spawn` command (spawn next eligible)
- [ ] OR: Create Dog plugin in `internal/dogs/` with same logic
- [ ] Integrate with daemon heartbeat loop in `internal/daemon/`
- [ ] Add exponential backoff when:
  - At max parallel capacity
  - No eligible plans
  - All plans complete
- [ ] Add config for max_parallel (default: 3)

## Phase 3: PR and Integration

- [ ] Create PR to Gastown repo with:
  - New Dog implementation
  - `gt fleet` subcommand
  - Documentation updates
- [ ] Test scenarios:
  - Cold start (no convoys running)
  - At capacity (max parallel reached)
  - Convoy completion (should spawn next)
  - All plans complete (should sleep indefinitely)
- [ ] Update cipherphall `docs/ground-state-recovery.md` with final architecture
- [ ] Deprecate TypeScript fleet-scheduler once Go version stable

## Target Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Daemon heartbeat (every 5 min)                                 │
│       │                                                         │
│       ▼                                                         │
│  Boot (Dog) ──► checks Deacon                                   │
│       │                                                         │
│       ▼                                                         │
│  [SHEPHERD] ──► checks convoy slots                             │
│  (name TBD)    - gt convoy list --json                          │
│       │        - Count active < max_parallel?                   │
│       │        - Any eligible plans?                            │
│       ▼                                                         │
│  If slots available:                                            │
│       gt formula run <highest-priority-eligible-plan>           │
│  If at capacity or no eligible:                                 │
│       Sleep with backoff (5m → 10m → 20m → max 1h)              │
└─────────────────────────────────────────────────────────────────┘
```

## Gastown Files to Modify

```
gastown/
├── cmd/gt/
│   └── fleet.go              # New: gt fleet subcommand
├── internal/
│   ├── daemon/
│   │   └── heartbeat.go      # Add fleet dog to heartbeat loop
│   ├── dogs/
│   │   ├── boot.go           # Reference implementation
│   │   └── shepherd.go       # New: fleet dog (name TBD)
│   └── convoy/
│       └── slots.go          # New: convoy slot management
└── docs/
    └── fleet.md              # New: fleet documentation
```

## Notes

- This requires changes to Gastown itself (Go codebase)
- May need coordination with Steve/upstream if using shared Gastown
- The TypeScript fleet-scheduler.ts remains as fallback/reference implementation
- Dog naming candidates: SHEPHERD (herds convoys), HOUND (tracks work), SCRAPPER (junkyard mutt)
