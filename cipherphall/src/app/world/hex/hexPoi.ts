// src/app/world/hex/hexPoi.ts
// POI hex mapping for world rendering

import type { HexCoord } from "../../combat/types";
import type { InteractableDefinition, SceneId } from "../poi";
import { worldToHex, hexEquals, hexKey, hexNeighbors, hexDistance } from "./hexMath";
import {
  HUB_POIS,
  HUB_NPCS,
  HUB_GATES,
  HUB_PORTALS,
  HUB_SCENE_PORTALS,
} from "../poi";

// ============================================================================
// Types
// ============================================================================

/** POI with hex coordinates */
export interface HexPOI extends InteractableDefinition {
  hex: HexCoord;
  approachHexes: HexCoord[];
}

/** Hub hex grid bounds */
export interface HexBounds {
  minQ: number;
  maxQ: number;
  minR: number;
  maxR: number;
  width: number;
  height: number;
}

// ============================================================================
// Hub Hex Bounds
// ============================================================================

/**
 * Hub hex bounds - defines the walkable area.
 * World coords roughly -16 to 16 in X, -14 to 14 in Z
 * With HEX_SIZE=1.0, this maps to approximately:
 * q: -10 to 10
 * r: -9 to 9
 */
export const HUB_HEX_BOUNDS: HexBounds = {
  minQ: -10,
  maxQ: 10,
  minR: -9,
  maxR: 9,
  width: 21,
  height: 19,
};

/**
 * Blocked hexes (walls, obstacles) - not walkable
 */
export const HUB_BLOCKED_HEXES: HexCoord[] = [
  // Building footprints (clinic, vendor, ops areas)
  // West building (clinic area)
  { q: -7, r: -2 }, { q: -7, r: -1 }, { q: -7, r: 0 }, { q: -7, r: 1 }, { q: -7, r: 2 },
  { q: -8, r: -2 }, { q: -8, r: -1 }, { q: -8, r: 0 }, { q: -8, r: 1 }, { q: -8, r: 2 },
  // East building (vendor area)
  { q: 7, r: -2 }, { q: 7, r: -1 }, { q: 7, r: 0 }, { q: 7, r: 1 }, { q: 7, r: 2 },
  { q: 8, r: -2 }, { q: 8, r: -1 }, { q: 8, r: 0 }, { q: 8, r: 1 }, { q: 8, r: 2 },
  // North building (ops area)
  { q: -2, r: 6 }, { q: -1, r: 6 }, { q: 0, r: 6 }, { q: 1, r: 6 }, { q: 2, r: 6 },
  { q: -2, r: 7 }, { q: -1, r: 7 }, { q: 0, r: 7 }, { q: 1, r: 7 }, { q: 2, r: 7 },
];

// ============================================================================
// POI Conversion
// ============================================================================

/**
 * Convert world POI to hex POI.
 * Uses worldToHex to map position, calculates approach hexes.
 */
export function worldPoiToHexPoi(poi: InteractableDefinition): HexPOI {
  const worldPos = { x: poi.position[0], y: poi.position[1], z: poi.position[2] };
  const hex = worldToHex(worldPos);

  // Approach hexes are neighbors within approach radius
  // approachRadius in world units -> convert to hex distance
  // With HEX_SIZE=1.0, approachRadius of 1.5 means neighbors at distance 1-2
  const approachDistance = Math.ceil(poi.approachRadius / 1.0);
  const approachHexes = hexNeighbors(hex).filter(n =>
    hexDistance(hex, n) <= approachDistance && isWalkable(n)
  );

  return {
    ...poi,
    hex,
    approachHexes,
  };
}

/**
 * Check if hex is walkable (within bounds and not blocked)
 */
export function isWalkable(coord: HexCoord): boolean {
  // Check bounds
  if (
    coord.q < HUB_HEX_BOUNDS.minQ ||
    coord.q > HUB_HEX_BOUNDS.maxQ ||
    coord.r < HUB_HEX_BOUNDS.minR ||
    coord.r > HUB_HEX_BOUNDS.maxR
  ) {
    return false;
  }

  // Check blocked hexes
  return !HUB_BLOCKED_HEXES.some(blocked => hexEquals(blocked, coord));
}

// ============================================================================
// Hub POI Mappings
// ============================================================================

/** All hub terminals mapped to hex coordinates */
export const HUB_HEX_TERMINALS: HexPOI[] = HUB_POIS
  .filter(poi => poi.scene === "hub")
  .map(worldPoiToHexPoi);

