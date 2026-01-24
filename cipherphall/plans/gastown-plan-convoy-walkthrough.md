# Gastown Plan Convoy Walkthrough System

> Status: Planned
> Priority: P0 - Core Orchestration Enhancement
> Owner: Mayor
> Last Updated: 2026-01-20

## Problem Statement

When sending a plan to Gastown, the system treats it as a single job. When that job completes (often just the first phase), the agent thinks it's "done" and stops. There's no mechanism to:
1. Continue to subsequent phases automatically
2. Track the full plan as a cohesive unit of work
3. Have the Mayor orchestrate end-to-end execution
4. Resume after context window resets or crashes

**Current behavior:**
```
Operator: "Implement plans/feature-x-plan.md"
Agent: Completes Phase 1, commits, reports success
Result: Phases 2-N never executed
```

**Desired behavior:**
```
Operator: "Implement plans/feature-x-plan.md"
Mayor: Creates convoy for full plan
Mayor: Slings Phase 1 to rig, waits for completion
Mayor: Slings Phase 2 to rig, waits for completion
...continues until all phases complete...
Mayor: Reports convoy landed, full plan implemented
```

## Gastown Concepts Applied

### From the MEOW Stack (Molecular Expression of Work)

1. **Molecules** - Plans should become molecules with one step per phase
2. **Formulas** - Template for converting any plan.md into a molecule
3. **Convoys** - Every plan execution wrapped in a convoy for tracking
4. **GUPP** - Work on hooks continues across sessions automatically
5. **NDI** - Nondeterministic Idempotence - execution survives crashes

### Mayor's Role

The Mayor is "concierge and chief-of-staff" - it should:
- Own full plan convoys
- Kick off phases in order
- Receive notifications on completion
- Handle gates (tests, validation) between phases
- Update plan files and convoy status as phases complete

### Rig's Role

Rigs (polecats/crew) are workers that:
- Receive slung phase work from Mayor
- Execute the phase to completion
- Report back to Mayor when done
- Hand off cleanly to enable GUPP continuation

## Goals

1. **Full Plan Execution** - When kicking off a plan, execute ALL phases to completion
2. **Convoy Tracking** - Track entire plan as a single convoy with phase beads
3. **Mayor Orchestration** - Mayor manages the convoy, slings phases, handles gates
4. **GUPP Continuation** - Work continues across context resets via hooks
5. **Progress Visibility** - Real-time tracking of phase completion in TUI
6. **Plan Hygiene** - Automatic updates to plan files and convoy status

## Non-Goals

- Replacing tmux-based Gastown workflow
- Changing the plan.md format significantly
- Building a new orchestrator from scratch

## Design

### Plan-to-Molecule Conversion

A formula that converts any plan.md into a molecule:

```
plans/feature-x-plan.md
    ↓ (parse phases + tasks)
Plan Molecule:
    step 1: Phase 1 tasks + acceptance criteria
    step 2: Phase 2 tasks + acceptance criteria (needs: step 1)
    step 3: Validation gate (needs: step 2)
    step 4: Phase 3 tasks + acceptance criteria (needs: step 3)
    ...
```

### Convoy Structure

```
Convoy: "Plan: feature-x-plan.md"
├── Bead: Phase 1 (status: complete)
├── Bead: Phase 2 (status: in_progress)
│   └── Worker: polecat-3 (assigned)
├── Bead: Validation Gate (status: blocked, depends_on: Phase 2)
├── Bead: Phase 3 (status: pending)
└── ...
```

