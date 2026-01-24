// src/app/cyberspace/nodes/nodeTypes.ts
// Node type definitions and configuration for cyberspace network

import type { NodeType, NodeState, CyberNode, CyberPosition } from "../types";
import { NODE_AP_COSTS, NODE_COLORS } from "../types";

// ============================================================================
// Node Configuration
// ============================================================================

/** Node spawn weights for network generation (higher = more common) */
export const NODE_SPAWN_WEIGHTS: Record<NodeType, number> = {
  entry: 0,      // Always exactly 1
  data: 25,      // Common objective nodes
  security: 10,  // Control ICE spawning
  firewall: 15,  // Path blockers
  trap: 10,      // Hidden dangers
  relay: 15,     // Network connectors
  core: 0,       // Always exactly 1 (objective)
  backdoor: 3,   // Rare hidden exits
  cache: 8,      // Bonus rewards
  purge: 8,      // Trace reduction
};

/** Minimum/maximum nodes per type for balanced generation */
export const NODE_COUNT_LIMITS: Record<NodeType, { min: number; max: number }> = {
  entry: { min: 1, max: 1 },
  data: { min: 2, max: 8 },
  security: { min: 1, max: 3 },
  firewall: { min: 0, max: 4 },
  trap: { min: 0, max: 3 },
  relay: { min: 2, max: 5 },
  core: { min: 1, max: 1 },
  backdoor: { min: 0, max: 1 },
  cache: { min: 0, max: 2 },
  purge: { min: 0, max: 2 },
};

/** Node descriptions for UI */
export const NODE_DESCRIPTIONS: Record<NodeType, string> = {
  entry: "Starting point. Jack in here.",
  data: "Contains valuable data. Extract for credits/XP.",
  security: "Controls ICE spawning. Disable to weaken defenses.",
  firewall: "Blocks the path. Requires Decrypt or Phase to pass.",
  trap: "Hidden danger. Triggers on entry unless revealed.",
  relay: "Network junction. Connects distant clusters.",
  core: "Primary objective. Complete to win.",
  backdoor: "Hidden exit. Jack out with bonus rewards.",
  cache: "Bonus programs or credits. Worth exploring.",
  purge: "Reduces trace. Critical for staying hidden.",
};

/** Node icons for minimap/UI */
export const NODE_ICONS: Record<NodeType, string> = {
  entry: "▼",      // Entry point
  data: "◆",       // Diamond (data)
  security: "⬡",   // Hexagon (security)
  firewall: "▬",   // Block (wall)
  trap: "△",       // Warning triangle
  relay: "○",      // Circle (junction)
  core: "★",       // Star (objective)
  backdoor: "◊",   // Diamond outline
  cache: "□",      // Box (container)
  purge: "◎",      // Target (purge)
};

// ============================================================================
// Node State Management
// ============================================================================

/** Valid state transitions for nodes */
export const NODE_STATE_TRANSITIONS: Record<NodeState, NodeState[]> = {
  hidden: ["revealed", "active"],
  revealed: ["active", "locked"],
  active: ["disabled", "corrupted", "locked"],
  locked: ["active"],
  corrupted: ["active", "disabled"],
  disabled: [], // Terminal state
};

/** Check if a node state transition is valid */
export function canTransitionNodeState(from: NodeState, to: NodeState): boolean {
  return NODE_STATE_TRANSITIONS[from].includes(to);
}

/** Get the visual opacity for a node state */
export function getNodeOpacity(state: NodeState): number {
  switch (state) {
    case "hidden":
      return 0;
    case "revealed":
      return 0.5;
    case "active":
      return 1;
    case "locked":
      return 0.7;
    case "corrupted":
      return 0.8;
    case "disabled":
      return 0.3;
  }
}

/** Get the glow intensity for a node state */
export function getNodeGlowIntensity(state: NodeState): number {
  switch (state) {
    case "hidden":
      return 0;
    case "revealed":
      return 0.3;
    case "active":
      return 1;
    case "locked":
      return 0.5;
    case "corrupted":
      return 1.5; // Extra glow for corrupted
    case "disabled":
      return 0.1;
  }
}

// ============================================================================
// Node Templates
// ============================================================================

/** Default node values by type */
export const NODE_DEFAULTS: Record<NodeType, Partial<CyberNode>> = {
  entry: {
    state: "active",
    isDiscovered: true,
    isObjective: false,
  },
  data: {
    state: "hidden",
    dataValue: 50,
    isObjective: false,
  },
  security: {
    state: "hidden",
    isObjective: false,
  },
  firewall: {
    state: "hidden",
    isObjective: false,
  },
  trap: {
    state: "hidden",
    trapDamage: 15,
    isObjective: false,
  },
  relay: {
    state: "hidden",
    isObjective: false,
  },
  core: {
    state: "hidden",
    isObjective: true,
  },
  backdoor: {
    state: "hidden",
    isObjective: false,
  },
  cache: {
    state: "hidden",
    isObjective: false,
  },
  purge: {
    state: "hidden",
    traceReduction: 20,
    isObjective: false,
  },
};

