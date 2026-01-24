// src/app/combat/standees/types.ts
// Type definitions for 2D cardboard standee rendering system

import type { HexCoord, StatusEffect, UnitType } from "../types";

// ============================================================================
// Standee Configuration
// ============================================================================

/** Standee dimensions and rendering config */
export const STANDEE_CONFIG = {
  // Base standee dimensions (world units)
  width: 0.8,
  height: 1.2,

  // Cardboard thickness (the fake 3D effect)
  thickness: 0.05,

  // Height above ground
  baseHeight: 0.02,

  // Selection glow
  glowIntensity: 0.6,
  glowColor: "#00ffff",

  // Hover scale multiplier
  hoverScale: 1.08,

  // Idle bob animation
  bobAmplitude: 0.02,
  bobFrequency: 1.5,

  // Health bar positioning
  healthBarOffset: 0.15, // Above standee top
  healthBarWidth: 0.6,
  healthBarHeight: 0.06,

  // Status effect icon size
  statusIconSize: 0.08,
  statusIconSpacing: 0.12,
} as const;

// ============================================================================
// Standee Types
// ============================================================================

/** Direction a standee is facing (discrete 6 directions for hex) */
export type StandeeFacing = 0 | 1 | 2 | 3 | 4 | 5;

/** Convert facing index to radians (0 = North/+Z, clockwise) */
export const FACING_TO_RADIANS: Record<StandeeFacing, number> = {
  0: 0,                    // North
  1: Math.PI / 3,          // NE
  2: (2 * Math.PI) / 3,    // SE
  3: Math.PI,              // South
  4: (4 * Math.PI) / 3,    // SW
  5: (5 * Math.PI) / 3,    // NW
};

/** Standee sprite data */
export type StandeeSprite = {
  /** Unique sprite ID */
  id: string;

  /** Display name */
  name: string;

  /** Path to PNG texture (relative to assets/) */
  texturePath: string;

  /** Optional back texture (if different from front) */
  backTexturePath?: string;

  /** Whether sprite has directional variants */
  hasDirectionalVariants: boolean;

  /** If directional, paths for each facing (0-5) */
  directionalTextures?: Record<StandeeFacing, string>;

  /** Custom dimensions (overrides default) */
  width?: number;
  height?: number;

  /** Tint color (hex string, multiplied with texture) */
  tintColor?: string;
};

/** Standee render props for the component */
export type StandeeRenderProps = {
  /** Sprite data to render */
  sprite: StandeeSprite;

  /** World position */
  position: { x: number; y: number; z: number };

  /** Facing direction (radians) */
  facing: number;

  /** Whether standee is selected */
  isSelected?: boolean;

  /** Whether standee is a valid target */
  isTargetable?: boolean;

  /** Whether mouse is hovering */
  isHovered?: boolean;

  /** Click handler */
  onClick?: () => void;

  /** Pointer enter handler */
  onPointerEnter?: () => void;

  /** Pointer leave handler */
  onPointerLeave?: () => void;

  // Health display
  currentHP?: number;
  maxHP?: number;
  showHealthBar?: boolean;

  // Status effects
  statusEffects?: Array<{ effect: StatusEffect; duration: number }>;

  // AP indicators (for combat)
  actionPoints?: number;
  maxActionPoints?: number;

  // Visual state
  isAlive?: boolean;
  isInOverwatch?: boolean;

  // Unit type for color coding
  unitType?: UnitType;
};

/** Unit standee props (combines unit data with render props) */
export type UnitStandeeProps = {
  /** Combat unit ID */
  unitId: string;

  /** Unit name */
  name: string;

  /** Unit type for color coding */
  unitType: UnitType;

  /** Hex position */
  hexPosition: HexCoord;

  /** Sprite to render */
  sprite: StandeeSprite;

  /** Selection state */
  isSelected?: boolean;
  isTargetable?: boolean;

  /** Combat state */
  currentHP: number;
  maxHP: number;
  actionPoints: number;
  maxActionPoints: number;
  isAlive: boolean;
  isInOverwatch: boolean;
  statusEffects: Array<{ effect: StatusEffect; duration: number }>;

  /** Facing (radians) */
  facing: number;

  /** Interaction handlers */
  onClick?: () => void;
};

// ============================================================================
// Standee Registry Types
// ============================================================================

/** Category of standee for organization */
export type StandeeCategory =
  | "player"
  | "enemy-grunt"
  | "enemy-elite"
  | "enemy-boss"
  | "ally"
  | "npc"
  | "prop"
  | "ice";

/** Standee registry entry */
export type StandeeRegistryEntry = {
  sprite: StandeeSprite;
  category: StandeeCategory;
  tags: string[];
};

// ============================================================================
// Placeholder Colors (until real sprites exist)
// ============================================================================

/** Placeholder colors by unit type */
export const UNIT_TYPE_COLORS: Record<UnitType, string> = {
  player: "#00ff88",
  ally: "#00aaff",
  enemy: "#ff3333",
  summon: "#ffaa00",
};

/** Placeholder colors for standee categories */
export const CATEGORY_COLORS: Record<StandeeCategory, string> = {
  "player": "#00ff88",
  "enemy-grunt": "#ff5555",
  "enemy-elite": "#ff0000",
  "enemy-boss": "#aa0000",
  "ally": "#00aaff",
  "npc": "#aaaaaa",
  "prop": "#888888",
  "ice": "#00ffff",
};

// ============================================================================
// Helper Functions
// ============================================================================

/** Create a placeholder sprite (solid color, no texture) */
export function createPlaceholderSprite(
  id: string,
  name: string,
  color: string
): StandeeSprite {
  return {
    id,
    name,
    texturePath: "", // Empty = use placeholder color
    hasDirectionalVariants: false,
    tintColor: color,
  };
}

/** Create a placeholder sprite for a unit type */
export function createUnitPlaceholderSprite(
  unitId: string,
  unitType: UnitType
): StandeeSprite {
  return createPlaceholderSprite(
    `placeholder-${unitId}`,
    unitType,
    UNIT_TYPE_COLORS[unitType]
  );
}

/** Convert hex facing (0-5) to radians */
export function hexFacingToRadians(facing: StandeeFacing): number {
  return FACING_TO_RADIANS[facing];
}

/** Get nearest hex facing from radians */
export function radiansToHexFacing(radians: number): StandeeFacing {
  // Normalize to 0-2PI
  const normalized = ((radians % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  // Convert to 0-5 index
  const index = Math.round((normalized / (2 * Math.PI)) * 6) % 6;
  return index as StandeeFacing;
}
