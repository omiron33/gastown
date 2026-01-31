---
title: "Hex World Rebuild"
formula: "hex-world-rebuild"
type: gastown-plan
version: 1
priority: 95
convoy:
  name: "Hex World Rebuild"
  threat_level: "standard"
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
  - id: phase-5
    needs: [phase-4]
  - id: phase-6
    needs: [phase-5]
gates:
  - after: phase-3
    type: test
    command: "npm test -- --grep hex"
  - after: phase-5
    type: build
    command: "pnpm build"
---

# Hex World Rebuild Plan

> Status: Complete (all 6 phases done)
> Priority: P0 - Core system replacement
> Approach: Logic-first, tests early, rendering last

## Overview

Tear down the Tripo mesh-based world and rebuild on hex grid system. Prioritize testable logic layers before visual rendering.

## Outcomes
- Hex world systems ship with placeholder tokens for all entities (player, NPCs, portals) so the world is runnable in-engine.
- All tokens grounded on board surface like D&D miniatures (no hovering).

## Implementation Constraints
- **Skip Phase 1 asset creation** - Use `standee_token_placeholder.glb` for ALL represented assets on the board.
- **Grounded tokens** - Tokens must sit flush on the hex tile surface, not hover in air. Y position = tile elevation + token base offset only.

## Architecture Target

```
┌─────────────────────────────────────────────────────────┐
│                    RENDERING (Phase 6)                   │
│  DioramaBoard, StandeeEntity, Camera, Visual Effects    │
├─────────────────────────────────────────────────────────┤
│                  INTEGRATION (Phase 5)                   │
│  WorldScene wiring, Event handlers, Scene transitions   │
├─────────────────────────────────────────────────────────┤
│                    STATE (Phase 4)                       │
│  Board state, Entity positions, Movement queue          │
├─────────────────────────────────────────────────────────┤
│                  MOVEMENT (Phase 3)                      │
│  Pathfinding, Hop logic, Collision, WASD mapping        │
├─────────────────────────────────────────────────────────┤
│                 POI MAPPING (Phase 2)                    │
│  POIs → Hex coords, Interactable zones, Portal hexes   │
├─────────────────────────────────────────────────────────┤
│                 HEX GRID (Phase 1)                       │
│  Coordinates, Neighbors, Distance, World↔Hex math      │
└─────────────────────────────────────────────────────────┘
```

---

## Phase 1: Hex Grid Core (Asset Creation Skipped) {#phase-1}
**SKIPPED: Asset creation** - Using `standee_token_placeholder.glb` for ALL entities.

**Goal:** Validate and extend hex coordinate system with full test coverage.

- [x] ~~Define critical hex asset list~~ SKIPPED - using placeholder token
- [x] ~~Manually create/kitbash MVP hex assets~~ SKIPPED - using placeholder token
- [x] ~~Register critical hex assets in manifest~~ SKIPPED - using placeholder token
- [x] Audit existing `src/app/combat/grid/hexGrid.ts` - document what exists
- [x] Add missing utilities: `hexRing()`, `hexSpiral()`, `hexLine()`
- [x] Create `src/app/world/hex/` directory for world-specific hex code
- [x] Write unit tests for all hex math functions
- [x] Test edge cases: negative coords, large distances, boundary conditions
- [x] Export unified hex API from `src/app/world/hex/index.ts`

**Deliverables:**
- `src/app/world/hex/hexMath.ts` - Core coordinate math
- `src/app/world/hex/hexMath.test.ts` - Full test coverage
- `src/app/world/hex/index.ts` - Public API

**Test Command:** `npm test -- hexMath`

---

## Phase 2: POI Hex Mapping {#phase-2}

**Goal:** Map all POIs to hex coordinates with validation.

- [x] Define hub hex bounds (12x10 grid, which hexes are walkable)
- [x] Create `HexPOI` type extending current POI with hex coords
- [x] Map existing 5 terminals to hex positions
- [x] Map existing 4 NPCs to hex positions
- [x] Map existing gates/portals to hex positions
- [x] Create `poiToHex()` and `hexToPoi()` lookup functions
- [x] Write tests for POI placement (no overlaps, within bounds)
- [x] Validate approach radius in hex terms (adjacent hexes)

**Deliverables:**
- `src/app/world/hex/hexPoi.ts` - POI mapping
- `src/app/world/hex/hexPoi.test.ts` - Placement tests
- `src/app/world/hex/hubHexMap.ts` - Hub-specific hex definitions

**Test Command:** `npm test -- hexPoi`

---

## Phase 3: Movement System {#phase-3}

**Goal:** Solidify hex movement with comprehensive tests.

- [x] Audit existing `HexMovementController.tsx` - extract pure logic
- [x] Create `src/app/world/hex/hexMovement.ts` - Pure functions (no React)
- [x] Implement `findPath(from, to, obstacles)` with A*
- [x] Implement `getValidMoves(from, obstacles)` - adjacent walkable hexes
- [x] Implement `wasdToHexDirection(key, cameraRotation)`
- [x] Handle blocked hexes, hazards, occupied spaces
- [x] Write pathfinding tests: direct path, obstacle avoidance, no path
- [x] Write movement validation tests: bounds, collision, queuing

**Deliverables:**
- `src/app/world/hex/hexMovement.ts` - Pure movement logic
- `src/app/world/hex/hexMovement.test.ts` - Pathfinding tests
- `src/app/world/hex/hexPathfinding.ts` - A* implementation

