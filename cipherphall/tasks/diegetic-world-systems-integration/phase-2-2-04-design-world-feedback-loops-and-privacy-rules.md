---
title: Design world feedback loops (markers/lights/modifiers) and privacy rules.
status: completed
bucket: Done
---

Plan item (Phase 2) from plans/diegetic-world-systems-integration-plan.md: Design world feedback loops (lights/markers/modifiers) and privacy rules (no prompt leakage).

## Task
Define how terminal actions and events manifest back into the world visually and how we prevent leaking raw prompts.

### Requirements
- World feedback must be tangible (lights, markers, world modifiers, NPC barks).
- Agent output must be sanitized and summarized before display/persistence.

### Acceptance Criteria
- [x] World feedback mapping exists (event -> visual signal).
- [x] Privacy rules exist for terminal outputs and event payloads.

## Evidence
- World feedback + privacy rules documented in `docs/diegetic-integration-design.md`.