/** All hub NPCs mapped to hex coordinates */
export const HUB_HEX_NPCS: HexPOI[] = HUB_NPCS
  .filter(npc => npc.scene === "hub")
  .map(worldPoiToHexPoi);

/** All hub gates mapped to hex coordinates */
export const HUB_HEX_GATES: HexPOI[] = HUB_GATES
  .filter(gate => gate.scene === "hub")
  .map(worldPoiToHexPoi);

/** All hub portals (building entrances) mapped to hex coordinates */
export const HUB_HEX_PORTALS: HexPOI[] = HUB_PORTALS
  .filter(portal => portal.scene === "hub")
  .map(worldPoiToHexPoi);

/** All hub scene portals (perimeter travel) mapped to hex coordinates */
export const HUB_HEX_SCENE_PORTALS: HexPOI[] = HUB_SCENE_PORTALS
  .filter(portal => portal.scene === "hub")
  .map(worldPoiToHexPoi);

/** Combined list of all hub hex POIs */
export const ALL_HUB_HEX_POIS: HexPOI[] = [
  ...HUB_HEX_TERMINALS,
  ...HUB_HEX_NPCS,
  ...HUB_HEX_GATES,
  ...HUB_HEX_PORTALS,
  ...HUB_HEX_SCENE_PORTALS,
];

// ============================================================================
// Lookup Functions
// ============================================================================

/** POI lookup by hex coordinate */
const hexToPoiMap = new Map<string, HexPOI>();
ALL_HUB_HEX_POIS.forEach(poi => {
  hexToPoiMap.set(hexKey(poi.hex), poi);
});

/** POI lookup by ID */
const idToPoiMap = new Map<string, HexPOI>();
ALL_HUB_HEX_POIS.forEach(poi => {
  idToPoiMap.set(poi.id, poi);
});

/**
 * Get POI at a specific hex coordinate
 */
export function getPoiAtHex(coord: HexCoord): HexPOI | undefined {
  return hexToPoiMap.get(hexKey(coord));
}

/**
 * Get POI by ID
 */
export function getPoiById(id: string): HexPOI | undefined {
  return idToPoiMap.get(id);
}

/**
 * Get hex coordinate for a POI by ID
 */
export function poiToHex(poiId: string): HexCoord | undefined {
  const poi = idToPoiMap.get(poiId);
  return poi?.hex;
}

/**
 * Get POI at or approaching a hex (checks both direct and approach hexes)
 */
export function getInteractablePoi(coord: HexCoord): HexPOI | undefined {
  // Direct hit
  const directPoi = getPoiAtHex(coord);
  if (directPoi) return directPoi;

  // Check if this coord is an approach hex for any POI
  for (const poi of ALL_HUB_HEX_POIS) {
    if (poi.approachHexes.some(approach => hexEquals(approach, coord))) {
      return poi;
    }
  }

  return undefined;
}

/**
 * Check if a hex has a POI or is an approach hex
 */
export function isPoiHex(coord: HexCoord): boolean {
  return getInteractablePoi(coord) !== undefined;
}

/**
 * Get all POIs in a scene
 */
export function getPoisInScene(scene: SceneId): HexPOI[] {
  return ALL_HUB_HEX_POIS.filter(poi => poi.scene === scene);
}

// ============================================================================
// Validation
// ============================================================================

/**
 * Validate POI placements - check for overlaps and out-of-bounds
 */
export function validatePoiPlacements(): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const usedHexes = new Map<string, string>();

  for (const poi of ALL_HUB_HEX_POIS) {
    const key = hexKey(poi.hex);

    // Check for overlaps
    if (usedHexes.has(key)) {
      errors.push(
        `POI overlap at hex (${poi.hex.q}, ${poi.hex.r}): ${poi.id} conflicts with ${usedHexes.get(key)}`
      );
    } else {
      usedHexes.set(key, poi.id);
    }

    // Check bounds
    if (
      poi.hex.q < HUB_HEX_BOUNDS.minQ ||
      poi.hex.q > HUB_HEX_BOUNDS.maxQ ||
      poi.hex.r < HUB_HEX_BOUNDS.minR ||
      poi.hex.r > HUB_HEX_BOUNDS.maxR
    ) {
      errors.push(
        `POI out of bounds: ${poi.id} at (${poi.hex.q}, ${poi.hex.r})`
      );
    }

    // Check if on blocked hex
    if (HUB_BLOCKED_HEXES.some(blocked => hexEquals(blocked, poi.hex))) {
      errors.push(
        `POI on blocked hex: ${poi.id} at (${poi.hex.q}, ${poi.hex.r})`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
