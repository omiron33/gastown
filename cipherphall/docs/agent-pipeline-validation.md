# Agent Pipeline Validation Notes

## Dry Run + UI Updates
- Start/cancel controls in `AgentRunScreen` surface agent events.
- Mock runs inject an `agent.run.started` event when Tauri is absent.

## Branch Safety
- Runner always creates a new branch and never writes to main.
- Failure path checks out the original branch and deletes the run branch.

## Prompt Hiding
- Event payload scrubbing removes prompt/message fields before UI state updates.

## Rollback
- Failed branch workflow rolls back to the original branch and removes the run branch.

## Timeout/Error Surfacing
- Runner reads `AGENT_MAX_SECONDS` and fails if exceeded.
- Failures emit `agent.run.failed` with error details.
