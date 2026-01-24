# Gastown-Native Planning Specification

> Status: Planned
> Priority: P0 - Foundation for All Future Planning
> Owner: Mayor
> Last Updated: 2026-01-20

## Problem Statement

Current planning skills output human-readable markdown, but Gastown needs **molecules** (structured workflows) for execution. This creates a gap:

1. Plans are created in markdown format
2. Someone must manually convert them to molecules
3. Or the agent treats the entire plan as one job and stops after Phase 1

**Goal:** Planning skills should output Gastown-native structures that enable full plan walkthrough execution automatically, across any repo.

## Design Philosophy

### Dual-Output Planning

Plans should be **both human-readable AND machine-executable**:

```
Planning Skill Output:
├── plans/feature-x-plan.md          # Human-readable markdown
├── formulas/feature-x.formula.toml  # Machine-executable molecule
└── (automatic linking between them)
```

### Universal Across Repos

This should work in ANY repo using Gastown:
- Cipherphall (game engine)
- Vibe Site Builder (web apps)
- Any future project with Gastown

### Mayor-First Orchestration

The Mayor should be able to:
```bash
# Kick off any plan by name
gt plan run feature-x

# Mayor finds the formula, creates convoy, executes all phases
```

## Gastown-Native Plan Structure

### Enhanced Markdown Format

Add YAML frontmatter that maps directly to molecule structure:

```markdown
---
title: Feature X Implementation
formula: feature-x
type: plan
version: 1
convoy:
  name: "Feature X"
  threat_level: standard
gates:
  - after: phase-1
    type: build
    command: "pnpm build"
  - after: phase-2
    type: test
    command: "pnpm test"
phases:
  - id: phase-1
    parallel: false
  - id: phase-2
    needs: [phase-1]
    parallel: false
  - id: phase-3
    needs: [phase-2]
    parallel: true  # Can run tasks in parallel
---

# Feature X Implementation

> Status: Planned
> Priority: P1

## Phase 1: Discovery {#phase-1}

- [ ] Research existing patterns
- [ ] Document requirements
- [ ] Create test fixtures

## Phase 2: Implementation {#phase-2}

- [ ] Create core component
- [ ] Wire up to store
- [ ] Add error handling

## Phase 3: Validation {#phase-3}

- [ ] Write unit tests
- [ ] Write integration tests
- [ ] Performance testing

## Outcomes

- Feature X is fully functional
- All tests pass
- Documentation updated
```

### Auto-Generated Formula

When a plan is created, also generate the corresponding formula:

```toml
# formulas/feature-x.formula.toml (auto-generated from plan)

description = """
Feature X Implementation - Auto-generated from plans/feature-x-plan.md
"""
formula = "feature-x"
type = "plan-walkthrough"
version = 1
source_plan = "plans/feature-x-plan.md"

[convoy]
name = "Feature X"
threat_level = "standard"

[[steps]]
id = "phase-1"
title = "Phase 1: Discovery"
description = """
Execute all tasks in Phase 1:
- [ ] Research existing patterns
- [ ] Document requirements
- [ ] Create test fixtures

Acceptance Criteria:
- All checkboxes marked complete in plan file
- Phase header updated with ✓
"""

[[steps]]
id = "gate-build"
title = "Gate: Build Check"
needs = ["phase-1"]
gate = true
command = "pnpm build"
description = "Verify build passes before continuing"

[[steps]]
id = "phase-2"
title = "Phase 2: Implementation"
needs = ["gate-build"]
description = """
Execute all tasks in Phase 2:
- [ ] Create core component
- [ ] Wire up to store
- [ ] Add error handling
"""

[[steps]]
id = "gate-test"
title = "Gate: Test Check"
needs = ["phase-2"]
gate = true
command = "pnpm test"

[[steps]]
id = "phase-3"
title = "Phase 3: Validation"
needs = ["gate-test"]
parallel = true
description = """
Execute all tasks in Phase 3 (can parallelize):
- [ ] Write unit tests
- [ ] Write integration tests
- [ ] Performance testing
"""

[[steps]]
id = "plan-hygiene"
title = "Update Plan Status"
needs = ["phase-3"]
description = """
- Update plan status to Complete
- Add archive note
- Move to plans/archived/
- Update master-plan-planner.md
"""
```

## Implementation

### Phase 1: Plan Format Specification

Define the enhanced markdown format with Gastown frontmatter:

- [ ] Document frontmatter schema (YAML)
- [ ] Document phase anchor syntax (`{#phase-id}`)
- [ ] Document gate definitions
- [ ] Document parallel execution markers
- [ ] Create JSON schema for validation

**Deliverables:**
- `docs/gastown-plan-format.md`
- `schemas/gastown-plan.schema.json`

### Phase 2: Plan-to-Formula Generator

Create a tool that converts plan.md → formula.toml:

- [ ] Parse plan frontmatter
- [ ] Extract phases with IDs
- [ ] Extract task checkboxes per phase
- [ ] Generate formula steps with dependencies
- [ ] Insert gate steps based on frontmatter
- [ ] Output .formula.toml file

**Deliverables:**
- `cipherphall-engine/src/plan/formula_generator.rs`
- OR `scripts/plan-to-formula.ts` (Node.js version)

### Phase 3: Planning Skill Update

Update the planning-runbook skill to output Gastown-native format:

