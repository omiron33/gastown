// src/app/cyberspace/nodes/nodeGenerator.ts
// Seed-based network generation for cyberspace

import type {
  CyberNode,
  CyberPosition,
  NodeConnection,
  NodeType,
  MissionDifficulty,
  CyberMission,
} from "../types";
import { NODE_TYPES } from "../types";
import {
  createNode,
  createEntryNode,
  createCoreNode,
  resetNodeIdCounter,
  NODE_SPAWN_WEIGHTS,
  NODE_COUNT_LIMITS,
  getDistance,
  snapToGrid,
} from "./nodeTypes";

// ============================================================================
// Random Number Generator (Seeded)
// ============================================================================

/**
 * Mulberry32 PRNG - Fast, seedable random number generator.
 * Returns a function that generates numbers in [0, 1).
 */
export function createRNG(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Get a random integer in range [min, max] inclusive */
export function randomInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

/** Shuffle an array using Fisher-Yates */
export function shuffle<T>(array: T[], rng: () => number): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Pick a random element from an array */
export function pickRandom<T>(array: T[], rng: () => number): T {
  return array[Math.floor(rng() * array.length)];
}

/** Pick a random element with weighted probability */
export function pickWeighted<T>(
  items: T[],
  weights: number[],
  rng: () => number
): T {
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let random = rng() * totalWeight;

  for (let i = 0; i < items.length; i++) {
    random -= weights[i];
    if (random <= 0) {
      return items[i];
    }
  }

  return items[items.length - 1];
}

// ============================================================================
// Generation Configuration
// ============================================================================

export type NetworkConfig = {
  // Size
  nodeCount: number;        // Total nodes to generate
  minDistance: number;      // Minimum distance between nodes
  maxDistance: number;      // Maximum distance between nodes
  gridSize: number;         // Snap positions to grid

  // Bounds
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  };

  // Connections
  minConnections: number;   // Min connections per node
  maxConnections: number;   // Max connections per node
  connectionMaxDist: number; // Max distance for connections

  // Special nodes
  guaranteeBackdoor: boolean;
  coreDepth: number;        // Min hops from entry to core
};

/** Default configuration by difficulty */
export const DIFFICULTY_CONFIGS: Record<MissionDifficulty, Partial<NetworkConfig>> = {
  easy: {
    nodeCount: 12,
    minConnections: 2,
    maxConnections: 4,
    coreDepth: 3,
    guaranteeBackdoor: true,
  },
  medium: {
    nodeCount: 18,
    minConnections: 2,
    maxConnections: 4,
    coreDepth: 4,
    guaranteeBackdoor: false,
  },
  hard: {
    nodeCount: 25,
    minConnections: 2,
    maxConnections: 3,
    coreDepth: 5,
    guaranteeBackdoor: false,
  },
  extreme: {
    nodeCount: 32,
    minConnections: 1,
    maxConnections: 3,
    coreDepth: 6,
    guaranteeBackdoor: false,
  },
};

/** Get default config with difficulty overrides */
export function getNetworkConfig(difficulty: MissionDifficulty): NetworkConfig {
  const base: NetworkConfig = {
    nodeCount: 15,
    minDistance: 3,
    maxDistance: 8,
    gridSize: 2,
    bounds: {
      minX: -20,
      maxX: 20,
      minY: 0,
      maxY: 0, // 2D layout on XZ plane
      minZ: -20,
      maxZ: 20,
    },
    minConnections: 2,
    maxConnections: 4,
    connectionMaxDist: 10,
    guaranteeBackdoor: false,
    coreDepth: 4,
  };

  return { ...base, ...DIFFICULTY_CONFIGS[difficulty] };
}

// ============================================================================
// Network Generation
// ============================================================================

export type GeneratedNetwork = {
  nodes: Map<string, CyberNode>;
  connections: NodeConnection[];
  entryNodeId: string;
  coreNodeId: string;
  backdoorNodeId: string | null;
};

/**
 * Generate a complete cyberspace network from a seed.
 * The same seed always produces the same network.
 */
