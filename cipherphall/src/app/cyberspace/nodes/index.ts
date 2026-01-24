// src/app/cyberspace/nodes/index.ts
// Barrel export for node system

// ============================================================================
// Node Types & Configuration
// ============================================================================

export {
  // Spawn configuration
  NODE_SPAWN_WEIGHTS,
  NODE_COUNT_LIMITS,
  NODE_DESCRIPTIONS,
  NODE_ICONS,

  // State management
  NODE_STATE_TRANSITIONS,
  canTransitionNodeState,
  getNodeOpacity,
  getNodeGlowIntensity,

  // Node defaults
  NODE_DEFAULTS,

  // Node factory
  generateNodeId,
  resetNodeIdCounter,
  createNode,
  createEntryNode,
  createCoreNode,

  // Interaction helpers
  canInteract,
  getInteractionCost,
  getInteractionDescription,

  // Position helpers
  getDistance,
  isInRange,
  getMidpoint,
  randomPosition,
  snapToGrid,
} from "./nodeTypes";

// ============================================================================
// Network Generation
// ============================================================================

export type { NetworkConfig, GeneratedNetwork } from "./nodeGenerator";

export {
  // RNG utilities
  createRNG,
  randomInt,
  shuffle,
  pickRandom,
  pickWeighted,

  // Configuration
  DIFFICULTY_CONFIGS,
  getNetworkConfig,

  // Generation
  generateNetwork,
  generateMissionNetwork,
} from "./nodeGenerator";

// ============================================================================
// Pathfinding
// ============================================================================

export type { PathResult, AdjacencyMap } from "./pathfinding";

export {
  // Graph utilities
  buildAdjacencyMap,
  getNeighbors,
  areConnected,

  // A* pathfinding
  findPath,

  // BFS utilities
  bfsPath,
  findNodesWithinHops,
  allPairsShortestPaths,

  // Graph analysis
  findReachable,
  isFullyConnected,
  findArticulationPoints,
  calculateBetweennessCentrality,
} from "./pathfinding";

// ============================================================================
// Node Interactions
// ============================================================================

export type {
  InteractionResult,
  InteractionValidation,
  TrapResult,
  FirewallCheck,
} from "./nodeInteractions";

export {
  // Validation
  validateInteraction,

  // Type-specific handlers
  handleDataInteraction,
  handleCacheInteraction,
  handlePurgeInteraction,
  handleSecurityInteraction,
  handleCoreInteraction,
  handleBackdoorInteraction,

  // Trap handling
  handleTrapTrigger,
  canDetectTrap,

  // Master handler
  processNodeInteraction,

  // Firewall handling
  checkFirewallPassage,

  // Discovery
  discoverAdjacentNodes,
  revealNodesInRange,
} from "./nodeInteractions";
