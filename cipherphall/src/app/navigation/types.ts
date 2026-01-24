// src/app/navigation/types.ts
// Type definitions for minimap and navigation system

// ============================================================================
// POI Types
// ============================================================================

export type POIType =
  | "terminal"
  | "vendor"
  | "npc"
  | "quest_giver"
  | "quest_objective"
  | "quest_complete"
  | "entrance"
  | "exit"
  | "danger"
  | "safe"
  | "fast_travel"
  | "waypoint"
  | "player";

export type POIIcon = {
  type: POIType;
  icon: string;
  color: string;
  priority: number;
};

// ============================================================================
// Waypoint Types
// ============================================================================

export type WaypointType = "custom" | "quest" | "poi";

export type Waypoint = {
  id: string;
  position: { x: number; z: number };
  label: string;
  type: WaypointType;
  icon?: string;
  color?: string;
  expiresAt?: number;
  questId?: string;
};

// ============================================================================
// Map POI
// ============================================================================

export type MapPOI = {
  id: string;
  position: { x: number; z: number };
  type: POIType;
  name: string;
  icon: string;
  discovered: boolean;
  interactable: boolean;
  questRelated: boolean;
  metadata?: Record<string, unknown>;
};

// ============================================================================
// Fog of War
// ============================================================================

export type FogCell = {
  x: number;
  z: number;
  revealed: boolean;
  visited: boolean;
  visitedAt?: number;
};

// ============================================================================
// Map Settings
// ============================================================================

export type MinimapSize = "small" | "medium" | "large";
export type MapMode = "minimap" | "fullscreen" | "hidden";
export type MinimapRotation = "player-up" | "north-up";

export type MapSettings = {
  minimapEnabled: boolean;
  minimapSize: MinimapSize;
  minimapOpacity: number;
  minimapRotation: MinimapRotation;
  compassEnabled: boolean;
  fogOfWarEnabled: boolean;
  showAllPOIs: boolean;
  showQuestMarkers: boolean;
  showNPCMarkers: boolean;
};

// ============================================================================
// Navigation State
// ============================================================================

export type NavigationState = {
  // Player tracking
  playerPosition: { x: number; z: number };
  playerYaw: number;

  // Waypoints
  activeWaypoint: Waypoint | null;
  questObjectives: Waypoint[];

  // Exploration
  exploredCells: Set<string>;
  discoveredPOIs: Set<string>;

  // POI data
  pois: MapPOI[];

  // Settings
  settings: MapSettings;

  // UI state
  mapMode: MapMode;
  zoom: number;
  panOffset: { x: number; z: number };

  // Stats
  explorationPercent: number;
};

// ============================================================================
// Navigation Events
// ============================================================================

export type NavigationEvent =
  | { type: "area_discovered"; cellId: string }
  | { type: "poi_discovered"; poiId: string; poiName: string }
  | { type: "waypoint_set"; waypoint: Waypoint }
  | { type: "waypoint_reached"; waypointId: string }
  | { type: "waypoint_cleared" }
  | { type: "map_toggled"; mode: MapMode };

export type NavigationEventListener = (event: NavigationEvent) => void;

// ============================================================================
// Compass Types
// ============================================================================

export type CompassMarker = {
  id: string;
  angle: number;
  distance: number;
  type: POIType;
  label?: string;
  priority: number;
};

export type CardinalDirection = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";
