# Agent Pipeline Design

## Event Bus Contract
- Tauri events: agent.run.started, agent.run.progress, agent.run.completed, agent.run.failed.

## First Mission Workflow
- Create branch.
- Apply trivial README change.
- Emit events to UI.

## Branch Naming
- Default: agent/{timestamp}/{slug}

