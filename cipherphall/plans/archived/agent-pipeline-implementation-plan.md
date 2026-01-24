> **ARCHIVED:** 2026-01-20 — All phases complete. See master-plan-planner.md for current status.

# Agent Pipeline Implementation Plan

## Outcomes
- Agent runs can be started from UI and emit lifecycle events.
- First mission branch workflow works end-to-end.
- Auto-approve gating respects Streetdeck ownership.
- UI progress updates are diegetic and prompt-free.

## Scope
### In scope
- Rust command to spawn Codex CLI.
- Event bus bridge to UI.
- Branch-only workflow for first mission.
- Auto-approve gate for Streetdeck ownership.
- Event persistence for lifecycle updates.
### Out of scope
- Multi-agent concurrency.
- Advanced verifier/reviewer chain.

## Assumptions & Constraints
- CODEX_CLI_CMD is available in environment.

## Dependencies
- docs/codex-cli-invocation.md
- docs/agent-event-types.md
- docs/agent-safety-rules.md

## Execution Phases
### Phase 1 – Discovery ✅
- [x] Verify Codex CLI availability and config.
- [x] Review event bus payload requirements.
- [x] Define first mission repo safety constraints.
- [x] Confirm auto-approve gate conditions.
- [x] Identify UI hooks for agent progress.
### Phase 2 – Design/Architecture ✅
- [x] Define Rust command signatures for agent runs.
- [x] Define UI progress states and mapping.
- [x] Define branch naming and rollback policy.
- [x] Define event persistence policy.
- [x] Define failure/timeout behavior for agent runs.
### Phase 3 – Implementation ✅
- [x] Implement Rust agent runner and event emission.
- [x] Implement branch creation worker.
- [x] Wire UI listeners and state updates.
- [x] Implement auto-approve gate in run workflow.
- [x] Persist agent run lifecycle events.
### Phase 4 – Validation ✅
- [x] Dry-run agent mission and verify UI updates.
- [x] Verify no main branch writes.
- [x] Verify prompts are hidden by default.
- [x] Verify rollback on failure.
- [x] Verify timeouts and error states surface in UI.

## Risks & Mitigations
- **Risk:** Agent execution fails due to missing credentials. **Mitigation:** Surface clear setup errors and disable run button.

## Open Questions
- Retry policy for failed agent runs.
- Diegetic UI representation of progress.

## Task Backlog
- Add verifier and reviewer stages.

## Parallel / Unblock Options
- Mock event stream for UI prototyping.
