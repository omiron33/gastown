// src/app/world/hex/hexMovement.ts
// Pure movement logic for hex-based tile movement (no React dependencies)

import type { HexCoord, HexPosition } from "../../combat/types";
import { hexToWorld, hexNeighbors, hexDistance, hexKey } from "./hexMath";
import { isWalkable, HUB_HEX_BOUNDS, type HexBounds } from "./hexPoi";

// ============================================================================
// Types
// ============================================================================

/** WASD direction */
export type WASDDirection = "forward" | "back" | "left" | "right";

/** Obstacle lookup function */
export type ObstacleCheck = (coord: HexCoord) => boolean;

/** Movement result */
export interface MoveResult {
  valid: boolean;
  path?: HexCoord[];
  blockedAt?: HexCoord;
  reason?: "out-of-bounds" | "occupied" | "no-path" | "blocked";
}

/** Valid move with cost */
export interface ValidMove {
  coord: HexCoord;
  cost: number;
  direction: number;
}

// ============================================================================
// Pathfinding (A*)
// ============================================================================

/**
 * Find path between two hexes using A* algorithm.
 * Returns array of hexes from start to goal, or null if no path exists.
 */
export function findPath(
  from: HexCoord,
  to: HexCoord,
  isBlocked: ObstacleCheck = () => false,
  bounds: HexBounds = HUB_HEX_BOUNDS,
  maxPathLength = 50,
  maxIterations = 1000
): HexCoord[] | null {
  // A* node
  type Node = {
    coord: HexCoord;
    g: number; // Cost from start
    h: number; // Heuristic (distance to goal)
    f: number; // Total (g + h)
    parent: Node | null;
  };

  const heuristic = (a: HexCoord, b: HexCoord) => hexDistance(a, b);

  const openSet = new Map<string, Node>();
  const closedSet = new Set<string>();
  let iterations = 0;

  const startNode: Node = {
    coord: from,
    g: 0,
    h: heuristic(from, to),
    f: heuristic(from, to),
    parent: null,
  };
  openSet.set(hexKey(from), startNode);

  while (openSet.size > 0 && iterations < maxIterations) {
    iterations++;
    // Get node with lowest f
    let current: Node | null = null;
    let lowestF = Infinity;
    for (const node of openSet.values()) {
      if (node.f < lowestF) {
        lowestF = node.f;
        current = node;
      }
    }

    if (!current) break;

    const currentKey = hexKey(current.coord);

    // Reached goal
    if (currentKey === hexKey(to)) {
      const path: HexCoord[] = [];
      let node: Node | null = current;
      while (node) {
        path.unshift(node.coord);
        node = node.parent;
      }
      return path;
    }

    // Max path length check
    if (current.g >= maxPathLength) {
      continue;
    }

    openSet.delete(currentKey);
    closedSet.add(currentKey);

    // Check neighbors
    for (const neighbor of hexNeighbors(current.coord)) {
      const neighborKey = hexKey(neighbor);

      // Skip if already processed
      if (closedSet.has(neighborKey)) continue;

      // Skip if out of bounds
      if (!isInBounds(neighbor, bounds)) continue;

      // Skip if blocked (obstacle or not walkable)
      if (isBlocked(neighbor)) continue;
      if (!isWalkable(neighbor)) continue;

      const g = current.g + 1; // Uniform cost
      const existing = openSet.get(neighborKey);

      if (!existing || g < existing.g) {
        const h = heuristic(neighbor, to);
        const node: Node = {
          coord: neighbor,
          g,
          h,
          f: g + h,
          parent: current,
        };
        openSet.set(neighborKey, node);
      }
    }
  }

  return null; // No path found
}

/**
 * Check if hex is within bounds
 */
export function isInBounds(coord: HexCoord, bounds: HexBounds = HUB_HEX_BOUNDS): boolean {
  return (
    coord.q >= bounds.minQ &&
    coord.q <= bounds.maxQ &&
    coord.r >= bounds.minR &&
    coord.r <= bounds.maxR
  );
}

