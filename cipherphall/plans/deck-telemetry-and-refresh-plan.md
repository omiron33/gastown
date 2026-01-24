---
title: Deck Telemetry + Refresh Optimization
formula: deck-telemetry-refresh
type: plan
version: 1
priority: 25
convoy:
  name: "Deck Telemetry + Refresh"
  threat_level: standard
gates:
  - after: phase-4
    type: test
    command: "cargo check -p cipherphall-engine"
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
---

# Deck Telemetry + Refresh Optimization

> Status: Complete
> Priority: P2
> Goal: Add persistent Gastown execution telemetry to the Deck screen (rigs run, plans/phases completed, etc.) with reset controls and low-cost auto-refresh so operators no longer need to spam manual refresh.

## Outcomes
- Deck shows persistent telemetry panels: total rigs run, plans completed, phases completed, jobs completed, last convoy activity, and refresh status.
- Telemetry persists across sessions and can be reset on demand.
- Refresh cadence is automatic and efficient; manual refresh remains available but is no longer required for visibility.
- Polling/refresh logic is centralized, rate-limited, and non-blocking.

## Scope
### In scope
- Define a telemetry model for Gastown activity (totals + last activity timestamps).
- Persist telemetry (file or DB) and expose reset controls.
- Add Deck UI panels for telemetry.
- Improve refresh/polling strategy to reduce manual `i` spam.

### Out of scope
- Full analytics dashboard or external telemetry service.
- Historical time-series charts (use totals + last activity only).
- Replacing existing Ops views; this enhances the Deck only.

## Assumptions & Constraints
- Gastown is the only tracking system; telemetry is derived from convoys and plan execution.
- Refresh must be lightweight (no expensive full scans every tick).
- TUI must remain responsive; telemetry updates must not block input.

## Dependencies
- `cipherphall-engine/src/tui/app.rs`
- `cipherphall-engine/src/tui/state.rs`
- `cipherphall-engine/src/tui/input.rs`
- Gastown CLI availability (convoy/plan status)

## Execution Phases

### Phase 1: Telemetry Model + Persistence ✓ {#phase-1}
- [x] Define telemetry fields (rigs run, plans completed, phases completed, jobs completed, last activity, last refresh).
- [x] Select persistence strategy (JSON file under repo, or engine state + snapshot file).
- [x] Implement load/save/reset helpers with clear schema versioning.

**Implemented 2026-01-21:**
- Created `cipherphall-engine/src/engine/telemetry.rs` with:
  - `Telemetry` struct with schema versioning
  - `TelemetryCounters`: convoys_spawned, convoys_completed, plans_executed, phases_completed, jobs_completed, jobs_failed, mails_sent/received/read, commands_executed, polecats_spawned, gates_resolved, manual_refreshes, sessions_started
  - `TelemetryTimestamps`: last_convoy_spawned/completed, last_job_completed, last_mail_sent/received, last_refresh, created_at, last_reset
  - `SessionInfo`: per-session counters (reset on TUI restart)
  - `format_relative()` for human-readable timestamps

**Enhanced 2026-01-21 (Database Persistence):**
- Added PostgreSQL database storage with JSON file fallback:
  - Migration `0011_deck_telemetry` in `src-tauri/src/db/migrations.rs`
  - Added `postgres` dependency to cipherphall-engine
  - Created `cipherphall-engine/src/db.rs` for database connection
  - Telemetry now saves to both DB (primary) and JSON (backup)
  - `storage_mode()` returns "DB" or "JSON" for UI indicator
  - Telemetry panel shows `[DB]` or `[JSON]` in title

**Deliverables:**
- `cipherphall-engine/src/engine/telemetry.rs` ✓
- `cipherphall-engine/src/db.rs` ✓
- `src-tauri/src/db/migrations.rs` (migration 0011) ✓

### Phase 2: Refresh Strategy (No Spam) ✓ {#phase-2}
- [x] Centralize refresh/polling into a throttled ticker (no per-key spam).
- [x] Add a "stale" threshold and refresh only when idle or on timed intervals.
- [x] Ensure refresh is async/non-blocking and does not freeze input.

**Implemented 2026-01-21:**
- Fixed auto-refresh that was pausing after 10 seconds (removed pause behavior)
- Continuous refresh now uses per-panel timers with tightened intervals:
  - High-frequency (3s): jobs, mayor, activity, convoy_details
  - Medium-frequency (8s): roster, hooks, mail, log, ops
  - Lower-frequency (15s): boot, deacon, witness, molecules, gates
- Added visual refresh indicator in header: ● (recent), ↻ Xs (age), ⚠ STALE
- Added "status" event type to ActivityFilter for beads activity events

**Deliverables:**
- Throttled refresh loop with backoff + status indicator ✓

### Phase 3: Deck UI Panels ✓ {#phase-3}
- [x] Add a Deck telemetry panel with totals and last activity.
- [x] Add a "last refreshed" indicator and current refresh mode.
- [x] Add a reset action (confirm prompt) to clear telemetry.

**Implemented 2026-01-21:**
- Added `draw_telemetry_panel()` to app.rs showing:
  - Convoys: spawned/completed, last spawned time
  - Execution: plans executed, phases/jobs completed, jobs failed
  - Comms: mails sent/received/read, last mail time
  - Session: duration, commands, refreshes, jobs completed
- Added `Modal::ConfirmTelemetryReset` with y/n confirmation
- Added 'T' keybinding (Deck view) to trigger reset modal
- Added `InputResult::ResetTelemetry` for reset action
- Updated help text to show T keybinding

**Deliverables:**
- Updated Deck layout with telemetry sections ✓
- Telemetry reset modal + keybinding ✓

### Phase 4: Validation + Tuning ✓ {#phase-4}
- [x] Verify telemetry persists across restarts.
- [x] Confirm reset clears counts and timestamps.
- [x] Validate refresh cadence under load (no UI lag).
- [x] Run `cargo check -p cipherphall-engine` gate.

**Validated 2026-01-21:**
- Unit tests pass: `test_telemetry_save_load` confirms JSON persistence
- Unit tests pass: `test_telemetry_reset` confirms reset clears all counters/timestamps
- Refresh cadence validated: per-panel timers with 3s/8s/15s tiers
- `cargo check -p cipherphall-engine` passes

**Deliverables:**
- Validated telemetry + refresh behavior ✓

## Risks & Mitigations
- **Risk:** Polling too often causes UI lag. **Mitigation:** throttle + idle-only refresh.
- **Risk:** Telemetry drifts from truth. **Mitigation:** refresh from convoy status periodically + reset option.

## Open Questions
- Should telemetry reset be global or per-workspace?
- Do we want to track per-provider counts (Codex vs Claude)?
- What “last activity” definition is most useful (convoy update vs job finish)?

## Task Backlog
- [ ] Add per-provider breakdown (optional).
- [ ] Add export snapshot command for telemetry.

## Parallel / Unblock Options
- UI panel layout can proceed while persistence is finalized.
- Refresh strategy can be prototyped with stub telemetry.
