---
title: "Hub World Map: Scale, Constraints, Player Mesh & Token Bases"
formula: "hub-world-map-scale"
type: gastown-plan
version: 1
priority: 90
convoy:
  name: "Hub World Map Scale"
  threat_level: "standard"
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-1]
    parallel: true
  - id: phase-4
    needs: [phase-2, phase-3]
  - id: phase-5
    needs: [phase-4]
gates:
  - after: phase-4
    type: build
    command: "npm run build"
---

# Hub World Map: Scale, Constraints, Player Mesh & Token Bases

> Status: Planned
> Priority: P1 - Hub board visual quality pass

## Goals

- 3x larger hub board (27x21 hexes instead of 9x7)
- Constrain all entities to board bounds
- Remove floating bouncing MissionBoardBeacon marker
- Player renders as neon-medic standee GLB instead of placeholder token
- Token bases sized to fill their hex exactly

## Non-Goals

- Camera distance tuning (separate followup if needed)
- NPC standee GLB replacement (player only for now)
- New NPC or portal additions

## Critical Files

| File | Role |
|------|------|
| `src/app/world/boards/hubBoardDefinition.ts` | Board layout, spawns, perimeter |
| `src/app/world/StandeeEntity.tsx` | Token rendering, scale, GLB loading |
| `src/app/world/WorldScene.tsx` | MissionBoardBeacon removal |
| `src/app/world/HubBoardScene.tsx` | Player standee wiring |
| `src/app/world/movement/HexMovementController.tsx` | Movement bounds |
| `src/app/combat/grid/hexGrid.ts` | Hex constants (read-only reference) |

## Phase 1: Expand Hub Grid to 27x21 {#phase-1}

- [ ] Change `gridWidth: 9, gridHeight: 7` to `gridWidth: 27, gridHeight: 21` in `hubBoardDefinition.ts`
- [ ] Spread NPC spawn coords from ±2-3 range to ±6-8 range
- [ ] Spread combat portal coords from ±1-2 range to ±3-5 range
- [ ] Extend blocked perimeter coords to new grid edges (q: ±12-13, r: ±10)
- [ ] Spread cover positions across larger area
- [ ] Update ASCII art comment to reflect new layout

## Phase 2: Remove MissionBoardBeacon {#phase-2}

- [ ] Delete `MissionBoardBeacon` component definition in `WorldScene.tsx`
- [ ] Delete `<MissionBoardBeacon>` JSX usage in `WorldScene.tsx`
- [ ] Verify no other imports or references to MissionBoardBeacon exist

## Phase 3: Player Mesh & Token Scale {#phase-3}

- [ ] Add neon-medic GLB path constant: `const NEON_MEDIC_PATH = "/assets/exported/glb/standees/standee_neon-medic.glb"`
- [ ] Add optional `meshPath` prop to `PlaceholderToken` component in `StandeeEntity.tsx`
- [ ] When `meshPath` is provided, load that GLB instead of `PLACEHOLDER_TOKEN_PATH`
- [ ] Preload neon-medic GLB alongside placeholder
- [ ] Add `meshPath` prop to `StandeeEntityProps` and pass through in `PlayerStandee`
- [ ] Pass neon-medic path from `HubBoardScene.tsx` PlayerStandee usage
- [ ] Change `TOKEN_SCALE` from `HEX_SIZE * 1.8` to `HEX_SIZE * 1.0` so bases fill hex exactly
- [ ] Fine-tune scale if neon-medic GLB dimensions differ from placeholder

## Phase 4: Constrain Elements to Board {#phase-4}

- [ ] In `HexMovementController.tsx`, confirm `isHexValid` already rejects out-of-bounds moves (it does via `bounds` param)
- [ ] In `HubBoardScene.tsx`, add bounds check to hex click handler - reject clicks for coords outside the 27x21 grid
- [ ] Verify all NPC and portal coords in `hubBoardDefinition.ts` fall within the 27x21 grid
- [ ] Confirm `DioramaBoard` grid overlay only renders clickable hexes within bounds

## Phase 5: Verification {#phase-5}

- [ ] `npm run build` passes cleanly
- [ ] Hub board is visibly ~3x larger in each dimension
- [ ] Player renders as neon medic standee (not placeholder token)
- [ ] Token bases visually fill their hex (no overflow, no tiny bases)
- [ ] No floating/bouncing sphere marker visible
- [ ] NPCs and portals spread across the larger board
- [ ] Player cannot move outside board boundary
- [ ] WASD/click movement works correctly on larger grid

## Outcomes

- Hub board feels like a proper explorable diorama, not a tiny grid
- Player has a distinct visual identity (neon medic standee)
- Token bases are properly sized to their hex cells
- No visual artifacts (floating markers) remain
- Movement is bounded to the board surface

## Parallel / Unblock Options

- Phase 2 (beacon removal) and Phase 3 (mesh/scale) can run in parallel since they touch different files
- Phase 4 (bounds) depends on Phase 1 (new grid dimensions) and Phase 3 (new mesh paths)
