# Persistence Discovery Notes

## Connection + Env
- `DATABASE_URL` is required for DB access.
- Health check now pings the database and applies migrations.

## Schema Alignment
- Tables reflect `docs/postgres-schema-mvp.md` with JSONB fields.
- Quest instances include location + NPC columns for overlays.

## Retention Rules
- Snapshot and event log retention TBD; currently no pruning is applied.

## UI Command Inventory
- UI uses `get_player_progression`, `update_player_progression`, `list_active_quests`, `update_quest_status`.
- World snapshots can be stored via `save_world_snapshot`.
