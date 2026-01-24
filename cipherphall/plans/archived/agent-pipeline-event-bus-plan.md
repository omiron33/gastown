> Archived on 2026-01-12. Superseded by the merged portfolio in plans/master-plan-planner.md.

# Agent Pipeline & Event Bus Plan

## Outcomes
- Tauri Rust sidecar can invoke Codex CLI + agents for a mission.
- Agent lifecycle events stream to the UI through Tauri events.
- First mission creates a new branch with a trivial README change (or note) and never touches main.
- Auto-approve runs after Streetdeck purchase.

## Scope
### In scope
- Rust command for launching agent runs and streaming status events.
- Event schema definition for started/progress/failed/completed.
- Branch naming defaults with optional override.
### Out of scope
- Full multi-agent orchestration, verifier pipelines, and complex code edits.
- Prompt exposure or advanced debugging interfaces.

## Assumptions & Constraints
- Codex CLI and agent SDK are installed and reachable on the host.
- Agent actions are limited to branch-only edits for MVP safety.

## Dependencies
- Progression system to gate auto-approve after Streetdeck purchase.
- Persistence layer to store agent runs and event history.

## Execution Phases
### Phase 1 – Discovery 🟡
- [x] Confirm Codex CLI invocation strategy and environment requirements in Rust sidecar.
- [x] Define minimal event types and payload fields for agent lifecycle.
- [x] Define safety rules for auto-approve (branch-only, rollback on failure).
### Phase 2 – Design/Architecture 🟡
- [x] Design event bus contract between Rust and React via Tauri events.
- [x] Design first mission workflow (create branch + trivial README update).
- [x] Specify branch naming default pattern with optional override.
### Phase 3 – Implementation 🟡
- [x] Implement Rust command to start agent run and emit lifecycle events.
- [x] Implement branch creation + trivial change worker for the first mission.
- [x] Wire React listeners to update quests/world state from events.
- [x] Implement auto-approve gate tied to Streetdeck ownership.
### Phase 4 – Validation 🟡
- [x] Run a dry-run agent mission and verify events reach the UI.
- [x] Confirm repo safety: no main writes, rollback on failure.
- [x] Verify UI shows progress without exposing raw prompts.

## Risks & Mitigations
- **Risk:** Codex CLI availability varies across machines. **Mitigation:** detect and surface a clear setup error with fallback instructions.
- **Risk:** Agent edits feel disconnected from gameplay. **Mitigation:** tie event outcomes to visible world modifiers and rewards.

## Open Questions
- Exact retry policy for failed agent runs.
- How to represent agent progress diegetically in the world UI.

## Task Backlog
- Add verifier step (tests/lint) and reviewer summary after the first mission.
- Add multi-agent concurrency with queueing.

## Parallel / Unblock Options
- Mock event stream to prototype UI reactions.
- Implement branch naming UI early to unblock mission flow.
