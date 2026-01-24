# 3D World Interaction Design

Date: 2026-01-12

## Click-to-move controller (MVP)
- **Target acquisition:**
  - Ground click -> set `moveTarget` to clicked world position (projected to ground plane).
  - Interactable click -> set `moveTarget` to its `approachPoint` and set `pendingActivation`.
- **Movement step:**
  - Per-frame velocity = `direction * speed` with optional accel smoothing.
  - Suggested defaults: `speed = 4.5 units/sec`, `accel = 12`, `decel = 16`.
- **Stopping:**
  - Stop when `distance <= stopRadius` (default `0.35`).
  - For interactables use `approachRadius` (default `0.8`) and trigger activation on enter.
- **Bounds/collision:**
  - Clamp movement to hub bounds and district bounds.
  - MVP collision is “big blockers only” (walls, major buildings, terminals, gates).
- **Input rules:**
  - Ground click always overrides prior ground target.
  - Interactable click overrides ground target and sets a pending activation token.
  - If player is already in `approachRadius`, trigger activation immediately.

## Selection / hover / highlight rules
- **Raycast priority:** interactables > quest markers > props > ground plane.
- **Hover state:**
  - Hovered entity shows a thin emissive ring + tooltip label.
- **Selected state:**
  - Selected entity shows a thicker ring + label lock until cleared or new selection.
- **Focused state:**
  - When the player is within `approachRadius`, show an “Activate” prompt.
- **Edge cases:**
  - If multiple hits overlap, choose the closest hit with highest priority.
  - Occlusion: ignore non-interactable occluders for pointer tests (treat as transparent for raycast) in MVP.

## Interaction state machine (world vs terminal)
- **World mode:**
  - Inputs enabled: mouse click selection + move, camera orbit, hotkey `H`.
  - Inputs disabled: terminal command entry.
- **Terminal mode:**
  - Inputs enabled: keyboard command entry, scrollback, `ESC` / `exit`.
  - Inputs disabled: camera orbit, click-to-move, world selection.
- **Transitions:**
  - World -> Terminal: on interactable activation (terminal POI).
  - Terminal -> World: `exit` command or `ESC`.
- **HUD toggle:**
  - `H` in world mode toggles HUD and persists immediately.
  - `hud on|off` command does the same in terminal mode.
- **Input leak prevention:**
  - Terminal mode traps focus and disables world event listeners.
  - World mode ignores keyboard events meant for terminal input.

## Hub POIs + gates (scene entities)
- Hub POIs and positions are defined in `docs/poi-map.md` (mission board, clinic, vendor, loadout, agent ops, city scan, AR settings).
- Each POI entity includes: `id`, `label`, `terminalApp`, `position`, `approachRadius`, `gatingRule`.
- Gates include: `id`, `destination`, `spawnPoint`, `visualId`, `approachRadius`.
- Gate travel is teleport with camera snap (MVP).

## Asset mapping + placeholder rules
- **Required asset ids (MVP):**
  - Terminals: `term_mission`, `term_clinic`, `term_vendor`, `term_loadout`, `term_agent_ops`, `term_city_scan`, `term_ar_settings`
  - Gates: `gate_hub`, `gate_repo`
  - Loot: `crate_reward`
  - Player + NPCs: `player_avatar`, `npc_rook`, `npc_lira`, `npc_vendor`, `npc_runner`
- **Manifest rules:**
  - Map entity `type` + `assetId` to manifest entries; load by id when present.
- **Fallback rules:**
  - If an asset id is missing, render a colored primitive with a category-based label.
  - Fallbacks must never throw; missing assets should log a warning and continue.
- **Licensing:**
  - Third-party assets must live under `assets/third_party/<pack>/` and include `LICENSE` + `SOURCE.md`.
