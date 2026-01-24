// src/app/cyberspace/types.ts
// Complete type definitions for the Ether Run hacking minigame

import type { BaseStats } from "../gear/types";

// ============================================================================
// Enums & Constants
// ============================================================================

export const NODE_TYPES = [
  "entry",
  "data",
  "security",
  "firewall",
  "trap",
  "relay",
  "core",
  "backdoor",
  "cache",
  "purge",
] as const;

export type NodeType = (typeof NODE_TYPES)[number];

export const ICE_TIERS = ["sentry", "patrol", "hunter", "guardian", "apex"] as const;
export type ICETier = (typeof ICE_TIERS)[number];

export const ICE_TYPES = [
  "scanner",
  "probe",
  "tracker",
  "sentinel",
  "firewall",
  "traceDaemon",
  "blackIce",
  "warden",
] as const;
export type ICEType = (typeof ICE_TYPES)[number];

export const PROGRAM_CATEGORIES = ["attack", "defense", "utility", "movement"] as const;
export type ProgramCategory = (typeof PROGRAM_CATEGORIES)[number];

export const PROGRAM_RARITIES = ["common", "uncommon", "rare", "legendary"] as const;
export type ProgramRarity = (typeof PROGRAM_RARITIES)[number];

export const TURN_PHASES = ["player", "ice", "system"] as const;
export type TurnPhase = (typeof TURN_PHASES)[number];

export const NODE_STATES = ["active", "locked", "corrupted", "disabled", "revealed", "hidden"] as const;
export type NodeState = (typeof NODE_STATES)[number];

export const RUN_OBJECTIVES = ["dataHeist", "sabotage", "extraction", "survival", "assassination"] as const;
export type RunObjective = (typeof RUN_OBJECTIVES)[number];

// ============================================================================
// Position & Grid Types
// ============================================================================

/** 3D position in cyberspace */
export type CyberPosition = {
  x: number;
  y: number;
  z: number;
};

/** Node connection (edge in graph) */
export type NodeConnection = {
  fromNodeId: string;
  toNodeId: string;
  isLocked: boolean;
  lockLevel: number; // 0 = unlocked, 1-3 = encryption level
};

// ============================================================================
// Node Types
// ============================================================================

/** Node AP costs by type */
export const NODE_AP_COSTS: Record<NodeType, number> = {
  entry: 0,
  data: 1,
  security: 1,
  firewall: 1,
  trap: 0, // Auto-triggered
  relay: 1,
  core: 2,
  backdoor: 1,
  cache: 1,
  purge: 1,
};

/** Node visual colors */
export const NODE_COLORS: Record<NodeType, string> = {
  entry: "#00ff88",      // Green
  data: "#00ffff",       // Cyan
  security: "#ff00ff",   // Magenta
  firewall: "#ff3333",   // Red
  trap: "#ff6600",       // Orange (when revealed)
  relay: "#6666ff",      // Blue
  core: "#ffd700",       // Gold
  backdoor: "#00ff00",   // Bright green
  cache: "#ffff00",      // Yellow
  purge: "#00ccff",      // Light blue
};

/** A node in the cyberspace network */
export type CyberNode = {
  id: string;
  type: NodeType;
  position: CyberPosition;
  state: NodeState;
  label?: string;

  // Contents
  dataValue?: number;       // Credits/XP for data nodes
  programReward?: string;   // Program ID for cache nodes
  trapDamage?: number;      // Damage for trap nodes
  traceReduction?: number;  // Trace reduction for purge nodes

  // ICE assignment
  guardingIceIds: string[];

  // Metadata
  isObjective: boolean;
  isDiscovered: boolean;
};

// ============================================================================
// ICE (Intrusion Countermeasures Electronics) Types
// ============================================================================

