# Persistence Connection Notes (Omi-DB)

## Source
- docker container `omi-db` env (values redacted).

## Relevant Keys Present
- POSTGRES_DB
- POSTGRES_USER
- POSTGRES_PASSWORD

## Usage Notes
- Use DATABASE_URL or individual POSTGRES_* variables to connect.
- Do not print or log credential values.
- Tauri loads `.env` at startup via dotenvy.
