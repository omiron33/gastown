---
title: Retire web-style screens and update docs/README for diegetic gameplay.
status: completed
bucket: Done
---

Plan item (Phase 3) from plans/diegetic-world-systems-integration-plan.md: Remove/disable web-app-style screens; update README/docs to reflect diegetic-only gameplay.

## Task
Remove non-diegetic UI surfaces and ensure the world is the only entry point for gameplay.

### Requirements
- Navigation must still allow reaching all systems via POIs.
- Docs must describe interaction via world + terminals only.

### Acceptance Criteria
- [x] Hub/agent/gear panels are removed or replaced by terminal apps.
- [x] README and key docs describe the new world-first interaction model.

## Evidence
- Routes reduced to world-only in `src/App.tsx` and navigation removed in `src/app/AppShell.tsx`.
- README updated with diegetic 3D flow + terminal command guide in `README.md`.
