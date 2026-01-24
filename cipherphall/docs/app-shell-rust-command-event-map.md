# App Shell Rust Command + Event Map

## Purpose
Capture the minimum Rust-side commands and UI event flows needed for the app shell to bootstrap, render world/quest data, and drive agent runs without exposing raw prompts.

## Command Map (UI -> Rust)

### Bootstrap / Health
- `db_health_check()`
  - Source: `src-tauri/src/db/mod.rs`
  - Goal: ensure connection + migrations are reachable before UI boot.
  - UI uses this to gate initial loading + surface failure CTA.

### World / Repo Scan
- `scan_repos(root_path: String) -> Vec<RepoInfo>`
  - Source: `src-tauri/src/world/scanner.rs`
  - Provides repo paths + last commit epoch for world generation.
- `build_layout(repos: Vec<RepoInfo>) -> Vec<CityEntity>`
  - Source: `src-tauri/src/world/layout.rs`
  - Produces deterministic city entities tied to repo scan.

### Player / Quest / Progression
- `get_player_progression(player_id: String) -> PlayerProgression`
- `update_player_progression(player_id: String, patch) -> PlayerProgression`
- `list_active_quests(player_id: String) -> Vec<QuestInstance>`
- `update_quest_status(instance_id: String, status: QuestStatus) -> QuestInstance`
  - References: `docs/rust-data-access-layer.md`, `docs/quest-data-model.md`
  - UI uses this for HUD + quest log + reward state.

### Agent Run
- `start_agent_run(repo_path: String) -> RunId`
  - Source: `src-tauri/src/agent/runner.rs`
  - Should spawn Codex CLI per `docs/codex-cli-invocation.md`.
- `cancel_agent_run(run_id: String) -> String`
  - Cancels active run and returns status.

## Event Map (Rust -> UI)

### Agent Lifecycle
- `agent.run.started`
- `agent.run.progress`
- `agent.run.completed`
- `agent.run.failed`
  - Sources: `docs/agent-event-types.md`, `docs/agent-pipeline-design.md`
  - Payload fields in UI: `runId`, `repoId`, `timestamp`, `status`, `summary`, `error?`

### Quest / Progression Events
- `quest.offered`
- `quest.accepted`
- `quest.updated`
- `quest.completed`
- `quest.failed`
- `reward.granted`
- `progression.updated`
  - Source: `docs/quest-data-model.md`
  - Used to drive quest log, HUD updates, and reward toasts.

### World / System Events
- `world.scan.completed` (repo scan + layout ready)
- `world.snapshot.saved`
- `system.health` (db bootstrap status)
  - Source: `docs/db-bootstrap-flow.md`
  - UI uses this to transition from loading to hub/world.

## Expected Event Flows

### App Boot
1. UI invokes `db_health_check()`.
2. Rust emits `system.health` success/fail.
3. UI invokes `scan_repos()` + `build_layout()`.
4. Rust emits `world.scan.completed` with layout payload.

### Quest Update
1. UI triggers `update_quest_status()` (accept/complete/etc).
2. Rust writes quest + reward transaction.
3. Rust emits `quest.updated` + `reward.granted` + `progression.updated`.

### Agent Run
1. UI invokes `start_agent_run()`.
2. Rust emits `agent.run.started`.
3. Rust streams progress via `agent.run.progress` (summary only).
4. Completion emits `agent.run.completed` or `agent.run.failed`.

## Gaps / TODO
- Keep agent output summaries scrubbed for prompt leakage.
- Add richer progress metadata if UI needs stage buckets.
