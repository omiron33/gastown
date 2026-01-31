# Master Plan Planner

> **Status:** IN PROGRESS
> **Last Updated:** 2026-01-30
> **Active Plans:** 32 | **Archived:** 28

## Project Overview

Cipherphall is a 3D diegetic vibe-coding RPG. Players explore a low-poly repo-city, run agent missions via in-world terminals, and interact with AI coding assistants (Claude, Codex) through a cyberpunk Shadowrun-inspired interface.

## Current Focus

1. **Standee-First Asset Pipeline** - Complete the Blender queue processor to unblock downstream plans
2. **Fleet Scheduler TUI** - Fix plan discovery for fleet mode in cipherphall-engine
3. **Plan Hygiene** - Maintain sync between plans and implementation

---

## Active Plans by Category

### Asset Pipeline (Critical Path)

| Priority | Plan | Status | Blocker |
|----------|------|--------|---------|
| 15 | `standee-asset-pipeline-rebuild-plan.md` | In Progress | Phase 5-6 complete, backlog items |
| 18 | `image-gen-backend-toggle-plan.md` | In Progress | Phase 1-2 complete |
| 20 | `blender-standee-cutout-integration-plan.md` | In Progress | **Blender queue processor stub** |
| 22 | `manual-chatgpt-asset-gen-plan.md` | Planned | - |
| 26 | `standee-asset-catalog-expansion-plan.md` | Planned | Depends on standee rebuild |
| 30 | `unified-asset-pipeline-plan.md` | Planned | Depends on blender-cutout |
| 35 | `standee-edge-cosmetics-plan.md` | Planned | Depends on blender-cutout |

### World & Gameplay Systems (Complete)

| Plan | Status |
|------|--------|
| `combat-system-plan.md` | ✅ Complete |
| `hacking-minigame-plan.md` | ✅ Complete |
| `dialog-system-plan.md` | ✅ Complete |
| `inventory-gear-ui-plan.md` | ✅ Complete |
| `minimap-navigation-plan.md` | ✅ Complete |
| `cyberpunk-atmosphere-plan.md` | ✅ Complete |
| `questlines-and-walkthrough-tutorials-plan.md` | ✅ Complete |

### Agent Orchestration

| Priority | Plan | Status |
|----------|------|--------|
| 25 | `deck-telemetry-and-refresh-plan.md` | ✅ Complete |
| 28 | `tui-telemetry-fix-plan.md` | Active |
| 27 | `clawdbot-integration-brief-plan.md` | Planned |
| 10 | `clawdbot-install-phase1-plan.md` | Planned |
| - | `cipherphall-engine-plan.md` | ✅ Complete (10 phases) |
| - | `agent-orchestration-gastown-plan.md` | ✅ Complete |
| - | `gastown-native-planning-spec.md` | Reference doc |
| - | `gastown-plan-convoy-walkthrough.md` | Reference doc |
| - | `fleet-daemon-patrol-integration.md` | In Progress |

### World Polish

| Priority | Plan | Status |
|----------|------|--------|
| 90 | `hub-world-map-scale-plan.md` | Planned |

### External Showcase

| Priority | Plan | Status |
|----------|------|--------|
| 50 | `cipherphall-landing-page.md` | Planned |
| 70 | `portfolio-website.md` | Planned |

### Future Features (Backlog)

| Priority | Plan | Status |
|----------|------|--------|
| 12 | `backlog/sonnet-agent-tiering-plan.md` | Backlog (high urgency) |
| 22 | `asset-database-tracking-plan.md` | Backlog (default sticker UI done) |
| 40 | `clinic-stylized-blender-backlog-plan.md` | Backlog |
| 50 | `day-night-cycle-plan.md` | Backlog |
| 95 | `hex-world-rebuild-plan.md` | Planned |
| - | `collectible-upgrade-loop-plan.md` | Planned |
| - | `vibe-work-integration-plan.md` | Complete |
| - | `mvp-vibe-coding-world-roadmap.md` | Reference |

---

## Archived Plans (28)

Completed plans moved to `plans/archived/`:

**World Systems:** 3d-world-player-interaction, diegetic-world-systems-integration, world-realization, world-scene-expansion, world-visualization-repo-mapping

**UI Systems:** vibe-terminal-ui, agent-dashboard-convoy, agent-messaging-activity, cyberdeck-diegetic-terminal, cyberdeck-progression-system

**Gastown:** gastown-default-mode-and-synopsis, gastown-full-workflow-tui-spec, gastown-library-integration, gastown-town-root-default

**Asset Pipeline:** asset-pipeline-content, cyberpunk-city-asset-pipeline

**Gameplay:** core-gameplay-implementation, quest-node-graph

**Other:** agent-pipeline-implementation, bead-prefix-mismatch-investigation, blender-scene-prompting

---

## Fleet Scheduler

Run the fleet scheduler to execute plans automatically:

```bash
# From cipherphall-engine TUI
Press Shift+F to open Fleet modal

# Or via CLI
npx ts-node scripts/fleet-scheduler.ts --status
npx ts-node scripts/fleet-scheduler.ts --max-parallel 3
```

### Dependency Graph

```
standee-asset-pipeline-rebuild (P15)
    ↓
blender-standee-cutout-integration (P20)
    ↓
unified-asset-pipeline (P30)
standee-edge-cosmetics (P35)
    ↓
clinic-stylized-blender-backlog (P40)
```

---

## Key Deliverables (Implemented)

### Core Systems ✅
- 3D world with R3F (isometric + follow camera)
- Interior system with portals
- Diegetic terminal system
- Combat system (hex-grid, tactical)
- Hacking minigame (Ether Run)
- Quest system with onboarding chain
- Dialog system with skill checks
- Inventory & gear system
- Minimap & navigation
- Cyberpunk atmosphere (weather, particles, post-processing)

### Agent Orchestration ✅
- Cipherphall Engine TUI (ratatui)
- Gastown integration (gt/bd CLI)
- Multi-provider support (Claude, Codex)
- Convoy/formula execution
- Fleet scheduler

### Asset Pipeline ✅ (Partial)
- Image-to-3D via Tripo
- Standee image generation via OpenAI
- 90-asset catalog with prompts
- Manifest integration
- **Pending:** Blender cutout queue processor

---

## Notes

- Plans with `formula:` frontmatter are executable via fleet scheduler
- Completed plans are archived to `plans/archived/`
- Use `gt convoy list` to track active work
- See `docs/dev-setup.md` for Gastown integration setup
