# Rust Data Access Layer (Design)

## Purpose
Define the Rust sidecar interfaces and transaction boundaries for persistence.

## Modules
- db::connection (pool, config)
- db::migrations (apply, status)
- db::player (get/update progression)
- db::quest (templates, instances, updates)
- db::repo (scan history, snapshots)
- db::agent (run lifecycle, event log)

## Core Interfaces (Sketch)
- `get_player_progression(player_id) -> PlayerProgression`
- `update_player_progression(player_id, patch) -> PlayerProgression`
- `list_active_quests(player_id) -> Vec<QuestInstance>`
- `update_quest_status(instance_id, status) -> QuestInstance`
- `insert_world_snapshot(snapshot) -> SnapshotId`
- `insert_city_entities(snapshot_id, entities)`
- `create_agent_run(run) -> AgentRunId`
- `append_event_log(run_id, event)`

## Transaction Boundaries
- Quest completion and reward grant in a single transaction.
- Agent run + first event log in a single transaction.
- Snapshot + city entity batch insert in a single transaction.

