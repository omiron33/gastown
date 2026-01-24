---
title: Define HUD tiers and widget unlocks by deck tier (configurable at higher tiers).
status: completed
bucket: Done
---

Plan item (Phase 2) from plans/3d-world-player-interaction-plan.md: Define HUD tiers and widget unlocks by deck tier.

## Task
Define which telemetry widgets are available at each Streetdeck tier and how customization unlocks.

### Requirements
- Tier gating must be an advantage of better decks (more telemetry and more configuration).
- HUD toggle persists globally; widget configuration persists in DB.
- Tier table must cover tiers 0–5 for MVP (and note how we expand later).

### Acceptance Criteria
- [x] A tier table exists (tier -> visible widgets).
- [x] A config model exists (saved widget enable/disable list, constrained by tier).

## Evidence
- Tier table and config rules in `docs/hud-tier-matrix.md`.
