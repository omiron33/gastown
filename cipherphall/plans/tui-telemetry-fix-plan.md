---
title: "TUI Telemetry Fix and Test Coverage"
formula: "tui-telemetry-fix"
type: gastown-plan
version: 1
priority: 28
status: active
rig: cipherphall
convoy:
  name: "TUI Telemetry Fix"
  threat_level: "standard"
gates:
  - after: phase-2
    type: test
    command: "cargo test -p cipherphall-engine telemetry"
  - after: phase-4
    type: test
    command: "cargo test -p cipherphall-engine --lib"
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
---

# TUI Telemetry Fix and Test Coverage

> Status: Active
> Priority: P2
> Created: 2026-01-24
> Goal: Fix TUI telemetry event tracking and add comprehensive automated test suite

## Outcomes

- All telemetry events are tracked correctly (session time, convoy lifecycle, mail, job events)
- Automated test suite verifies telemetry tracking for all event types
- Integration with rig-dashboard skill tracks dashboard view events
- Test functions simulate real usage patterns and validate counters/timestamps

## Scope

### In scope

- Fix missing telemetry tracking calls in app.rs and input.rs
- Add telemetry tracking for phase completion, gate resolution, polecat spawning
- Create comprehensive test suite in telemetry.rs
- Add integration tests that simulate TUI usage patterns
- Track dashboard view events (summary/focus/reminder)
- Verify session duration tracking
- Add test utilities for time-based assertions

### Out of scope

- UI changes to telemetry display panels (already implemented in deck-telemetry-and-refresh-plan)
- Database migration changes (schema already exists)
- Historical telemetry export features
- Per-provider telemetry breakdown

## Assumptions & Constraints

- Telemetry tracking must be non-blocking and not impact TUI performance
- All tracking calls should be fire-and-forget (no error propagation)
- Database persistence is already implemented with JSON fallback
- Test suite must run without requiring database connection

## Dependencies

- `cipherphall-engine/src/engine/telemetry.rs` - Core telemetry implementation
- `cipherphall-engine/src/tui/app.rs` - Main app event loop
- `cipherphall-engine/src/tui/input.rs` - Input handling and command dispatch
- `cipherphall-engine/src/tui/state.rs` - Application state
- `cipherphall-engine/src/db.rs` - Database connection utilities

## Execution Phases

### Phase 1: Telemetry Gap Analysis and Investigation {#phase-1} - COMPLETE

**Autonomy Level:** High (Agent can investigate and document findings)

- [x] Audit all telemetry record_* methods in telemetry.rs
- [x] Search app.rs for missing tracking calls (phases, gates, polecats, commands)
- [x] Search input.rs for command execution tracking gaps
- [x] Document where each event type should be tracked
- [x] Create tracking coverage matrix:
  - [x] Convoy spawned/completed - DONE (duplicated in 2 places)
  - [x] Plan executed - DONE
  - [x] Phase completed - METHOD EXISTS, NEVER CALLED
  - [x] Job completed/failed - DONE
  - [x] Mail sent/received/read - PARTIAL (read missing)
  - [x] Polecat spawned - METHOD EXISTS, DETECTION LOGIC MISSING
  - [x] Gate resolved - METHOD EXISTS, NEVER CALLED
  - [x] Commands executed - DONE
  - [x] Manual refreshes - DONE
  - [x] Dashboard views - METHOD EXISTS, NEVER CALLED

**Analysis Results (2026-01-25):**

| Gap | Priority | Fix Complexity |
|-----|----------|----------------|
| Mail read | High | 1 line (app.rs:3034) |
| Dashboard views | High | 5 lines (app.rs:1109) |
| Gate resolved | Medium | 1 line (app.rs:2338) |
| Phase completion | Medium | Complex (molecules monitoring) |
| Polecat spawning | Medium | Complex (roster comparison) |
| Duplicate convoy tracking | Medium | Consolidation (app.rs:1642,1647) |

**Quick Wins (3 fixes, minimal lines):**
1. `record_mail_read()` after `mail_mark_read()` succeeds
2. `record_dashboard_viewed(&type)` when `OpenDashboard` handled
3. `record_gate_resolved()` on successful `/gate resolve`

**Complex Fixes (2 fixes, need detection logic):**
1. Phase completion - monitor molecules for status changes
2. Polecat spawning - compare old vs new roster

**Deliverables:**
- [x] Findings documented in plan (above)
- [x] List of missing tracking call locations with line numbers

### Phase 2: Fix Missing Telemetry Tracking {#phase-2}

