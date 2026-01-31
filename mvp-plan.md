# Gastown Town MVP Plan

**Updated:** 2026-01-24
**Prefix:** hq
**MVP Definition:** Multi-agent orchestration workspace where Mayor coordinates work across rigs using convoys, hooks, and beads.

---

## Ship Criteria

A user can:
1. [x] Initialize a Town workspace with `gt install`
2. [x] Add rigs (projects) via `gt rig add`
3. [x] Create and manage convoys for work tracking
4. [x] Sling beads to agents across rigs
5. [x] Attach to Mayor for AI-coordinated orchestration
6. [ ] **Dashboard web UI** for monitoring (optional)

---

## Current State

| Component | Status | Notes |
|-----------|--------|-------|
| gt CLI | Done | v0.5.0+ installed |
| Town Structure | Done | ~/Code/gt as workspace |
| Rig Management | Done | cipherphall, perbot, musicgenie active |
| Convoys | Done | Work tracking operational |
| Beads Integration | Done | JSONL ledger, formulas |
| Mayor Session | Done | Tmux-based coordination |
| Daemon | Done | Background process management |

---

## Phase Breakdown

### Phase 1: Rig Onboarding Polish
**Goal:** Streamlined experience adding new rigs
**Autonomy:** autonomous

- [ ] `gt rig add` validates git repo health
- [ ] Auto-detect project type and suggest crew setup
- [ ] Generate default CLAUDE.md if missing
- [ ] Initialize .beads directory on rig add

### Phase 2: Convoy Improvements
**Goal:** Better visibility into work state
**Autonomy:** autonomous

- [ ] `gt convoy status` shows all rig progress
- [ ] Convoy completion triggers notifications
- [ ] Stale convoy detection and cleanup
- [ ] Export convoy summary for reports

### Phase 3: Dashboard (Optional)
**Goal:** Web UI for monitoring
**Autonomy:** needs-guidance

- [ ] Real-time agent status
- [ ] Convoy progress visualization
- [ ] Hook state inspection
- [ ] Log streaming

---

## Backlog (Low Priority)

- [ ] Multi-town support
- [ ] Remote agent coordination
- [ ] Metrics and analytics
- [ ] Integration with Linear/GitHub Issues

---

## Dependencies

- **Needs from other rigs:** gt-cli-source for CLI modifications
- **Provides to other rigs:** Orchestration for all rigs in the town

---

## Active Rigs

| Rig | Path | Status |
|-----|------|--------|
| cipherphall | ~/Code/gt/cipherphall | Active |
| perbot | ~/Code/gt/perbot | Active |
| musicgenie | ~/Code/gt/musicgenie | Active |

---

## Notes

- This is the Gastown Town workspace, not the gt CLI source
- Mayor runs here for orchestration
- Rigs are symlinked/cloned into this workspace
- Beads ledger at .beads/ tracks cross-rig work
