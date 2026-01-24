---
title: Design loot crate lifecycle (spawn -> highlight -> pickup -> persist).
status: completed
bucket: Done
---

Plan item (Phase 2) from plans/diegetic-world-systems-integration-plan.md: Design loot crate lifecycle (spawn -> highlight -> pickup -> inventory merge -> persistence).

## Task
Design how loot crates are represented in world state and how they persist.

### Requirements
- Must define a persistent identifier for crates.
- Must define how crates are removed/marked as collected.

### Acceptance Criteria
- [x] Crate schema exists (id, source, contents, spawned_at, collected_at?).
- [x] Persistence approach is defined (DB table or embed in progression/world snapshot).

## Evidence
- Crate lifecycle + persistence notes documented in `docs/diegetic-integration-design.md`.