**Autonomy Level:** High (Agent implements fixes based on Phase 1 findings)

- [ ] Add convoy lifecycle tracking:
  - [ ] Track convoy spawned when detected in gastown output
  - [ ] Track convoy completed when status shows complete
- [ ] Add plan/phase/gate tracking:
  - [ ] Track plan executed when formula starts
  - [ ] Track phase completed when phase status updates
  - [ ] Track gate resolved when gate check passes
- [ ] Add polecat tracking:
  - [ ] Track polecat spawned when new polecat detected in roster
- [ ] Add mail tracking improvements:
  - [ ] Track mail read when mail is opened/viewed
  - [ ] Verify mail sent/received tracking
- [ ] Add command tracking:
  - [ ] Track all command executions from input.rs
  - [ ] Track manual refresh commands (i/r keys)
- [ ] Add dashboard tracking:
  - [ ] Track dashboard views (summary/focus/reminder)
  - [ ] Add telemetry method: `record_dashboard_viewed(type: &str)`
- [ ] Add session tracking improvements:
  - [ ] Verify session duration calculation
  - [ ] Track session command counts

**Technical Notes:**
- Use pattern matching on GastownSnapshot updates to detect events
- Track events in handle_key_event() and process_input() functions
- Ensure tracking calls don't block or panic
- Use telemetry.save() periodically (already implemented in save timer)

**Deliverables:**
- Updated `cipherphall-engine/src/tui/app.rs` with all tracking calls
- Updated `cipherphall-engine/src/tui/input.rs` with command tracking
- Updated `cipherphall-engine/src/engine/telemetry.rs` with new methods if needed
- All existing unit tests still pass

**Gate:** `cargo test -p cipherphall-engine telemetry` must pass

### Phase 3: Automated Test Suite {#phase-3}

**Autonomy Level:** High (Agent implements comprehensive tests)

- [ ] Create test utilities module in telemetry.rs:
  - [ ] Test helper: `mock_telemetry()` - creates fresh telemetry instance
  - [ ] Test helper: `advance_time(seconds)` - simulates time passage
  - [ ] Test helper: `verify_counter(telemetry, counter_name, expected)` - asserts counter value
  - [ ] Test helper: `verify_timestamp_recent(timestamp, within_seconds)` - asserts timestamp freshness
- [ ] Add counter increment tests:
  - [ ] `test_record_convoy_lifecycle()` - spawned/completed counters and timestamps
  - [ ] `test_record_plan_phase_gate()` - plan/phase/gate counters
  - [ ] `test_record_job_lifecycle()` - job completed/failed counters
  - [ ] `test_record_mail_lifecycle()` - mail sent/received/read counters
  - [ ] `test_record_polecat_spawned()` - polecat counter
  - [ ] `test_record_command_execution()` - command counter
  - [ ] `test_record_manual_refresh()` - refresh counter
  - [ ] `test_record_dashboard_viewed()` - dashboard view tracking
- [ ] Add timestamp verification tests:
  - [ ] `test_timestamps_updated_on_events()` - verify last_* timestamps update
  - [ ] `test_timestamp_ordering()` - verify timestamps increase monotonically
  - [ ] `test_format_relative_time()` - verify human-readable formatting
- [ ] Add session tracking tests:
  - [ ] `test_session_duration_calculation()` - verify duration is accurate
  - [ ] `test_session_counters_reset_on_load()` - verify session isolation
  - [ ] `test_session_vs_lifetime_counters()` - verify session counters don't affect lifetime
- [ ] Add persistence tests:
  - [ ] `test_save_load_preserves_counters()` - verify all counters persist
  - [ ] `test_save_load_preserves_timestamps()` - verify all timestamps persist
  - [ ] `test_reset_clears_all_data()` - verify reset behavior
  - [ ] `test_schema_version_migration()` - verify migration logic (future-proof)

**Test Coverage Requirements:**
- Minimum 90% coverage of telemetry.rs
- All public methods must have at least one test
- Edge cases: zero counters, missing timestamps, concurrent updates

**Deliverables:**
- 15+ unit tests in `cipherphall-engine/src/engine/telemetry.rs`
- Test utilities module for reusable helpers
- All tests pass in CI

### Phase 4: Integration Tests and Validation {#phase-4}

**Autonomy Level:** High (Agent implements integration tests)

- [ ] Create integration test module:
  - [ ] `cipherphall-engine/tests/telemetry_integration.rs`
