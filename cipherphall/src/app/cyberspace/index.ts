// src/app/cyberspace/index.ts
// Barrel export for the Ether Run cyberspace hacking minigame

// ============================================================================
// Type Exports
// ============================================================================

export type {
  // Position & Grid
  CyberPosition,
  NodeConnection,

  // Node Types
  NodeType,
  NodeState,
  CyberNode,

  // ICE Types
  ICETier,
  ICEType,
  ICEBehavior,
  ICEInstance,

  // Program Types
  ProgramCategory,
  ProgramRarity,
  ProgramTemplate,
  ProgramInstance,

  // Player Types
  CyberStats,
  CyberPlayer,
  PlayerBuff,
  PlayerDebuff,
  BuffEffect,
  DebuffEffect,

  // Mission Types
  MissionDifficulty,
  CyberMission,
  MissionResult,
  RunObjective,

  // Game State
  TurnPhase,
  CyberRunState,
  CyberAction,

  // UI Types
  SelectedEntity,
  CyberUIState,

  // Events
  CyberEvent,
} from "./types";

export {
  // Constants
  NODE_TYPES,
  ICE_TIERS,
  ICE_TYPES,
  PROGRAM_CATEGORIES,
  PROGRAM_RARITIES,
  TURN_PHASES,
  NODE_STATES,
  RUN_OBJECTIVES,
  MISSION_DIFFICULTIES,

  // Node Config
  NODE_AP_COSTS,
  NODE_COLORS,

  // ICE Config
  ICE_TIER_STATS,
  ICE_TYPE_TIERS,
  ICE_BEHAVIORS,

  // Program Config
  PROGRAM_RARITY_COLORS,
  PROGRAM_CATALOG,

  // Trace Config
  TRACE_THRESHOLDS,

  // Helper Functions
  calculateCyberStats,
  calculateDamage,
  getTraceLevel,
  getTraceColor,
  getProgramTemplate,
  getIceStats,
} from "./types";

// ============================================================================
// State Exports
// ============================================================================

export {
  useCyberStore,
  // Selectors
  selectRun,
  selectPlayer,
  selectNodes,
  selectIce,
  selectTraceLevel,
  selectIsComplete,
  selectIsVictory,
  selectCurrentPhase,
  selectAvailablePrograms,
  selectUI,
} from "./state";

// ============================================================================
// Turn Machine Exports
// ============================================================================

export type {
  TurnMachineState,
  TurnMachineContext,
  TransitionResult,
  PhaseHandler,
  PhaseTiming,
  TurnSummary,
} from "./turnMachine";

export {
  TurnMachine,
  PHASE_TRANSITIONS,
  VALID_PHASE_EVENTS,
  createTurnMachine,
  createPhaseTimer,
  createTurnTracker,
} from "./turnMachine";

// ============================================================================
// Node System Exports
// ============================================================================

export type {
  NetworkConfig,
  GeneratedNetwork,
  PathResult,
  AdjacencyMap,
  InteractionResult,
  InteractionValidation,
  TrapResult,
  FirewallCheck,
} from "./nodes";

export {
  // Node configuration
  NODE_SPAWN_WEIGHTS,
  NODE_COUNT_LIMITS,
  NODE_DESCRIPTIONS,
  NODE_ICONS,
  NODE_STATE_TRANSITIONS,
  NODE_DEFAULTS,

  // Node state helpers
  canTransitionNodeState,
  getNodeOpacity,
  getNodeGlowIntensity,

  // Node factory
  generateNodeId,
  resetNodeIdCounter,
  createNode,
  createEntryNode,
  createCoreNode,

  // Node interaction helpers
  canInteract,
  getInteractionCost,
  getInteractionDescription,

  // Position helpers
  getDistance,
  isInRange,
  getMidpoint,
  randomPosition,
  snapToGrid,

  // Network generation
  createRNG,
  randomInt,
  shuffle,
  pickRandom,
  pickWeighted,
  DIFFICULTY_CONFIGS,
  getNetworkConfig,
  generateNetwork,
  generateMissionNetwork,

  // Pathfinding
  buildAdjacencyMap,
  getNeighbors,
  areConnected,
  findPath,
  bfsPath,
  findNodesWithinHops,
  allPairsShortestPaths,
  findReachable,
  isFullyConnected,
  findArticulationPoints,
  calculateBetweennessCentrality,

  // Node interactions
  validateInteraction,
  handleDataInteraction,
  handleCacheInteraction,
  handlePurgeInteraction,
  handleSecurityInteraction,
  handleCoreInteraction,
  handleBackdoorInteraction,
  handleTrapTrigger,
  canDetectTrap,
  processNodeInteraction,
  checkFirewallPassage,
  discoverAdjacentNodes,
  revealNodesInRange,
} from "./nodes";