// ============================================================================
// Node Factory
// ============================================================================

let nodeIdCounter = 0;

/** Generate a unique node ID */
export function generateNodeId(): string {
  return `node_${++nodeIdCounter}`;
}

/** Reset the node ID counter (for new runs) */
export function resetNodeIdCounter(): void {
  nodeIdCounter = 0;
}

/** Create a new node with defaults */
export function createNode(
  type: NodeType,
  position: CyberPosition,
  overrides: Partial<CyberNode> = {}
): CyberNode {
  const defaults = NODE_DEFAULTS[type];

  return {
    id: generateNodeId(),
    type,
    position,
    state: defaults.state ?? "hidden",
    guardingIceIds: [],
    isObjective: defaults.isObjective ?? false,
    isDiscovered: defaults.isDiscovered ?? false,
    dataValue: defaults.dataValue,
    trapDamage: defaults.trapDamage,
    traceReduction: defaults.traceReduction,
    ...overrides,
  };
}

/** Create the entry node (always at origin) */
export function createEntryNode(): CyberNode {
  return createNode("entry", { x: 0, y: 0, z: 0 }, {
    id: "entry",
    label: "Entry Point",
    isDiscovered: true,
    state: "active",
  });
}

/** Create the core node (objective) */
export function createCoreNode(position: CyberPosition): CyberNode {
  return createNode("core", position, {
    id: "core",
    label: "System Core",
    isObjective: true,
  });
}

// ============================================================================
// Node Interaction Helpers
// ============================================================================

/** Check if a node can be interacted with */
export function canInteract(node: CyberNode): boolean {
  if (node.state !== "active") return false;

  switch (node.type) {
    case "entry":
      return false; // Entry can't be interacted with
    case "data":
    case "cache":
    case "purge":
    case "security":
    case "core":
    case "backdoor":
      return true;
    case "firewall":
      return false; // Firewall is blocked, not interacted
    case "trap":
      return false; // Trap auto-triggers
    case "relay":
      return false; // Relay is passive
  }
}

/** Get the AP cost to interact with a node */
export function getInteractionCost(node: CyberNode): number {
  return NODE_AP_COSTS[node.type];
}

/** Get interaction result description */
export function getInteractionDescription(node: CyberNode): string {
  switch (node.type) {
    case "data":
      return `Extract data (${node.dataValue ?? 50} credits)`;
    case "cache":
      return node.programReward
        ? `Acquire program: ${node.programReward}`
        : "Open cache (random reward)";
    case "purge":
      return `Reduce trace by ${node.traceReduction ?? 20}`;
    case "security":
      return "Disable security node (weakens ICE)";
    case "core":
      return "Access system core (complete objective)";
    case "backdoor":
      return "Hidden exit (jack out with bonus)";
    default:
      return "No interaction available";
  }
}

// ============================================================================
// Distance & Position Helpers
// ============================================================================

/** Calculate distance between two positions */
export function getDistance(a: CyberPosition, b: CyberPosition): number {
  return Math.sqrt(
    Math.pow(b.x - a.x, 2) +
    Math.pow(b.y - a.y, 2) +
    Math.pow(b.z - a.z, 2)
  );
}

/** Check if two positions are within range */
export function isInRange(a: CyberPosition, b: CyberPosition, range: number): boolean {
  return getDistance(a, b) <= range;
}

/** Get the midpoint between two positions */
export function getMidpoint(a: CyberPosition, b: CyberPosition): CyberPosition {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: (a.z + b.z) / 2,
  };
}

/** Generate a random position within bounds */
export function randomPosition(
  bounds: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number },
  rng: () => number = Math.random
): CyberPosition {
  return {
    x: bounds.minX + rng() * (bounds.maxX - bounds.minX),
    y: bounds.minY + rng() * (bounds.maxY - bounds.minY),
    z: bounds.minZ + rng() * (bounds.maxZ - bounds.minZ),
  };
}

/** Snap position to grid (for visual alignment) */
export function snapToGrid(position: CyberPosition, gridSize: number = 2): CyberPosition {
  return {
    x: Math.round(position.x / gridSize) * gridSize,
    y: Math.round(position.y / gridSize) * gridSize,
    z: Math.round(position.z / gridSize) * gridSize,
  };
}
