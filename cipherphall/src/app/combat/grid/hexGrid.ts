// src/app/combat/grid/hexGrid.ts
// Hex grid coordinate system and utilities

import type { HexCoord, CubeCoord, HexPosition, HexTile, HexType, CoverType } from "../types";

// ============================================================================
// Constants
// ============================================================================

export const HEX_SIZE = 1.0; // World units per hex
export const HEX_WIDTH = Math.sqrt(3) * HEX_SIZE;
export const HEX_HEIGHT = 2 * HEX_SIZE;

/** Direction vectors for hex neighbors (pointy-top orientation) */
export const HEX_DIRECTIONS: HexCoord[] = [
  { q: 1, r: 0 },   // East
  { q: 1, r: -1 },  // Northeast
  { q: 0, r: -1 },  // Northwest
  { q: -1, r: 0 },  // West
  { q: -1, r: 1 },  // Southwest
  { q: 0, r: 1 },   // Southeast
];

// ============================================================================
// Coordinate Conversions
// ============================================================================

/** Convert axial to cube coordinates */
export function axialToCube(hex: HexCoord): CubeCoord {
  return {
    x: hex.q,
    z: hex.r,
    y: -hex.q - hex.r,
  };
}

/** Convert cube to axial coordinates */
export function cubeToAxial(cube: CubeCoord): HexCoord {
  return {
    q: cube.x,
    r: cube.z,
  };
}

/** Convert axial hex to world position */
export function hexToWorld(hex: HexCoord, elevation = 0): HexPosition {
  const x = HEX_SIZE * (Math.sqrt(3) * hex.q + (Math.sqrt(3) / 2) * hex.r);
  const z = HEX_SIZE * (3 / 2) * hex.r;
  return { x, y: elevation, z };
}

/** Convert world position to nearest hex */
export function worldToHex(pos: HexPosition): HexCoord {
  const q = ((Math.sqrt(3) / 3) * pos.x - (1 / 3) * pos.z) / HEX_SIZE;
  const r = ((2 / 3) * pos.z) / HEX_SIZE;
  return hexRound({ q, r });
}

/** Round fractional hex to nearest integer hex */
export function hexRound(hex: { q: number; r: number }): HexCoord {
  const cube = axialToCube(hex as HexCoord);
  const rx = Math.round(cube.x);
  const ry = Math.round(cube.y);
  const rz = Math.round(cube.z);

  const xDiff = Math.abs(rx - cube.x);
  const yDiff = Math.abs(ry - cube.y);
  const zDiff = Math.abs(rz - cube.z);

  if (xDiff > yDiff && xDiff > zDiff) {
    return { q: -ry - rz, r: rz };
  } else if (yDiff > zDiff) {
    return { q: rx, r: rz };
  } else {
    return { q: rx, r: -rx - ry };
  }
}

// ============================================================================
// Distance & Neighbors
// ============================================================================

/** Calculate distance between two hexes */
export function hexDistance(a: HexCoord, b: HexCoord): number {
  const ac = axialToCube(a);
  const bc = axialToCube(b);
  return Math.max(
    Math.abs(ac.x - bc.x),
    Math.abs(ac.y - bc.y),
    Math.abs(ac.z - bc.z)
  );
}

/** Get all neighboring hexes */
export function hexNeighbors(hex: HexCoord): HexCoord[] {
  return HEX_DIRECTIONS.map((dir) => ({
    q: hex.q + dir.q,
    r: hex.r + dir.r,
  }));
}

/** Get hex in a specific direction */
export function hexInDirection(hex: HexCoord, direction: number): HexCoord {
  const dir = HEX_DIRECTIONS[direction % 6];
  return {
    q: hex.q + dir.q,
    r: hex.r + dir.r,
  };
}

/** Get all hexes within a radius */
export function hexesInRange(center: HexCoord, range: number): HexCoord[] {
  const results: HexCoord[] = [];
  for (let q = -range; q <= range; q++) {
    for (let r = Math.max(-range, -q - range); r <= Math.min(range, -q + range); r++) {
      results.push({ q: center.q + q, r: center.r + r });
    }
  }
  return results;
}

