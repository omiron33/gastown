# Cipherphall MVP Plan

**Updated:** 2026-01-24
**Prefix:** ci
**MVP Definition:** A player can explore the 3D world, use diegetic terminals to run vibe-coding jobs, and complete Act 1 quest chain.

---

## Ship Criteria

A player can:
1. [x] Walk around the 3D world with working camera and collision
2. [x] Enter interiors (clinic, vendor, ops hub)
3. [ ] **Use diegetic cyberdeck to launch jobs** (terminal embedded in world)
4. [x] See job status and activity through in-world UI
5. [ ] **Complete Act 1 quest chain (Q001-Q003)**
6. [x] All core assets load without errors

---

## Current State

| Component | Status | Notes |
|-----------|--------|-------|
| 3D World | Done | Interiors, portals, camera modes working |
| Asset Pipeline | Done | 90 assets, manifest validates |
| Terminal Commands | Done | job dispatch, status, cancel, retry |
| The Deck UI | Done | Matrix stream, caching, commands |
| **Diegetic Cyberdeck** | 25% | GLB exists, UI not embedded |
| Quest Chain | 80% | Q001-Q003 scripted, triggers need testing |
| Street Feed | 90% | Phases 1-4 done |

---

## Phase Breakdown

### Phase 1: Diegetic Cyberdeck Integration
**Goal:** Terminal UI renders inside 3D cyberdeck model, not as overlay
**Autonomy:** needs-guidance (camera behavior, input routing decisions)

- [ ] Extract TerminalShell from TerminalOverlay as reusable component
- [ ] Create CyberdeckRig component (3D model attached to camera)
- [ ] Create CyberdeckScreen component (UI embedded in screen mesh)
- [ ] Wire WorldScreen to show diegetic view instead of overlay
- [ ] Handle camera lock and input routing when focused

### Phase 2: Quest Chain Validation
**Goal:** Act 1 plays through without breaks
**Autonomy:** autonomous

- [ ] Test Q001 (intro) → Q002 (first job) → Q003 (unlock ops hub)
- [ ] Verify progression saves correctly
- [ ] Ensure quest triggers fire on correct conditions
- [ ] Add Act 1 complete state, tease Act 2

### Phase 3: Polish Pass
**Goal:** MVP feels good, no rough edges
**Autonomy:** autonomous

- [ ] Loading states for all async operations
- [ ] Error handling with user-friendly messages
- [ ] Asset placeholder cleanup (4 GLBs need real meshes)
- [ ] Performance check on target hardware

---

## Backlog (Low Priority)

Items that won't block MVP but are captured:

- [ ] Day/night cycle - atmosphere polish
- [ ] Combat system - Act 2 scope
- [ ] Council runner multi-agent - experimental
- [ ] Minimap navigation - nice-to-have
- [ ] Hacking minigame - Act 2 scope

---

## Dependencies

- **Needs from other rigs:** None (self-contained)
- **Provides to other rigs:** Gastown orchestration patterns, persona system

---

## Related Plans

Active:
- `plans/concierge-persona-system-plan.md` - Core done
- `plans/rig-onboarding-pipeline-plan.md` - Phase 4 remaining

Archived (completed):
- `plans/archived/cyberdeck-diegetic-terminal-plan.md` - Reference for Phase 1
- `plans/archived/core-gameplay-onboarding-plan.md` - Quest design reference