### Execution Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│ Operator: "Execute plans/feature-x-plan.md"                          │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Mayor: Parse plan → Create convoy → Create phase beads              │
│        Record convoy metadata for tracking                           │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Mayor: Sling Phase 1 bead to rig                                     │
│        Phase 1 goes on rig's hook (GUPP activated)                   │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Rig: Execute Phase 1 tasks                                           │
│      Mark plan checkboxes as complete                                │
│      Commit changes                                                  │
│      Report completion to Mayor                                      │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Mayor: Mark Phase 1 bead complete                                    │
│        Check for validation gates (tests, build, etc.)               │
│        If gate: wait for gate to clear                               │
│        Sling Phase 2 bead to rig                                     │
│        Update convoy progress tracking                               │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
                              (repeat for each phase)
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Mayor: All phases complete                                           │
│        Mark convoy as landed                                         │
│        Update plan status to "Complete"                              │
│        Notify operator: "Convoy landed: feature-x-plan.md"           │
└─────────────────────────────────────────────────────────────────────┘
```

### GUPP Continuation

If a session ends mid-execution:
1. Work is on the rig's hook (stored in Beads/Git)
2. New session starts, checks hook via GUPP
3. Agent finds in-progress molecule step
4. Agent resumes from where it left off
5. No manual intervention needed

## Implementation Phases

### Phase 1: Plan Parser Enhancement
**Goal:** Parse plan.md files into structured phase/task data

- [ ] Create `cipherphall-engine/src/plan/plan_parser.rs` enhanced parser
  - Extract phases with titles, descriptions
  - Extract task checkboxes with completion status
  - Extract dependencies between phases
  - Extract acceptance criteria from each phase
- [ ] Add plan status detection (Planned, In Progress, Complete)
- [ ] Add phase progress calculation (X of Y tasks complete)

**Deliverables:**
- `cipherphall-engine/src/plan/plan_parser.rs`
- Unit tests for plan parsing

### Phase 2: Plan-to-Molecule Formula
**Goal:** Formula that converts plan.md → Gastown molecule

- [ ] Create `formulas/cipherphall-plan-walkthrough.formula.toml`
  - Input: `plan_file` (path to plan.md)
  - Step 1: Parse plan into phases
  - Step 2: Create convoy for full plan
  - Step 3: Create beads for each phase
  - Step 4: Wire dependencies between phase beads
  - Step 5: Sling first phase to rig
- [ ] Add loop/iteration support for multi-phase execution
- [ ] Add gate steps for validation between phases

**Deliverables:**
- `formulas/cipherphall-plan-walkthrough.formula.toml`

### Phase 3: Mayor Convoy Management
**Goal:** Mayor orchestrates full plan execution

- [ ] Enhance `gt sling` to support plan molecules
- [ ] Add Mayor behavior: "when phase complete, sling next"
- [ ] Add convoy progress tracking in Mayor context
- [ ] Add gate handling (wait for tests/build before next phase)
- [ ] Add automatic convoy status updates on phase completion

**Deliverables:**
- Updated Mayor prompting for plan convoy management
- Convoy progress tracking enhancements

### Phase 4: Plan Hygiene Automation
**Goal:** Automatic plan file updates during execution

- [ ] On phase start: Update plan status to "In Progress"
- [ ] On task complete: Mark checkbox `- [ ]` → `- [x]`
- [ ] On phase complete: Add `✓` to phase header
- [ ] On plan complete: Update status to "Complete"
- [ ] On any step: Update convoy status with current state

**Deliverables:**
- Plan file auto-update logic in formula steps

### Phase 5: TUI Visibility
**Goal:** Show plan convoy progress in Cipherphall TUI

- [ ] Add "Plan Convoy" view in Ops panel
  - Show plan name and overall progress
  - Show each phase with status (pending/active/complete)
  - Show current worker assigned to active phase
- [ ] Add plan progress in Grid Master header
- [ ] Add convoy alerts when phases complete or get stuck

**Deliverables:**
- TUI enhancements for plan convoy tracking

### Phase 6: GUPP Integration
**Goal:** Ensure work continues across session boundaries

- [ ] Verify molecule hooks persist correctly
- [ ] Add "resume plan convoy" detection on Mayor startup
- [ ] Add Witness monitoring for stuck plan convoys
- [ ] Add Deacon heartbeat to nudge stuck plan phases

**Deliverables:**
- GUPP integration testing and fixes

### Phase 7: Validation & Testing
**Goal:** Verify full plan walkthrough works end-to-end

- [ ] Test: Single-phase plan executes and completes
- [ ] Test: Multi-phase plan executes all phases in order
- [ ] Test: Session crash mid-phase resumes correctly
- [ ] Test: Gate (build/test) blocks next phase until clear
- [ ] Test: Plan hygiene updates happen correctly

**Deliverables:**
- Test plan with 3+ phases for validation
- Documentation of walkthrough behavior

## Files to Create/Modify

### New Files
```
formulas/
└── cipherphall-plan-walkthrough.formula.toml  # Plan→Molecule converter

