# App Shell Event Subscription + State Handling Model

## Purpose
Define how the React app shell subscribes to Rust/Tauri events and how those events hydrate and update UI state without exposing raw prompts.

## Goals
- Centralize event handling in a single state store.
- Use typed event envelopes and domain reducers.
- Keep UI responsive to commands + event streams.
- Avoid rendering raw prompt text in UI surfaces.

## Event Sources
- Tauri events emitted by Rust (see `docs/app-shell-rust-command-event-map.md`).
- Command responses used as initial state snapshots or optimistic updates.

## Subscription Lifecycle
- Subscribe once at app shell boot (after `db_health_check()` begins).
- Keep subscriptions alive for the entire session; do not resubscribe per screen.
- Clean up listeners on app unmount or hard reset.

## Event Envelope (UI Shape)
All events should be normalized into a single envelope before reducers run.

```
{
  name: string,
  timestamp: string,
  payload: Record<string, unknown>,
  source?: "tauri" | "mock" | "test",
  version?: number
}
```

## State Store Model
Single store with domain slices to avoid cross-feature coupling.

```
appState
  system
  world
  quests
  progression
  agentRuns
  ui
```

### system
- health: "unknown" | "ok" | "error"
- lastHealthCheckAt
- lastError

### world
- layout: CityEntity[]
- scanStatus: "idle" | "scanning" | "ready" | "error"
- lastScanAt

### quests
- active: QuestInstance[]
- offered: QuestInstance[]
- lastQuestEventAt

### progression
- stats: PlayerProgression
- lastUpdatedAt

### agentRuns
- runs: Record<runId, AgentRunState>
- activeRunId

### ui
- toasts
- modals
- loadingFlags (per screen)

## Event Handling Flow
1. Tauri listener receives raw event.
2. Normalize into event envelope.
3. Dispatch to domain reducers.
4. Update derived selectors (HUD, progress meters, alerts).

## Domain Reducer Rules
- `system.health` updates `system.health` + `system.lastError`.
- `world.scan.completed` replaces `world.layout` and sets `scanStatus=ready`.
- `quest.*` updates `quests.active/offered` and updates HUD selectors.
- `reward.granted` pushes a UI toast + triggers progression refresh if needed.
- `progression.updated` replaces `progression.stats`.
- `agent.run.*` updates `agentRuns.runs[runId]` and `activeRunId`.

## Ordering + Dedupe
- Use `timestamp` to ignore stale events per domain.
- Deduplicate by `(name, runId, timestamp)` for agent events.
- Never reorder events from a single run; append in arrival order.

## Command + Event Interplay
- Command responses are treated as authoritative snapshots.
- Events are treated as incremental updates after snapshot.
- Example: `start_agent_run()` returns `runId`; initial run state created immediately; events enrich it.

## Error + Empty Handling
- Empty states are valid; do not block render when arrays are empty.
- Errors populate `system.lastError` or `scanStatus=error` and surface a single CTA.

## Privacy Guardrails
- Event payloads must not include raw prompt text.
- Only show short summaries on `agent.run.progress`.
- If a payload contains `prompt` keys, drop them before state updates.

## Testing Notes
- Mock event streams are optional and gated by `VITE_USE_MOCKS=true`.
- Validate that ordering + dedupe rules keep runs stable during rapid events.
