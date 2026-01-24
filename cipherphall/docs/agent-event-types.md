# Agent Event Types (Minimal)

## Lifecycle Events
- agent.run.started
- agent.run.progress
- agent.run.completed
- agent.run.failed

## Payload Fields
- run_id
- repo_id
- timestamp
- status
- summary (short string)
- error (optional)

## Status Notes
- `status` may be `cancelled` even when emitted via `agent.run.failed`.
