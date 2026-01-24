---
title: Configure Docker PostgreSQL with pgvector
status: todo
bucket: To-Do
priority: 1
depends_on:
  - phase-1-01-install-neuron-web
plan: plans/quest-node-graph-plan.md
phase: 1
labels:
  - Feature:QuestForge
  - Phase:Infrastructure
  - Assignee:CodingAgent
assignee: CodingAgent
---

Set up Docker PostgreSQL with pgvector extension for the neuron database.

## Acceptance Criteria
- [ ] Use `omi-neuron db:start` CLI or manual Docker setup
- [ ] Verify PostgreSQL 15+ is running with pgvector
- [ ] Configure connection string in environment
- [ ] Verify database connection works
- [ ] Document Docker commands for team

## CLI Approach
```bash
npx omi-neuron db:start
```

## Manual Docker (if needed)
```bash
docker run -d \
  --name cipherphall-neuron-db \
  -e POSTGRES_PASSWORD=neuron \
  -e POSTGRES_DB=neuron \
  -p 5433:5432 \
  pgvector/pgvector:pg16
```

## Environment Variables
```env
NEURON_DATABASE_URL=postgresql://postgres:neuron@localhost:5433/neuron
```

## Notes
- 2026-01-13: Task created.
- Using port 5433 to avoid conflict with any existing Postgres on 5432
