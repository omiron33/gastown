---
title: Create NeuronWebProvider API server for Tauri
status: todo
bucket: To-Do
priority: 1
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

Create a minimal Next.js or Express server to host the neuron API routes that the Tauri app will connect to.

## Acceptance Criteria
- [ ] Create `neuron-server/` directory or use existing Next.js structure
- [ ] Configure neuron API route handlers
- [ ] Server runs on localhost:3001 (or configurable port)
- [ ] Add npm script to start server: `pnpm run neuron:server`
- [ ] Verify API endpoints respond: GET /api/neuron/health
- [ ] Document server startup for team

## Architecture Decision
Using Option A from plan: separate Next.js server for neuron API.
Tauri webview connects to localhost:3001.

## API Routes to Expose
- /api/neuron/nodes (CRUD)
- /api/neuron/edges (CRUD)
- /api/neuron/graph (queries)
- /api/neuron/analysis (jobs)
- /api/neuron/settings
- /api/neuron/health

## Notes
- 2026-01-13: Task created.
- This enables full omi-neuron-web library compatibility
- Consider using neuron's built-in route handlers
