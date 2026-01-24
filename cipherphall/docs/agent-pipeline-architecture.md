# Agent Pipeline Architecture

## Rust Command Surface
- `start_agent_run(repo_path, auto_approve)` -> run_id + timestamps.
- `cancel_agent_run(run_id)` -> cancel status.

## UI Progress States
- idle -> running -> completed/failed/cancelled.
- Timeline retains last 20 agent events.

## Branch Naming + Rollback
- Branch name: `agent-run-<timestamp>`.
- On failure: checkout original branch, delete run branch.

## Event Persistence Policy
- Persist run creation and final completion in db::agent.
- Event bus emits lifecycle events to UI in real time.

## Failure/Timeout Behavior
- Missing Codex CLI fails fast with `agent.run.failed`.
- Manual cancel flag aborts run before execution.
