---
title: Verify mock mode gating and Tauri mode behavior.
status: completed
bucket: Done
---

Plan item (Phase 4) from plans/diegetic-world-systems-integration-plan.md: Verify mock mode is opt-in only (`VITE_USE_MOCKS=true`) and Tauri mode behaves correctly.

## Task
Confirm browser-only dev uses mocks only when explicitly enabled and that Tauri mode uses real commands/events.

### Requirements
- Browser mode should hard-fail without mocks unless VITE_USE_MOCKS is set.
- Tauri mode should use real commands/events.

### Acceptance Criteria
- [x] Browser-only mode behaves as expected with and without VITE_USE_MOCKS.
- [x] Tauri mode works without requiring VITE_USE_MOCKS.

## Evidence
- Mock gating implemented in `src/app/tauri/client.ts`.
- Validation note in `docs/diegetic-integration-validation.md`.
