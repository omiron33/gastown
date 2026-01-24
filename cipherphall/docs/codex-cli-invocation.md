# Codex CLI Invocation Strategy

## Entry Point
- Use `CODEX_CLI_CMD` from environment for invocation.
- Fallback to `codex` if not set.

## Environment Requirements
- `OPENAI_API_KEY` required.
- `CODEX_BRIDGE_URL` optional for bridge mode.
- `LOCAL_RUNNER_CMD` optional for local runner selection.
- `CODEX_RUN_ARGS` required; supports `{repo_path}` and `{run_id}` placeholders.
- `CODEX_RUN_PROMPT` required; supports `{repo_path}` and `{run_id}` placeholders.
- `CODEX_AUTO_APPROVE` is set to `true|false` for the run.

## Rust Sidecar Notes
- Spawn Codex CLI as a child process.
- Stream sanitized stdout/stderr into the event bus as `agent.run.progress`.
- Enforce timeouts from `AGENT_MAX_SECONDS` (seconds).
