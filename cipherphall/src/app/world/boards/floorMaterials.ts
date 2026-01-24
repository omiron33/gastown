// src/app/world/boards/floorMaterials.ts
// Cyberpunk-themed hexagonal floor tile materials for Card Hunter-style hub

import * as THREE from "three";

// ============================================================================
// Material Color Palette
// ============================================================================

/** Cyberpunk color palette from Phase 5 spec */
export const HEX_FLOOR_COLORS = {
  // Base tile colors
  base: {
    metal: "#1a1a2e",      // Brushed steel/dark metal
    concrete: "#1e1e28",    // Weathered concrete
    tech: "#141428",        // Tech-infused dark
  },

  // Glow colors
  glow: {
    cyan: "#00f0ff",        // Neon cyan (default edge glow)
    magenta: "#ff00ff",     // Neon magenta (POI/special hexes)
    green: "#00ff88",       // Matrix green (valid movement)
    amber: "#ffaa00",       // Amber (hazard/warning)
  },

  // Terrain state colors
  terrain: {
    walkable: "#1a1a2e",    // Default walkable
    blocked: "#ff3333",     // Impassable (red)
    hazard: "#ffaa00",      // Hazard (amber)
    poi: "#ff00ff",         // Point of interest (magenta)
    spawn: "#00ff88",       // Spawn point (green)
  },

  // Variant accent colors
  variant: {
    normal: "#00f0ff",      // Normal tile edge
    damaged: "#ff6600",     // Damaged tile (orange/rust)
    special: "#ff00ff",     // Special tile (magenta)
    inactive: "#333344",    // Powered-off tile
  },
} as const;

// ============================================================================
// Tile Types
// ============================================================================

/** Floor tile terrain type */
export type FloorTerrainType =
  | "walkable"      // Normal traversable tile
  | "blocked"       // Impassable tile (wall/obstacle)
  | "hazard"        // Damaging tile
  | "poi"           // Point of interest (interactable)
  | "spawn";        // Player spawn point

/** Floor tile visual variant */
export type FloorTileVariant =
  | "normal"        // Standard cyberpunk tile
  | "damaged"       // Cracked/weathered tile
  | "special"       // Unique/highlighted tile
  | "inactive";     // Powered down (no glow)

/** Combined floor tile config */
export type FloorTileConfig = {
  terrain: FloorTerrainType;
  variant: FloorTileVariant;
  elevation?: number;
  glowIntensity?: number;
  pulseSpeed?: number;
  circuitPattern?: boolean;
};

// ============================================================================
// Material Configurations
// ============================================================================

/** Material config for terrain types */
export const TERRAIN_MATERIALS: Record<
  FloorTerrainType,
  {
    baseColor: string;
    glowColor: string;
    emissive: string;
    emissiveIntensity: number;
    roughness: number;
    metalness: number;
  }
> = {
  walkable: {
    baseColor: HEX_FLOOR_COLORS.base.metal,
    glowColor: HEX_FLOOR_COLORS.glow.cyan,
    emissive: "#000000",
    emissiveIntensity: 0,
    roughness: 0.7,
    metalness: 0.4,
  },
  blocked: {
    baseColor: "#0a0a12",
    glowColor: HEX_FLOOR_COLORS.terrain.blocked,
    emissive: HEX_FLOOR_COLORS.terrain.blocked,
    emissiveIntensity: 0.2,
    roughness: 0.9,
    metalness: 0.1,
  },
  hazard: {
    baseColor: "#1a1510",
    glowColor: HEX_FLOOR_COLORS.terrain.hazard,
    emissive: HEX_FLOOR_COLORS.terrain.hazard,
    emissiveIntensity: 0.4,
    roughness: 0.6,
    metalness: 0.3,
  },
  poi: {
    baseColor: HEX_FLOOR_COLORS.base.tech,
    glowColor: HEX_FLOOR_COLORS.terrain.poi,
    emissive: HEX_FLOOR_COLORS.terrain.poi,
    emissiveIntensity: 0.3,
    roughness: 0.5,
    metalness: 0.5,
  },
  spawn: {
    baseColor: HEX_FLOOR_COLORS.base.tech,
    glowColor: HEX_FLOOR_COLORS.terrain.spawn,
    emissive: HEX_FLOOR_COLORS.terrain.spawn,
    emissiveIntensity: 0.25,
    roughness: 0.6,
    metalness: 0.4,
  },
};

/** Visual variant modifiers */
export const VARIANT_MODIFIERS: Record<
  FloorTileVariant,
  {
    edgeGlowColor: string;
    edgeGlowIntensity: number;
    baseDarken: number;       // 0-1, how much to darken base
    roughnessBoost: number;
    pulseEnabled: boolean;
    pulseSpeed: number;       // cycles per second
  }
