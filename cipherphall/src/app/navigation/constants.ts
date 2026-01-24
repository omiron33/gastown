// src/app/navigation/constants.ts
// Constants and configuration for navigation system

import type { MapSettings, POIIcon, POIType } from "./types";

// ============================================================================
// Grid Configuration
// ============================================================================

export const FOG_CELL_SIZE = 10; // World units per fog cell
export const REVEAL_RADIUS = 15; // Player reveal radius in world units
export const WORLD_BOUNDS = {
  minX: -200,
  maxX: 200,
  minZ: -200,
  maxZ: 200,
};

// ============================================================================
// Minimap Configuration
// ============================================================================

export const MINIMAP_SIZES = {
  small: { width: 120, height: 120 },
  medium: { width: 160, height: 160 },
  large: { width: 200, height: 200 },
} as const;

export const MINIMAP_ZOOM_LEVELS = [0.5, 1, 2, 3];
export const DEFAULT_MINIMAP_ZOOM = 1;

export const MINIMAP_WORLD_SCALE = {
  small: 0.15, // 1 world unit = 0.15 pixels
  medium: 0.2,
  large: 0.25,
} as const;

// ============================================================================
// World Map Configuration
// ============================================================================

export const WORLDMAP_SIZE = { width: 800, height: 600 };
export const WORLDMAP_ZOOM_RANGE = { min: 0.25, max: 4 };
export const WORLDMAP_DEFAULT_ZOOM = 1;

// ============================================================================
// POI Icons
// ============================================================================

export const POI_ICONS: Record<POIType, POIIcon> = {
  terminal: { type: "terminal", icon: "monitor", color: "#00ffff", priority: 80 },
  vendor: { type: "vendor", icon: "shopping-bag", color: "#ffd700", priority: 70 },
  npc: { type: "npc", icon: "user", color: "#4ade80", priority: 60 },
  quest_giver: { type: "quest_giver", icon: "exclamation", color: "#fbbf24", priority: 95 },
  quest_objective: { type: "quest_objective", icon: "star", color: "#fbbf24", priority: 100 },
  quest_complete: { type: "quest_complete", icon: "question", color: "#fbbf24", priority: 90 },
  entrance: { type: "entrance", icon: "door-open", color: "#ffffff", priority: 50 },
  exit: { type: "exit", icon: "arrow-up", color: "#ffffff", priority: 50 },
  danger: { type: "danger", icon: "skull", color: "#ef4444", priority: 85 },
  safe: { type: "safe", icon: "shield", color: "#3b82f6", priority: 40 },
  fast_travel: { type: "fast_travel", icon: "zap", color: "#a855f7", priority: 75 },
  waypoint: { type: "waypoint", icon: "flag", color: "#f97316", priority: 99 },
  player: { type: "player", icon: "navigation", color: "#ffffff", priority: 110 },
};

// ============================================================================
// Default Settings
// ============================================================================

export const DEFAULT_MAP_SETTINGS: MapSettings = {
  minimapEnabled: true,
  minimapSize: "medium",
  minimapOpacity: 0.85,
  minimapRotation: "player-up",
  compassEnabled: true,
  fogOfWarEnabled: true,
  showAllPOIs: false,
  showQuestMarkers: true,
  showNPCMarkers: true,
};

// ============================================================================
// Default State
// ============================================================================

export const DEFAULT_NAVIGATION_STATE = {
  playerPosition: { x: 0, z: 0 },
  playerYaw: 0,
  activeWaypoint: null,
  questObjectives: [],
  exploredCells: new Set<string>(),
  discoveredPOIs: new Set<string>(),
  pois: [],
  settings: DEFAULT_MAP_SETTINGS,
  mapMode: "minimap" as const,
  zoom: DEFAULT_MINIMAP_ZOOM,
  panOffset: { x: 0, z: 0 },
  explorationPercent: 0,
};

// ============================================================================
// Waypoint Configuration
// ============================================================================

export const WAYPOINT_REACH_DISTANCE = 3; // Distance to consider waypoint reached
export const WAYPOINT_BEACON_HEIGHT = 20; // Height of 3D beacon

export const WAYPOINT_COLORS = {
  custom: "#f97316",
  quest: "#fbbf24",
  poi: "#3b82f6",
} as const;

// ============================================================================
// Compass Configuration
// ============================================================================

export const COMPASS_WIDTH = 400;
export const COMPASS_HEIGHT = 40;
export const COMPASS_POI_MAX_DISTANCE = 100; // Max distance to show POI on compass

export const CARDINAL_DIRECTIONS = [
  { dir: "N", angle: 0 },
  { dir: "NE", angle: 45 },
  { dir: "E", angle: 90 },
  { dir: "SE", angle: 135 },
  { dir: "S", angle: 180 },
  { dir: "SW", angle: 225 },
  { dir: "W", angle: 270 },
  { dir: "NW", angle: 315 },
] as const;

// ============================================================================
// Keyboard Bindings
// ============================================================================

export const NAVIGATION_KEYBINDINGS = {
  toggleMap: "m",
  toggleMinimap: "n",
  setWaypoint: "w",
  clearWaypoint: "Escape",
  zoomIn: "+",
  zoomOut: "-",
} as const;
