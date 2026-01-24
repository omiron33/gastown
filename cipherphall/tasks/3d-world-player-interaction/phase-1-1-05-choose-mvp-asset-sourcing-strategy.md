---
title: Choose MVP asset sourcing strategy (vendor CC0 + procedural fallbacks).
status: completed
bucket: Done
---

Plan item (Phase 1) from plans/3d-world-player-interaction-plan.md: Choose an MVP asset sourcing strategy (open-source packs + procedural placeholders).

## Task
Lock down the asset sourcing strategy so art does not block gameplay implementation.

### Requirements
- Use vendored CC0/open assets in-repo so the game runs out of the box.
- Maintain procedural placeholder meshes for any missing ids.
- Record licensing/source notes per pack.

### Acceptance Criteria
- [x] Asset sourcing rules are written down (doc or plan note).
- [x] Target directory structure is agreed (`assets/third_party/<pack_name>/*` + LICENSE + SOURCE.md).

## Evidence
- Asset sourcing decision in `docs/3d-world-interaction-discovery.md`.