export function generateNetwork(
  seed: number,
  config: NetworkConfig
): GeneratedNetwork {
  const rng = createRNG(seed);
  resetNodeIdCounter();

  const nodes = new Map<string, CyberNode>();
  const connections: NodeConnection[] = [];
  const positions: CyberPosition[] = [];

  // 1. Create entry node at origin
  const entryNode = createEntryNode();
  nodes.set(entryNode.id, entryNode);
  positions.push(entryNode.position);

  // 2. Create core node at distance
  const corePosition = generateFarPosition(
    entryNode.position,
    config.coreDepth * config.minDistance,
    config.bounds,
    rng
  );
  const coreNode = createCoreNode(snapToGrid(corePosition, config.gridSize));
  nodes.set(coreNode.id, coreNode);
  positions.push(coreNode.position);

  // 3. Generate remaining nodes
  const remainingCount = config.nodeCount - 2;
  const nodeTypes = selectNodeTypes(remainingCount, rng);

  for (const nodeType of nodeTypes) {
    const position = generateValidPosition(
      positions,
      config.bounds,
      config.minDistance,
      config.gridSize,
      rng,
      50 // Max attempts
    );

    if (position) {
      const node = createNode(nodeType, position);
      nodes.set(node.id, node);
      positions.push(position);
    }
  }

  // 4. Generate connections (spanning tree first)
  const nodeArray = Array.from(nodes.values());
  const spanningConnections = generateSpanningTree(
    nodeArray,
    config.connectionMaxDist,
    rng
  );
  connections.push(...spanningConnections);

  // 5. Add additional connections for gameplay variety
  const extraConnections = generateExtraConnections(
    nodeArray,
    spanningConnections,
    config,
    rng
  );
  connections.push(...extraConnections);

  // 6. Ensure path from entry to core
  ensureCorePath(
    entryNode,
    coreNode,
    nodes,
    connections,
    config,
    rng
  );

  // 7. Find or create backdoor
  let backdoorNodeId: string | null = null;
  if (config.guaranteeBackdoor) {
    const backdoor = Array.from(nodes.values()).find((n) => n.type === "backdoor");
    backdoorNodeId = backdoor?.id ?? null;

    if (!backdoorNodeId && nodes.size > 0) {
      // Convert a far node to backdoor
      const candidates = nodeArray
        .filter((n) => n.type !== "entry" && n.type !== "core")
        .sort((a, b) =>
          getDistance(entryNode.position, b.position) -
          getDistance(entryNode.position, a.position)
        );

      if (candidates.length > 0) {
        const backdoor = candidates[0];
        backdoor.type = "backdoor";
        backdoorNodeId = backdoor.id;
      }
    }
  }

  // 8. Lock some connections (firewalls)
  lockFirewallConnections(nodes, connections, rng);

  return {
    nodes,
    connections,
    entryNodeId: entryNode.id,
    coreNodeId: coreNode.id,
    backdoorNodeId,
  };
}

// ============================================================================
// Position Generation
// ============================================================================

/** Generate a position far from origin */
function generateFarPosition(
  origin: CyberPosition,
  minDistance: number,
  bounds: NetworkConfig["bounds"],
  rng: () => number
): CyberPosition {
  const angle = rng() * Math.PI * 2;
  const distance = minDistance + rng() * minDistance * 0.5;

  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, origin.x + Math.cos(angle) * distance)),
    y: origin.y,
    z: Math.max(bounds.minZ, Math.min(bounds.maxZ, origin.z + Math.sin(angle) * distance)),
  };
}

/** Generate a position that doesn't overlap existing positions */
function generateValidPosition(
  existingPositions: CyberPosition[],
  bounds: NetworkConfig["bounds"],
  minDistance: number,
  gridSize: number,
  rng: () => number,
  maxAttempts: number
): CyberPosition | null {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const position = snapToGrid(
      {
        x: bounds.minX + rng() * (bounds.maxX - bounds.minX),
        y: bounds.minY + rng() * (bounds.maxY - bounds.minY),
        z: bounds.minZ + rng() * (bounds.maxZ - bounds.minZ),
      },
      gridSize
    );

    const tooClose = existingPositions.some(
      (p) => getDistance(p, position) < minDistance
    );

    if (!tooClose) {
      return position;
    }
  }

  return null; // Failed to find valid position
}

// ============================================================================
// Node Type Selection
// ============================================================================