/** ICE tier stats */
export const ICE_TIER_STATS: Record<ICETier, { baseHP: number; baseDamage: number }> = {
  sentry: { baseHP: 20, baseDamage: 5 },
  patrol: { baseHP: 30, baseDamage: 10 },
  hunter: { baseHP: 40, baseDamage: 15 },
  guardian: { baseHP: 60, baseDamage: 12 },
  apex: { baseHP: 100, baseDamage: 25 },
};

/** ICE type to tier mapping */
export const ICE_TYPE_TIERS: Record<ICEType, ICETier> = {
  scanner: "sentry",
  probe: "patrol",
  tracker: "hunter",
  sentinel: "guardian",
  firewall: "guardian",
  traceDaemon: "patrol",
  blackIce: "apex",
  warden: "apex",
};

/** ICE behavior flags */
export type ICEBehavior = {
  isStationary: boolean;      // Doesn't move
  patrolPath?: string[];      // Node IDs for patrol route
  pursuesPlayer: boolean;     // Actively hunts player
  addsTrace: boolean;         // Increases trace meter
  tracePerTurn: number;       // How much trace per turn
  shieldsAllies: boolean;     // Reduces damage to nearby ICE
  reflectsDamage: boolean;    // Returns portion of damage
  isLethal: boolean;          // Kills player on attack
  spawnThreshold?: number;    // Trace % that spawns this ICE
};

/** ICE behavior definitions by type */
export const ICE_BEHAVIORS: Record<ICEType, ICEBehavior> = {
  scanner: {
    isStationary: true,
    pursuesPlayer: false,
    addsTrace: true,
    tracePerTurn: 5,
    shieldsAllies: false,
    reflectsDamage: false,
    isLethal: false,
  },
  probe: {
    isStationary: false,
    pursuesPlayer: false,
    addsTrace: false,
    tracePerTurn: 0,
    shieldsAllies: false,
    reflectsDamage: false,
    isLethal: false,
  },
  tracker: {
    isStationary: false,
    pursuesPlayer: true,
    addsTrace: false,
    tracePerTurn: 0,
    shieldsAllies: false,
    reflectsDamage: false,
    isLethal: false,
    spawnThreshold: 60,
  },
  sentinel: {
    isStationary: true,
    pursuesPlayer: false,
    addsTrace: false,
    tracePerTurn: 0,
    shieldsAllies: true,
    reflectsDamage: false,
    isLethal: false,
  },
  firewall: {
    isStationary: true,
    pursuesPlayer: false,
    addsTrace: false,
    tracePerTurn: 0,
    shieldsAllies: false,
    reflectsDamage: true,
    isLethal: false,
  },
  traceDaemon: {
    isStationary: false,
    pursuesPlayer: false,
    addsTrace: true,
    tracePerTurn: 10,
    shieldsAllies: false,
    reflectsDamage: false,
    isLethal: false,
  },
  blackIce: {
    isStationary: false,
    pursuesPlayer: true,
    addsTrace: false,
    tracePerTurn: 0,
    shieldsAllies: false,
    reflectsDamage: false,
    isLethal: true,
  },
  warden: {
    isStationary: true,
    pursuesPlayer: false,
    addsTrace: true,
    tracePerTurn: 5,
    shieldsAllies: true,
    reflectsDamage: true,
    isLethal: false,
  },
};

/** An ICE instance in cyberspace */
export type ICEInstance = {
  id: string;
  type: ICEType;
  tier: ICETier;
  position: CyberPosition;
  currentNodeId: string;

  // Combat stats
  maxHP: number;
  currentHP: number;
  damage: number;
  armor: number;

  // State
  isActive: boolean;
  isAlerted: boolean;
  patrolIndex: number;         // Current position in patrol path
  targetNodeId: string | null; // For hunters

  // Buffs/debuffs
  shieldAmount: number;
  stunTurns: number;
};

// ============================================================================
// Program Types
// ============================================================================

/** Program rarity colors */
export const PROGRAM_RARITY_COLORS: Record<ProgramRarity, string> = {
  common: "#9d9d9d",
  uncommon: "#1eff00",
  rare: "#0070dd",
  legendary: "#ff8000",
};

