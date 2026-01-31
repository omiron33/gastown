# /mvp-plan

Create or update MVP plans across the town.

## Usage

- `/mvp-plan` - Full refresh of all MVP plans
- `/mvp-plan <rig>` - Update single rig's MVP plan
- `/mvp-plan status` - Quick view of top 3 and rig statuses
- `/mvp-plan add-rig <rig>` - Create MVP plan for new rig

## Document Locations

| Document | Location |
|----------|----------|
| Master Plan | `~/Code/gt/mvp-master-plan.md` |
| Rig Plans | `~/Code/gt/<rig>/mvp-plan.md` |
| Focus State | `~/Code/gt/.focus/current.md` |

## On Invocation

1. Gather state from all rigs
2. Analyze plans, backlog, partial work
3. Update master plan with cross-rig view
4. Update rig-specific MVP plans
5. Update focus with top 3 actions

## Top 3 Format

Each item classified:
- `autonomous` - Agent can complete alone
- `needs-guidance` - Requires boss decision
- `blocked` - Waiting on external factor

See `.claude/skills/mvp-planner.md` for full documentation.