/** Select node types based on weights and limits */
function selectNodeTypes(count: number, rng: () => number): NodeType[] {
  const types: NodeType[] = [];
  const typeCounts: Record<NodeType, number> = {} as Record<NodeType, number>;

  // Initialize counts
  for (const type of NODE_TYPES) {
    typeCounts[type] = 0;
  }

  // Get eligible types (not entry/core, respects max limits)
  const getEligibleTypes = (): NodeType[] => {
    return NODE_TYPES.filter((type) => {
      if (type === "entry" || type === "core") return false;
      const limits = NODE_COUNT_LIMITS[type];
      return typeCounts[type] < limits.max;
    });
  };

  // Generate types
  for (let i = 0; i < count; i++) {
    const eligible = getEligibleTypes();
    if (eligible.length === 0) break;

    const weights = eligible.map((type) => NODE_SPAWN_WEIGHTS[type]);
    const selectedType = pickWeighted(eligible, weights, rng);

    types.push(selectedType);
    typeCounts[selectedType]++;
  }

  // Shuffle for variety
  return shuffle(types, rng);
}

// ============================================================================
// Connection Generation
// ============================================================================

/** Generate a spanning tree to ensure all nodes are connected */
function generateSpanningTree(
  nodes: CyberNode[],
  maxDist: number,
  rng: () => number
): NodeConnection[] {
  if (nodes.length < 2) return [];

  const connections: NodeConnection[] = [];
  const connected = new Set<string>([nodes[0].id]);
  const remaining = new Set(nodes.slice(1).map((n) => n.id));

  while (remaining.size > 0) {
    let bestConnection: { from: CyberNode; to: CyberNode; dist: number } | null = null;

    // Find closest unconnected node to any connected node
    for (const connectedId of connected) {
      const connectedNode = nodes.find((n) => n.id === connectedId)!;

      for (const remainingId of remaining) {
        const remainingNode = nodes.find((n) => n.id === remainingId)!;
        const dist = getDistance(connectedNode.position, remainingNode.position);

        if (dist <= maxDist && (!bestConnection || dist < bestConnection.dist)) {
          bestConnection = { from: connectedNode, to: remainingNode, dist };
        }
      }
    }

    if (bestConnection) {
      connections.push({
        fromNodeId: bestConnection.from.id,
        toNodeId: bestConnection.to.id,
        isLocked: false,
        lockLevel: 0,
      });
      connected.add(bestConnection.to.id);
      remaining.delete(bestConnection.to.id);
    } else {
      // No valid connection found - connect to random node
      const randomRemaining = pickRandom(Array.from(remaining), rng);
      const randomConnected = pickRandom(Array.from(connected), rng);

      connections.push({
        fromNodeId: randomConnected,
        toNodeId: randomRemaining,
        isLocked: false,
        lockLevel: 0,
      });
      connected.add(randomRemaining);
      remaining.delete(randomRemaining);
    }
  }

  return connections;
}

/** Generate extra connections for gameplay variety */
function generateExtraConnections(
  nodes: CyberNode[],
  existingConnections: NodeConnection[],
  config: NetworkConfig,
  rng: () => number
): NodeConnection[] {
  const connections: NodeConnection[] = [];
  const connectionCounts = new Map<string, number>();

  // Count existing connections per node
  for (const node of nodes) {
    connectionCounts.set(node.id, 0);
  }
  for (const conn of existingConnections) {
    connectionCounts.set(conn.fromNodeId, (connectionCounts.get(conn.fromNodeId) ?? 0) + 1);
    connectionCounts.set(conn.toNodeId, (connectionCounts.get(conn.toNodeId) ?? 0) + 1);
  }

  // Check if connection already exists
  const hasConnection = (id1: string, id2: string): boolean => {
    return [...existingConnections, ...connections].some(
      (c) =>
        (c.fromNodeId === id1 && c.toNodeId === id2) ||
        (c.fromNodeId === id2 && c.toNodeId === id1)
    );
  };

  // Add extra connections
  for (const node of nodes) {
    const currentCount = connectionCounts.get(node.id) ?? 0;

    if (currentCount < config.maxConnections) {
      // Find nearby unconnected nodes
      const candidates = nodes
        .filter((other) => {
          if (other.id === node.id) return false;
          if (hasConnection(node.id, other.id)) return false;
          const dist = getDistance(node.position, other.position);
          return dist <= config.connectionMaxDist;
        })
        .sort((a, b) =>
          getDistance(node.position, a.position) -
          getDistance(node.position, b.position)
        );

      // Add up to max connections
      const toAdd = Math.min(
        config.maxConnections - currentCount,
        candidates.length,
        randomInt(rng, 0, 2) // Random extra connections
      );

      for (let i = 0; i < toAdd; i++) {
        connections.push({
          fromNodeId: node.id,
          toNodeId: candidates[i].id,
          isLocked: false,
          lockLevel: 0,
        });

        connectionCounts.set(node.id, (connectionCounts.get(node.id) ?? 0) + 1);
        connectionCounts.set(candidates[i].id, (connectionCounts.get(candidates[i].id) ?? 0) + 1);
      }
    }
  }

  return connections;
}