cipherphall-engine/src/plan/
├── plan_parser.rs       # Enhanced plan parser
└── plan_molecule.rs     # Plan→Molecule conversion logic
```

### Modified Files
```
formulas/
└── cipherphall-masterplan.formula.toml  # Update to use walkthrough

cipherphall-engine/src/
├── tui/views/ops.rs     # Plan convoy visibility
├── tui/state.rs         # Plan convoy state tracking
└── engine/gastown.rs    # Convoy management enhancements

plans/
└── (no next-step tracking; convoy status only)
```

## Definition of Done

1. **Full Execution**: Running `/plan-walkthrough plans/feature-x-plan.md` executes ALL phases
2. **Convoy Tracking**: Full plan visible as convoy in TUI with phase progress
3. **Auto-Continuation**: Session crashes don't stop execution (GUPP works)
4. **Plan Hygiene**: Plan files automatically updated as work completes
5. **Gate Support**: Validation steps between phases block until passing
6. **Mayor Orchestration**: Mayor owns convoy, slings phases, reports completion

## Usage

### Kick Off a Full Plan
```bash
# From TUI
/plan-walkthrough plans/cardhunter/phase-8-combat-board.md

# Or via formula
gt formula run cipherphall-plan-walkthrough --plan_file=plans/cardhunter/phase-8-combat-board.md
```

### Monitor Progress
```
TUI Ops View:
┌─────────────────────────────────────────────────────────────────────┐
│ CONVOY: Phase 8 - Combat Board                         Progress: 40% │
├─────────────────────────────────────────────────────────────────────┤
│ ✓ 8.1 Combat board definition                          [complete]   │
│ ✓ 8.2 Combat scene component                           [complete]   │
│ ▶ 8.3 Combat transition from hub                       [in_progress]│
│   └─ Worker: polecat-7 (RAZOR)                                      │
│ ○ 8.4 Enemy spawning                                   [pending]    │
│ ○ 8.5 Victory/defeat handling                          [pending]    │
└─────────────────────────────────────────────────────────────────────┘
```

### Check convoy status
```bash
gt convoy list --active
gt convoy status <convoy-id>
```

## Open Questions

1. **Phase granularity**: Should each checkbox be a bead, or each phase header?
   - Recommendation: Phase headers are beads, checkboxes tracked within phase

2. **Gate types**: What gates should be supported?
   - Build passing (`pnpm build`)
   - Tests passing (`pnpm test`)
   - Validation scripts (`./scripts/validate_all.sh`)
   - Manual approval (operator must confirm)

3. **Parallel phases**: Some plans have parallelizable phases. Support this?
   - Recommendation: Phase 2 - add `parallel: true` attribute to phases

4. **Failure handling**: What happens when a phase fails?
   - Recommendation: Convoy enters "burned" state, Mayor notifies operator
   - Operator can retry via `gt convoy kick <id>` or abort

## References

- Steve Yegge's "Welcome to Gas Town" Medium article
- `docs/welcome-to-gas-town-agent-brief.md`
- `plans/gastown-full-workflow-tui-spec.md`
- Existing formulas in `formulas/`
