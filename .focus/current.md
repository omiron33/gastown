# Current Focus

**Updated:** 2026-01-24
**MVP Target:** Ship perbot to production-ready with quality prompting + LoRA

---

## Top 3 (Active)

1. **JSON Prompt Pipeline** - Kill poetic fluff
   - Rig: perbot
   - Autonomy: autonomous
   - Status: ready
   - Plan: `perbot/plans/perbot-prompting-telemetry-plan.md`
   - Tasks: SceneSpec schema, PromptPackage transformer, concreteness scoring

2. **LoRA Library + Router** - Intent-based LoRA selection
   - Rig: perbot
   - Autonomy: autonomous
   - Status: blocked by Phase 1
   - Plan: `perbot/plans/perbot-theming-engine-plan.md` Phase 6
   - Tasks: loras/index.json, Civitai indexer, intent router, workflow patcher

3. **Rating & Telemetry** - Capture training data
   - Rig: perbot
   - Autonomy: autonomous
   - Status: blocked by Phase 1
   - Plan: `perbot/plans/perbot-prompting-telemetry-plan.md`
   - Tasks: DB schema, rating UI, bad meter scoring

---

## Deferred

- Cipherphall cyberdeck integration — P1, after perbot MVP
- Perbot UI redesign (Nebula Canvas) — behind feature flag
- Musicgenie — PAUSED (rig parked)
- Council runner multi-agent — post-MVP
- Day/night cycle — post-MVP atmosphere
- Combat system — Act 2 scope
- Model refresh pipeline — needs training data from rating system

---

## Completed (Recent)

- [x] TUI paused rigs section
- [x] TUI dashboards (summary/focus/reminder)
- [x] Perbot admin VRAM controls + logs
- [x] Perbot hide downrated runs
- [x] Perbot refresh button for missing images
- [x] Musicgenie delete functionality
- [x] Musicgenie prompt/language fix
- [x] MVP plans for all repos (25 created)
- [x] Beaded all repos for rig import (21 beaded)
- [x] Focus + MVP planning skills
- [x] Rig pause/unpause skill
- [x] Rig onboarding system (Phases 1-3)
- [x] Concierge persona system wired

---

## Notes

- **Perbot is P0** — all current plans and ideas to production ready
- Cipherphall demoted to P1 until perbot MVP ships
- Musicgenie paused to focus on higher priorities