/** Ensure there's a path from entry to core */
function ensureCorePath(
  entryNode: CyberNode,
  coreNode: CyberNode,
  nodes: Map<string, CyberNode>,
  connections: NodeConnection[],
  config: NetworkConfig,
  rng: () => number
): void {
  // Use BFS to check if path exists
  const visited = new Set<string>();
  const queue: string[] = [entryNode.id];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === coreNode.id) return; // Path exists

    visited.add(current);

    // Get neighbors
    for (const conn of connections) {
      let neighbor: string | null = null;
      if (conn.fromNodeId === current) neighbor = conn.toNodeId;
      if (conn.toNodeId === current) neighbor = conn.fromNodeId;

      if (neighbor && !visited.has(neighbor)) {
        queue.push(neighbor);
      }
    }
  }

  // No path exists - create direct connection or through intermediate
  const nodesArray = Array.from(nodes.values());
  const midpoint = {
    x: (entryNode.position.x + coreNode.position.x) / 2,
    y: (entryNode.position.y + coreNode.position.y) / 2,
    z: (entryNode.position.z + coreNode.position.z) / 2,
  };

  // Find node closest to midpoint
  const intermediateNode = nodesArray
    .filter((n) => n.id !== entryNode.id && n.id !== coreNode.id)
    .sort((a, b) =>
      getDistance(a.position, midpoint) - getDistance(b.position, midpoint)
    )[0];

  if (intermediateNode) {
    connections.push({
      fromNodeId: entryNode.id,
      toNodeId: intermediateNode.id,
      isLocked: false,
      lockLevel: 0,
    });
    connections.push({
      fromNodeId: intermediateNode.id,
      toNodeId: coreNode.id,
      isLocked: false,
      lockLevel: 0,
    });
  } else {
    // Direct connection as fallback
    connections.push({
      fromNodeId: entryNode.id,
      toNodeId: coreNode.id,
      isLocked: false,
      lockLevel: 0,
    });
  }
}

/** Lock connections adjacent to firewall nodes */
function lockFirewallConnections(
  nodes: Map<string, CyberNode>,
  connections: NodeConnection[],
  rng: () => number
): void {
  for (const [nodeId, node] of nodes) {
    if (node.type !== "firewall") continue;

    // Lock some connections to/from this firewall
    const adjacentConnections = connections.filter(
      (c) => c.fromNodeId === nodeId || c.toNodeId === nodeId
    );

    // Lock at least one connection
    if (adjacentConnections.length > 0) {
      const toLock = Math.min(
        adjacentConnections.length,
        randomInt(rng, 1, 2)
      );

      const shuffled = shuffle(adjacentConnections, rng);
      for (let i = 0; i < toLock; i++) {
        shuffled[i].isLocked = true;
        shuffled[i].lockLevel = randomInt(rng, 1, 3);
      }
    }
  }
}

// ============================================================================
// Mission-based Generation
// ============================================================================

/** Generate network from mission configuration */
export function generateMissionNetwork(mission: CyberMission): GeneratedNetwork {
  const config = getNetworkConfig(mission.difficulty);

  // Override with mission-specific settings
  if (mission.nodeCount) {
    config.nodeCount = mission.nodeCount;
  }

  return generateNetwork(mission.seed, config);
}
