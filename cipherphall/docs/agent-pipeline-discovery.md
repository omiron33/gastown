# Agent Pipeline Discovery Notes

## Codex CLI Availability
- Use `CODEX_CLI_CMD` if set; fallback to `codex`.
- Runner validates the CLI by invoking `--version` before starting a run.
- `CODEX_RUN_ARGS` is required for invocation and supports `{repo_path}` + `{run_id}`.
- `CODEX_RUN_PROMPT` provides the run prompt and supports the same placeholders.

## Event Bus Payloads
- Events follow `docs/agent-event-types.md`.
- Payload fields: run_id, repo_id, timestamp, status, summary, error.

## Repo Safety Constraints
- Runs operate on a new branch only.
- Failure path checks out original branch and deletes the run branch.

## Auto-Approve Gate
- Auto-approve only enabled when Streetdeck is owned.
- UI surfaces auto-approve status on the Agent Run screen.

## UI Hooks
- Agent events are captured in app state and shown on the Agent Run screen.
