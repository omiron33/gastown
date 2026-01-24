---
title: MVP Roadmap - Vibe Coding in the 3D World
formula: mvp-vibe-coding-world
type: plan
version: 1
convoy:
  name: "MVP Vibe Coding"
phases:
  - id: block-1
  - id: block-2
  - id: block-3
  - id: block-4
  - id: block-5
---

# MVP Roadmap: Vibe Coding in the 3D World

> Status: Active
> Priority: P0 - Ship Focus
> Created: 2026-01-17

## Definition of Done (MVP Ship Criteria)

A player can:
1. ✅ Walk around the 3D world with working camera and collision
2. ✅ Enter interiors (clinic, vendor, ops hub)
3. ⏳ Interact with terminals and launch vibe-coding jobs through the **diegetic cyberdeck**
4. ✅ See job status, runner activity, and chatter through in-world UI
5. ⏳ Complete Act 1 quest chain (Q001-Q003) and unlock Act 2
6. ✅ All core assets load without errors

**NOT in MVP scope:** Admin screens, standalone TUI (for devs only), mail system, day/night cycle, advanced filters.

---

## Current State Summary

| System | Status | Notes |
|--------|--------|-------|
| 3D World + Collision | ✅ Complete | Interiors, portals, camera modes |
| Asset Pipeline | ✅ Complete | Manifest validates, 90 assets cataloged |
| Gastown Backend | ✅ Complete | Job dispatch, ledger, recovery, parallel exec |
| The Deck UI | ✅ Complete | Terminal commands, matrix stream, caching |
| Operations Board | ✅ Complete | Runner pool, job board, salvage |
| Street Feed/Comm | 🟡 90% | Phases 1-4 done, phases 5-7 deferred |
| **Diegetic Cyberdeck** | ⏳ 25% | GLB exists, UI embedding not wired |
| Quest Chain | ✅ Complete | Q001-Q003 scripted, Act 2 drafted |

---

## Execution Priority Stack

Execute in this order. Each block must complete before moving to the next.

### BLOCK 1: Diegetic Terminal Integration (Critical Path) {#block-1}
**Goal:** Coding happens THROUGH the world, not separate UI

| Priority | Plan/Task | Phase | What's Needed |
|----------|-----------|-------|---------------|
| P0.1 | `cyberdeck-diegetic-terminal-plan.md` | Phase 1 | Extract TerminalShell from TerminalOverlay |
| P0.2 | `cyberdeck-diegetic-terminal-plan.md` | Phase 2 | CyberdeckRig + screen anchor for UI embedding |
| P0.3 | `cyberdeck-diegetic-terminal-plan.md` | Phase 3 | Wire to WorldScreen, replace overlay with diegetic view |
| P0.4 | `cyberdeck-diegetic-terminal-plan.md` | Phase 4 | Validation: camera lock, input routing, exit handling |

**Deliverables:**
- `src/app/world/TerminalShell.tsx` - Reusable terminal UI
- `src/app/world/CyberdeckRig.tsx` - 3D model attached to camera
- `src/app/world/CyberdeckScreen.tsx` - UI embedded in screen mesh
- WorldScreen/WorldScene updates for diegetic flow

### BLOCK 2: World-Gastown Connection {#block-2} ✓
**Goal:** Jobs dispatched from in-world terminals, status visible in world

| Priority | Task | Source | What's Needed |
|----------|------|--------|---------------|
| P1.1 | Terminal → Job Dispatch | ✓ | `job queue/list/status/cancel/retry/stats` commands in agent_ops |
| P1.2 | In-world status display | ✓ | Job events dispatch to app state, surface in street feed |
| P1.3 | Ops board in-world access | ✓ | DeckPopup available (Phase 6 complete) |

**Deliverables:**
- `src/app/gameplay/terminal.ts` ✓ (Gastown job dispatch commands)
- Event dispatch for job queue/cancel/retry actions ✓

### BLOCK 3: Asset Validation Pass {#block-3} ✓
**Goal:** All assets load cleanly, no broken refs

| Priority | Task | Source | What's Needed |
|----------|------|--------|---------------|
| P2.1 | Validate asset manifest | ✓ | 43 assets in manifest, 34 found, 0 missing paths |
| P2.2 | Scene walk-through | ✓ | clinic/vendor/ops interiors exist (63MB each) |
| P2.3 | GLB load test | ⚠️ | 4 placeholder GLBs need real meshes (see notes) |

**Validation Results:**
- Manifest: `assets/manifests/assets.json` - 43 entries
- Found: 34 assets with valid paths exist on disk
- Null paths: 9 interior prop placeholders (expected - need sourcing)
- Placeholder GLBs (52 bytes, need replacement):
  - `bld_hub_spire_a.glb` - hub landmark
  - `npc_rook_vance_a.glb` - character
  - `prop_data_cache_a.glb` - collectible prop
  - `ice_sentry_a.glb` - enemy ICE

