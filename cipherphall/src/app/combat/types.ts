// src/app/combat/types.ts
// Core type definitions for the tactical combat system

import type { BaseStats } from "../gear/types";

// ============================================================================
// Enums & Constants
// ============================================================================

export const COMBAT_PHASES = ["player", "enemy", "environment"] as const;
export type CombatPhase = (typeof COMBAT_PHASES)[number];

export const HEX_TYPES = ["clear", "difficult", "blocked", "cover", "hazard", "objective", "interactable"] as const;
export type HexType = (typeof HEX_TYPES)[number];

export const COVER_TYPES = ["none", "half", "full", "hardened"] as const;
export type CoverType = (typeof COVER_TYPES)[number];

export const UNIT_TYPES = ["player", "ally", "enemy", "summon"] as const;
export type UnitType = (typeof UNIT_TYPES)[number];

export const ENEMY_TIERS = ["grunt", "specialist", "elite", "boss"] as const;
export type EnemyTier = (typeof ENEMY_TIERS)[number];

export const GADGET_TYPES = ["thrown", "deployable", "consumable", "device"] as const;
export type GadgetType = (typeof GADGET_TYPES)[number];

export const ACTION_TYPES = ["move", "attack", "gadget", "overwatch", "interact", "wait"] as const;
export type ActionType = (typeof ACTION_TYPES)[number];

export const STATUS_EFFECTS = ["stunned", "burning", "empDisabled", "poisoned", "slowed", "buffed"] as const;
export type StatusEffect = (typeof STATUS_EFFECTS)[number];

// ============================================================================
// Hex Coordinate System (Axial)
// ============================================================================

/** Axial hex coordinates */
export type HexCoord = {
  q: number; // Column
  r: number; // Row
};

/** Cube hex coordinates (for math) */
export type CubeCoord = {
  x: number;
  y: number;
  z: number;
};

/** World position from hex */
export type HexPosition = {
  x: number;
  y: number;
  z: number;
};

// ============================================================================
// Combat Stats
// ============================================================================

/** Cover bonuses */
export const COVER_BONUSES: Record<CoverType, { dodge: number; damageReduction: number }> = {
  none: { dodge: 0, damageReduction: 0 },
  half: { dodge: 25, damageReduction: 0 },
  full: { dodge: 50, damageReduction: 0 },
  hardened: { dodge: 50, damageReduction: 20 },
};

/** Derived combat stats from base stats */
export type CombatStats = {
  maxHP: number;            // 50 + (Nerve * 5)
  initiative: number;       // 10 + (Flow * 2)
  hitChance: number;        // 60 + (Perception * 1.5)
  dodgeChance: number;      // 5 + (Flow * 1)
  gadgetDamage: number;     // Base + (Control * 0.5)
  moveRange: number;        // 3 + floor(Flow / 10)
  sightRange: number;       // 8 + floor(Perception / 5)
};

/** Calculate combat stats from base stats */
export function calculateCombatStats(stats: BaseStats): CombatStats {
  return {
    maxHP: 50 + stats.nerve * 5,
    initiative: 10 + stats.flow * 2,
    hitChance: 60 + stats.perception * 1.5,
    dodgeChance: 5 + stats.flow,
    gadgetDamage: stats.control * 0.5,
    moveRange: 3 + Math.floor(stats.flow / 10),
    sightRange: 8 + Math.floor(stats.perception / 5),
  };
}

// ============================================================================
// Hex Tile Types
// ============================================================================

/** Hex tile definition */
export type HexTile = {
  coord: HexCoord;
  type: HexType;
  coverType: CoverType;
  elevation: number;
  isDestructible: boolean;
  hazardDamage?: number;
  hazardDuration?: number;
  occupiedBy: string | null;  // Unit ID
};

// ============================================================================
// Unit Types
// ============================================================================

/** Active status effect on unit */
export type ActiveStatusEffect = {
  effect: StatusEffect;
  duration: number;
  source?: string;
  damagePerTurn?: number;
};

/** Base combat unit */
export type CombatUnit = {
  id: string;
  name: string;
  unitType: UnitType;
  position: HexCoord;

  // Stats
  maxHP: number;
  currentHP: number;
  actionPoints: number;
  maxActionPoints: number;
  initiative: number;

  // Combat modifiers
  hitChance: number;
  dodgeChance: number;
  damage: number;
  armor: number;
  moveRange: number;
  attackRange: number;
  sightRange: number;

  // State
  isAlive: boolean;
  hasActed: boolean;
  isInOverwatch: boolean;
  overwatchRange: number;
  statusEffects: ActiveStatusEffect[];

  // Visual
  meshId?: string;
  facing: number; // Rotation in radians
};

/** Player-specific unit data */
export type PlayerUnit = CombatUnit & {
  unitType: "player";
  gadgets: GadgetInstance[];
  baseStats: BaseStats;
};

/** Enemy-specific unit data */
export type EnemyUnit = CombatUnit & {
  unitType: "enemy";
  tier: EnemyTier;
  behaviorType: EnemyBehavior;
  abilities: string[];
  lootTable?: string;
  xpReward: number;
  creditReward: number;
};

/** Ally unit data */
export type AllyUnit = CombatUnit & {
  unitType: "ally";
  hireCost: number;
  abilities: string[];
  aiAssisted: boolean;
};

/** Summoned unit data */
export type SummonUnit = CombatUnit & {
  unitType: "summon";
  summonerId: string;
  duration: number;
  abilities: string[];
};

// ============================================================================
// Enemy Behavior Types
// ============================================================================