- [ ] Update skill to include frontmatter generation
- [ ] Add phase ID anchors to output
- [ ] Auto-generate formula.toml alongside plan.md
- [ ] Update skill documentation

**Deliverables:**
- Updated `.codex/skills/planning-runbook/SKILL.md`
- New `.codex/skills/gastown-planning/SKILL.md`

### Phase 4: Mayor Plan Orchestration

Enable Mayor to execute plans by name:

- [ ] Add `gt plan list` - list available plans
- [ ] Add `gt plan run <name>` - execute plan as convoy
- [ ] Add `gt plan status <name>` - check plan progress
- [ ] Mayor creates convoy from formula
- [ ] Mayor slings phases in order

**Deliverables:**
- `gt` CLI enhancements
- Mayor prompting updates

**Gastown-only compliance:** Use Gastown convoys and Gastown-native plans only. Do not use legacy next-step tracking.

### Phase 5: Cross-Repo Skill Distribution

Make skills available across all repos:

- [ ] Create shared skill package or sync mechanism
- [ ] Document skill installation for new repos
- [ ] Test in Cipherphall
- [ ] Test in Vibe Site Builder
- [ ] Test in new repo

**Deliverables:**
- Skill distribution mechanism
- Installation documentation

## Skill Definition

### gastown-planning Skill

```yaml
---
name: gastown-planning
description: Create Gastown-native plans with auto-generated formulas for full convoy execution
metadata:
  short-description: Gastown-native plan creation
---

# Gastown Planning Skill

Use this skill when creating plans that will be executed via Gastown.

## Output Format

Every plan created should have:
1. Frontmatter with formula metadata
2. Phase sections with `{#phase-id}` anchors
3. Gates defined for build/test checkpoints
4. Corresponding .formula.toml file

## Template

\`\`\`markdown
---
title: [Plan Title]
formula: [kebab-case-name]
type: plan
version: 1
convoy:
  name: "[Display Name]"
  threat_level: standard
gates:
  - after: phase-1
    type: build
    command: "pnpm build"
phases:
  - id: phase-1
    parallel: false
  - id: phase-2
    needs: [phase-1]
---

# [Plan Title]

> Status: Planned

## Phase 1: [Name] {#phase-1}

- [ ] Task 1
- [ ] Task 2

## Phase 2: [Name] {#phase-2}

- [ ] Task 1
- [ ] Task 2

## Outcomes

- [Expected result]
\`\`\`

## Rules

- Always include frontmatter with formula metadata
- Always add phase anchors matching frontmatter phase IDs
- Define gates between phases that need validation
- Mark phases as `parallel: true` when tasks are independent
- Run plan-to-formula generator after creating/updating plan
```

## Execution Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│ Operator: "Create a plan for feature X"                             │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Agent (using gastown-planning skill):                                │
│   1. Creates plans/feature-x-plan.md with frontmatter               │
│   2. Auto-generates formulas/feature-x.formula.toml                 │
│   3. Updates plans/master-plan-planner.md                           │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Operator: "gt plan run feature-x"                                    │
│   OR: "/plan-run feature-x" in TUI                                   │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Mayor:                                                               │
│   1. Loads formulas/feature-x.formula.toml                          │
│   2. Creates convoy "Feature X"                                      │
│   3. Creates beads for each phase                                    │
│   4. Slings phase-1 to rig                                          │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Rig executes Phase 1:                                                │
│   1. Completes tasks                                                 │
│   2. Updates plan checkboxes                                         │
│   3. Reports completion                                              │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Mayor:                                                               │
│   1. Runs gate-build (pnpm build)                                   │
│   2. If passes: Slings phase-2 to rig                               │
│   3. If fails: Marks convoy as blocked, notifies operator           │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
                        (repeat for all phases)
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│ Mayor:                                                               │
│   1. All phases complete                                             │
│   2. Runs plan-hygiene step                                         │
│   3. Archives plan                                                   │
│   4. Reports: "Convoy landed: Feature X"                            │
└─────────────────────────────────────────────────────────────────────┘
```

## Migration Path

### Existing Plans

For existing plans without frontmatter:
1. Run migration script to add frontmatter
2. Generate corresponding formulas
3. Plans continue to work as-is for manual execution
4. Formulas enable convoy execution

### New Plans

All new plans should:
1. Use the gastown-planning skill
2. Include frontmatter from the start
3. Have auto-generated formulas

## Definition of Done

1. **Skill Available**: `gastown-planning` skill works in Claude Code and Codex
2. **Dual Output**: Creating a plan auto-generates the formula
3. **Mayor Execution**: `gt plan run <name>` works end-to-end
4. **Cross-Repo**: Works in Cipherphall, VSB, and new projects
5. **Full Walkthrough**: All phases execute without manual intervention
6. **Plan Hygiene**: Checkboxes, status, archival all happen automatically

## Open Questions

1. **Skill distribution**: Git submodule, npm package, or manual copy?
2. **Formula location**: Same dir as plan or separate `formulas/` dir?
3. **Legacy plans**: Auto-migrate or manual upgrade?
4. **Gate failures**: Retry logic or immediate stop?

## References

- `docs/welcome-to-gas-town-agent-brief.md`
- `plans/gastown-plan-convoy-walkthrough.md`
- `formulas/cipherphall-masterplan.formula.toml`
- Steve Yegge's "Welcome to Gas Town" (MEOW stack, molecules, convoys)
