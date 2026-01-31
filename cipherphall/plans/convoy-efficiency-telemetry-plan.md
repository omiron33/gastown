# Plan: Convoy Efficiency Telemetry

> **Status:** Backlog
> **Priority:** P2
> **Rig:** cipherphall
> **Created:** 2026-01-24

## Summary

Track total completion time, % efficiency, and agent efficiency for all plan outputs. Identify system slowdowns and detect continued bad behavior patterns.

## Metrics to Track

### Per-Convoy Metrics
- `started_at` — convoy creation timestamp
- `completed_at` — convoy completion timestamp
- `total_duration_ms` — wall clock time
- `estimated_duration_ms` — predicted time (from plan complexity)
- `efficiency_pct` — estimated / actual (>100% = faster than expected)

### Per-Phase Metrics
- `phase_started_at`
- `phase_completed_at`
- `phase_duration_ms`
- `agent_id` — which agent ran it
- `agent_tokens_used`
- `retries` — how many times phase was retried
- `blocked_duration_ms` — time spent waiting for dependencies

### Per-Agent Metrics
- `total_tasks_completed`
- `average_task_duration_ms`
- `success_rate_pct`
- `tokens_per_task_avg`
- `slowdown_flags` — count of times agent triggered slowdown detection

### System Health Metrics
- `active_agents_count`
- `queue_depth` — pending work
- `avg_latency_ms` — time from task assignment to start
- `throughput_tasks_per_hour`

## Slowdown Detection

### Triggers
1. **Phase taking 2x estimated time** — flag as potential slowdown
2. **Agent retry rate > 20%** — flag as struggling agent
3. **Queue depth growing while agents idle** — system bottleneck
4. **Throughput dropping 50% from baseline** — performance regression

### Actions on Detection
1. Log to telemetry with `slowdown_type` tag
2. Create bead: `bd create "SLOWDOWN: [type]" -t alert -l telemetry:slowdown`
3. Surface in TUI dashboard (red indicator)
4. If pattern continues 3+ times, escalate to overseer

## Storage

### Database Table: `convoy_telemetry`
```sql
CREATE TABLE convoy_telemetry (
  id SERIAL PRIMARY KEY,
  convoy_id TEXT NOT NULL,
  convoy_name TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ,
  total_duration_ms BIGINT,
  estimated_duration_ms BIGINT,
  efficiency_pct NUMERIC(5,2),
  phases_completed INT DEFAULT 0,
  phases_total INT NOT NULL,
  agents_used INT DEFAULT 0,
  total_tokens BIGINT DEFAULT 0,
  retries INT DEFAULT 0,
  slowdown_flags INT DEFAULT 0,
  metadata JSONB DEFAULT '{}'
);
```

### Database Table: `phase_telemetry`
```sql
CREATE TABLE phase_telemetry (
  id SERIAL PRIMARY KEY,
  convoy_id TEXT NOT NULL,
  phase_id TEXT NOT NULL,
  phase_name TEXT NOT NULL,
  agent_id TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  duration_ms BIGINT,
  tokens_used BIGINT,
  retries INT DEFAULT 0,
  blocked_ms BIGINT DEFAULT 0,
  status TEXT CHECK (status IN ('pending','running','completed','failed'))
);
```

## Implementation Phases

### Phase 1: Data Model
- [ ] Add convoy_telemetry table
- [ ] Add phase_telemetry table
- [ ] Create Rust structs in cipherphall-engine

### Phase 2: Collection
- [ ] Hook into convoy create/complete events
- [ ] Hook into phase start/complete events
- [ ] Track agent assignments

### Phase 3: Slowdown Detection
- [ ] Implement 2x duration trigger
- [ ] Implement retry rate trigger
- [ ] Implement queue/idle trigger
- [ ] Create alert beads

### Phase 4: TUI Dashboard
- [ ] Add efficiency % to convoy status
- [ ] Add slowdown indicators
- [ ] Add agent health panel
- [ ] Historical throughput graph

### Phase 5: Reporting
- [ ] Daily efficiency summary
- [ ] Agent leaderboard
- [ ] Slowdown pattern analysis

## Deliverables

- `convoy_telemetry` + `phase_telemetry` DB tables
- `cipherphall-engine/src/engine/efficiency.rs`
- TUI efficiency dashboard widget
- Slowdown alert bead creation
- `/efficiency` skill for querying metrics

## Related

- `tui-telemetry-fix-plan.md` — General telemetry improvements
- `plans/master-plan-planner.md` — Convoy orchestration
