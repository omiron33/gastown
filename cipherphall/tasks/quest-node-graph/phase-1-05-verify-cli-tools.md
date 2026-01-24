---
title: Verify omi-neuron CLI tools work
status: todo
bucket: To-Do
priority: 2
depends_on:
  - phase-1-03-run-migrations
  - phase-1-04-configure-openai
plan: plans/quest-node-graph-plan.md
phase: 1
labels:
  - Feature:QuestForge
  - Phase:Infrastructure
  - Assignee:CodingAgent
assignee: CodingAgent
---

Verify the omi-neuron CLI tools work correctly with our setup.

## Acceptance Criteria
- [ ] `omi-neuron --help` shows available commands
- [ ] `omi-neuron db:status` confirms database connection
- [ ] `omi-neuron config:show` displays configuration
- [ ] Document useful CLI commands for quest authoring

## CLI Commands to Test
```bash
npx omi-neuron --help
npx omi-neuron db:status
npx omi-neuron config:show
npx omi-neuron analyze --help
```

## Notes
- 2026-01-13: Task created.