> = {
  normal: {
    edgeGlowColor: HEX_FLOOR_COLORS.variant.normal,
    edgeGlowIntensity: 0.6,
    baseDarken: 0,
    roughnessBoost: 0,
    pulseEnabled: true,
    pulseSpeed: 0.5,
  },
  damaged: {
    edgeGlowColor: HEX_FLOOR_COLORS.variant.damaged,
    edgeGlowIntensity: 0.3,
    baseDarken: 0.2,
    roughnessBoost: 0.2,
    pulseEnabled: false,
    pulseSpeed: 0,
  },
  special: {
    edgeGlowColor: HEX_FLOOR_COLORS.variant.special,
    edgeGlowIntensity: 0.9,
    baseDarken: 0,
    roughnessBoost: -0.1,
    pulseEnabled: true,
    pulseSpeed: 1.0,
  },
  inactive: {
    edgeGlowColor: HEX_FLOOR_COLORS.variant.inactive,
    edgeGlowIntensity: 0.1,
    baseDarken: 0.4,
    roughnessBoost: 0.3,
    pulseEnabled: false,
    pulseSpeed: 0,
  },
};

// ============================================================================
// Edge Glow Configuration
// ============================================================================

/** Edge glow rendering config */
export const EDGE_GLOW_CONFIG = {
  /** Width of edge glow line (relative to hex size) */
  lineWidth: 0.03,

  /** Inner edge offset (from hex edge toward center) */
  innerOffset: 0.02,

  /** Default glow opacity */
  baseOpacity: 0.8,

  /** Pulse animation amplitude (0-1) */
  pulseAmplitude: 0.15,

  /** Default pulse speed (cycles per second) */
  defaultPulseSpeed: 0.5,

  /** Height offset above tile surface */
  heightOffset: 0.005,
} as const;

// ============================================================================
// Circuit Pattern Configuration
// ============================================================================

/** Circuit pattern config for optional animated overlay */
export const CIRCUIT_PATTERN_CONFIG = {
  /** Pattern scale relative to hex size */
  scale: 0.4,

  /** Line thickness */
  lineWidth: 0.008,

  /** Animation speed (0 = static) */
  flowSpeed: 0.3,

  /** Pattern opacity */
  opacity: 0.25,

  /** Colors */
  lineColor: HEX_FLOOR_COLORS.glow.cyan,
  nodeColor: HEX_FLOOR_COLORS.glow.magenta,

  /** Height offset above edge glow */
  heightOffset: 0.01,
} as const;

// ============================================================================
// Material Factory Functions
// ============================================================================

/** Create base tile material for given terrain type */
export function createTileMaterial(
  terrain: FloorTerrainType,
  variant: FloorTileVariant = "normal"
): THREE.MeshStandardMaterial {
  const terrainConfig = TERRAIN_MATERIALS[terrain];
  const variantConfig = VARIANT_MODIFIERS[variant];

  // Darken base color if variant requires it
  const baseColor = new THREE.Color(terrainConfig.baseColor);
  if (variantConfig.baseDarken > 0) {
    baseColor.multiplyScalar(1 - variantConfig.baseDarken);
  }

  return new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: Math.min(1, terrainConfig.roughness + variantConfig.roughnessBoost),
    metalness: terrainConfig.metalness,
    emissive: new THREE.Color(terrainConfig.emissive),
    emissiveIntensity: terrainConfig.emissiveIntensity,
  });
}

/** Create edge glow material */
export function createEdgeGlowMaterial(
  terrain: FloorTerrainType,
  variant: FloorTileVariant = "normal"
): THREE.MeshBasicMaterial {
  const terrainConfig = TERRAIN_MATERIALS[terrain];
  const variantConfig = VARIANT_MODIFIERS[variant];

  // Use variant edge color, or terrain glow color
  const glowColor = variantConfig.edgeGlowColor || terrainConfig.glowColor;

  return new THREE.MeshBasicMaterial({
    color: glowColor,
    transparent: true,
    opacity: EDGE_GLOW_CONFIG.baseOpacity * variantConfig.edgeGlowIntensity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/** Create circuit pattern material */
export function createCircuitMaterial(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: CIRCUIT_PATTERN_CONFIG.lineColor,
    transparent: true,
    opacity: CIRCUIT_PATTERN_CONFIG.opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

// ============================================================================
// Animation Helpers
// ============================================================================

/** Calculate pulse opacity for given time */
export function getPulseOpacity(
  baseOpacity: number,
  time: number,
  pulseSpeed: number
): number {
  if (pulseSpeed <= 0) return baseOpacity;

  const pulse = Math.sin(time * pulseSpeed * Math.PI * 2);
  const amplitude = EDGE_GLOW_CONFIG.pulseAmplitude;
  return baseOpacity * (1 + pulse * amplitude);
}

/** Calculate circuit flow offset for animation */
export function getCircuitFlowOffset(time: number): number {
  return (time * CIRCUIT_PATTERN_CONFIG.flowSpeed) % 1;
}

// ============================================================================
// Default Tile Configuration
// ============================================================================

/** Default tile config factory */
export function createDefaultFloorTileConfig(
  terrain: FloorTerrainType = "walkable"
): FloorTileConfig {
  return {
    terrain,
    variant: "normal",
    elevation: 0,
    glowIntensity: 1,
    pulseSpeed: EDGE_GLOW_CONFIG.defaultPulseSpeed,
    circuitPattern: false,
  };
}

/** Get combined config for a tile */
export function getFloorTileMaterialConfig(config: FloorTileConfig): {
  terrain: typeof TERRAIN_MATERIALS[FloorTerrainType];
  variant: typeof VARIANT_MODIFIERS[FloorTileVariant];
} {
  return {
    terrain: TERRAIN_MATERIALS[config.terrain],
    variant: VARIANT_MODIFIERS[config.variant],
  };
}
