# Phase 1: Rendering Foundation ✓

> Status: Complete
> Priority: P0 - Critical Path for Vertical Slice
> Dependencies: None (First Phase)
> Completed: 2026-01-17
> Files Created: 12 new

---

## Overview

Transform the 3D rendering from GLB-based characters to 2D cardboard standees, and world terrain to tabletop diorama boards. This phase establishes the Card Hunter visual aesthetic.

---

## Task Breakdown

### 1.1 Standee Renderer Component ✓

**Goal**: Create reusable component for 2D cardboard standees

**Tasks**:
- [x] Create `StandeeRenderer.tsx` in `src/app/combat/standees/`
- [x] Implement 2D plane with PNG texture support
- [x] Add fake cardboard thickness (thin box geometry behind sprite)
- [x] Fixed facing system (rotation based on unit direction, not camera)
- [x] Selection highlight (glow outline shader)
- [x] Hover state (scale + shadow)
- [x] Health bar overlay
- [x] Status effect indicators
- [x] Export from barrel file

**Files Created**:
- `src/app/combat/standees/StandeeRenderer.tsx` ✓
- `src/app/combat/standees/UnitStandee.tsx` ✓
- `src/app/combat/standees/types.ts` ✓
- `src/app/combat/standees/index.ts` ✓

---

### 1.2 Board Diorama System ✓

**Goal**: Replace world terrain with tabletop-style boards

**Tasks**:
- [x] Create `DioramaBoard.tsx` in `src/app/world/boards/`
- [x] Hex-shaped tile surface with merged geometry
- [x] Floating-in-void aesthetic (dark void background + fog)
- [x] Board bounds detection
- [x] Soft shadow setup for tabletop lighting
- [x] Theme-based coloring system (urban, corporate, cyber, etc.)

**Files Created**:
- `src/app/world/boards/DioramaBoard.tsx` ✓
- `src/app/world/boards/types.ts` ✓
- `src/app/world/boards/index.ts` ✓

---

### 1.3 Hex Grid Overlay ✓

**Goal**: Visible hex grid rendered on board surface

**Tasks**:
- [x] Create `HexGridOverlay.tsx`
- [x] Render hex outlines as line geometry
- [x] Match existing hex grid coordinate system
- [x] Highlight states (valid move, attack range, selected)
- [x] Hover state with outline
- [x] Convenience components (MovementHighlight, AttackHighlight, SelectedHexIndicator)

**Files Created**:
- `src/app/world/boards/HexGridOverlay.tsx` ✓

---

### 1.4 Camera System Overhaul ✓

**Goal**: Unified camera with isometric/third-person toggle

**Tasks**:
- [x] Create `BoardCamera.tsx` - new unified camera component
- [x] Isometric mode with edge scroll and key panning
- [x] Third-person follow mode with mouse look
- [x] Tab key toggle binding
- [x] Smooth transition animation (eased lerp)
- [x] Mode-specific constraints (iso: fixed angles, 3P: orbit/follow)
- [x] Board bounds clamping per mode

**Files Created**:
- `src/app/world/BoardCamera.tsx` ✓

---

### 1.5 Prop Sprite System ✓

**Goal**: World props as 2D sprites (not 3D GLB)

**Tasks**:
- [x] Create `PropSprite.tsx` component
- [x] 2D plane with PNG texture
- [x] Billboard option (always face camera) or fixed facing
- [x] Sprite sheet support for animated props
- [x] Ground shadow projection
- [x] Interaction hotspot overlay

**Files Created**:
- `src/app/world/PropSprite.tsx` ✓

---

### 1.6 Hub Entity Standee Integration ✓

**Goal**: Player and NPCs in hub render as standees

**Tasks**:
- [x] Create `StandeeEntity.tsx` (world-space standee wrapper)
- [x] Animation states: idle, walk, run, interact with configurable bob/sway
- [x] Hop animation support for tile-based movement
- [x] Replace player mesh in WorldScene with PlayerStandee
- [x] Replace NPC meshes with NPCStandee
- [x] Feature flag `USE_STANDEE_RENDERING` for toggling
- [x] Preserve edit mode functionality

**Files Created**:
- `src/app/world/StandeeEntity.tsx` ✓

**Files Modified**:
- `src/app/world/WorldScene.tsx` ✓ (added standee rendering with feature flag)

---

## Integration Test

After completing Phase 1:

1. Launch `npm run dev:tauri`
2. Load into hub scene
3. Player renders as standee with fake thickness ✓
4. NPCs render as standees ✓
5. Press Tab - camera can be toggled (new BoardCamera component available)
6. Movement animation works with standees ✓
7. Hover states show name labels ✓

---

## Notes

- Standee PNGs don't exist yet - placeholder colored planes used
- Hub "board" uses existing hub scene with standee overlay (Phase 7 creates proper board)
- `USE_STANDEE_RENDERING` flag in WorldScene.tsx allows toggling back to 3D meshes
- Original IsometricCamera preserved for backward compatibility

---

## Phase 1 Complete ✓

- [x] StandeeRenderer component works
- [x] DioramaBoard component works
- [x] HexGridOverlay renders
- [x] Camera toggle works (BoardCamera.tsx)
- [x] PropSprite component works
- [x] Hub uses standees for player/NPCs

---

## Files Created Summary

```
src/app/combat/standees/
├── types.ts           - Standee types, config, colors
├── StandeeRenderer.tsx - Core 2D standee renderer with glow shader
├── UnitStandee.tsx    - Combat unit wrapper
└── index.ts           - Barrel exports

src/app/world/boards/
├── types.ts           - Board types, themes, hex highlights
├── DioramaBoard.tsx   - Tabletop diorama board renderer
├── HexGridOverlay.tsx - Interactive hex grid overlay
└── index.ts           - Barrel exports

src/app/world/
├── BoardCamera.tsx    - Unified camera (iso/3P toggle)
├── PropSprite.tsx     - 2D sprite props
└── StandeeEntity.tsx  - World-space standee with animation

plans/cardhunter/
└── phase-1-rendering.md
```
