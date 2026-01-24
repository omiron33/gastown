> **ARCHIVED:** 2026-01-20 — All phases complete. See master-plan-planner.md for current status.

# 3D World & Player Interaction Plan

## Outcomes
- The 3D world is the primary UI surface (3/4 view).
- Player avatar can move, select, and interact with world objects.
- Interactions are diegetic: terminals + NPCs + gates are tangible scene entities.
- Full-screen terminal mode is entered/exited from the world without breaking input/camera.

## Scope
### In scope
- 3/4 camera + player controller (click-to-move).
- Interactable system (hover/selection/highlight + approach radius).
- Full-screen terminal overlay that captures input while active.
- Low-poly placeholder characters (player + NPCs) and terminals as 3D objects.
- Hub POI layout (mission board, clinic, vendor, loadout dock, agent ops) and district gates.
### Out of scope
- Final art pass (high-poly characters, animations, VFX).
- Full navmesh/pathfinding (start with direct click-to-move and simple collision bounds).
- Cinematic dialogue system (placeholder barks + minimal interaction text).

## Assumptions & Constraints
- View mode is **3/4** and interaction is **in-world** (no web-app panels).
- Terminal UX is **full-screen** when activated (keyboard focus captured).
- NPCs and terminals can remain low-poly placeholders until art arrives.
- All functionality must be reachable through interactables in the world (terminals/NPCs/gates).
- Clicking an interactable auto-walks the player into range and auto-activates it (MVP).
- Camera supports free orbit rotation (smooth, clamped) in world mode.
- HUD visibility/affordances are deck-scoped (what you see depends on the deck you own/use).
- HUD can be toggled on/off; default is minimal diegetic prompts.
- HUD toggle methods: terminal command and hotkey (`H`).
- HUD toggle is persisted globally for the player (saved in DB).
- HUD (when enabled) can show core + quest + agent + repo/district telemetry around the viewport edges.
- HUD (at higher tiers) can also show a “danger/trace estimate” derived from repo metrics + active world modifiers.
- Loot is physical-only (spawn crates; player must pick up in-world).
- Loot pickup is click-to-pickup (auto-walk into range, then pickup triggers).
- Asset creation must not block progress: vendor CC0 assets into repo + procedural placeholders.
- Collision (MVP) is “big blockers only”: hub walls + major buildings + terminals + gates block; crates/NPCs do not block.
- HUD telemetry is deck-tier gated: MVP tiers start at 0–5 (expand later); higher tier decks unlock more telemetry and more HUD customization.
- HUD widget configuration is managed via the hub `ar_settings` terminal (tier 5+).

## Dependencies
- `src/app/world/*` (R3F scene scaffolding).
- `src-tauri/src/world/*` (layout generation).
- `src/app/state/*` and `src/app/tauri/*` (events + persistence bridge).
- Asset loader + manifest (`assets/manifests/assets.json`, loader modules).
- `docs/poi-map.md` (hub POIs, gates, and terminal mapping).

## Execution Phases
### Phase 1 – Discovery ✅
- [x] Audit current `WorldScene` camera, controls, and rendering assumptions.
- [x] Inventory existing interaction surfaces and define “world mode” vs “terminal mode”.
- [x] Inventory required interactables (terminals, NPCs, gates) and placeholder asset needs.
- [x] Choose an MVP asset sourcing strategy (open-source packs + procedural placeholders).
- [x] Identify persistence requirements for player position + last interaction context.

### Phase 2 – Design/Architecture ✅
- [x] Define click-to-move controller (speed, acceleration, bounds, collision strategy).
- [x] Define selection/hover/highlight model (raycast targets, priority, focus rules).
- [x] Define interaction state machine (enter/exit terminal, lock camera, input routing).
- [x] Define hub POIs + district gates as first-class scene entities tied to world state.
- [x] Define asset sourcing/placeholder rules (manifest ids, fallback meshes, licensing notes).
- [x] Define HUD tiers and widget unlocks by deck tier.

### Phase 3 – Implementation ✅
- [x] Implement player avatar entity and click-to-move controller with camera follow.
- [x] Implement interactables + highlighting + activation rules (terminals/NPCs/gates).
- [x] Implement full-screen terminal overlay entry/exit and input capture.
- [x] Implement hub POIs and district gates as tangible world objects with spawn anchors.
- [x] Implement physical loot crates + pickup interaction + inventory add flow.
- [x] Implement placeholder asset generator/fallbacks for missing meshes.

### Phase 4 – Validation ✅
- [x] Validate movement + selection feel (no jitter; predictable click targets).
- [x] Validate terminal transitions (enter/exit returns to world cleanly; no input leaks).
- [x] Validate persistence (reload restores position and mode safely).
- [x] Profile performance and apply basic optimizations (instancing, culling, reduced re-renders).
- [x] Validate loot crate spawn/pickup loop and persistence.

## Risks & Mitigations
- **Risk:** Click-to-move feels “slippery” without navmesh. **Mitigation:** snap-to-ground plane, clamp velocity, short approach radius, visible destination marker.
- **Risk:** Terminal overlay breaks pointer/camera state. **Mitigation:** explicit world/terminal input routing and focus trap in terminal mode.
- **Risk:** Asset sourcing becomes a blocker. **Mitigation:** procedural placeholders + curated CC0 packs; treat art as swappable, not required.

## Decisions (to unblock implementation)
- Persist HUD toggle + config in `player_progression.deck.hud` (JSON) so it ships without a new settings table.
- Standardize MVP asset packs on vendored CC0 kits (start with Kenney + Quaternius), with procedural fallbacks for any missing ids.

## Task Backlog
- Add ambient NPC roaming and crowd density.
- Add simple animation state for player + NPCs (idle/walk).

## Parallel / Unblock Options
- Prototype player controller in isolation before wiring terminal apps.
