# Phase 5: World Rebuild - Hexagonal Hub Diorama

> Status: Planning
> Priority: P1 - Visual Foundation for Card Hunter World
> Dependencies: Phase 1 (Rendering) ✓, Phase 2 (Movement) ✓
> Started: 2026-01-20

---

## Overview

Rebuild the hub world as a Card Hunter-style hexagonal diorama board. This phase transforms the existing 3D interior-based hub into a floating tabletop world with hexagonal grid floors, cardboard aesthetic, and the established standee/board visual language.

**Key Design Goals:**
- Cyberpunk hexagonal grid floor as the world foundation
- Floating diorama aesthetic (board floating in void)
- POI locations as board features (not full interiors)
- Consistent with Card Hunter tabletop feel

---

## Visual Reference - Card Hunter Boards

The hub should feel like a **tabletop game board**:
- Discrete hexagonal tiles
- Clear boundaries (board edges visible)
- Diorama-style props (buildings as 2.5D facades)
- Dark void background with atmospheric fog
- Soft tabletop lighting

---

## Architecture

### Current State (to Replace)
- 3D interiors with door portals
- Continuous collision-based movement
- GLB building assets with full interiors

### Target State (Card Hunter Style)
- Flat hexagonal grid floor
- Hop-based movement on hex tiles
- Building facades as 2.5D standees/props
- POI access via hex interaction (not door entry)

---

## Task Breakdown

### 5.1 Hexagonal Grid Floor System ✓

**Goal**: Create cyberpunk-themed hexagonal floor tiles

