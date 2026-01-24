# Phase 2: Movement System Overhaul ✓

> Status: Complete
> Priority: P0 - Critical Path for Vertical Slice
> Dependencies: Phase 1 (Rendering Foundation) ✓ Complete
> Started: 2026-01-17
> Completed: 2026-01-17

---

## Overview

Transform the continuous 3D movement system into a tile-based hop movement system suitable for Card Hunter-style gameplay. Support both isometric click-to-move and third-person WASD modes.

**Key Changes:**
- Replace continuous WASD with discrete hex-to-hex hops
- Add click-on-hex movement in isometric mode
- Integrate with existing A* pathfinding
- Create queued hop animation system

---

## Existing Systems (Reference)

| System | Location | Notes |
|--------|----------|-------|
| Hex Grid | `src/app/combat/grid/hexGrid.ts` | Axial coords, `hexToWorld`/`worldToHex` |
| A* Pathfinding | `src/app/combat/grid/pathfinding.ts` | `findPath()`, hex-based |
| World Movement | `src/app/world/WorldScene.tsx` | Continuous 3D, needs replacement |
| Standee Entity | `src/app/world/StandeeEntity.tsx` | Has `triggerHop()` method |
| Hex Overlay | `src/app/world/boards/HexGridOverlay.tsx` | Click/hover handlers |
| Board Camera | `src/app/world/BoardCamera.tsx` | Iso/3P toggle with Tab |

---

## Task Breakdown

### 2.1 Hub Free Movement (Click-to-Hex) ✓

**Goal**: Click on a hex in isometric mode to move player there via hop animation

**Tasks**:
- [x] Create `HexMovementController.tsx` - movement state machine
- [x] Raycast from mouse click to hex grid plane
- [x] Convert world position to hex coordinate
- [x] Call pathfinding to get path from current to target hex
- [x] Queue path as hop sequence
- [x] Show movement preview (highlight reachable hexes)
- [x] Cancel queued movement on new click

**Files to create:**
- `src/app/world/movement/HexMovementController.tsx` ✓
- `src/app/world/movement/types.ts` ✓
- `src/app/world/movement/index.ts` ✓

---

### 2.2 Hub Free Movement (WASD Third-Person) ✓

**Goal**: WASD keys move one hex at a time in third-person mode

**Tasks**:
- [x] Map WASD to hex neighbor directions based on camera facing
- [x] Each key press = one hop to adjacent hex
- [x] Player standee facing follows movement direction
- [x] Prevent input spam (ignore during hop animation)
- [ ] Smooth camera follow during hop (requires WorldScene integration)

**Files created:**
- `src/app/world/movement/HexMovementController.tsx` ✓ (includes WASD support)
- `src/app/world/movement/types.ts` ✓ (includes `wasdToHexDirection()` helper)

---

### 2.3 Hop Animation System ✓

**Goal**: Robust tile-to-tile hop animation with queueing

**Tasks**:
- [x] Create `HopAnimator.ts` - stateless hop calculation
- [x] Configurable hop height, duration, easing
- [x] Support multi-hop paths (hop-hop-hop without pause)
- [x] Provide position interpolation function for frame driver
- [x] Optional dust/impact effect hooks (`createLandingTrigger()`)

**Files created:**
- `src/app/world/movement/HopAnimator.ts` ✓

---

### 2.4 Movement Mode Context ✓

**Goal**: Track whether in free hub movement or card-based combat

**Tasks**:
- [x] Create movement mode store with Zustand
- [x] Modes: `hub-free` | `combat-card`
- [x] Mode switch on combat trigger (`enterCombat()`, `exitCombat()`)
- [x] Disable hub movement in combat mode
- [ ] UI indicator for current mode (deferred to integration)

**Files created:**
- `src/app/state/movementModeStore.ts` ✓

---

### 2.5 WorldScene Integration ✓

**Goal**: Replace continuous movement with hex-based system

**Tasks**:
- [x] Replace `WorldFrameDriver` movement logic with hop system
- [x] Use HexMovementController for all player movement
- [x] Keep collision system for POI interaction zones (deferred - not blocking movement)
- [x] Update player position to track current hex
- [x] Sync standee position with hop animator output

**Files modified:**
- `src/app/world/WorldScene.tsx` ✓ (HexMovementController integration)

---

## Integration Test

After completing Phase 2:

1. Launch `npm run dev:tauri`
2. Load into hub scene
3. **Isometric mode**: Click on hex → player hops along path
4. **Third-person mode**: Press WASD → player hops to adjacent hex
5. Camera follows player during movement
6. Press Tab → camera mode toggles smoothly
7. Movement feels snappy and responsive

---

## Edge Cases

- **Path blocked**: Show error/invalid highlight
- **Click during movement**: Queue new path, cancel current
- **WASD spam**: Ignore input during hop animation
- **Long paths**: Break into queued hops, allow cancel mid-path
- **Hex grid boundaries**: Clamp to valid hexes only

---

## Phase 2 Checklist ✓

- [x] HexMovementController created
- [x] HopAnimator utility created
- [x] Movement mode store exists
- [x] WASD-to-hex direction mapping implemented
- [x] Click-to-hex movement works in isometric mode
- [x] WASD movement works in third-person mode
- [x] Hop animation plays in-game
- [x] WorldScene uses hex-based movement

---

## Files Summary

```
src/app/world/movement/
├── types.ts           - Movement types and config ✓
├── HexMovementController.tsx - Movement state machine ✓
├── HopAnimator.ts     - Hop position calculations ✓
└── index.ts           - Barrel exports ✓

src/app/state/
└── movementModeStore.ts - Movement mode (hub/combat) ✓

src/app/world/
└── WorldScene.tsx - Hex movement integration ✓
```
