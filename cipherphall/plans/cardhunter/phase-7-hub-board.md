# Phase 7: Hub Board Integration

> Status: In Progress
> Priority: P0 - Critical Path for Vertical Slice
> Dependencies: Phase 4 (Combat System) ✓ Complete

---

## Overview

Wire up the existing DioramaBoard component to WorldScene to create the Hub Board - the central area where the player moves freely, interacts with NPCs, and triggers combat encounters.

**MVP Definition (from spec):**
1. ✓ Hub board loads
2. ✓ Player standee moves freely (Phase 2 complete)
3. Combat board loads (Phase 8)
4. Grid combat triggers (Phase 4 complete)
5. ✓ Hop animation plays (Phase 2 complete)
6. ✓ One enemy loop exists (Phase 4 complete)
7. Cyberdeck UI frames the scene

---

## Task Breakdown

### 7.1 Hub Board Definition ✓

**Goal**: Define a starter hub board with spawn points

**Tasks**:
- [x] Create `hubBoardDefinition.ts` with starter hub layout
- [x] Define player spawn point
- [x] Define NPC spawn points (quest givers, merchants, etc.)
- [x] Define combat trigger zones (portal/door hexes)
- [x] Set hub theme (urban)

**Files**:
- `src/app/world/boards/hubBoardDefinition.ts` ✓

**Implementation Notes:**
- Hub Plaza (9x7 grid) with urban theme
- Player spawn at center (0, 0)
- 4 NPC spawns: Ms. Claude (fixer), Chrome Dealer (merchant), Mr. Codex (quest), The Watcher (lore)
- 2 Combat portals: Dark Alley (easy), Abandoned Warehouse (medium)
- Hex overrides for walls, cover, interactables
- Board registry with combat board stubs for Phase 8

---

### 7.2 WorldScene DioramaBoard Integration ✓

**Goal**: Replace/augment current world rendering with DioramaBoard

**Tasks**:
- [x] Import DioramaBoard into WorldScene
- [x] Create HubBoardScene component
- [x] Wire player position to hex grid
- [x] Render player as StandeeEntity on board
- [x] Handle camera framing for diorama view

**Files**:
- `src/app/world/HubBoardScene.tsx` ✓
- `src/app/world/WorldScene.tsx` (modified) ✓

**Implementation Notes:**
- Feature flag `USE_DIORAMA_BOARD` controls rendering mode (currently false)
- HubBoardScene wraps DioramaBoard with hub-specific logic
- Player standee rendered inside HubBoardScene when flag enabled
- Hex click handlers wire to HexMovementController
- NPC/portal click handlers integrated

---

### 7.3 NPC Standees on Hub ✓

**Goal**: Place NPC standees at spawn points

**Tasks**:
- [x] Create NPC standee definitions (in hubBoardDefinition.ts)
- [x] Render NPCs using StandeeEntity (NPCStandees in HubBoardScene.tsx)
- [x] Add interaction hover states (via NPCStandee component)
- [x] Connect to existing dialog/quest system (onNPCClick handler)

**Files**:
- `src/app/world/HubBoardScene.tsx` (NPCStandees component) ✓
- Note: Separate NPCStandees.tsx not needed - integrated into HubBoardScene

**Implementation Notes:**
- NPCs rendered with role-based colors (fixer=orange, merchant=green, quest=blue, lore=purple)
- Click handlers pass through to WorldScene interactable system
- Interactive flag controlled by mode and edit mode state

---

### 7.4 Combat Transition (Partial)

**Goal**: Trigger combat board when entering combat zones

**Tasks**:
- [x] Detect when player clicks combat trigger hex (via isCombatPortal check)
- [ ] Transition to combat board (Phase 8)
- [ ] Pass enemy encounter data
- [ ] Handle combat result and return to hub

**Files**:
- `src/app/world/HubBoardScene.tsx` (PortalMarkers component) ✓
- Combat transition deferred to Phase 8

**Implementation Notes:**
- Portal markers rendered with difficulty colors (easy=green, medium=orange, hard=red)
- Portal click detection working - logs to console
- Full combat transition requires Phase 8 combat board system

---

### 7.5 Cyberdeck Frame Integration ✓

**Goal**: Ensure hub renders within cyberdeck UI frame

**Tasks**:
- [x] Verify CyberdeckScreen frames the diorama
- [x] Add hub-specific UI elements (location name, etc.)
- [x] Ensure camera fits within cyberdeck viewport

**Files**:
- `src/app/world/HubCyberdeckFrame.tsx` ✓ (new - 2D HUD overlay approach)
- `src/styles.css` ✓ (added hub-frame styles)
- `src/app/world/WorldScene.tsx` ✓ (integrated HubCyberdeckFrame)

**Implementation Notes:**
- Created HubCyberdeckFrame component with fullscreen 2D HUD overlay
- Uses Html from @react-three/drei for fullscreen overlay
- Displays location name, subtitle, mode indicator, and controls hint
- Corner SVG decorations with cyberdeck aesthetic
- Scanlines and vignette effects for immersion
- Conditional rendering when USE_DIORAMA_BOARD is true

---

## Phase 7 Checklist

- [x] Hub board definition created
- [x] DioramaBoard renders in WorldScene (behind feature flag)
- [x] Player standee on hub board
- [x] NPC standees visible
- [x] Combat zones defined
- [ ] Transition to combat works (Phase 8)
- [x] Cyberdeck frames the scene

---

## Files Summary

**To Create:**
```
src/app/world/boards/
└── hubBoardDefinition.ts    Hub layout + spawn points

src/app/world/
├── HubBoardScene.tsx        DioramaBoard wrapper for hub
├── NPCStandees.tsx          NPC rendering on hub
└── CombatTransition.tsx     Hub → Combat transitions
```

**To Modify:**
```
src/app/world/WorldScene.tsx      Wire in DioramaBoard
src/app/world/CyberdeckScreen.tsx Verify framing
```

---

## Notes

- Existing DioramaBoard, HexGridOverlay, StandeeEntity are ready
- Movement system (Phase 2) handles hex-based movement
- Combat system (Phase 4) ready for encounter triggers
- This phase focuses on integration, not new systems
