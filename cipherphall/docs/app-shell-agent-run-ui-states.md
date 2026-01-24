# App Shell Agent Run UI States

## Purpose
Define the agent run UI states, progress mapping, and UI signals that correspond to agent lifecycle events.

## UI State Model
### Core States
- **Idle:** No active run. CTA to start run or view last report.
- **Queued:** Run request submitted; awaiting agent boot or slot.
- **Initializing:** Run context prepared (repo snapshot, task payload, branch setup).
- **Running:** Agent executing steps; progress updates streamed.
- **Awaiting Approval:** Run paused for approval gating (Streetdeck gating or manual approval).
- **Completed:** Run finished successfully with summary + artifacts.
- **Failed:** Run terminated with error; show failure summary + retry CTA.
- **Canceled:** Run stopped by user; show partial progress and rollback notes.

### Display Rules
- Only show short summaries and structured step names; never render raw prompts.
- Progress summaries are sanitized before UI display.
- Status pill and progress bar are always visible during non-idle states.
- Use last known step snapshot when event stream pauses.

## Progress Mapping
### Event -> UI State
- `agent.run.started` -> Queued (brief) then Initializing.
- `agent.run.progress` -> Running (or Awaiting Approval if payload flags gate).
- `agent.run.completed` -> Completed.
- `agent.run.failed` -> Failed or Canceled (if payload status = cancelled).

### Stage Buckets (for UI timeline)
1. **Boot** (0-10%)
   - Allocate run id, reserve slot, load repo metadata.
2. **Plan** (10-30%)
   - Read task payload, derive action plan, select modules.
3. **Execute** (30-80%)
   - Apply edits, run commands, capture outputs.
4. **Validate** (80-95%)
   - Run checks/tests or sanity validations.
5. **Summarize** (95-100%)
   - Write run summary, save artifacts, emit completion event.

### Progress Source
- Use numeric `progress` when present.
- If only `status` + `summary` exist, map to nearest stage bucket by status keywords:
  - boot/initialize -> Boot
  - plan/prepare -> Plan
  - run/execute/apply -> Execute
  - test/validate/check -> Validate
  - summarize/report/finalize -> Summarize

## UI Surface Requirements
- **Header:** Run title, repo, branch, status pill, elapsed time.
- **Progress Bar:** Stage labels with current stage highlighted.
- **Step Feed:** Ordered list of steps with timestamps and success/fail state.
- **Artifacts Panel:** Files changed, tests run, links to diff/logs.
- **Controls:** Cancel, Retry, View Report (disabled during initialization).

## Empty / Loading States
- **No runs:** Show last mission teaser and CTA to start.
- **Awaiting approval:** Show reason, required action, and cooldown if any.
- **Failure:** Show short error, last successful step, and retry suggestions.

## Notes
- Mock data is optional and gated by `VITE_USE_MOCKS=true`.
- Progress mapping should tolerate missing fields and partial updates.
