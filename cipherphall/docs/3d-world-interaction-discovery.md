# 3D World Interaction Discovery

Date: 2026-01-12

## Current WorldScene camera, controls, rendering
- `src/app/world/WorldScene.tsx` uses a fixed camera position `[18, 20, 18]` with `fov: 45`.
- `OrbitControls` are enabled (pan/zoom/rotate) with min/max distance and polar angle clamps.
- Scene renders a grid, ambient + directional lights, and one box mesh per `WorldEntityView`.
- Entity color is derived from marker type or activity tier; scale comes from asset manifest category fallback.
- No GLB asset loading in WorldScene yet; meshes are procedural boxes.
- Stats overlay is on in dev (`<Stats />`).

## Current interaction surfaces
- Navigation is route-based (web screens) via `AppShell` nav: `/hub`, `/world`, `/terminal`, `/agent-run`.
- `WorldScreen` is a web UI with scan controls, status panels, and a world grid preview.
- `TerminalScreen` is a web UI terminal shell, not a world-embedded terminal overlay.
- HUD is always rendered as `HudShell` in `AppShell`; it is not yet deck-tier gated or toggleable in-world.
- No world/terminal mode input routing exists; current input is standard DOM routing.

## Existing interactables and gaps
- `WorldEntityView` supports `building`, `prop`, `npc`, `marker`, but there is no interactable system yet.
- No player avatar entity, click-to-move controller, or selection/raycast handling.
- No diegetic terminals, gates, or loot crates in the scene.
- Current scene is a layout visualization, not a playable world.

## Asset inventory and missing placeholders
- Asset manifest currently includes: building, prop, npc, ice.
- Missing placeholder classes for MVP gameplay:
  - Player avatar
  - Terminal kiosks (mission board, clinic, vendor, loadout, ops, scan, AR settings)
  - Gates (hub <-> district)
  - Loot crates
  - Interaction markers (hover/selection rings)

## MVP asset sourcing decision
- Use vendored CC0 packs (Kenney + Quaternius) under `assets/third_party/` with `LICENSE` + `SOURCE.md`.
- Keep procedural primitives as fallback for any missing ids so builds never block on art.

## Persistence requirements
- Persist player position and last facing/camera state (for reload continuity).
- Persist last interaction context (current district + last terminal/POI).
- Persist HUD toggle and widget config (planned under `player_progression.deck.hud`).
- Track terminal mode vs world mode on reload (avoid input leaks).
- Existing schema only stores `player_progression.deck` and `lastHubLocation`; no position/mode fields yet.
- Migration plan: add `player_progression.world_state` JSON (position, facing, last_poi, mode) or a new `player_world_state` table keyed by player_id.
