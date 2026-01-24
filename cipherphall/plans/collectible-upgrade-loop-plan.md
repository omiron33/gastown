---
title: Collectible Upgrade Loop (Stickers, Standee Materials, Tier FX)
formula: collectible-upgrade-loop
type: plan
version: 1
priority: 20
convoy:
  name: "Collectible Upgrade Loop"
  threat_level: standard
gates:
  - after: phase-3
    type: build
    command: "pnpm build"
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
---

# Collectible Upgrade Loop (Stickers, Standee Materials, Tier FX)

> Status: Planned
> Goal: Create a dopamine-driven collectible upgrade loop across sticker tiers and standee materials, with visible tier FX and safe downgrade controls.

## Outcomes
- Tiered collectibles (Silver/Gold now, extensible later) across sticker upgrades and standee material unlocks.
- Upgrades replace older tiers in UI, while prior tiers remain stored for downgrade/rollback.
- Clear downgrade controls when deleting: choose target tier or remove all.
- Tier FX communicates rarity (e.g., Gold sparkles, Silver shimmer) in UI + world.
- Persistence ties upgrades to character or asset ownership.
- Baseline: Asset Image Gen standee output is **Bronze** cosmetic tier (PBR grain/cardboard edge).

## Scope
### In scope
- Sticker tier upgrades (Silver → Gold) with UI replacement + downgrade path.
- Standee material tiers (e.g., Oak/Chrome/Gold) and unlock tracking.
- Pose upgrade collectibles (tiered pose variants, unlocked alongside materials).
- Tier FX (particles/badges) for upgraded items.
- Data model + persistence for collectible tiers and upgrade history.
### Out of scope
- Marketplace/auction systems.
- Cross-account trading.
- Monetization.

## Assumptions & Constraints
- Upgrades are deterministic and reversible via downgrade flow.
- Critical assets must be present before UX work is finalized.
- Missing assets default to `ast_placeholder_token_a` (standee token placeholder).

## Execution Phases

### Phase 1 – Manual Critical Collectible Assets + Discovery {#phase-1}
Manual asset phase. If a required asset is missing, default to `ast_placeholder_token_a` (standee token placeholder).
- [ ] Define tier system (Silver/Gold now) and upgrade rules.
- [ ] Manually create/curate critical assets: tier badges, particle textures, material swatches.
- [ ] Validate tier assets in UI prototypes (badge + sparkles).

### Phase 2 – Data Model & Persistence {#phase-2}
- [ ] Define upgrade metadata schema (tier, source, timestamp, downgrade targets).
- [ ] Add persistence for upgrades and unlocks.
- [ ] Implement upgrade history tracking for stickers/materials.

### Phase 3 – UX & Upgrade Flow {#phase-3}
- [ ] Replace lower-tier sticker views when upgraded.
- [ ] Add downgrade choice modal (e.g., downgrade to Silver or remove all).
- [ ] Add material tier selector with locked states and unlock feedback.

### Phase 4 – Tier FX & Validation {#phase-4}
- [ ] Apply tier FX in UI (Gold sparkles, Silver shimmer).
- [ ] Apply tier FX in world (standee aura/particle hints).
- [ ] Validate upgrade/downgrade loop end-to-end.

## Particle / Tier FX Ideas
- **Gold:** bright sparkles with short-lived glints + warm halo.
- **Silver:** subtle shimmer dust + cool glow outline.
- **Bronze (future):** faint ember flecks + low intensity pulse.

## Task Backlog
- Add collectible tiers beyond Gold (Platinum, Neon, Mythic).
- Add animated material shaders for standee edges.
- Add collectible trophy cabinet / display wall.
- Add progression UI that summarizes upgrade streaks.

## Parallel / Unblock Options
- Use placeholder tier badges until final art arrives.
- Build downgrade modal before persistence schema finalizes.
