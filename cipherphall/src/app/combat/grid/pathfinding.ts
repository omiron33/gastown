// src/app/combat/grid/pathfinding.ts
// A* pathfinding on hex grid

import type { HexCoord, HexTile } from "../types";
import { hexKey, hexDistance, hexNeighbors, getTile, getMovementCost, isPassable } from "./hexGrid";

// ============================================================================
// Types
// ============================================================================

export type PathResult = {
  path: HexCoord[];
  cost: number;
  found: boolean;
};

type PathNode = {
  coord: HexCoord;
  g: number;  // Cost from start
  h: number;  // Heuristic to goal
  f: number;  // Total cost (g + h)
  parent: PathNode | null;
};

// ============================================================================
// A* Pathfinding
// ============================================================================

/** Find path between two hexes using A* */
export function findPath(
  start: HexCoord,
  goal: HexCoord,
  grid: Map<string, HexTile>,
  maxCost = Infinity
): PathResult {
  const startTile = getTile(grid, start);
  const goalTile = getTile(grid, goal);

  // Early exit conditions
  if (!startTile || !goalTile) {
    return { path: [], cost: 0, found: false };
  }

  if (hexKey(start) === hexKey(goal)) {
    return { path: [start], cost: 0, found: true };
  }

  if (goalTile.type === "blocked") {
    return { path: [], cost: 0, found: false };
  }

  const openSet = new Map<string, PathNode>();
  const closedSet = new Set<string>();

  // Initialize start node
  const startNode: PathNode = {
    coord: start,
    g: 0,
    h: hexDistance(start, goal),
    f: hexDistance(start, goal),
    parent: null,
  };
  openSet.set(hexKey(start), startNode);

  while (openSet.size > 0) {
    // Get node with lowest f score
    let current: PathNode | null = null;
    let lowestF = Infinity;
    for (const node of openSet.values()) {
      if (node.f < lowestF) {
        lowestF = node.f;
        current = node;
      }
    }

    if (!current) break;

    const currentKey = hexKey(current.coord);

    // Check if we reached goal
    if (currentKey === hexKey(goal)) {
      return reconstructPath(current);
    }

    // Move current to closed set
    openSet.delete(currentKey);
    closedSet.add(currentKey);

    // Check each neighbor
    for (const neighbor of hexNeighbors(current.coord)) {
      const neighborKey = hexKey(neighbor);

      // Skip if already evaluated
      if (closedSet.has(neighborKey)) continue;

      const neighborTile = getTile(grid, neighbor);

      // Skip impassable tiles (but allow occupied goal)
      if (!neighborTile) continue;
      if (neighborTile.type === "blocked") continue;
      if (neighborTile.occupiedBy && hexKey(neighbor) !== hexKey(goal)) continue;

      const moveCost = getMovementCost(neighborTile);
      const tentativeG = current.g + moveCost;

      // Skip if exceeds max cost
      if (tentativeG > maxCost) continue;

      const existingNode = openSet.get(neighborKey);

      if (!existingNode || tentativeG < existingNode.g) {
        const h = hexDistance(neighbor, goal);
        const neighborNode: PathNode = {
          coord: neighbor,
          g: tentativeG,
          h,
          f: tentativeG + h,
          parent: current,
        };
        openSet.set(neighborKey, neighborNode);
      }
    }
  }

  // No path found
  return { path: [], cost: 0, found: false };
}

/** Reconstruct path from goal node back to start */
function reconstructPath(goalNode: PathNode): PathResult {
  const path: HexCoord[] = [];
  let current: PathNode | null = goalNode;

  while (current) {
    path.unshift(current.coord);
    current = current.parent;
  }

  return {
    path,
    cost: goalNode.g,
    found: true,
  };
}

// ============================================================================
// Movement Range
// ============================================================================

/** Get all hexes reachable within a movement budget */
export function getReachableHexes(
  start: HexCoord,
  movementPoints: number,
  grid: Map<string, HexTile>
): Map<string, number> {
  const reachable = new Map<string, number>();
  const frontier: Array<{ coord: HexCoord; cost: number }> = [{ coord: start, cost: 0 }];
  reachable.set(hexKey(start), 0);

  while (frontier.length > 0) {
    const { coord, cost } = frontier.shift()!;

    for (const neighbor of hexNeighbors(coord)) {
      const neighborKey = hexKey(neighbor);
      const neighborTile = getTile(grid, neighbor);

      if (!neighborTile) continue;
      if (neighborTile.type === "blocked") continue;
      if (neighborTile.occupiedBy) continue;

      const moveCost = cost + getMovementCost(neighborTile);

      if (moveCost <= movementPoints) {
        const existingCost = reachable.get(neighborKey);
        if (existingCost === undefined || moveCost < existingCost) {
          reachable.set(neighborKey, moveCost);
          frontier.push({ coord: neighbor, cost: moveCost });
        }
      }
    }
  }

  return reachable;
}

/** Get hexes reachable in exactly N steps (for movement preview) */
export function getReachableAtCost(
  start: HexCoord,
  exactCost: number,
  grid: Map<string, HexTile>
): HexCoord[] {
  const reachable = getReachableHexes(start, exactCost, grid);
  const result: HexCoord[] = [];

  for (const [key, cost] of reachable.entries()) {
    if (cost === exactCost) {
      const [q, r] = key.split(",").map(Number);
      result.push({ q, r });
    }
  }

  return result;
}

// ============================================================================
// Attack Range
// ============================================================================

/** Get all hexes in attack range (can see through blocked but not attack through) */
export function getAttackRange(
  position: HexCoord,
  range: number,
  grid: Map<string, HexTile>
): HexCoord[] {
  const result: HexCoord[] = [];

  for (let q = -range; q <= range; q++) {
    for (let r = Math.max(-range, -q - range); r <= Math.min(range, -q + range); r++) {
      if (q === 0 && r === 0) continue;

      const target: HexCoord = { q: position.q + q, r: position.r + r };
      const tile = getTile(grid, target);

      if (tile) {
        result.push(target);
      }
    }
  }

  return result;
}