export const ENEMY_BEHAVIORS = [
  "aggressive",    // Rush toward player
  "defensive",     // Take cover, shoot from distance
  "flanker",       // Circle around
  "sniper",        // Stay far, overwatch
  "support",       // Buff allies, heal
  "berserker",     // Low HP = more aggressive
] as const;
export type EnemyBehavior = (typeof ENEMY_BEHAVIORS)[number];

// ============================================================================
// Gadget Types
// ============================================================================

/** Gadget template definition */
export type GadgetTemplate = {
  id: string;
  name: string;
  description: string;
  type: GadgetType;
  apCost: number;
  cooldown: number;
  maxCharges: number;

  // Effects
  damage?: number;
  healAmount?: number;
  radius?: number;
  range?: number;
  duration?: number;
  statusEffect?: StatusEffect;

  // Scaling
  statScaling?: {
    stat: keyof BaseStats;
    multiplier: number;
  };

  // Visual
  iconPath?: string;
  meshId?: string;
};

/** Gadget instance in combat */
export type GadgetInstance = {
  templateId: string;
  currentCharges: number;
  cooldownRemaining: number;
};

// ============================================================================
// Action Types
// ============================================================================

/** Move action */
export type MoveAction = {
  type: "move";
  unitId: string;
  path: HexCoord[];
  apCost: number;
};

/** Attack action */
export type AttackAction = {
  type: "attack";
  unitId: string;
  targetId: string;
  hitChance: number;
  damage: number;
  apCost: number;
};

/** Gadget action */
export type GadgetAction = {
  type: "gadget";
  unitId: string;
  gadgetId: string;
  targetCoord?: HexCoord;
  targetUnitId?: string;
  apCost: number;
};

/** Overwatch action */
export type OverwatchAction = {
  type: "overwatch";
  unitId: string;
  range: number;
  apCost: number;
};

/** Any combat action */
export type CombatAction = MoveAction | AttackAction | GadgetAction | OverwatchAction;

// ============================================================================
// Action Results
// ============================================================================

export type ActionResult = {
  success: boolean;
  action: CombatAction;
  damageDealt?: number;
  targetKilled?: boolean;
  statusApplied?: StatusEffect;
  message: string;
};

// ============================================================================
// Encounter Types
// ============================================================================

export const ENCOUNTER_TRIGGERS = ["detection", "playerInitiated", "zone", "environmental"] as const;
export type EncounterTrigger = (typeof ENCOUNTER_TRIGGERS)[number];

export type Encounter = {
  id: string;
  name: string;
  trigger: EncounterTrigger;
  enemies: EnemySpawn[];
  gridSize: { width: number; height: number };
  hexOverrides?: HexOverride[];
  objectiveType: "defeat" | "survive" | "escape" | "protect" | "capture";
  objectiveTarget?: string;
  survivalTurns?: number;
  rewards: EncounterReward;
};

export type EnemySpawn = {
  enemyTemplateId: string;
  position: HexCoord;
  patrol?: HexCoord[];
};

export type HexOverride = {
  coord: HexCoord;
  type: HexType;
  coverType?: CoverType;
  elevation?: number;
};

export type EncounterReward = {
  xp: number;
  credits: number;
  items?: string[];
  gadgets?: string[];
};

// ============================================================================
// Combat State
// ============================================================================

export type CombatState = {
  encounterId: string;
  currentPhase: CombatPhase;
  currentTurn: number;
  activeUnitId: string | null;

  // Grid
  hexGrid: Map<string, HexTile>;
  gridBounds: { minQ: number; maxQ: number; minR: number; maxR: number };

  // Units
  units: Map<string, CombatUnit>;
  turnOrder: string[];  // Unit IDs in initiative order
  turnOrderIndex: number;

  // Deployables (turrets, mines, etc.)
  deployables: Deployable[];

  // Hazards
  hazardZones: HazardZone[];

  // Objective
  objectiveType: Encounter["objectiveType"];
  objectiveProgress: number;
  objectiveTarget: number;

  // Results
  isComplete: boolean;
  isVictory: boolean;
  actionHistory: CombatAction[];
};

export type Deployable = {
  id: string;
  type: string;
  position: HexCoord;
  ownerId: string;
  hp: number;
  duration: number;
  damage?: number;
  range?: number;
};

export type HazardZone = {
  id: string;
  type: "fire" | "gas" | "emp" | "acid";
  hexes: HexCoord[];
  damage: number;
  duration: number;
};

// ============================================================================
// UI State Types
// ============================================================================

export type SelectedAction = {
  type: ActionType;
  gadgetId?: string;
};

export type CombatUIState = {
  selectedUnitId: string | null;
  hoveredHex: HexCoord | null;
  selectedAction: SelectedAction | null;
  validMoveHexes: HexCoord[];
  validTargets: string[];
  attackPreview: AttackPreview | null;
  showTurnOrder: boolean;
  showMinimap: boolean;
  cameraMode: "tactical" | "follow" | "free";
};

export type AttackPreview = {
  targetId: string;
  hitChance: number;
  damage: number;
  coverPenalty: number;
  elevationBonus: number;
};

// ============================================================================
// Combat Events
// ============================================================================

export type CombatEvent =
  | { type: "START_COMBAT"; encounter: Encounter }
  | { type: "SELECT_UNIT"; unitId: string }
  | { type: "SELECT_ACTION"; action: SelectedAction }
  | { type: "EXECUTE_MOVE"; path: HexCoord[] }
  | { type: "EXECUTE_ATTACK"; targetId: string }
  | { type: "EXECUTE_GADGET"; gadgetId: string; target: HexCoord | string }
  | { type: "SET_OVERWATCH" }
  | { type: "END_TURN" }
  | { type: "UNIT_KILLED"; unitId: string }
  | { type: "OBJECTIVE_COMPLETE" }
  | { type: "COMBAT_END"; victory: boolean };