// ============================================================================
// Valid Moves
// ============================================================================

/**
 * Get all valid moves from a position.
 * Returns adjacent hexes that are walkable and not blocked.
 */
export function getValidMoves(
  from: HexCoord,
  isOccupied: ObstacleCheck = () => false,
  bounds: HexBounds = HUB_HEX_BOUNDS
): ValidMove[] {
  const neighbors = hexNeighbors(from);
  const validMoves: ValidMove[] = [];

  neighbors.forEach((neighbor, direction) => {
    // Check bounds
    if (!isInBounds(neighbor, bounds)) return;

    // Check walkable
    if (!isWalkable(neighbor)) return;

    // Check occupied
    if (isOccupied(neighbor)) return;

    validMoves.push({
      coord: neighbor,
      cost: 1,
      direction,
    });
  });

  return validMoves;
}

/**
 * Check if a move from one hex to adjacent hex is valid.
 */
export function isValidMove(
  from: HexCoord,
  to: HexCoord,
  isOccupied: ObstacleCheck = () => false,
  bounds: HexBounds = HUB_HEX_BOUNDS
): boolean {
  // Must be adjacent
  if (hexDistance(from, to) !== 1) {
    return false;
  }

  // Check bounds
  if (!isInBounds(to, bounds)) {
    return false;
  }

  // Check walkable
  if (!isWalkable(to)) {
    return false;
  }

  // Check occupied
  if (isOccupied(to)) {
    return false;
  }

  return true;
}

// ============================================================================
// WASD Direction Mapping
// ============================================================================

/** Hex direction indices (pointy-top orientation) */
export const HEX_DIRECTION_NAMES = [
  "east",        // 0: +q
  "northeast",   // 1: +q, -r
  "northwest",   // 2: -r
  "west",        // 3: -q
  "southwest",   // 4: -q, +r
  "southeast",   // 5: +r
] as const;

/**
 * Map WASD direction to hex direction index based on camera yaw.
 * Camera yaw of 0 means looking at -Z (north in game terms).
 */
