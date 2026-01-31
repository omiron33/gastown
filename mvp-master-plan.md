# MVP Master Plan

**Updated:** 2026-01-24
**Vision:** Ship creative AI tools that work locally and feel good to use
**Ship Target:** Each rig has independent MVP milestone

---

## Active Rigs

| Rig | MVP Goal | Status | Priority |
|-----|----------|--------|----------|
| perbot | Production-ready image gen with quality prompting + LoRA | 40% | **P0** |
| cipherphall | Playable 3D vibe-coding RPG with diegetic terminals | 75% | P1 |
| musicgenie | End-to-end song generation from lyrics | 60% | **PAUSED** |

---

## Top 3 Actions (Global)

1. **JSON Prompt Pipeline** - perbot - autonomous
   - Kill poetic fluff, concrete prompts only
   - SceneSpec → PromptPackage transformer
   - Blocks all LoRA routing work

2. **LoRA Library + Router** - perbot - autonomous
   - Index existing LoRAs, fetch Civitai metadata
   - Intent-based selection (camera/lighting/texture)
   - ComfyUI workflow patching

3. **Rating & Telemetry** - perbot - autonomous
   - Capture what works for training data
   - Thumbs up/down + failure reasons
   - Bad meter scoring

---

## Rig MVP Summaries

### perbot (P0 - PRIORITY)
- **MVP:** Full production-ready image gen with quality prompting, LoRA library, intent-based routing, rating system
- **Current:** Core generation works, prompting is weak (poetic fluff), no LoRA management
- **Blockers:** None - autonomous work
- **Scope:** ALL current plans and ideas to production ready
- **Link:** `perbot/mvp-plan.md`

### cipherphall (P1)
- **MVP:** Player walks 3D world, uses diegetic cyberdeck to run vibe-coding jobs, completes Act 1 quests
- **Current:** World done, terminal works as overlay, need to embed in 3D
- **Blockers:** Cyberdeck GLB integration, input routing when focused (needs-guidance)
- **Link:** `cipherphall/mvp-plan.md`

### musicgenie (PAUSED)
- **MVP:** Enter lyrics + style, generate song, preview/download audio files
- **Current:** Backend scaffolded, ComfyUI workflow exists, UI basic
- **Blockers:** Paused to focus on perbot
- **Link:** `musicgenie/mvp-plan.md`

---

## Perbot MVP Scope (Full Production Ready)

Everything below is in-scope for perbot MVP:

| Component | Plan | Status |
|-----------|------|--------|
| JSON Prompt Pipeline | `perbot-prompting-telemetry-plan.md` | Phase 1 |
| Prompt Telemetry | `perbot-prompting-telemetry-plan.md` | Phase 2-3 |
| Rating System | `perbot-prompting-telemetry-plan.md` | Phase 3 |
| Refinement Loop Spec | `perbot-prompting-telemetry-plan.md` | Phase 4 |
| Character Consistency Spec | `perbot-prompting-telemetry-plan.md` | Phase 5 |
| LoRA Library | `perbot-theming-engine-plan.md` Phase 6 | Not started |
| LoRA Router | `perbot-theming-engine-plan.md` Phase 6 | Not started |
| ComfyUI Workflow Patching | `perbot-theming-engine-plan.md` Phase 6 | Not started |
| Queue Robustness | `perbot/mvp-plan.md` Phase 5 | 90% |

**Deferred (behind feature flag):**
- UI Redesign (Nebula Canvas) - `ENABLE_NEBULA_UI=true`
- Theme System (Phases 1-5 of theming plan)

---

## Cross-Rig Dependencies

| Dependency | From | To | Status |
|------------|------|-----|--------|
| Shared queue service | perbot | musicgenie | Active |
| omi-db PostgreSQL | infra | all rigs | Stable |
| ComfyUI backend | omipc | perbot, musicgenie | Stable |
| Gastown CLI | gt-cli-source | all rigs | Stable |

---

## Review Triggers

- **On context switch:** Check focus alignment (`/focus`)
- **On milestone:** Review rig MVPs, update master plan
- **On completion:** Archive plan, update statuses