**Tasks**:
- [x] Create `HexFloorTile.tsx` - single hex floor tile component
- [x] Implement procedural hex grid floor generator
- [x] Add cyberpunk tile textures/materials:
  - Base metal/concrete hex (#1a1a2e)
  - Glowing edge lines (neon cyan #00f0ff / magenta #ff00ff)
  - Pulse animation for special tiles
- [x] Support tile variants (normal, blocked, hazard, special, damaged)
- [x] Implement tile-based terrain types (walkable, blocked, hazard)

**Files created:**
- `src/app/world/boards/HexFloorTile.tsx` ✓
- `src/app/world/boards/HexFloorGenerator.tsx` ✓
- `src/app/world/boards/floorMaterials.ts` ✓

---

### 5.2 Hub Board Layout

**Goal**: Design hub as a Card Hunter-style game board

**Tasks**:
- [ ] Create `HubBoard.tsx` - the main hub diorama
- [ ] Define hub hex layout (grid bounds, shape)
- [ ] Place POI markers on specific hexes:
  - Clinic (healing station)
  - Ops (mission board)
  - Vendor (gear shop)
  - Deck Editor (equipment terminal)
  - Exit Portal (to combat boards)
- [ ] Add board boundary treatment (edge glow, void fade)
- [ ] Implement hover tooltips for POI hexes

**Files to create:**
- `src/app/world/boards/HubBoard.tsx`
- `src/app/world/boards/hubLayout.ts`

---

### 5.3 Building Facade System

**Goal**: Replace 3D buildings with 2.5D cardboard facades

**Tasks**:
- [ ] Create `BuildingFacade.tsx` - flat building prop
- [ ] Implement facade as PNG sprite with depth
- [ ] Add emissive windows/signage
- [ ] Support multiple facade types:
  - Clinic facade
  - Vendor stall
  - Ops terminal kiosk
  - Generic cyberpunk buildings (background)
- [ ] Implement facade hover/selection states

**Files to create:**
- `src/app/world/props/BuildingFacade.tsx`
- `src/app/world/props/facadeRegistry.ts`

---

### 5.4 POI Interaction System (Hex-Based)

**Goal**: Access POIs by standing on or adjacent to POI hexes

**Tasks**:
- [ ] Create `POIHex.tsx` - interactable POI tile
- [ ] Implement POI interaction trigger (hop to POI hex → prompt)
- [ ] Update POI system to work with hex-based approach:
  - Remove door/portal entry requirement
  - Keep terminal overlay system
  - Trigger overlay when standing on POI hex + interact
- [ ] Add visual feedback for interaction range

**Files to create:**
- `src/app/world/boards/POIHex.tsx`
- `src/app/world/boards/poiInteraction.ts`

---

### 5.5 Void Environment

**Goal**: Create atmospheric void background for floating board

**Tasks**:
- [ ] Create `VoidEnvironment.tsx` - background atmosphere
- [ ] Implement:
  - Dark gradient background (deep purple/black)
  - Subtle fog/haze at board edges
  - Optional distant city silhouette (2D backdrop)
  - Ambient particle effects (data motes, circuit sparks)
- [ ] Add soft ambient lighting setup

**Files to create:**
- `src/app/world/environment/VoidEnvironment.tsx`
- `src/app/world/environment/ambientParticles.ts`

---

### 5.6 Hub Scene Integration

**Goal**: Wire new hub board into existing world system

**Tasks**:
- [ ] Update `WorldScene.tsx` to use new HubBoard
- [ ] Migrate player spawn to hub board center hex
- [ ] Integrate hex movement controller with hub board
- [ ] Preserve standee rendering for player/NPCs
- [ ] Update camera defaults for board view (isometric preferred)
- [ ] Add feature flag `USE_HEX_HUB` for gradual rollout

**Files to modify:**
- `src/app/world/WorldScene.tsx`

---

## Cyberpunk Hex Floor Aesthetics

### Material Palette
| Element | Color | Notes |
|---------|-------|-------|
| Base tile | Dark gray/metal (#1a1a2e) | Brushed steel or concrete |
| Edge glow | Neon cyan (#00f0ff) | Thin line at hex edges |
| Accent glow | Neon magenta (#ff00ff) | POI hexes, special tiles |
| Hazard | Amber (#ffaa00) | Warning tiles |
| Blocked | Red (#ff3333) | Impassable hexes |

### Visual Effects
- Subtle pulse on tile edges (0.5s cycle)
- Circuit pattern overlay (optional, toggleable)
- Reflection/glossiness on metal tiles
- Shadow casting from standees/facades

---

## Integration Test

After completing Phase 5:

1. Launch `npm run dev:tauri`
2. Hub loads as floating hexagonal board
3. Player standee spawns at center hex
4. Click-to-move works on hex tiles (isometric mode)
5. WASD hop movement works (third-person mode)
6. Building facades visible at board edges
7. POI hexes show interaction prompts
8. Standing on POI hex → interact → terminal overlay opens
9. Board floats in void with atmospheric effects

---

## Phase 5 Checklist

- [ ] Hex floor tile system renders
- [ ] Hub board layout defined with POI positions
- [ ] Building facades replace 3D buildings
- [ ] POI interaction works via hex-based triggers
- [ ] Void environment creates atmosphere
- [ ] WorldScene uses new hub board system
- [ ] Feature flag allows toggle to old system

---

## Files Summary

```
src/app/world/boards/
├── HexFloorTile.tsx      - Single hex floor tile
├── HexFloorGenerator.tsx - Procedural grid builder
├── floorMaterials.ts     - Cyberpunk tile materials
├── HubBoard.tsx          - Main hub diorama
├── hubLayout.ts          - Hub hex layout definition
├── POIHex.tsx            - Interactable POI tiles
└── poiInteraction.ts     - Hex-based POI triggers

src/app/world/props/
├── BuildingFacade.tsx    - 2.5D building sprites
└── facadeRegistry.ts     - Facade definitions

src/app/world/environment/
├── VoidEnvironment.tsx   - Background atmosphere
└── ambientParticles.ts   - Particle effects
```

---

## Dependencies on Existing Systems

**Reuse from Phase 1-2:**
- `DioramaBoard.tsx` - base board rendering (extend)
- `HexGridOverlay.tsx` - hex interaction layer
- `HexMovementController.tsx` - hop movement
- `StandeeEntity.tsx` - player/NPC rendering
- `BoardCamera.tsx` - camera system

**Keep from existing world:**
- Terminal overlay system
- POI type definitions
- Player state management

---

## Future Phases (Out of Scope)

- Phase 6: Combat board generation from repo data
- Phase 7: District/area transitions between boards
- Phase 8: Procedural board layouts from world state