- [ ] Add end-to-end simulation tests:
  - [ ] `test_full_convoy_lifecycle_tracking()`:
    - Simulate convoy spawn → jobs running → completion
    - Verify all related counters increment correctly
    - Verify timestamps are set in correct order
  - [ ] `test_mail_workflow_tracking()`:
    - Simulate mail received → read → response sent
    - Verify mail counters and timestamps
  - [ ] `test_session_tracking_across_restart()`:
    - Simulate TUI session → save → restart → load
    - Verify lifetime counters persist, session counters reset
    - Verify sessions_started increments
  - [ ] `test_dashboard_view_tracking()`:
    - Simulate opening summary/focus/reminder dashboards
    - Verify dashboard view events are tracked (if implemented)
  - [ ] `test_concurrent_event_tracking()`:
    - Simulate multiple events happening simultaneously
    - Verify no counter corruption or timestamp conflicts
- [ ] Add failure scenario tests:
  - [ ] `test_tracking_survives_save_failure()`:
    - Simulate save failure (read-only filesystem)
    - Verify tracking continues in-memory
  - [ ] `test_tracking_survives_malformed_load()`:
    - Simulate corrupted telemetry file
    - Verify graceful fallback to defaults
- [ ] Add performance validation:
  - [ ] `test_tracking_performance_overhead()`:
    - Simulate 1000 events tracked
    - Verify tracking completes in < 10ms total
  - [ ] `test_save_performance()`:
    - Verify save operations don't block event loop

**Validation Checklist:**
- [ ] Run full test suite: `cargo test -p cipherphall-engine --lib`
- [ ] Verify no panics in tests
- [ ] Verify tests are deterministic (no flaky tests)
- [ ] Verify tests run without database dependency
- [ ] Manual TUI testing:
  - [ ] Run TUI, perform actions, verify telemetry panel updates
  - [ ] Restart TUI, verify counters persisted
  - [ ] Reset telemetry, verify all counters cleared

**Deliverables:**
- Integration test module with 8+ tests
- All tests pass locally and in CI
- Performance benchmarks documented
- Manual validation checklist completed

**Gate:** `cargo test -p cipherphall-engine --lib` must pass

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Tracking calls miss events | High | Comprehensive code audit, integration tests |
| Performance overhead | Medium | Fire-and-forget tracking, async saves |
| Test flakiness (time-based) | Medium | Use controlled time mocking, not real time |
| Database dependency in tests | Low | Tests use JSON fallback, skip DB tests if unavailable |

## Open Questions

- Should dashboard view tracking be a separate counter per dashboard type, or single counter with type field?
- Should we track convoy pause/resume events separately?
- Should polecat tracking include polecat completion/failure?
- Do we need per-rig telemetry breakdowns?

## Task Backlog (Future Enhancements)

- [ ] Add telemetry export command (JSON/CSV)
- [ ] Add per-provider telemetry breakdown (Claude vs Codex)
- [ ] Add telemetry visualization in dashboard (charts/graphs)
- [ ] Add telemetry comparison across sessions
- [ ] Add telemetry alerts (e.g., high failure rate)

## Parallel / Unblock Options

**Safe to parallelize (worktree candidates):**
- [ ] Phase 1 investigation (read-only, no conflicts)
- [ ] Phase 3 test suite (tests/ directory, isolated)

**Must be sequential:**
- [ ] Phase 2 depends on Phase 1 findings
- [ ] Phase 4 depends on Phase 2 fixes

**Worktree strategy:**
- Main: Phase 1 investigation, Phase 2 fixes
- Worktree A: Phase 3 test suite (can start after Phase 1 findings)

**Merge order:** Phase 2 (fixes), then Phase 3 (tests)

## Integration Notes

### Rig-Dashboard Skill Integration

When rig-dashboard skill is loaded (from `.claude/skills/rig-dashboard/`):

- Track dashboard view events when user triggers `/summary`, `/focus`, `/reminder`
- Add telemetry method: `record_dashboard_viewed(dashboard_type: &str)`
- Expose dashboard view counts in telemetry panel
- Include dashboard view counts in session tracking

### TUI Keybindings

Existing telemetry keybindings (from deck-telemetry-and-refresh-plan):
- `T` (Deck view): Open telemetry reset confirmation modal
- `i` (all views): Manual refresh (already tracked)

No new keybindings needed for this plan.

## References

- `plans/deck-telemetry-and-refresh-plan.md` - Original telemetry implementation
- `cipherphall-engine/src/engine/telemetry.rs` - Core telemetry module
- `.claude/skills/rig-dashboard/` - Dashboard skill for tracking integration
