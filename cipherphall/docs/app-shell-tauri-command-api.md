# App Shell Tauri Command API & Response Types

## Purpose
Define the minimum Tauri command surface (UI -> Rust) and typed response envelopes for the app shell MVP.

## Naming + Conventions
- Commands are snake_case on Rust, invoked by UI using the same name.
- All command responses use a shared envelope for consistent error handling.
- No raw prompt text in payloads.

## Response Envelope
### Type (shared)
- `CommandResult<T>`
  - `ok` (bool)
  - `data` (T | null)
  - `error` (CommandError | null)
  - `meta` (CommandMeta | null)

### Error
- `CommandError`
  - `code` (string) // machine-readable
  - `message` (string)
  - `detail` (string | null)

### Meta
- `CommandMeta`
  - `request_id` (string)
  - `timestamp` (string, ISO-8601)

## Command Surface

### 1) Bootstrap / Health
- `db_health_check()` -> `CommandResult<HealthStatus>`
  - Purpose: gate app boot and show retry CTA.

### 2) World / Repo Scan
- `scan_repos(root_path: String)` -> `CommandResult<RepoScanResult>`
  - Purpose: enumerate repos and commit activity.
- `build_layout(repos: Vec<RepoInfo>)` -> `CommandResult<WorldLayoutResult>`
  - Purpose: deterministic city entity layout from repo scan.

### 3) Player / Quest / Progression
- `get_player_progression(player_id: String)` -> `CommandResult<PlayerProgression>`
- `update_player_progression(player_id: String, patch: ProgressionPatch)` -> `CommandResult<PlayerProgression>`
- `list_active_quests(player_id: String)` -> `CommandResult<Vec<QuestInstance>>`
- `update_quest_status(instance_id: String, status: QuestStatus)` -> `CommandResult<QuestInstance>`

### 4) Agent Run
- `start_agent_run(repo_path: String)` -> `CommandResult<AgentRunStart>`
- `cancel_agent_run(run_id: String)` -> `CommandResult<AgentRunCancel>`

## Response Types

### Health
- `HealthStatus`
  - `ok` (bool)
  - `db_version` (string | null)
  - `migrations_ok` (bool)
  - `message` (string | null)

### Repo Scan
- `RepoInfo`
  - `id` (string)
  - `path` (string)
  - `name` (string)
  - `last_commit_epoch` (number)
  - `activity_tier` (string: low | medium | high)

- `RepoScanResult`
  - `root_path` (string)
  - `scan_id` (string)
  - `scanned_at` (string, ISO-8601)
  - `repos` (RepoInfo[])

### World Layout
- `CityTransform`
  - `position` (object: x/y/z number)
  - `rotation` (object: x/y/z number)
  - `scale` (object: x/y/z number)

- `CityEntity`
  - `id` (string)
  - `type` (string: building | prop | npc | marker)
  - `repo_id` (string | null)
  - `district_id` (string)
  - `transform` (CityTransform)
  - `state` (object)

- `WorldLayoutResult`
  - `world_state_id` (string)
  - `seed` (string)
  - `generated_at` (string, ISO-8601)
  - `entities` (CityEntity[])

### Progression
- `ProgressionPatch`
  - `xp_delta` (number | null)
  - `creds_delta` (number | null)
  - `quest_flags` (object | null)
  - `stats` (object | null)
  - `deck` (object | null)
  - `inventory_add` (array | null)
  - `inventory_remove` (array | null)

- `PlayerProgression`
  - See `docs/quest-data-model.md` for full field list.

### Quest
- `QuestStatus`
  - offered | accepted | active | success | failed | abandoned | expired

- `QuestInstance`
  - See `docs/quest-data-model.md` for full field list.

### Agent Run
- `AgentRunStart`
  - `run_id` (string)
  - `repo_path` (string)
  - `started_at` (string, ISO-8601)

- `AgentRunCancel`
  - `run_id` (string)
  - `status` (string: cancelled | not_found | already_finished)

## Type Mapping Notes
- Rust structs should mirror the JSON shapes above.
- UI uses TypeScript interfaces that match these names for `invoke()` calls.
- All commands must return a `CommandResult<T>` even on error (no thrown errors).
