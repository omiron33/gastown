---
title: Gastown CLI client + mapping to Cipherphall types
status: complete
bucket: Done
---

Plan item (Phase 2) from plans/gastown-library-integration-plan.md: Implement gt/bd client wrapper and map issues/convoys/agents to Cipherphall summaries.

## Task
Build a Rust client that executes gt/bd commands, parses JSON, and maps results to JobSummary/OperationSummary/RunnerSummary + TownRoster.

### Requirements
- gt status / convoy list / convoy status / bd list / bd create / bd update supported.
- Mapping uses Cipherphall status + naming conventions.
- Town roster data available for TUI.

### Acceptance Criteria
- [x] Gastown client wrapper implemented with robust error handling.
- [x] Issues map to JobSummary with correct status mapping.
- [x] Convoys map to OperationSummary with progress counts.
- [x] Town roster data is available for TUI display.
