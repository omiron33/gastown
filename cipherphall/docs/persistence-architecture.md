# Persistence Architecture Notes

## Migration Strategy
- Multi-step migrations applied via `db::migrations::apply_all`.
- `schema_migrations` table tracks applied versions.

## Data Access Layer
- `db::player` handles progression CRUD and patch merging.
- `db::quest` handles quest instance listing and status updates.
- `db::repo` handles snapshot + city entity inserts.
- `db::agent` persists agent runs, status updates, and event logs.

## Bootstrap Flow
- `db::health_check` runs ping + migrations on startup.
- Failure returns error in `db_health_check` command.

## Retention + Transactions
- Snapshot/entity inserts are executed sequentially; no pruning yet.
- Reward/quest updates should be wrapped in transactions in future.
