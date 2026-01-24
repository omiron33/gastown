---
title: Define asset sourcing and placeholder rules (ids, fallbacks, licensing).
status: completed
bucket: Done
---

Plan item (Phase 2) from plans/3d-world-player-interaction-plan.md: Define asset sourcing/placeholder rules (manifest ids, fallback meshes, licensing notes).

## Task
Define how asset ids map to runtime entities and what happens when a mesh is missing.

### Requirements
- Document the required asset ids for terminals/NPCs/crates/gates.
- Define fallback mesh rules for missing assets (never crash; always render something).
- Document licensing requirements for third-party assets.

### Acceptance Criteria
- [x] Asset id mapping rules exist and are consistent with the manifest.
- [x] Placeholder fallback rules are defined and implemented plan is clear.

## Evidence
- Asset mapping + fallback rules in `docs/3d-world-interaction-design.md`.