/** Program template definition */
export type ProgramTemplate = {
  id: string;
  name: string;
  description: string;
  category: ProgramCategory;
  rarity: ProgramRarity;
  apCost: number;
  cooldown: number;         // Turns before reuse

  // Effects
  damage?: number;          // Base damage (scales with Control)
  healing?: number;         // HP restored
  shieldAmount?: number;    // Damage blocked
  traceReduction?: number;  // Trace meter reduction
  revealRange?: number;     // Nodes revealed
  teleportRange?: number;   // Movement range
  duration?: number;        // Effect duration in turns
  aoeRadius?: number;       // Area of effect
  ignoresArmor?: boolean;
  executionThreshold?: number; // HP% for execute effects

  // Requirements
  requiredStat?: keyof BaseStats;
  requiredStatValue?: number;

  // Asset references
  iconPath?: string;
  meshId?: string;
};

/** Program instance (in player's deck) */
export type ProgramInstance = {
  templateId: string;
  instanceId: string;
  currentCooldown: number;  // 0 = ready
  usesRemaining?: number;   // For consumable programs
};

// ============================================================================
// Program Catalog (15 Programs)
// ============================================================================

export const PROGRAM_CATALOG: ProgramTemplate[] = [
  // Attack (4)
  {
    id: "spike",
    name: "Spike",
    description: "Basic attack program. Deals 15 damage (+Control scaling).",
    category: "attack",
    rarity: "common",
    apCost: 1,
    cooldown: 0,
    damage: 15,
  },
  {
    id: "shatter",
    name: "Shatter",
    description: "Heavy attack that ignores armor. Deals 25 damage.",
    category: "attack",
    rarity: "uncommon",
    apCost: 2,
    cooldown: 2,
    damage: 25,
    ignoresArmor: true,
  },
  {
    id: "cascade",
    name: "Cascade",
    description: "AoE attack. Deals 20 damage to all ICE in range.",
    category: "attack",
    rarity: "rare",
    apCost: 2,
    cooldown: 3,
    damage: 20,
    aoeRadius: 2,
  },
  {
    id: "blackHammer",
    name: "Black Hammer",
    description: "Execute ICE below 40% HP instantly.",
    category: "attack",
    rarity: "legendary",
    apCost: 2,
    cooldown: 4,
    executionThreshold: 40,
  },

  // Defense (3)
  {
    id: "shield",
    name: "Shield",
    description: "Block the next 20 damage.",
    category: "defense",
    rarity: "common",
    apCost: 1,
    cooldown: 0,
    shieldAmount: 20,
  },
  {
    id: "mirage",
    name: "Mirage",
    description: "50% chance to dodge attacks for 2 turns.",
    category: "defense",
    rarity: "uncommon",
    apCost: 1,
    cooldown: 3,
    duration: 2,
  },
  {
    id: "fortress",
    name: "Fortress",
    description: "Become immune to damage for 1 turn.",
    category: "defense",
    rarity: "rare",
    apCost: 2,
    cooldown: 5,
    duration: 1,
  },

  // Utility (5)
  {
    id: "ping",
    name: "Ping",
    description: "Reveal all nodes within 3 range.",
    category: "utility",
    rarity: "common",
    apCost: 1,
    cooldown: 0,
    revealRange: 3,
  },
  {
    id: "cloak",
    name: "Cloak",
    description: "Reduce trace accumulation by 50% for 3 turns.",
    category: "utility",
    rarity: "uncommon",
    apCost: 1,
    cooldown: 4,
    duration: 3,
    traceReduction: 50,
  },
  {
    id: "decrypt",
    name: "Decrypt",
    description: "Unlock a locked node or pathway.",
    category: "utility",
    rarity: "common",
    apCost: 1,
    cooldown: 0,
  },
  {
    id: "purge",
    name: "Purge",
    description: "Remove a debuff and reduce trace by 10.",
    category: "utility",
    rarity: "rare",
    apCost: 1,
    cooldown: 2,
    traceReduction: 10,
  },
  {
    id: "overclock",
    name: "Overclock",
    description: "Gain +2 AP this turn only.",
    category: "utility",
    rarity: "legendary",
    apCost: 2,
    cooldown: 6,
  },

  // Movement (3)
  {
    id: "warp",
    name: "Warp",
    description: "Teleport to any node within 3 range.",
    category: "movement",
    rarity: "uncommon",
    apCost: 1,
    cooldown: 2,
    teleportRange: 3,
  },
  {
    id: "ghostStep",
    name: "Ghost Step",
    description: "Ignore trap triggers for this turn.",
    category: "movement",
    rarity: "rare",
    apCost: 1,
    cooldown: 3,
    duration: 1,
  },
  {
    id: "phase",
    name: "Phase",
    description: "Pass through a Firewall node without triggering it.",
    category: "movement",
    rarity: "legendary",
    apCost: 2,
    cooldown: 4,
    duration: 1,
  },
];