export function wasdToHexDirection(
  wasd: WASDDirection,
  cameraYaw: number
): number {
  // Normalize yaw to 0-2π
  const yaw = ((cameraYaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

  // Each hex direction spans 60 degrees (π/3)
  // Get camera hex direction offset
  const cameraHexDir = Math.round((yaw / Math.PI) * 3) % 6;

  // Base directions relative to camera facing north (yaw=0):
  let baseDir: number;
  switch (wasd) {
    case "forward":
      baseDir = 2; // Northwest
      break;
    case "back":
      baseDir = 5; // Southeast
      break;
    case "right":
      baseDir = 0; // East
      break;
    case "left":
      baseDir = 3; // West
      break;
  }

  // Rotate by camera direction
  return (baseDir + cameraHexDir) % 6;
}

/**
 * Get target hex from WASD direction relative to camera.
 */
export function getWasdTarget(
  from: HexCoord,
  wasd: WASDDirection,
  cameraYaw: number
): HexCoord {
  const direction = wasdToHexDirection(wasd, cameraYaw);
  const neighbors = hexNeighbors(from);
  return neighbors[direction];
}

/**
 * Calculate facing angle from hex direction (radians).
 * 0 = facing +Z (south), π/2 = facing +X (east)
 */
export function hexDirectionToFacing(direction: number): number {
  // Hex directions are 60 degrees apart, starting from East (direction 0)
  // Direction 0 (East) = facing +X = π/2
  return ((direction * Math.PI) / 3) - Math.PI / 2;
}

// ============================================================================
// Blocked Hex Helpers
// ============================================================================

/**
 * Create obstacle check function from a set of occupied hex keys.
 */
export function createOccupiedCheck(occupiedHexes: Set<string>): ObstacleCheck {
  return (coord: HexCoord) => occupiedHexes.has(hexKey(coord));
}

/**
 * Create obstacle check function from an array of entity positions.
 */
export function createEntityOccupiedCheck(
  entities: Array<{ hex: HexCoord }>
): ObstacleCheck {
  const occupied = new Set(entities.map(e => hexKey(e.hex)));
  return (coord: HexCoord) => occupied.has(hexKey(coord));
}

// ============================================================================
// Hazard Handling
// ============================================================================

/** Hazard type affecting movement */
export type HazardType = "fire" | "acid" | "electric" | "ice" | "void";

/** Hazard on a hex */
export interface HexHazard {
  coord: HexCoord;
  type: HazardType;
  damage: number;
  duration?: number;
}

/**
 * Get movement cost modifier for hazard.
 * Returns additional cost to enter hex with hazard.
 */
export function getHazardCost(hazard: HexHazard): number {
  switch (hazard.type) {
    case "ice":
      return 0; // No extra cost, but slippery
    case "fire":
    case "acid":
    case "electric":
      return 1; // Extra movement point
    case "void":
      return Infinity; // Impassable
    default:
      return 0;
  }
}

/**
 * Check if a path passes through any hazards.
 */
export function checkPathHazards(
  path: HexCoord[],
  hazards: HexHazard[]
): HexHazard[] {
  const hazardMap = new Map<string, HexHazard>();
  hazards.forEach(h => hazardMap.set(hexKey(h.coord), h));

  return path
    .map(coord => hazardMap.get(hexKey(coord)))
    .filter((h): h is HexHazard => h !== undefined);
}

// ============================================================================
// Path Validation
// ============================================================================

/**
 * Validate a movement path.
 * Checks that all hexes are valid and the path is continuous.
 */
export function validatePath(
  path: HexCoord[],
  isOccupied: ObstacleCheck = () => false,
  bounds: HexBounds = HUB_HEX_BOUNDS
): MoveResult {
  if (path.length === 0) {
    return { valid: false, reason: "no-path" };
  }

  // Check each step
  for (let i = 0; i < path.length - 1; i++) {
    const from = path[i];
    const to = path[i + 1];

    // Check if hexes are adjacent
    if (hexDistance(from, to) !== 1) {
      return { valid: false, blockedAt: to, reason: "no-path" };
    }

    // Check if target is valid
    if (!isInBounds(to, bounds)) {
      return { valid: false, blockedAt: to, reason: "out-of-bounds" };
    }

    if (!isWalkable(to)) {
      return { valid: false, blockedAt: to, reason: "blocked" };
    }

    if (isOccupied(to)) {
      return { valid: false, blockedAt: to, reason: "occupied" };
    }
  }

  return { valid: true, path };
}

// ============================================================================
// Movement Queuing
// ============================================================================

/** Queued movement action */
export interface QueuedMove {
  type: "path" | "wasd";
  target?: HexCoord;
  direction?: WASDDirection;
  cameraYaw?: number;
}

/**
 * Process movement queue and return next move.
 */
export function processMovementQueue(
  currentHex: HexCoord,
  queue: QueuedMove[],
  isOccupied: ObstacleCheck = () => false,
  bounds: HexBounds = HUB_HEX_BOUNDS
): { nextHex: HexCoord | null; remainingQueue: QueuedMove[] } {
  if (queue.length === 0) {
    return { nextHex: null, remainingQueue: [] };
  }

  const [current, ...remaining] = queue;

  if (current.type === "wasd" && current.direction && current.cameraYaw !== undefined) {
    const target = getWasdTarget(currentHex, current.direction, current.cameraYaw);
    if (isValidMove(currentHex, target, isOccupied, bounds)) {
      return { nextHex: target, remainingQueue: remaining };
    }
    // Invalid move, skip to next in queue
    return processMovementQueue(currentHex, remaining, isOccupied, bounds);
  }

  if (current.type === "path" && current.target) {
    const path = findPath(currentHex, current.target, isOccupied, bounds);
    if (path && path.length >= 2) {
      // Return next step, keep the rest as path target if needed
      return { nextHex: path[1], remainingQueue: remaining };
    }
    // No valid path, skip
    return processMovementQueue(currentHex, remaining, isOccupied, bounds);
  }

  return { nextHex: null, remainingQueue: remaining };
}
