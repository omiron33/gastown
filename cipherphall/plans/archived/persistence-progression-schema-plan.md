> Archived on 2026-01-12. Superseded by the merged portfolio in plans/master-plan-planner.md.

# Persistence & Progression Schema Plan

## Outcomes
- Cipherphall uses omi-db Postgres with a dedicated `cipherphall` database.
- Progression, quests, world snapshots, repos, and agent runs persist locally.
- Rust sidecar provides a clean data access layer for the UI and systems.

## Scope
### In scope
- Database bootstrap + migrations for MVP entities.
- Rust data access layer (queries, inserts, updates).
- Persistence for quest state, player progression, repo scans, and agent runs.
### Out of scope
- Multi-user profiles or cloud sync.
- Analytics or external telemetry pipelines.

## Assumptions & Constraints
- Use omi-db Docker creds without printing secrets.
- Single-player local profile stored in one schema.

## Dependencies
- omi-db container running locally.
- Plan definitions for world entities and quest/progression fields.

## Execution Phases
### Phase 1 – Discovery 🟡
- [x] Confirm omi-db connection details from Docker.
- [x] Define MVP entity list and relationships (player, quest, repo, city entity, agent run).
- [x] Define retention rules for event logs and scan history.
### Phase 2 – Design/Architecture 🟡
- [x] Design Postgres schema + migrations for all MVP entities.
- [x] Design Rust data access layer interfaces and transaction boundaries.
- [x] Design DB bootstrap flow to create cipherphall database if missing.
### Phase 3 – Implementation 🟡
- [x] Implement migration runner and bootstrap against omi-db.
- [x] Implement CRUD for player progression and quest state.
- [x] Persist repo scans and city entity snapshots.
- [x] Persist agent runs + event history for audit.
### Phase 4 – Validation 🟡
- [x] Verify migrations apply cleanly on a fresh database.
- [x] Validate save/load for progression and quest state.
- [x] Smoke test DB access from Tauri Rust sidecar.

## Risks & Mitigations
- **Risk:** Database bootstrap fails silently. **Mitigation:** explicit health checks and clear error messaging.
- **Risk:** Schema churn slows iteration. **Mitigation:** keep MVP schema minimal and modular.

## Open Questions
- Whether to store full scan history or only latest snapshot for each repo.
- How much agent event detail to retain long-term.

## Task Backlog
- Add migration validation tooling and lint checks.
- Add backup/restore script for local DB.

## Parallel / Unblock Options
- Draft schema diagrams while Rust layer is built.
- Prototype queries with psql to validate access patterns.
