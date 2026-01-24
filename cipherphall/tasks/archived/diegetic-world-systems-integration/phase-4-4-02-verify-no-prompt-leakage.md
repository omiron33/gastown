---
title: Verify no prompt leakage in terminal outputs, logs, or UI state.
status: completed
bucket: Done
---

Plan item (Phase 4) from plans/diegetic-world-systems-integration-plan.md: Verify no prompt leakage in terminal output, logs, or UI state.

## Task
Validate that prompts, messages, and sensitive agent content never appear in UI or persisted event payloads.

### Requirements
- Confirm sanitization in event bridge and terminal output paths.
- Confirm persistence payloads are scrubbed.

### Acceptance Criteria
- [x] No prompt/message fields appear in UI state snapshots.
- [x] Agent progress output is summary-only and sanitized.

## Evidence
- Payload scrubbing in `src/app/state/adapters/common.ts` and `src/app/tauri/events.ts`.
- Validation note in `docs/diegetic-integration-validation.md`.
