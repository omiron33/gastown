// src/app/cyberspace/nodes/pathfinding.ts
// A* pathfinding and graph utilities for cyberspace navigation

import type { CyberNode, NodeConnection, CyberPosition } from "../types";
import { getDistance } from "./nodeTypes";

// ============================================================================
// Graph Types
// ============================================================================

export type PathResult = {
  found: boolean;
  path: string[];         // Node IDs in order
  distance: number;       // Total path distance
  hops: number;           // Number of node transitions
};

export type AdjacencyMap = Map<string, Set<string>>;

// ============================================================================
// Graph Construction
// ============================================================================

/** Build an adjacency map from connections */
export function buildAdjacencyMap(
  connections: NodeConnection[],
  ignoreLockedPaths: boolean = false
): AdjacencyMap {
  const adjacency: AdjacencyMap = new Map();

  for (const conn of connections) {
    if (ignoreLockedPaths && conn.isLocked) continue;

    // Add bidirectional edges
    if (!adjacency.has(conn.fromNodeId)) {
      adjacency.set(conn.fromNodeId, new Set());
    }
    if (!adjacency.has(conn.toNodeId)) {
      adjacency.set(conn.toNodeId, new Set());
    }

    adjacency.get(conn.fromNodeId)!.add(conn.toNodeId);
    adjacency.get(conn.toNodeId)!.add(conn.fromNodeId);
  }

  return adjacency;
}

/** Get neighbors of a node from adjacency map */
export function getNeighbors(nodeId: string, adjacency: AdjacencyMap): string[] {
  return Array.from(adjacency.get(nodeId) ?? new Set());
}

/** Check if two nodes are directly connected */
export function areConnected(
  nodeId1: string,
  nodeId2: string,
  adjacency: AdjacencyMap
): boolean {
  return adjacency.get(nodeId1)?.has(nodeId2) ?? false;
}

// ============================================================================
// A* Pathfinding
// ============================================================================

/** Priority queue entry for A* */
type PQEntry = {
  nodeId: string;
  fScore: number;
};

/** Simple priority queue implementation */
class PriorityQueue {
  private items: PQEntry[] = [];

  enqueue(nodeId: string, fScore: number): void {
    this.items.push({ nodeId, fScore });
    this.items.sort((a, b) => a.fScore - b.fScore);
  }

