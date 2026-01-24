# PRD: Cipherphall – Repo-Facing Technical Architecture

## Architecture Overview
Cipherphall is a Tauri desktop application with a React-based UI and a Rust-powered local execution layer.

---

## Filesystem Mapping
- User selects parent directory at onboarding.
- Recursive scan for git repositories.
- Each repo indexed as a city entity.
- File watchers monitor:
  - Commits
  - Branch changes
  - File churn
  - Test results

---

## Agent Execution Pipeline
1. Context Builder
   - Repo map
   - Relevant files
   - Constraints
2. Planner Agent
   - Outputs step plan + risk estimate
3. Worker Agents
   - Operate in branches or worktrees
4. Verifier
   - Runs tests, builds, lint
5. Reviewer
   - Summarizes risk and diff impact

Agents emit structured events only.

---

## Event Bus
- All agent actions emit events:
  - started
  - progress
  - blocked
  - failed
  - completed
- Game layer subscribes and converts events into:
  - NPC behavior changes
  - City state updates
  - Modifier application

---

## Safety & Reversibility
- All agent work is reversible.
- No direct writes to main branch without player approval.
- Automatic rollback on catastrophic failure.
- Full audit trail.

---

## UI Integration
- Raw prompts hidden by default.
- Diff viewers, logs, and terminals unlock via deck upgrades.
- Advanced users can opt into deeper visibility.

---

## MVP Technical Scope
- Local repo discovery
- Basic agent execution
- Event-driven UI updates
- One city visualization mode
