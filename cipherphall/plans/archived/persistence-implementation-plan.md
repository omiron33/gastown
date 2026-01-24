> Archived on 2026-01-12. Superseded by the merged portfolio in plans/master-plan-planner.md.

# Persistence Implementation Plan

## Outcomes
- Migrations apply cleanly to create the cipherphall schema.
- CRUD APIs exist for progression, quests, scans, and agent runs.
- Rust sidecar exposes persistence commands to the UI.
- Failure handling and retries are surfaced to UI.

## Scope
### In scope
- Migration runner and DB bootstrap logic.
- Player progression and quest state persistence.
- Repo scan snapshots and agent run logs.
- Retention pruning for snapshots/event logs.
- Seed data for onboarding quest templates.
### Out of scope
- Cloud sync and multi-user profiles.

## Assumptions & Constraints
- DATABASE_URL available via RepoSeed env.
- Local Postgres is reachable.
- Schema aligns with docs/postgres-schema-mvp.md.
- UI calls persistence via Tauri commands.

## Dependencies
- docs/postgres-schema-mvp.md
- docs/rust-data-access-layer.md
- docs/db-bootstrap-flow.md
- docs/quest-data-model.md

## Execution Phases
### Phase 1 – Discovery 🟡
- [x] Confirm DB connection parameters and env loading.
- [x] Review schema design and adjust for runtime needs.
- [x] Decide migration tool and file layout.
- [x] Confirm retention rules for snapshots and event logs.
- [x] Inventory which UI commands need persistence hooks.
- [x] Identify seed data needed for onboarding quests.
- [x] Confirm data shape for quest/progression JSON fields.
### Phase 2 – Design/Architecture 🟡
- [x] Define migration ordering and versioning.
- [x] Define Rust data layer interfaces and error mapping.
- [x] Define DB bootstrap flow and health reporting.
- [x] Define persistence command API for UI.
- [x] Define seed data strategy for onboarding quests.
- [x] Define retention pruning approach and triggers.
- [x] Define transaction boundaries for reward application.
### Phase 3 – Implementation 🟡
- [x] Implement migration runner and DB bootstrap.
- [x] Implement CRUD for progression and quest state.
- [x] Implement snapshot storage for city entities.
- [x] Implement agent run + event log persistence.
- [x] Implement retention pruning utilities.
- [x] Add seed data insertion for quest templates.
- [x] Expose persistence commands to UI.
### Phase 4 – Validation 🟡
- [x] Apply migrations on fresh database.
- [x] Exercise CRUD with scripted tests.
- [x] Verify save/load through UI commands.
- [x] Simulate DB failure and confirm error surface.
- [x] Validate retention pruning on mock data.

## Risks & Mitigations
- **Risk:** Schema changes require data migration. **Mitigation:** Keep schema modular and seed minimal data.
- **Risk:** Local DB unavailable blocks app startup. **Mitigation:** Surface clear error + retry UI.

## Open Questions
- Retention window for event logs.
- Whether snapshots should be compressed or delta-based.

## Task Backlog
- Add migration validation and rollback tooling.
- Add backup/restore CLI for local DB.

## Parallel / Unblock Options
- Prototype SQL queries while migration runner is built.