  dequeue(): string | undefined {
    return this.items.shift()?.nodeId;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  contains(nodeId: string): boolean {
    return this.items.some((item) => item.nodeId === nodeId);
  }

  update(nodeId: string, fScore: number): void {
    const index = this.items.findIndex((item) => item.nodeId === nodeId);
    if (index !== -1) {
      this.items[index].fScore = fScore;
      this.items.sort((a, b) => a.fScore - b.fScore);
    }
  }
}

/**
 * A* pathfinding between two nodes.
 *
 * @param startId - Starting node ID
 * @param goalId - Target node ID
 * @param nodes - Map of all nodes
 * @param adjacency - Adjacency map (from buildAdjacencyMap)
 * @param heuristic - Optional custom heuristic function
 */
export function findPath(
  startId: string,
  goalId: string,
  nodes: Map<string, CyberNode>,
  adjacency: AdjacencyMap,
  heuristic?: (a: CyberPosition, b: CyberPosition) => number
): PathResult {
  const startNode = nodes.get(startId);
  const goalNode = nodes.get(goalId);

  if (!startNode || !goalNode) {
    return { found: false, path: [], distance: Infinity, hops: 0 };
  }

  // Use Euclidean distance as default heuristic
  const h = heuristic ?? getDistance;

  // A* state
  const openSet = new PriorityQueue();
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>();
  const fScore = new Map<string, number>();

  // Initialize
  gScore.set(startId, 0);
  fScore.set(startId, h(startNode.position, goalNode.position));
  openSet.enqueue(startId, fScore.get(startId)!);

  while (!openSet.isEmpty()) {
    const currentId = openSet.dequeue()!;

    // Goal reached
    if (currentId === goalId) {
      return reconstructPath(cameFrom, currentId, gScore.get(currentId)!);
    }

    const currentNode = nodes.get(currentId)!;
    const neighbors = getNeighbors(currentId, adjacency);

    for (const neighborId of neighbors) {
      const neighborNode = nodes.get(neighborId);
      if (!neighborNode) continue;

      // Calculate tentative g score
      const edgeWeight = getDistance(currentNode.position, neighborNode.position);
      const tentativeG = (gScore.get(currentId) ?? Infinity) + edgeWeight;

      if (tentativeG < (gScore.get(neighborId) ?? Infinity)) {
        // Better path found
        cameFrom.set(neighborId, currentId);
        gScore.set(neighborId, tentativeG);
        fScore.set(neighborId, tentativeG + h(neighborNode.position, goalNode.position));

        if (!openSet.contains(neighborId)) {
          openSet.enqueue(neighborId, fScore.get(neighborId)!);
        } else {
          openSet.update(neighborId, fScore.get(neighborId)!);
        }
      }
    }
  }

  // No path found
  return { found: false, path: [], distance: Infinity, hops: 0 };
}

/** Reconstruct path from A* cameFrom map */
function reconstructPath(
  cameFrom: Map<string, string>,
  currentId: string,
  totalDistance: number
): PathResult {
  const path: string[] = [currentId];
  let current = currentId;

  while (cameFrom.has(current)) {
    current = cameFrom.get(current)!;
    path.unshift(current);
  }

  return {
    found: true,
    path,
    distance: totalDistance,
    hops: path.length - 1,
  };
}

// ============================================================================
// BFS Utilities
// ============================================================================

/**
 * Breadth-first search for shortest hop count.
 * Faster than A* when edge weights are uniform.
 */
export function bfsPath(
  startId: string,
  goalId: string,
  adjacency: AdjacencyMap
): PathResult {
  if (startId === goalId) {
    return { found: true, path: [startId], distance: 0, hops: 0 };
  }

  const visited = new Set<string>([startId]);
  const queue: { nodeId: string; path: string[] }[] = [{ nodeId: startId, path: [startId] }];

  while (queue.length > 0) {
    const { nodeId, path } = queue.shift()!;
    const neighbors = getNeighbors(nodeId, adjacency);

    for (const neighborId of neighbors) {
      if (visited.has(neighborId)) continue;

      const newPath = [...path, neighborId];

      if (neighborId === goalId) {
        return {
          found: true,
          path: newPath,
          distance: newPath.length - 1, // Hop count as distance
          hops: newPath.length - 1,
        };
      }

      visited.add(neighborId);
      queue.push({ nodeId: neighborId, path: newPath });
    }
  }

  return { found: false, path: [], distance: Infinity, hops: 0 };
}

/**
 * Find all nodes within N hops of a starting node.
 */
export function findNodesWithinHops(
  startId: string,
  maxHops: number,
  adjacency: AdjacencyMap
): Map<string, number> {
  const distances = new Map<string, number>([[startId, 0]]);
  const queue: { nodeId: string; hops: number }[] = [{ nodeId: startId, hops: 0 }];

  while (queue.length > 0) {
    const { nodeId, hops } = queue.shift()!;

    if (hops >= maxHops) continue;

    const neighbors = getNeighbors(nodeId, adjacency);

    for (const neighborId of neighbors) {
      if (!distances.has(neighborId)) {
        distances.set(neighborId, hops + 1);
        queue.push({ nodeId: neighborId, hops: hops + 1 });
      }
    }
  }

  return distances;
}

/**
 * Find the shortest distance (in hops) between all pairs of nodes.
 * Uses Floyd-Warshall algorithm.
 */
export function allPairsShortestPaths(
  nodeIds: string[],
  adjacency: AdjacencyMap
): Map<string, Map<string, number>> {
  const dist = new Map<string, Map<string, number>>();

  // Initialize distances
  for (const i of nodeIds) {
    dist.set(i, new Map());
    for (const j of nodeIds) {
      if (i === j) {
        dist.get(i)!.set(j, 0);
      } else if (areConnected(i, j, adjacency)) {
        dist.get(i)!.set(j, 1);
      } else {
        dist.get(i)!.set(j, Infinity);
      }
    }
  }

  // Floyd-Warshall
  for (const k of nodeIds) {
    for (const i of nodeIds) {
      for (const j of nodeIds) {
        const throughK = (dist.get(i)!.get(k) ?? Infinity) + (dist.get(k)!.get(j) ?? Infinity);
        if (throughK < (dist.get(i)!.get(j) ?? Infinity)) {
          dist.get(i)!.set(j, throughK);
        }
      }
    }
  }

  return dist;
}

// ============================================================================
// Path Analysis
// ============================================================================

/**
 * Find all reachable nodes from a starting point.
 */
export function findReachable(
  startId: string,
  adjacency: AdjacencyMap
): Set<string> {
  const visited = new Set<string>();
  const queue: string[] = [startId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;

    visited.add(current);
    const neighbors = getNeighbors(current, adjacency);

    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        queue.push(neighbor);
      }
    }
  }

  return visited;
}

/**
 * Check if the network is fully connected.
 */
export function isFullyConnected(
  nodeIds: string[],
  adjacency: AdjacencyMap
): boolean {
  if (nodeIds.length === 0) return true;

  const reachable = findReachable(nodeIds[0], adjacency);
  return reachable.size === nodeIds.length;
}

/**
 * Find nodes that, if removed, would disconnect the graph.
 * These are "articulation points" or "cut vertices".
 */
export function findArticulationPoints(
  nodeIds: string[],
  adjacency: AdjacencyMap
): string[] {
  const articulation: string[] = [];

  for (const nodeId of nodeIds) {
    // Create adjacency without this node
    const reducedAdj: AdjacencyMap = new Map();

    for (const [id, neighbors] of adjacency) {
      if (id === nodeId) continue;

      const filtered = new Set<string>();
      for (const neighbor of neighbors) {
        if (neighbor !== nodeId) {
          filtered.add(neighbor);
        }
      }
      reducedAdj.set(id, filtered);
    }

    // Check if remaining nodes are still connected
    const remaining = nodeIds.filter((id) => id !== nodeId);
    if (remaining.length > 0 && !isFullyConnected(remaining, reducedAdj)) {
      articulation.push(nodeId);
    }
  }

  return articulation;
}

/**
 * Calculate the "centrality" of each node (how many shortest paths pass through it).
 * Useful for placing important nodes or ICE.
 */
export function calculateBetweennessCentrality(
  nodeIds: string[],
  adjacency: AdjacencyMap
): Map<string, number> {
  const centrality = new Map<string, number>();

  // Initialize centrality
  for (const id of nodeIds) {
    centrality.set(id, 0);
  }

  // For each pair of nodes
  for (let i = 0; i < nodeIds.length; i++) {
    for (let j = i + 1; j < nodeIds.length; j++) {
      const path = bfsPath(nodeIds[i], nodeIds[j], adjacency);

      if (path.found && path.path.length > 2) {
        // Increment centrality for intermediate nodes
        for (let k = 1; k < path.path.length - 1; k++) {
          const nodeId = path.path[k];
          centrality.set(nodeId, (centrality.get(nodeId) ?? 0) + 1);
        }
      }
    }
  }

  return centrality;
}