// ============================================================================
// Player State Types
// ============================================================================

/** Derived cyberspace stats from base stats */
export type CyberStats = {
  integrity: number;        // HP = 50 + (Nerve * 5)
  maxIntegrity: number;
  traceResistance: number;  // Perception / 5
  hackPower: number;        // Control * 1.5
  surgeRate: number;        // Flow / 20 (bonus AP every N turns)
  programSlots: number;     // 3 + deck_bonus
};

/** Player state in cyberspace */
export type CyberPlayer = {
  position: CyberPosition;
  currentNodeId: string;

  // Resources
  actionPoints: number;
  maxActionPoints: number;
  bonusAP: number;          // From Overclock, etc.

  // Health
  integrity: number;
  maxIntegrity: number;
  shieldAmount: number;

  // Trace
  trace: number;            // 0-100
  traceResistance: number;

  // Combat
  hackPower: number;

  // Active effects
  buffs: PlayerBuff[];
  debuffs: PlayerDebuff[];

  // Deck
  programs: ProgramInstance[];
  maxProgramSlots: number;
};

/** Buff effect on player */
export type PlayerBuff = {
  id: string;
  name: string;
  duration: number;         // Turns remaining
  effect: BuffEffect;
};

/** Debuff effect on player */
export type PlayerDebuff = {
  id: string;
  name: string;
  duration: number;
  effect: DebuffEffect;
};

export type BuffEffect =
  | { type: "dodgeChance"; value: number }
  | { type: "immunity" }
  | { type: "traceReduction"; value: number }
  | { type: "ignoreTraps" }
  | { type: "phaseThrough" }
  | { type: "bonusAP"; value: number };

export type DebuffEffect =
  | { type: "damageOverTime"; value: number }
  | { type: "slowMovement"; value: number }
  | { type: "traceIncrease"; value: number }
  | { type: "reducedDamage"; value: number };

// ============================================================================
// Mission Types
// ============================================================================

/** Mission difficulty */
export const MISSION_DIFFICULTIES = ["easy", "medium", "hard", "extreme"] as const;
export type MissionDifficulty = (typeof MISSION_DIFFICULTIES)[number];

/** Mission template */
export type CyberMission = {
  id: string;
  name: string;
  description: string;
  objective: RunObjective;
  difficulty: MissionDifficulty;

  // Network generation
  nodeCount: number;
  nodeTypes: Partial<Record<NodeType, number>>; // How many of each type
  iceCount: number;
  iceTypes: ICEType[];

  // Victory conditions
  requiredDataNodes?: number;   // For data heist
  targetNodeId?: string;        // For assassination
  survivalTurns?: number;       // For survival
  extractionNodeId?: string;    // Where to exit

  // Rewards
  creditReward: number;
  xpReward: number;
  programRewards?: string[];    // Program IDs

  // Seed for deterministic generation
  seed: number;
};

