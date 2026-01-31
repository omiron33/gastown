# MVP Planner Skill

**Trigger:** `/mvp-plan`, "create mvp plan", "update mvp", "mvp priorities"

Creates and maintains MVP plans at town and rig levels. Ensures every rig has clear MVP goals and all work rolls up to a master plan.

## Purpose

1. Create/update the MVP Master Plan at town level
2. Create/update rig-specific MVP plans
3. Incorporate backlog, partial work, and ideas into structured priorities
4. Show top 3 actionable items with autonomy status
5. Ensure no rig exists without MVP goals

## Document Locations

| Document | Location | Purpose |
|----------|----------|---------|
| MVP Master Plan | `~/Code/gt/mvp-master-plan.md` | Town-wide strategy, cross-rig coordination |
| Rig MVP Plan | `~/Code/gt/<rig>/mvp-plan.md` | Rig-specific deliverables |
| Focus State | `~/Code/gt/.focus/current.md` | Active top 3 derived from MVP plans |

## On Invocation: `/mvp-plan`

### Step 1: Gather State

```bash
# List all rigs
ls ~/Code/gt/*/mvp-plan.md 2>/dev/null
ls ~/Code/gt/*/.beads/config.yaml 2>/dev/null

# Check existing plans
ls ~/Code/gt/*/plans/*.md 2>/dev/null

# Check backlog
ls ~/Code/gt/cipherphall/plans/backlog/ 2>/dev/null
```

### Step 2: Analyze Each Rig

For each registered rig:
1. Read existing `mvp-plan.md` if present
2. Read active plans in `plans/`
3. Identify partial/stalled work
4. Check for orphaned formulas

### Step 3: Create/Update MVP Master Plan

Structure:
```markdown
# MVP Master Plan

**Updated:** [date]
**Vision:** [one-line north star]
**Ship Target:** [date or milestone]

## Active Rigs

| Rig | MVP Goal | Status | Priority |
|-----|----------|--------|----------|
| cipherphall | [goal] | [status] | P0 |
| perbot | [goal] | [status] | P1 |
| musicgenie | [goal] | [status] | P2 |

## Top 3 Actions (Global)

1. **[Action]** - [rig] - [autonomous|needs-guidance]
2. **[Action]** - [rig] - [autonomous|needs-guidance]
3. **[Action]** - [rig] - [autonomous|needs-guidance]

## Rig MVP Summaries

### cipherphall
- MVP: [definition of done]
- Current: [status]
- Blockers: [if any]
- Link: `cipherphall/mvp-plan.md`

### perbot
[same structure]

### musicgenie
[same structure]

## Backlog Integration

Items from backlog incorporated into rig plans:
- [item] → [rig] Phase X
- [item] → Deferred (reason)

## Partial Work Cleanup

Plans to complete and archive:
- [ ] [plan] - [rig] - [what's left]

## Cross-Rig Dependencies

| Dependency | From | To | Status |
|------------|------|-----|--------|
| [dep] | [rig] | [rig] | [status] |
```

### Step 4: Create/Update Rig MVP Plans

For each rig, ensure `mvp-plan.md` exists:

```markdown
# [Rig Name] MVP Plan

**Updated:** [date]
**Prefix:** [bead prefix]
**MVP Definition:** [what "done" means for this rig]

## Ship Criteria

A user can:
1. [ ] [criterion 1]
2. [ ] [criterion 2]
3. [ ] [criterion 3]

## Current State

| Component | Status | Notes |
|-----------|--------|-------|
| [component] | [emoji] | [notes] |

## Phase Breakdown

### Phase 1: [Name]
**Goal:** [goal]
**Autonomy:** [autonomous|needs-guidance]

- [ ] Task 1
- [ ] Task 2

### Phase 2: [Name]
[same structure]

## Backlog (Low Priority)

Items that won't block MVP but are captured:
- [ ] [item] - [why deferred]

## Dependencies

- Needs from other rigs: [list]
- Provides to other rigs: [list]

## Notes

[Context, decisions, open questions]
```

### Step 5: Update Focus

After MVP plans are current, update `~/Code/gt/.focus/current.md` with top 3 derived from the plans.

## Commands

### `/mvp-plan` - Full refresh
Analyze all rigs, update master plan, update rig plans, update focus.

### `/mvp-plan <rig>` - Single rig
Update MVP plan for specific rig only.

### `/mvp-plan status` - Quick view
Show current top 3 and rig statuses without full refresh.

### `/mvp-plan add-rig <rig>` - Onboard new rig
Create MVP plan for newly added rig, integrate into master plan.

## Autonomy Classification

For each action item, classify:

| Level | Meaning | Examples |
|-------|---------|----------|
| `autonomous` | Agent can complete without boss input | Bug fixes, test writing, doc updates, migrations |
| `needs-guidance` | Requires boss decision/approval | UX changes, feature scope, architecture choices |
| `blocked` | Waiting on external factor | Third-party API, hardware, other rig completion |

## Integration Points

- **On rig creation:** Auto-trigger MVP plan creation via rig onboarding
- **On plan completion:** Archive plan, update rig MVP, update master plan
- **On backlog add:** Evaluate against rig MVPs, slot or defer
- **On drift detected:** Full `/mvp-plan` refresh when focus diverges

## Cleanup Rules

When a plan is complete:
1. Move to `plans/archived/`
2. Update rig MVP plan (mark phase complete)
3. Update master plan status
4. Merge to main if feature branch exists
5. Log to beads: `bd create "ARCHIVED: <plan>" --type=note --tag=archive`
