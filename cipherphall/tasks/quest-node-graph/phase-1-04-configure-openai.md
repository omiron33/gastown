---
title: Configure OpenAI API for embeddings and generation
status: todo
bucket: To-Do
priority: 1
depends_on: []
plan: plans/quest-node-graph-plan.md
phase: 1
labels:
  - Feature:QuestForge
  - Phase:Infrastructure
  - Assignee:CodingAgent
assignee: CodingAgent
---

Configure OpenAI API key for embeddings and AI generation features.

## Acceptance Criteria
- [ ] Add OPENAI_API_KEY to .env.local
- [ ] Verify key is loaded by neuron library
- [ ] Test embedding generation works
- [ ] Document API key setup for team
- [ ] Add .env.local to .gitignore if not already

## Environment Variables
```env
OPENAI_API_KEY=sk-...
```

## Neuron Config (if needed)
```typescript
const config: NeuronConfig = {
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    embeddingModel: 'text-embedding-3-small',
    chatModel: 'gpt-4o-mini',
  },
};
```

## Notes
- 2026-01-13: Task created.
- Can run in parallel with database setup