/** Mission result */
export type MissionResult = {
  missionId: string;
  success: boolean;
  objectiveCompleted: boolean;

  // Stats
  turnsElapsed: number;
  iceDestroyed: number;
  dataExtracted: number;
  traceAtEnd: number;
  integrityAtEnd: number;
  programsLost: string[];

  // Rewards
  creditsEarned: number;
  xpEarned: number;
  programsGained: string[];
};

// ============================================================================
// Game State Types
// ============================================================================

/** Trace meter thresholds */
export const TRACE_THRESHOLDS = {
  normal: 30,    // 0-30: Green
  elevated: 60,  // 31-60: Yellow, patrols activate
  critical: 90,  // 61-90: Red, hunters spawn
  maximum: 100,  // 91-100: Forced jack-out in 2 turns
} as const;

/** Run state (full game state for a cyberspace run) */
export type CyberRunState = {
  // Identity
  runId: string;
  missionId: string;

  // Turn tracking
  currentTurn: number;
  currentPhase: TurnPhase;
  forcedJackoutTurns: number | null; // Countdown when trace hits 100

  // Entities
  player: CyberPlayer;
  nodes: Map<string, CyberNode>;
  connections: NodeConnection[];
  ice: Map<string, ICEInstance>;

  // Mission state
  objective: RunObjective;
  objectiveProgress: number;
  objectiveTarget: number;
  isComplete: boolean;
  isVictory: boolean;

  // History (for replay/undo)
  actionHistory: CyberAction[];
};

/** Action types for history/undo */
export type CyberAction =
  | { type: "move"; fromNodeId: string; toNodeId: string }
  | { type: "useProgram"; programId: string; targetId?: string }
  | { type: "interact"; nodeId: string }
  | { type: "attack"; targetIceId: string }
  | { type: "endTurn" }
  | { type: "jackOut" }
  | { type: "iceMove"; iceId: string; toNodeId: string }
  | { type: "iceAttack"; iceId: string; damage: number }
  | { type: "traceGain"; amount: number }
  | { type: "spawnIce"; iceType: ICEType; nodeId: string };

// ============================================================================
// UI State Types
// ============================================================================

/** Selected entity for info panel */
export type SelectedEntity =
  | { type: "node"; id: string }
  | { type: "ice"; id: string }
  | { type: "player" }
  | null;

/** Cyberspace UI state */
export type CyberUIState = {
  selectedEntity: SelectedEntity;
  hoveredNodeId: string | null;
  hoveredIceId: string | null;
  selectedProgramId: string | null;
  showMinimap: boolean;
  showTurnLog: boolean;
  cameraFocus: "overview" | "player" | "target";
  targetingMode: boolean;          // Selecting target for program
  validTargets: string[];          // Node/ICE IDs that can be targeted
};

// ============================================================================
// Event Types (for state machine)
// ============================================================================

export type CyberEvent =
  | { type: "START_RUN"; mission: CyberMission }
  | { type: "MOVE_TO"; nodeId: string }
  | { type: "USE_PROGRAM"; programId: string; targetId?: string }
  | { type: "INTERACT_NODE" }
  | { type: "ATTACK_ICE"; iceId: string }
  | { type: "END_TURN" }
  | { type: "JACK_OUT" }
  | { type: "ICE_PHASE_COMPLETE" }
  | { type: "SYSTEM_PHASE_COMPLETE" }
  | { type: "OBJECTIVE_COMPLETE" }
  | { type: "PLAYER_DEFEATED" }
  | { type: "FORCED_JACKOUT" };

// ============================================================================
// Helper Functions
// ============================================================================