/** Get ring of hexes at exactly distance N from center */
export function hexRing(center: HexCoord, radius: number): HexCoord[] {
  if (radius === 0) return [center];

  const results: HexCoord[] = [];
  let hex: HexCoord = {
    q: center.q + HEX_DIRECTIONS[4].q * radius,
    r: center.r + HEX_DIRECTIONS[4].r * radius,
  };

  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < radius; j++) {
      results.push(hex);
      hex = hexInDirection(hex, i);
    }
  }

  return results;
}

// ============================================================================
// Line Drawing
// ============================================================================

/** Linear interpolation between two hexes */
function hexLerp(a: HexCoord, b: HexCoord, t: number): { q: number; r: number } {
  return {
    q: a.q + (b.q - a.q) * t,
    r: a.r + (b.r - a.r) * t,
  };
}

/** Get all hexes on a line between two hexes */
export function hexLine(a: HexCoord, b: HexCoord): HexCoord[] {
  const distance = hexDistance(a, b);
  if (distance === 0) return [a];

  const results: HexCoord[] = [];
  const step = 1.0 / Math.max(distance, 1);

  for (let i = 0; i <= distance; i++) {
    results.push(hexRound(hexLerp(a, b, step * i)));
  }

  return results;
}

// ============================================================================
// Grid Creation & Management
// ============================================================================

/** Create hex key for Map storage */
export function hexKey(hex: HexCoord): string {
  return `${hex.q},${hex.r}`;
}

/** Parse hex key back to coord */
export function parseHexKey(key: string): HexCoord {
  const [q, r] = key.split(",").map(Number);
  return { q, r };
}

/** Create a rectangular hex grid centered around (0,0) */
export function createHexGrid(
  width: number,
  height: number,
  defaultType: HexType = "clear"
): Map<string, HexTile> {
  const grid = new Map<string, HexTile>();

  // Center the grid around 0,0
  const halfHeight = Math.floor(height / 2);
  const halfWidth = Math.floor(width / 2);

  for (let r = -halfHeight; r <= halfHeight; r++) {
    // For odd-r offset coordinates, shift q based on row
    const rOffset = Math.floor(Math.abs(r) / 2) * (r < 0 ? 1 : -1);
    const qStart = -halfWidth + (r < 0 ? Math.floor(Math.abs(r) / 2) : -Math.floor(r / 2));
    const qEnd = halfWidth + (r < 0 ? Math.floor(Math.abs(r) / 2) : -Math.floor(r / 2));

    for (let q = qStart; q <= qEnd; q++) {
      const coord: HexCoord = { q, r };
      grid.set(hexKey(coord), {
        coord,
        type: defaultType,
        coverType: "none",
        elevation: 0,
        isDestructible: false,
        occupiedBy: null,
      });
    }
  }

  return grid;
}

/** Get tile from grid, with bounds checking */
export function getTile(
  grid: Map<string, HexTile>,
  coord: HexCoord
): HexTile | undefined {
  return grid.get(hexKey(coord));
}

/** Check if coord is within grid bounds */
export function isInBounds(
  coord: HexCoord,
  bounds: { minQ: number; maxQ: number; minR: number; maxR: number }
): boolean {
  return (
    coord.q >= bounds.minQ &&
    coord.q <= bounds.maxQ &&
    coord.r >= bounds.minR &&
    coord.r <= bounds.maxR
  );
}

// ============================================================================
// Movement Helpers
// ============================================================================

/** Get movement cost for entering a tile */
export function getMovementCost(tile: HexTile): number {
  switch (tile.type) {
    case "difficult":
      return 2;
    case "blocked":
      return Infinity;
    default:
      return 1;
  }
}

/** Check if tile is passable */
export function isPassable(tile: HexTile | undefined): boolean {
  if (!tile) return false;
  return tile.type !== "blocked" && tile.occupiedBy === null;
}

/** Get all passable neighbors of a hex */
export function getPassableNeighbors(
  hex: HexCoord,
  grid: Map<string, HexTile>
): HexCoord[] {
  return hexNeighbors(hex).filter((neighbor) => {
    const tile = getTile(grid, neighbor);
    return isPassable(tile);
  });
}