// ============================================================================
// ICE System Exports
// ============================================================================

export type {
  DifficultyLevel,
  IceMoveResult,
  IceAttackResult,
  IceTraceResult,
  IceShieldResult,
  IceBehaviorResult,
  CounterAttackResult,
  IceAIState,
  SpawnTriggerResult,
  IcePlacementConfig,
  CombatResult,
} from "./ice";

export {
  // ICE configuration
  ICE_SPAWN_WEIGHTS,
  ICE_DESCRIPTIONS,
  ICE_COLORS,
  ICE_MESH_IDS,
  DIFFICULTY_MULTIPLIERS,
  calculateIceStats,

  // ICE factory
  generateIceId,
  resetIceIdCounter,
  createIce,
  createScanner,
  createProbe,
  createTracker,
  createSentinel,
  createFirewallIce,
  createTraceDaemon,
  createBlackIce,
  createWarden,

  // ICE state helpers
  isIceAlive,
  canIceAct,
  getIceHealthPercent,
  isIceDamaged,
  isIceLowHealth,

  // ICE targeting
  getIceThreatLevel,
  sortIceByThreat,
  sortIceByDistance,

  // ICE placement
  getValidIcePlacementNodes,
  placeIceOnNode,
  removeIceFromNode,

  // ICE detection
  ICE_DETECTION_RANGE,
  ICE_ATTACK_RANGE,
  isPlayerInRange,
  isPlayerInAttackRange,

  // ICE behaviors
  processScannerBehavior,
  processProbeBehavior,
  processTrackerBehavior,
  processSentinelBehavior,
  processFirewallIceBehavior,
  processTraceDaemonBehavior,
  processBlackIceBehavior,
  processWardenBehavior,
  processIceBehavior,
  processCounterAttack,

  // ICE AI
  createIceAIState,
  findNextMoveToward,
  findNextMoveAway,
  generatePatrolPath,
  assignPatrolPaths,
  checkTraceSpawnTrigger,
  spawnFromTrigger,
  alertAllIce,
  checkPlayerDetection,
  generateInitialIcePlacement,
  calculatePlayerDamageToIce,
  calculateIceDamageToPlayer,
} from "./ice";

// ============================================================================
// Program Executor Exports
// ============================================================================

export type {
  Program,
  ProgramEffect,
  ProgramTargetType,
  StatScaling,
  PlayerStats,
  ICE,
  CyberspaceState,
} from "./types";

export type {
  ExecutionResult,
  AppliedEffect,
} from "./programs";

export {
  PROGRAM_CATALOG as PROGRAM_EFFECTS_CATALOG,
  getProgramsByCategory,
  getProgramsByRarity,
  getStarterPrograms,
  getProgramById,
  RARITY_COLORS,
  CATEGORY_ICONS,
  executeProgram,
  canUseProgram,
  getValidTargets,
} from "./programs";

// ============================================================================
// Scene Exports
// ============================================================================

export {
  GridFloor,
  SimpleGridFloor,
  CyberNodeMesh,
  NodeConnectionLine,
  ICEEntity,
  PlayerAvatar,
  PlayerMarker,
  CyberspaceScene,
  CyberspaceScenePreview,
} from "./scene";

// ============================================================================
// HUD Exports
// ============================================================================

export {
  TraceMeter,
  ProgramHotbar,
  ProgramTooltip,
  ActionPanel,
  CyberspaceHUD,
} from "./hud";