**Test Command:** `npm test -- hexMovement`

**Gate:** All hex tests must pass before Phase 4

---

## Phase 4: Board State {#phase-4}

**Goal:** Create testable state management for hex board.

- [x] Define `HexBoardState` type (entities, terrain, fog, etc.)
- [x] Create `src/app/world/hex/hexBoardState.ts` - State operations
- [x] Implement `placeEntity(state, entityId, hex)`
- [x] Implement `moveEntity(state, entityId, path)`
- [x] Implement `removeEntity(state, entityId)`
- [x] Implement `getEntitiesAt(state, hex)` and `getEntityHex(state, entityId)`
- [x] Handle turn-based state snapshots (for undo/replay)
- [x] Write state transition tests
- [x] Create Zustand store wrapping pure state functions

**Deliverables:**
- `src/app/world/hex/hexBoardState.ts` - Pure state logic
- `src/app/world/hex/hexBoardState.test.ts` - State tests
- `src/app/world/stores/hexBoardStore.ts` - Zustand wrapper

**Test Command:** `npm test -- hexBoard`

---

## Phase 5: Integration Layer {#phase-5}

**Goal:** Wire hex systems into WorldScene without rendering changes yet.

- [x] Create `useHexWorld()` hook combining movement + state + POIs
- [x] Wire keyboard input (WASD) to hex movement system
- [x] Wire click events to hex pathfinding
- [x] Wire POI interactions to existing terminal/dialog systems
- [x] Handle scene transitions (portal hexes)
- [x] Add event emitters for rendering layer to subscribe to
- [x] Integration test: input → state change → event emitted

**Deliverables:**
- `src/app/world/hex/useHexWorld.ts` - Main integration hook
- `src/app/world/hex/hexEvents.ts` - Event types and emitter
- Updated `WorldScene.tsx` with hex hooks (rendering unchanged)

**Gate:** Build must pass, existing functionality unbroken

---

## Phase 6: Rendering {#phase-6}

**Goal:** Activate visual hex rendering, remove old systems, ground all tokens.

- [x] Flip `USE_DIORAMA_BOARD = true` in WorldScene.tsx (already done via session)
- [x] Remove `HubGridFloor` component and references
- [x] Remove `HubCityGeometry` component and references
- [x] Remove `WorldFrameDriver` (old movement)
- [x] Remove free-roam collision code
- [x] Remove old sceneEntities, interactables, SceneDressing when diorama active
- [x] Adjust `IsometricCamera` for board view (distance, bounds)
- [x] Wire `DioramaBoard` to `hexBoardStore` terrain
- [x] Wire `StandeeEntity` positions to entity hex coords
- [x] **Ground all tokens on board surface** - Y = tile elevation only, no hover/bob
- [x] Use placeholder token GLB for ALL entities (player, NPCs, portals)
- [x] Add hop animation triggers from movement events
- [x] Visual polish: hex highlights, path preview, selection rings
- [x] Remove dead GLB imports and asset references

**Grounding Rule:**
Tokens must sit flush on hex tile like D&D miniatures:
```typescript
// Token Y position = hex tile elevation + minimal base offset
const tokenY = hexTile.elevation + 0.01; // NOT + bobAmplitude or hover height
```

**Deliverables:**
- Cleaned `WorldScene.tsx` (hex-only rendering)
- Deleted files: old movement, old ground, old city geometry
- Working hex board with grounded placeholder tokens

---

## Files to Delete (Phase 6)

```
src/app/world/WorldFrameDriver.tsx (if separate)
src/app/world/HubGridFloor.tsx (if separate)
src/app/world/HubCityGeometry.tsx (if separate)
assets/exported/glb/hub_floor.glb
assets/exported/glb/hub_city.glb
(other unused Tripo meshes)
```

## Files to Keep/Adapt

```
src/app/combat/grid/hexGrid.ts → Move to world/hex/
src/app/world/movement/HexMovementController.tsx → Extract logic
src/app/world/boards/DioramaBoard.tsx → Keep
src/app/world/boards/hubBoardDefinition.ts → Extend
src/app/world/StandeeEntity.tsx → Keep
src/app/world/IsometricCamera.tsx → Adapt
src/app/world/poi.ts → Extend with hex coords
```

---

## Testing Strategy

| Phase | Test Type | Coverage Target |
|-------|-----------|-----------------|
| 1 | Unit | 100% hex math |
| 2 | Unit | POI placement validation |
| 3 | Unit | Pathfinding scenarios |
| 4 | Unit | State transitions |
| 5 | Integration | Input → State → Event |
| 6 | Manual | Visual verification |

**Run all hex tests:** `npm test -- --grep hex`

---

## Task Backlog
- Low priority: non-critical hex tile themes and decorative overlays via `plans/standee-asset-pipeline-rebuild-plan.md`.

## Parallel / Unblock Options

- Phase 1-2 can run in parallel (no dependencies)
- Phase 3 depends on Phase 1 only
- Phase 4 depends on Phase 2-3
- Phase 5-6 are sequential

---

## Success Criteria

1. All hex unit tests pass
2. Player can move via WASD on hex grid
3. Player can click to pathfind to hex
4. POI interactions work from hex positions
5. No Tripo meshes loaded
6. Build passes with no dead code warnings
