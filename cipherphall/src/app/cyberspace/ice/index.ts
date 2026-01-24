// src/app/cyberspace/ice/index.ts
// Barrel export for ICE system

// ============================================================================
// ICE Types & Configuration
// ============================================================================

export type { DifficultyLevel } from "./iceTypes";

export {
  // Spawn configuration
  ICE_SPAWN_WEIGHTS,
  ICE_DESCRIPTIONS,
  ICE_COLORS,
  ICE_MESH_IDS,

  // Difficulty multipliers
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

  // State helpers
  isIceAlive,
  canIceAct,
  getIceHealthPercent,
  isIceDamaged,
  isIceLowHealth,

  // Targeting
  getIceThreatLevel,
  sortIceByThreat,
  sortIceByDistance,

  // Placement
  getValidIcePlacementNodes,
  placeIceOnNode,
  removeIceFromNode,
} from "./iceTypes";

// ============================================================================
// ICE Behaviors
// ============================================================================

export type {
  IceMoveResult,
  IceAttackResult,
  IceTraceResult,
  IceShieldResult,
  IceBehaviorResult,
  CounterAttackResult,
} from "./iceBehaviors";

export {
  // Detection config
  ICE_DETECTION_RANGE,
  ICE_ATTACK_RANGE,

  // Detection helpers
  isPlayerInRange,
  isPlayerInAttackRange,

  // Individual behaviors
  processScannerBehavior,
  processProbeBehavior,
  processTrackerBehavior,
  processSentinelBehavior,
  processFirewallIceBehavior,
  processTraceDaemonBehavior,
  processBlackIceBehavior,
  processWardenBehavior,

  // Master processor
  processIceBehavior,

  // Counter-attack
  processCounterAttack,
} from "./iceBehaviors";

// ============================================================================
// ICE AI
// ============================================================================

export type {
  IceAIState,
  SpawnTriggerResult,
  IcePlacementConfig,
  CombatResult,
} from "./iceAI";

export {
  // AI state
  createIceAIState,

  // Pathfinding
  findNextMoveToward,
  findNextMoveAway,

  // Patrol paths
  generatePatrolPath,
  assignPatrolPaths,

  // Spawn triggers
  checkTraceSpawnTrigger,
  spawnFromTrigger,

  // Alert system
  alertAllIce,
  checkPlayerDetection,

  // Initial placement
  generateInitialIcePlacement,

  // Combat resolution
  calculatePlayerDamageToIce,
  calculateIceDamageToPlayer,
} from "./iceAI";