**Note:** Placeholder GLBs are valid glTF but empty. Game will load without errors but show nothing for these assets.

### BLOCK 4: Quest Flow Validation {#block-4}
**Goal:** Player can complete Act 1 → unlock Act 2

| Priority | Task | Source | What's Needed |
|----------|------|--------|---------------|
| P3.1 | Q001 playthrough | `clear-daemon` | Verify completion triggers Q002 |
| P3.2 | Q002 playthrough | `collect-caches` | Verify completion triggers Q003 |
| P3.3 | Q003 playthrough | `retrieve-token` | Verify Act 2 unlock |
| P3.4 | Act 2 entry point | Quest system | Confirm Act 2 quests are accessible |

---

### BLOCK 5: TUI as In-Game Cyberdeck {#block-5}
**Goal:** Cipherphall Engine TUI is a usable cyberdeck variant in-world

| Priority | Task | Source | What's Needed |
|----------|------|--------|---------------|
| P4.1 | TUI launch from world | New | Terminal command or item triggers TUI mode |
| P4.2 | TUI ↔ World state sync | IPC | Job state reflects in both interfaces |
| P4.3 | TUI as progression unlock | Quest system | Advanced deck earned through gameplay |

**Design Note:** The TUI becomes the "hacker's cyberdeck" — a powerful interface unlocked later in progression. Players start with the basic diegetic cyberdeck (Block 1) and upgrade to TUI access.

---

## Deferred to Post-MVP

These are complete or near-complete but **not required for ship**:

| System | Plan | Status | Why Deferred |
|--------|------|--------|--------------|
| Street Feed Phases 5-7 | `agent-messaging-activity-plan.md` | 90% | Compact modes, mail, persistence - polish |
| Day/Night Cycle | `day-night-cycle-plan.md` | Planned | Atmosphere only, no gameplay impact |
| Scene Visual Polish | `blender-scene-prompting-plan.md` | 90% | Thumbnails and iteration |
| Performance Stress Tests | Master plan backlog | Planned | Post-ship optimization |

---

## Existing Plan Priority Order

For reference, here's the ordered priority of existing plans:

1. **`cyberdeck-diegetic-terminal-plan.md`** - P0 (Block 1)
2. **`gastown-library-integration-plan.md`** - ✅ Complete
3. **`gastown-town-root-default-plan.md`** - ✅ Complete
4. **`vibe-terminal-ui-plan.md`** (The Deck) - ✅ Complete
5. **`agent-dashboard-convoy-plan.md`** (Ops Board) - ✅ Complete
6. **`agent-messaging-activity-plan.md`** (Phases 1-4 ✅, 5-7 deferred)
7. **`questlines-and-walkthrough-tutorials-plan.md`** - ✅ Complete
8. **`world-realization-plan.md`** - ✅ Complete
9. **`cyberpunk-city-asset-pipeline-plan.md`** - ✅ Complete

---

## Backlogged Tasks from Completed Plans

These were explicitly deferred in completed plans:

| Task | Source Plan | Priority |
|------|-------------|----------|
| Nuyen displays on extractions | agent-messaging-activity | Post-MVP |
| Priority-level filtering | agent-messaging-activity | Post-MVP |
| Text search in chatter | agent-messaging-activity | Post-MVP |
| Fixer mail system (Phase 7) | agent-messaging-activity | Post-MVP |
| Sound effects for alerts | agent-messaging-activity | Post-MVP |
| IndexedDB persistence | agent-messaging-activity | Post-MVP |
| 3D mesh attachments for gear | inventory-gear-ui | Post-MVP |
| Automated thumbnail generation | master-plan | Post-MVP |
| Performance budgets/stress tests | master-plan | Post-MVP |

---

## Cyberdeck Progression Model

| Tier | Deck | Access | Capabilities |
|------|------|--------|--------------|
| 1 | **Street Deck** | Starting gear | Basic terminal commands, single job dispatch |
| 2 | **Diegetic Cyberdeck** | Act 1 completion | Full UI in first-person view, multi-job queue |
| 3 | **Cipherphall TUI** | Act 2 unlock | Full ratatui interface, parallel runners, advanced ops |

The TUI is the endgame deck — players earn access by proving themselves in the streets.

---

## Success Metrics

MVP ships when:
- [ ] Diegetic cyberdeck renders with embedded terminal UI
- [ ] Player can dispatch a vibe-coding job from in-world terminal
- [ ] Job status appears in street feed
- [ ] TUI launches from world and syncs state with game
- [ ] Quest Q001→Q002→Q003 completes without errors
- [ ] Asset validation passes with no errors
- [ ] 10-minute playthrough without crashes

---

## Next Action

**Start Block 1, Phase 1:** Extract TerminalShell from TerminalOverlay

This unblocks the entire diegetic terminal integration chain.
