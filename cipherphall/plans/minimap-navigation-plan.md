---
title: Minimap & Navigation System
formula: minimap-navigation
type: plan
version: 1
convoy:
  name: "Minimap Navigation"
phases:
  - id: phase-1
  - id: phase-2
  - id: phase-3
  - id: phase-4
  - id: phase-5
  - id: phase-6
  - id: phase-7
  - id: phase-8
  - id: phase-9
  - id: phase-10
---

# Minimap & Navigation System

> Status: Planned

## Overview

Build a minimap and navigation system to help players orient themselves in the 3D cyberpunk city. Includes a corner minimap, full-screen world map, waypoints, objective markers, and fog of war for unexplored areas.

## Vision

Navigation feels intuitive and immersive:
- **Minimap** in corner shows immediate surroundings
- **World map** (M key) shows full district with points of interest
- **Waypoints** guide players to objectives
- **Fog of war** rewards exploration
- **POI icons** identify locations at a glance
- **Diegetic option** - map displayed on in-world device/terminal

---

## Technical Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      Navigation System                                   │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  NavigationContext (React Context)                              │    │
│  │                                                                 │    │
│  │  State:                                                         │    │
│  │    playerPosition: Vector3                                      │    │
│  │    playerRotation: number (yaw)                                 │    │
│  │    visiblePOIs: POI[]                                           │    │
│  │    activeWaypoint: Waypoint | null                              │    │
│  │    exploredAreas: Set<string> (grid cells)                      │    │
│  │    mapMode: "minimap" | "fullscreen" | "hidden"                 │    │
│  │    zoomLevel: number                                            │    │
│  │                                                                 │    │
│  │  Actions:                                                       │    │
│  │    setWaypoint(position, label) → void                          │    │
│  │    clearWaypoint() → void                                       │    │
│  │    toggleMap() → void                                           │    │
│  │    revealArea(gridCell) → void                                  │    │
│  │    setZoom(level) → void                                        │    │
│  └─────────────────────────────────────────────────────────────────┘    │
│                                    │                                    │
│                                    ▼                                    │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  Map Rendering                                                  │    │
│  │                                                                 │    │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │    │
│  │  │ Minimap     │  │ WorldMap    │  │ CompassBar              │  │    │
│  │  │ (corner)    │  │ (fullscreen)│  │ (top of screen)         │  │    │
│  │  │ - 150x150px │  │ - 80% view  │  │ - N/S/E/W + POI markers │  │    │
│  │  │ - Rotates   │  │ - Scrollable│  │ - Distance indicators   │  │    │
│  │  │ - Zoom 1-3  │  │ - Clickable │  │ - Quest objective dir   │  │    │
│  │  └─────────────┘  └─────────────┘  └─────────────────────────┘  │    │
│  │                                                                 │    │
│  │  Map Layers (bottom to top):                                    │    │
│  │  1. Background (grid/roads texture)                             │    │
│  │  2. Fog of War (unexplored = dark)                              │    │
│  │  3. Buildings (footprints)                                      │    │
│  │  4. POI Icons (terminals, vendors, NPCs)                        │    │
│  │  5. Waypoint Line (path to objective)                           │    │
│  │  6. Player Arrow (position + facing)                            │    │
│  │  7. NPC Dots (nearby characters)                                │    │
│  └─────────────────────────────────────────────────────────────────┘    │
│                                    │                                    │
│                                    ▼                                    │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  3D World Integration                                           │    │
│  │                                                                 │    │
│  │  <WaypointBeacon />    // 3D pillar at waypoint location        │    │
│  │  <ObjectiveMarker />   // Floating icon above objectives        │    │
│  │  <DistanceIndicator /> // "50m" floating text                   │    │
│  │  <PathLine />          // Optional path preview on ground       │    │
│  └─────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
```

### Data Types

```typescript
// src/app/navigation/types.ts

type Waypoint = {
  id: string;
  position: { x: number; z: number };
  label: string;
  type: "custom" | "quest" | "poi";
  icon?: string;
  color?: string;
  expiresAt?: number;  // auto-clear after reaching
};

type MapPOI = {
  id: string;
  position: { x: number; z: number };
  type: POIType;
  name: string;
  icon: string;
  discovered: boolean;
  interactable: boolean;
  questRelated: boolean;
};

type FogCell = {
  x: number;
  z: number;
  revealed: boolean;
  visitedAt?: number;
};

