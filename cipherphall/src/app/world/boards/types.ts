// src/app/world/boards/types.ts
// Type definitions for Card Hunter-style diorama boards

import type { HexCoord, HexType, CoverType } from "../../combat/types";

// ============================================================================
// Board Configuration
// ============================================================================

/** Board rendering configuration */
export const BOARD_CONFIG = {
  // Void aesthetic
  voidColor: "#0a0a0f",
  voidFogDensity: 0.02,

  // Board edge styling
  edgeThickness: 0.15,
  edgeDropoff: 0.3, // How far the edge drops below board

  // Lighting
  ambientIntensity: 0.4,
  directionalIntensity: 0.8,
  shadowMapSize: 2048,

  // Hex grid overlay
  gridLineWidth: 0.02,
  gridLineColor: "#1a3a4a",
  gridLineOpacity: 0.4,

  // Highlight colors
  highlightColors: {
    move: "#00ff88",
    attack: "#ff3333",
    ability: "#ffaa00",
    selected: "#00ffff",
    hover: "#ffffff",
    invalid: "#ff0000",
  } as const,

  // Board bounds padding
  boundsPadding: 0.5,
} as const;

// ============================================================================
// Board Definition Types
// ============================================================================

/** A single hex on the board with terrain data */
export type BoardHex = {
  coord: HexCoord;
  type: HexType;
  coverType: CoverType;
  elevation: number;
  isDestructible: boolean;

  // Visual overrides
  customColor?: string;
  customMaterial?: string;
};

/** Board terrain theme */
export type BoardTheme =
  | "urban"      // City streets, concrete, neon
  | "corporate"  // Clean, sterile, chrome
  | "industrial" // Rust, pipes, grime
  | "cyber"      // Digital, holographic, grid
  | "slums"      // Debris, makeshift, chaotic
  | "matrix";    // Pure digital, abstract

/** Theme color palettes */
export const BOARD_THEME_COLORS: Record<BoardTheme, {
  floor: string;
  edge: string;
  accent: string;
  cover: string;
  blocked: string;
  hazard: string;
}> = {
  urban: {
    floor: "#2a2a35",
    edge: "#1a1a22",
    accent: "#00ffff",
    cover: "#444455",
    blocked: "#111118",
    hazard: "#ff6600",
  },
  corporate: {
    floor: "#e8e8f0",
    edge: "#c0c0d0",
    accent: "#0088ff",
    cover: "#a0a0b0",
    blocked: "#606070",
    hazard: "#ff0044",
  },
  industrial: {
    floor: "#3a3530",
    edge: "#252220",
    accent: "#ff8800",
    cover: "#555045",
    blocked: "#1a1815",
    hazard: "#ffcc00",
  },
  cyber: {
    floor: "#0a0a15",
    edge: "#050510",
    accent: "#00ff88",
    cover: "#1a1a30",
    blocked: "#000008",
    hazard: "#ff00ff",
  },
  slums: {
    floor: "#3a3a38",
    edge: "#252524",
    accent: "#ffaa00",
    cover: "#4a4a45",
    blocked: "#1a1a18",
    hazard: "#88ff00",
  },
  matrix: {
    floor: "#000a00",
    edge: "#000500",
    accent: "#00ff00",
    cover: "#002200",
    blocked: "#000000",
    hazard: "#ff0000",
  },
};

/** Board definition - describes a complete board */
export type BoardDefinition = {
  /** Unique board ID */
  id: string;

  /** Display name */
  name: string;

  /** Board description */
  description: string;

  /** Visual theme */
  theme: BoardTheme;

  /** Grid dimensions (hexes) */
  gridWidth: number;
  gridHeight: number;

  /** Optional GLB model for 3D terrain features */
  terrainModelPath?: string;

  /** Hex terrain data (overrides from default) */
  hexOverrides: BoardHex[];

  /** Spawn points */
  playerSpawns: HexCoord[];
  enemySpawns: HexCoord[];

  /** Points of interest */
  objectives: Array<{
    id: string;
    label: string;
    coord: HexCoord;
    type: "capture" | "defend" | "interact" | "escape";
  }>;

  /** Ambient effects */
  ambientParticles?: "none" | "dust" | "rain" | "sparks" | "data";
  fogColor?: string;
  fogDensity?: number;
};

/** Runtime board state (board + current game state) */
export type BoardState = {
  definition: BoardDefinition;

  /** Loaded hex data (Map for O(1) lookup) */
  hexGrid: Map<string, BoardHex>;

  /** Bounds for camera clamping */
  bounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    centerX: number;
    centerZ: number;
  };

  /** Currently highlighted hexes by category */
  highlights: {
    move: HexCoord[];
    attack: HexCoord[];
    ability: HexCoord[];
    selected: HexCoord | null;
    hovered: HexCoord | null;
  };
};

// ============================================================================
// Grid Overlay Types
// ============================================================================

/** Hex highlight mode for grid overlay */
export type HexHighlightMode =
  | "none"
  | "move"
  | "attack"
  | "ability"
  | "selected"
  | "hover"
  | "invalid";

/** Props for hex grid overlay renderer */
export type HexGridOverlayProps = {
  /** Hex coordinates to render */
  hexes: HexCoord[];

  /** Which hexes to highlight and how */
  highlights?: Map<string, HexHighlightMode>;

  /** Whether to show grid lines */
  showGridLines?: boolean;

  /** Grid line opacity (0-1) */
  gridOpacity?: number;

  /** Height offset above board surface */
  heightOffset?: number;

  /** Click handler for hexes */
  onHexClick?: (coord: HexCoord) => void;

  /** Hover handlers */
  onHexHover?: (coord: HexCoord | null) => void;
};

// ============================================================================
// Board Registry
// ============================================================================

/** Built-in board IDs */
export type BuiltinBoardId =
  | "hub_plaza"
  | "combat_alley"
  | "combat_warehouse"
  | "combat_rooftop"
  | "ether_node"
  | "tutorial_combat";

// ============================================================================
// Helper Functions
// ============================================================================

/** Create hex key for Map storage */
export function boardHexKey(coord: HexCoord): string {
  return `${coord.q},${coord.r}`;
}

/** Parse hex key back to coord */
export function parseBoardHexKey(key: string): HexCoord {
  const [q, r] = key.split(",").map(Number);
  return { q, r };
}

/** Create default BoardHex */
export function createDefaultBoardHex(coord: HexCoord): BoardHex {
  return {
    coord,
    type: "clear",
    coverType: "none",
    elevation: 0,
    isDestructible: false,
  };
}

/** Get theme colors for a board */
export function getBoardThemeColors(theme: BoardTheme) {
  return BOARD_THEME_COLORS[theme];
}
