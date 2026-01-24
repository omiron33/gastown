---
title: Run neuron database migrations
status: todo
bucket: To-Do
priority: 1
depends_on:
  - phase-1-02-setup-docker-postgres
plan: plans/quest-node-graph-plan.md
phase: 1
labels:
  - Feature:QuestForge
  - Phase:Infrastructure
  - Assignee:CodingAgent
assignee: CodingAgent
---

Run the neuron schema migrations to create required tables.

## Acceptance Criteria
- [ ] Run `omi-neuron migrate:up` or equivalent
- [ ] Verify tables created: nodes, edges, clusters, embeddings, etc.
- [ ] Document migration commands
- [ ] Verify pgvector extension is enabled

## Commands
```bash
npx omi-neuron migrate:up
```

## Expected Tables
- nodes (with vector embedding column)
- edges (with confidence scores)
- clusters
- analysis_jobs
- settings

## Notes
- 2026-01-13: Task created.