type MapSettings = {
  minimapEnabled: boolean;
  minimapSize: "small" | "medium" | "large";
  minimapOpacity: number;
  minimapRotates: boolean;  // rotate with player or north-up
  compassEnabled: boolean;
  fogOfWarEnabled: boolean;
  showAllPOIs: boolean;  // debug mode
};

type NavigationState = {
  playerPosition: { x: number; z: number };
  playerYaw: number;
  waypoint: Waypoint | null;
  questObjectives: Waypoint[];
  exploredCells: Set<string>;  // "x,z" format
  pois: MapPOI[];
  settings: MapSettings;
  mapMode: "minimap" | "fullscreen" | "hidden";
  zoom: number;
};
```

---

## Outcomes

- [ ] Minimap in screen corner showing surroundings
- [ ] Full-screen world map with pan/zoom
- [ ] Player position and facing direction indicator
- [ ] POI icons with type-based styling
- [ ] Waypoint system with 3D beacon
- [ ] Quest objective markers
- [ ] Fog of war for unexplored areas
- [ ] Compass bar with directional indicators
- [ ] Distance display to waypoint
- [ ] Click-to-waypoint on full map
- [ ] Settings for minimap customization

---

## Execution Phases

### Phase 1 – Foundation & Context 🟥

**Goal:** Set up navigation state management.

- [ ] Create `src/app/navigation/types.ts`:
  - Waypoint, MapPOI, FogCell types
  - MapSettings, NavigationState types
  - POI icon mappings
- [ ] Create `src/app/navigation/constants.ts`:
  - Default settings
  - Grid cell size for fog of war
  - Zoom levels and scales
  - POI icon paths
- [ ] Create `src/app/navigation/NavigationContext.tsx`:
  - NavigationProvider component
  - useNavigation() hook
  - State with useReducer
- [ ] Implement core actions:
  - Update player position (from world)
  - Set/clear waypoint
  - Toggle map modes
  - Reveal fog cells
- [ ] Connect to player position in WorldScene
- [ ] Add keyboard binding (M for map)

**Acceptance Criteria:**
- Context tracks player position
- Can set waypoints programmatically
- Map toggle works

### Phase 2 – Minimap Rendering 🟥

**Goal:** Create the corner minimap display.

- [ ] Create `src/app/navigation/components/Minimap.tsx`:
  - Fixed position in screen corner
  - Configurable size (small/medium/large)
  - Configurable opacity
  - Border styling (cyberpunk frame)
- [ ] Create `src/app/navigation/components/MinimapCanvas.tsx`:
  - Canvas-based rendering for performance
  - Coordinate transformation (world → minimap)
  - Clipping to circular or square mask
- [ ] Implement map layers:
  - Background grid/road texture
  - Building footprints from POI bounds
  - POI icons at positions
  - Player arrow (triangle) at center
- [ ] Implement rotation modes:
  - Player-up (map rotates)
  - North-up (player arrow rotates)
  - Toggle via setting
- [ ] Implement zoom:
  - Scroll wheel or buttons
  - 3 zoom levels
  - Smooth zoom transitions
- [ ] Add minimap interaction:
  - Click to set waypoint
  - Hover for POI name tooltip

**Acceptance Criteria:**
- Minimap displays in corner
- Player position accurate
- POIs visible as icons
- Rotation modes work
- Zoom works

### Phase 3 – Full-Screen World Map 🟥

**Goal:** Create the expanded map view.

- [ ] Create `src/app/navigation/components/WorldMap.tsx`:
  - Full-screen overlay (80% of viewport)
  - Dark semi-transparent background
  - Close button / Escape to close
- [ ] Implement pan and zoom:
  - Drag to pan
  - Scroll to zoom
  - Zoom limits (min/max)
  - Smooth animations
- [ ] Display all discovered POIs:
  - Larger icons than minimap
  - Name labels visible
  - Type color coding
- [ ] Add POI interaction:
  - Click to set waypoint
  - Hover for details panel
  - Right-click for options
- [ ] Show quest objectives:
  - Special markers for active quests
  - Quest name labels
  - Priority highlighting
- [ ] Add legend panel:
  - POI type explanations
  - Icon reference
  - Collapsible
- [ ] Display player position:
  - Centered initially
  - "Center on player" button
  - Direction indicator

**Acceptance Criteria:**
- Map opens with M key
- Can pan and zoom smoothly
- POIs clickable for waypoints
- Quest objectives visible

### Phase 4 – Fog of War 🟥

**Goal:** Hide unexplored areas until visited.

- [ ] Implement fog grid system:
  - Divide world into cells (10x10 units)
  - Track revealed cells per player
  - Persist to database/localStorage
- [ ] Create fog rendering:
  - Dark overlay on unexplored cells
  - Soft edge blending (gradient)
  - Semi-transparent for "seen but not visited"
- [ ] Implement reveal mechanics:
  - Reveal cells within player view radius
  - Instant reveal or gradual fade
  - Reveal radius based on perception stat (optional)
- [ ] Add fog interaction:
  - Unexplored POIs show as "?"
  - Discovered POIs become visible icons
  - Quest objectives pierce fog (optional)
- [ ] Create exploration tracking:
  - Percentage explored stat
  - "New area discovered" notifications
  - Exploration achievements (future)
- [ ] Settings option:
  - Enable/disable fog
  - Debug mode (reveal all)

**Acceptance Criteria:**
- Unexplored areas are dark
- Walking reveals the map
- POIs appear when discovered
- Fog persists between sessions

### Phase 5 – Waypoint System 🟥

**Goal:** Guide players to destinations.

- [ ] Create waypoint data model:
  - Position, label, type, icon
  - Quest waypoints vs custom
  - Temporary vs persistent
- [ ] Create `src/app/navigation/components/WaypointBeacon.tsx`:
  - 3D vertical beam at waypoint
  - Visible through walls (optional)
  - Pulsing/animated effect
  - Color-coded by type
- [ ] Create `src/app/navigation/components/WaypointHUD.tsx`:
  - Screen-edge indicator when off-screen
  - Distance display
  - Direction arrow
- [ ] Implement waypoint on minimap:
  - Line from player to waypoint
  - Waypoint icon
  - Distance text
- [ ] Add quest objective integration:
  - Active quest creates waypoint
  - Multiple objectives = multiple markers
  - Priority/primary indicator
- [ ] Create "reached waypoint" detection:
  - Auto-clear when close
  - Celebration effect (optional)
  - Next objective auto-set

**Acceptance Criteria:**
- Can set waypoint on map
- 3D beacon visible in world
- Distance and direction shown
- Quest objectives create waypoints

### Phase 6 – Compass Bar 🟥

**Goal:** Add top-of-screen directional compass.

- [ ] Create `src/app/navigation/components/CompassBar.tsx`:
  - Horizontal bar at top of screen
  - Cardinal directions (N/S/E/W)
  - Smooth scrolling as player rotates
- [ ] Add POI markers on compass:
  - Icons at correct angles
  - Distance affects opacity/size
  - Click to set waypoint
- [ ] Add waypoint indicator:
  - Arrow pointing to active waypoint
  - Distance text
  - Quest icon if quest-related
- [ ] Add objective markers:
  - Quest objectives highlighted
  - Different colors by quest
- [ ] Styling options:
  - Opacity setting
  - Size (compact/full)
  - Hide when not needed

**Acceptance Criteria:**
- Compass shows directions
- POIs appear at correct angles
- Waypoint clearly indicated
- Smooth rotation tracking

### Phase 7 – POI Integration 🟥

**Goal:** Connect navigation to existing POI system.

- [ ] Extend POI type with navigation data:
  - Map icon field
  - Discovery state
  - Visibility rules
- [ ] Create POI-to-MapPOI transformation:
  - Convert world POIs to map markers
  - Filter by discovery state
  - Filter by type (show/hide categories)
- [ ] Implement POI discovery:
  - Trigger when player approaches
  - "Discovered: [POI Name]" notification
  - Update minimap immediately
- [ ] Add POI categories for filtering:
  - Terminals (cyan)
  - Vendors (gold)
  - NPCs (green)
  - Quest (yellow)
  - Danger (red)
  - Entrances (white)
- [ ] Create POI tooltip on hover:
  - Name and type
  - Distance
  - Discovered date
  - Quest relation

**Acceptance Criteria:**
- POIs show correct icons
- Discovery system works
- Categories filterable
- Tooltips informative

### Phase 8 – 3D World Markers 🟥

**Goal:** Add in-world navigation aids.

- [ ] Create `src/app/navigation/components/ObjectiveMarker.tsx`:
  - Floating icon above objectives
  - Billboard facing camera
  - Distance-based scaling
  - Pulse animation
- [ ] Create `src/app/navigation/components/DistanceLabel.tsx`:
  - "50m" text floating in world
  - Updates in real-time
  - Fades at close range
- [ ] Create `src/app/navigation/components/PathLine.tsx` (optional):
  - Ground-level path preview
  - Dashed line to waypoint
  - Avoids obstacles (simple)
- [ ] Add entrance markers:
  - Door icons above entrances
  - "Press E to enter" prompt
- [ ] Add NPC overhead indicators:
  - Quest giver: "!"
  - Quest turn-in: "?"
  - Vendor: bag icon
  - Dialog available: "..."
- [ ] Implement marker culling:
  - Hide when too far
  - Hide when behind camera
  - Performance optimization

**Acceptance Criteria:**
- Objectives have floating markers
- Distance visible in world
- NPC indicators helpful
- Performance acceptable

### Phase 9 – Settings & Customization 🟥

**Goal:** Player preferences for navigation UI.

- [ ] Create navigation settings panel:
  - Minimap size (small/medium/large)
  - Minimap opacity slider
  - Minimap rotation mode toggle
  - Compass enable/disable
  - Fog of war enable/disable
- [ ] Add POI filter settings:
  - Toggle visibility by category
  - Show/hide discovered only
  - Show/hide quest-related only
- [ ] Add accessibility options:
  - High contrast minimap
  - Larger icons
  - Screen reader labels
- [ ] Persist settings:
  - Save to localStorage
  - Sync with account (future)
- [ ] Add quick toggles:
  - N = toggle minimap
  - M = toggle full map
  - Numpad = zoom levels

**Acceptance Criteria:**
- All settings functional
- Settings persist
- Quick toggles work

### Phase 10 – Polish & Testing 🟥

**Goal:** Final polish and optimization.

- [ ] Performance optimization:
  - Canvas rendering efficient
  - Minimize re-renders
  - LOD for many POIs
- [ ] Visual polish:
  - Cyberpunk frame design
  - Neon glow effects
  - Smooth animations
- [ ] Test all scenarios:
  - Many POIs visible
  - Rapid movement
  - Map edge cases
- [ ] Mobile/gamepad support:
  - Touch-friendly full map
  - Controller navigation
- [ ] Integration testing:
  - Quest waypoints work
  - POI discovery triggers
  - Fog persistence
- [ ] Documentation:
  - Navigation features guide
  - Settings explanation
  - POI icon reference

**Acceptance Criteria:**
- Smooth performance
- Polished visuals
- All features working
- Documentation complete

---

## POI Icon Reference

| POI Type | Icon | Color | Notes |
|----------|------|-------|-------|
| Terminal | Monitor | Cyan | Interaction point |
| Vendor | Shopping bag | Gold | Buy/sell |
| NPC | Person | Green | Dialog available |
| Quest Giver | Exclamation | Yellow | New quest |
| Quest Objective | Star | Yellow | Active objective |
| Quest Complete | Question | Yellow | Turn-in ready |
| Entrance | Door | White | Building entry |
| Exit | Arrow up | White | To exterior |
| Danger Zone | Skull | Red | High threat |
| Safe Zone | Shield | Blue | No combat |
| Fast Travel | Lightning | Purple | Teleport (future) |
| Player | Arrow | White | Always visible |
| Waypoint | Flag | Orange | Custom marker |

---

## Dependencies

| Dependency | Type | Notes |
|------------|------|-------|
| POI System | Existing | For marker positions |
| Quest System | Existing | For objective markers |
| WorldScene | Existing | For player position |
| Player Stats | Existing | For reveal radius (optional) |

---

## Task Backlog (Future)

- [ ] Fast travel between discovered locations
- [ ] Map annotations (player notes)
- [ ] Shared waypoints (multiplayer)
- [ ] Route planning (multiple waypoints)
- [ ] Heat map (activity tracking)
- [ ] 3D holographic map (diegetic)
- [ ] Map collectibles (reveal areas)
- [ ] Procedural map generation support
- [ ] Transit/vehicle routes

---

## Parallel / Unblock Options

- **Phase 2 (Minimap)** can start immediately with mock POIs
- **Phase 3 (World Map)** can develop alongside minimap
- **Phase 4 (Fog)** independent of other phases
- **Phase 5 (Waypoints)** needs only player position
- **Phase 6 (Compass)** independent UI component
- **Phase 8 (3D Markers)** can start early

---

## Notes & Blockers

- 2026-01-14: Plan created
- Consider mobile touch controls for full map
- Fog of war grid size affects memory usage
- May need map texture for background (or procedural)
- Compass bar may conflict with other top UI elements
