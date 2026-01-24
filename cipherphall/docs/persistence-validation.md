# Persistence Validation Notes

## Migrations
- `db_health_check` applies the initial migration on startup.
- `schema_migrations` tracks the applied version.

## CRUD Paths
- `get_player_progression` initializes defaults when missing.
- `update_player_progression` merges patch fields into JSONB.
- `list_active_quests` returns offered/active quests and objectives.

## Failure Handling
- Missing `DATABASE_URL` surfaces as a health check error.
- DB errors bubble through command envelopes.