/** Calculate cyberspace stats from base stats */
export function calculateCyberStats(baseStats: BaseStats, deckBonus = 0): CyberStats {
  const integrity = 50 + baseStats.nerve * 5;
  return {
    integrity,
    maxIntegrity: integrity,
    traceResistance: baseStats.perception / 5,
    hackPower: baseStats.control * 1.5,
    surgeRate: baseStats.flow / 20,
    programSlots: 3 + deckBonus,
  };
}

/** Calculate damage with Control scaling */
export function calculateDamage(baseDamage: number, control: number): number {
  return Math.floor(baseDamage * (1 + control * 0.1));
}

/** Get trace level status */
export function getTraceLevel(trace: number): "normal" | "elevated" | "critical" | "maximum" {
  if (trace >= TRACE_THRESHOLDS.maximum) return "maximum";
  if (trace >= TRACE_THRESHOLDS.critical) return "critical";
  if (trace >= TRACE_THRESHOLDS.elevated) return "elevated";
  return "normal";
}

/** Get trace color for UI */
export function getTraceColor(trace: number): string {
  const level = getTraceLevel(trace);
  switch (level) {
    case "normal":
      return "#00ff00";   // Green
    case "elevated":
      return "#ffff00";   // Yellow
    case "critical":
      return "#ff6600";   // Orange
    case "maximum":
      return "#ff0000";   // Red
  }
}

/** Get program by ID */
export function getProgramTemplate(programId: string): ProgramTemplate | undefined {
  return PROGRAM_CATALOG.find((p) => p.id === programId);
}

/** Get ICE tier stats */
export function getIceStats(iceType: ICEType): { hp: number; damage: number } {
  const tier = ICE_TYPE_TIERS[iceType];
  const stats = ICE_TIER_STATS[tier];
  return {
    hp: stats.baseHP,
    damage: stats.baseDamage,
  };
}

// ============================================================================
// Program System Types (Effects-based)
// ============================================================================

/** Program effect targeting */
export type ProgramTargetType = "self" | "single" | "aoe" | "node" | "area";

/** Stat scaling definition */
export type StatScaling = {
  stat: keyof PlayerStats;
  multiplier: number;
};

/** Player stats for program scaling */
export type PlayerStats = {
  control: number;
  perception: number;
  nerve: number;
  flow: number;
};

/** Program effect definition */
export type ProgramEffect =
  | {
      type: "damage";
      target: ProgramTargetType;
      value: number;
      statScaling?: StatScaling;
      ignoreArmor?: boolean;
      radius?: number;
    }
  | {
      type: "execute";
      target: ProgramTargetType;
      threshold?: number;
    }
  | {
      type: "buff";
      target: ProgramTargetType;
      buff: string;
      value: number;
      duration: number;
    }
  | {
      type: "reveal";
      target: ProgramTargetType;
      radius?: number;
    }
  | {
      type: "unlock";
      target: ProgramTargetType;
    }
  | {
      type: "cleanse";
      target: ProgramTargetType;
    }
  | {
      type: "trace_reduce";
      target: ProgramTargetType;
      value: number;
    }
  | {
      type: "ap_boost";
      target: ProgramTargetType;
      value: number;
    }
  | {
      type: "teleport";
      target: ProgramTargetType;
      range?: number;
    };

/** Program definition with effects system */
export type Program = {
  id: string;
  name: string;
  description: string;
  category: ProgramCategory;
  rarity: ProgramRarity;
  apCost: number;
  cooldown: number;
  effects: ProgramEffect[];
  targetType: "self" | "enemy" | "node" | "area";
  range: number;
  icon: string;
};

/** Simplified ICE type for program executor */
export type ICE = {
  id: string;
  name: string;
  type: ICEType;
  currentNodeId: string;
  currentHP: number;
  maxHP: number;
  damage: number;
  armor: number;
  revealed: boolean;
};

/** Simplified cyberspace state for program executor */
export type CyberspaceState = {
  playerNodeId: string;
  currentAP: number;
  programCooldowns: Record<string, number>;
  nodes: Array<CyberNode & { revealed: boolean }>;
  ice: ICE[];
};
