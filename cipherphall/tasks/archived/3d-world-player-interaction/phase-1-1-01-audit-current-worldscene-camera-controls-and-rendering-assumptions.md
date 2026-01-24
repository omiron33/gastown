---
title: Audit current WorldScene camera, controls, and rendering assumptions.
status: completed
bucket: Done
---

Plan item (Phase 1) from plans/3d-world-player-interaction-plan.md: Audit current `WorldScene` camera, controls, and rendering assumptions.

## Task
Audit the current R3F world scene implementation and document what must change to become a "3D game first" experience.

### Requirements
- Identify which components currently behave like "web app overlays" vs "diegetic world UI".
- Identify where camera and input routing live today.

### Acceptance Criteria
- [x] A short audit note exists (doc or plan notes) describing the current camera rig, selection model, and input handlers.
- [x] Known gaps are listed (player avatar missing, click-to-move missing, terminal mode routing missing).

## Evidence
- Discovery notes in `docs/3d-world-interaction-discovery.md`.
