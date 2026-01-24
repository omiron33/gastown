# Bead Prefix Mismatch Investigation

> Status: In Progress
> Priority: Low
> Created: 2026-01-21

---
gastown: true
convoy_id: pending
formula: bead-prefix-mismatch-investigation
phases:
  - id: phase-1
    title: Investigation
    tasks:
      - Verify if prefix mismatch still occurs
      - Document current bead flow from polecat to database
      - Identify root cause of ci- vs cipherphall- prefix divergence
  - id: phase-2
    title: Resolution
    tasks:
      - Align rigs.json prefix with beads config.yaml
      - Fix local repo ID mismatch if still present
      - Verify beads created match expected prefix
---

## Context

Discovered 2026-01-21: Polecats reported completing `ci-*` beads (per `rigs.json`) while the beads daemon created `cipherphall-*` prefixed beads (per `config.yaml`), causing town logs to reference beads that didn't exist in the database. This is now resolved with `ci` alignment and prefix consolidation.

**Not a functional blocker** - convoys and molecules work fine. This is observability/hygiene debt.

## Observed Symptoms (Pre-Fix)

- Town log shows: `cipherphall/vault completed ci-4vv`
- Database has: `cipherphall-mol-*` molecules, no `ci-*` beads
- Config mismatch:
  - `gt/mayor/rigs.json`: `"prefix": "ci"`
  - `gt/cipherphall/.beads/config.yaml`: `prefix: cipherphall`
- Local `cipherphall/.beads` has repo ID mismatch (daemon can't start)

## Current State

- Prefix aligned to `ci` in `rigs.json` and beads config
- Database prefixes consolidated to `ci-` via `bd rename-prefix ci- --repair`

## Phase 1: Investigation (Partial)

- [x] Check if prefix mismatch still occurs after recent runs
- [ ] Trace bead creation path: where does prefix get applied?
- [x] Determine if `rigs.json` prefix is even used by beads daemon
- [ ] Check if repo ID mismatch in local `.beads` is still present

## Phase 2: Resolution (Partial)

- [x] Decide canonical prefix (ci vs cipherphall)
- [x] Update configs to align
- [x] Consolidate existing prefixes with `bd rename-prefix ci- --repair`
- [ ] Run `bd migrate --update-repo-id` if local mismatch persists
- [ ] Verify fix with a test polecat run

## Notes

- Town-level beads at `gt/cipherphall/.beads` works fine (446KB db, active daemon)
- Molecules (`ci-mol-*`) are created correctly from plan parsing
- Issue may only affect polecat completion logging, not actual work tracking
- 2026-01-21: Aligned prefix to `ci`, ran `bd rename-prefix ci- --repair`, and spawned new convoy with `ci-mol-*` IDs.
- 2026-01-21: Spawned polecat `pipboy` for `ci-mol-drf`, but `gt hook show` still reports empty; tracking in `ci-fh7`.
- 2026-01-21: Created HQ role beads in town DB (hq-polecat-role/hq-witness-role/hq-refinery-role) to remove role-slot warnings on polecat spawn.
