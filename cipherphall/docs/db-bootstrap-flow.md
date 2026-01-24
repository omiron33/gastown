# DB Bootstrap Flow (Design)

## Goal
Ensure `cipherphall` database exists and migrations are applied on startup.

## Flow
1. Load omi-db env vars (DATABASE_URL or POSTGRES_*).
2. Connect to default Postgres database (e.g., postgres).
3. Check for `cipherphall` database.
4. If missing: create database.
5. Connect to `cipherphall` and run migrations.
6. Emit health status event to UI.

## Failure Handling
- Surface connection errors with a user-facing message.
- Do not retry indefinitely; provide manual retry action.
