// src/app/combat/units/unitTypes.ts
// Unit type definitions and factories

import type {
  CombatUnit,
  PlayerUnit,
  EnemyUnit,
  AllyUnit,
  SummonUnit,
  EnemyTier,
  EnemyBehavior,
  HexCoord,
  ActiveStatusEffect,
  GadgetInstance,
} from "../types";
import type { BaseStats } from "../../gear/types";
import { calculateCombatStats } from "../types";

// ============================================================================
// Enemy Templates
// ============================================================================

export type EnemyTemplate = {
  id: string;
  name: string;
  tier: EnemyTier;
  behavior: EnemyBehavior;
  hp: number;
  damage: number;
  armor: number;
  moveRange: number;
  attackRange: number;
  sightRange: number;
  initiative: number;
  abilities: string[];
  xpReward: number;
  creditReward: number;
  meshId?: string;
};

export const ENEMY_TEMPLATES: Record<string, EnemyTemplate> = {
  // Grunt Tier
  street_thug: {
    id: "street_thug",
    name: "Street Thug",
    tier: "grunt",
    behavior: "aggressive",
    hp: 30,
    damage: 10,
    armor: 0,
    moveRange: 4,
    attackRange: 1,
    sightRange: 6,
    initiative: 8,
    abilities: [],
    xpReward: 20,
    creditReward: 15,
    meshId: "enemy_thug",
  },
  corp_guard: {
    id: "corp_guard",
    name: "Corp Guard",
    tier: "grunt",
    behavior: "defensive",
    hp: 40,
    damage: 12,
    armor: 5,
    moveRange: 3,
    attackRange: 4,
    sightRange: 7,
    initiative: 10,
    abilities: ["take_cover"],
    xpReward: 25,
    creditReward: 20,
    meshId: "enemy_guard",
  },
  light_drone: {
    id: "light_drone",
    name: "Light Drone",
    tier: "grunt",
    behavior: "flanker",
    hp: 20,
    damage: 8,
    armor: 0,
    moveRange: 5,
    attackRange: 3,
    sightRange: 8,
    initiative: 14,
    abilities: ["flank"],
    xpReward: 15,
    creditReward: 25,
    meshId: "enemy_drone",
  },

  // Specialist Tier
  netrunner: {
    id: "netrunner",
    name: "Netrunner",
    tier: "specialist",
    behavior: "support",
    hp: 25,
    damage: 8,
    armor: 0,
    moveRange: 3,
    attackRange: 5,
    sightRange: 8,
    initiative: 12,
    abilities: ["hack_gadget", "disable"],
    xpReward: 40,
    creditReward: 35,
  },
  heavy_guard: {
    id: "heavy_guard",
    name: "Heavy Guard",
    tier: "specialist",
    behavior: "defensive",
    hp: 60,
    damage: 15,
    armor: 10,
    moveRange: 2,
    attackRange: 4,
    sightRange: 6,
    initiative: 6,
    abilities: ["suppress"],
    xpReward: 45,
    creditReward: 40,
    meshId: "enemy_heavy",
  },
  sniper: {
    id: "sniper",
    name: "Sniper",
    tier: "specialist",
    behavior: "sniper",
    hp: 30,
    damage: 25,
    armor: 0,
    moveRange: 2,
    attackRange: 8,
    sightRange: 10,
    initiative: 9,
    abilities: ["overwatch"],
    xpReward: 50,
    creditReward: 45,
  },
  tech_specialist: {
    id: "tech_specialist",
    name: "Tech Specialist",
    tier: "specialist",
    behavior: "support",
    hp: 35,
    damage: 10,
    armor: 0,
    moveRange: 3,
    attackRange: 4,
    sightRange: 7,
    initiative: 11,
    abilities: ["deploy_turret", "deploy_drone"],
    xpReward: 50,
    creditReward: 50,
  },

  // Elite Tier
  cyborg_enforcer: {
    id: "cyborg_enforcer",
    name: "Cyborg Enforcer",
    tier: "elite",
    behavior: "berserker",
    hp: 80,
    damage: 20,
    armor: 15,
    moveRange: 3,
    attackRange: 2,
    sightRange: 6,
    initiative: 12,
    abilities: ["charge", "enrage"],
    xpReward: 80,
    creditReward: 70,
    meshId: "enemy_cyborg",
  },
  combat_drone_heavy: {
    id: "combat_drone_heavy",
    name: "Heavy Combat Drone",
    tier: "elite",
    behavior: "aggressive",
    hp: 50,
    damage: 18,
    armor: 10,
    moveRange: 4,
    attackRange: 4,
    sightRange: 8,
    initiative: 13,
    abilities: ["aoe_attack"],
    xpReward: 75,
    creditReward: 80,
  },
  black_ops: {
    id: "black_ops",
    name: "Black Ops Agent",
    tier: "elite",
    behavior: "flanker",
    hp: 45,
    damage: 22,
    armor: 5,
    moveRange: 4,
    attackRange: 3,
    sightRange: 9,
    initiative: 16,
    abilities: ["cloak", "execute"],
    xpReward: 90,
    creditReward: 85,
  },

  // Boss Tier
  corp_commander: {
    id: "corp_commander",
    name: "Corp Commander",
    tier: "boss",
    behavior: "support",
    hp: 150,
    damage: 25,
    armor: 15,
    moveRange: 2,
    attackRange: 5,
    sightRange: 8,
    initiative: 15,
    abilities: ["summon_reinforcements", "rally"],
    xpReward: 200,
    creditReward: 200,
  },
  rogue_ai: {
    id: "rogue_ai",
    name: "Rogue AI Core",
    tier: "boss",
    behavior: "support",
    hp: 200,
    damage: 30,
    armor: 20,
    moveRange: 0,
    attackRange: 6,
    sightRange: 10,
    initiative: 20,
    abilities: ["hack_all", "emp_pulse", "spawn_drones"],
    xpReward: 250,
    creditReward: 250,
  },
  yakuza_boss: {
    id: "yakuza_boss",
    name: "Cyber-Yakuza Boss",
    tier: "boss",
    behavior: "berserker",
    hp: 180,
    damage: 28,
    armor: 10,
    moveRange: 3,
    attackRange: 2,
    sightRange: 7,
    initiative: 14,
    abilities: ["combo_attack", "enrage", "summon_thugs"],
    xpReward: 220,
    creditReward: 220,
  },
};

// ============================================================================
// Ally Templates
// ============================================================================

export type AllyTemplate = {
  id: string;
  name: string;
  hireCost: number;
  hp: number;
  damage: number;
  armor: number;
  moveRange: number;
  attackRange: number;
  abilities: string[];
  meshId?: string;
};

export const ALLY_TEMPLATES: Record<string, AllyTemplate> = {
  street_samurai: {
    id: "street_samurai",
    name: "Street Samurai",
    hireCost: 500,
    hp: 80,
    damage: 18,
    armor: 10,
    moveRange: 4,
    attackRange: 2,
    abilities: ["charge", "cleave"],
    meshId: "ally_samurai",
  },
  tech_support: {
    id: "tech_support",
    name: "Tech Support",
    hireCost: 400,
    hp: 40,
    damage: 8,
    armor: 0,
    moveRange: 3,
    attackRange: 4,
    abilities: ["deploy_turret", "repair"],
  },
  medic: {
    id: "medic",
    name: "Combat Medic",
    hireCost: 450,
    hp: 50,
    damage: 10,
    armor: 5,
    moveRange: 3,
    attackRange: 3,
    abilities: ["heal", "revive", "buff"],
    meshId: "ally_medic",
  },
  hacker: {
    id: "hacker",
    name: "Hacker",
    hireCost: 500,
    hp: 35,
    damage: 8,
    armor: 0,
    moveRange: 3,
    attackRange: 5,
    abilities: ["disable", "jam", "scan"],
  },
};

// ============================================================================
// Unit Factories
// ============================================================================

let unitIdCounter = 0;

export function generateUnitId(): string {
  return `unit_${++unitIdCounter}`;
}

export function resetUnitIdCounter(): void {
  unitIdCounter = 0;
}

/** Create player combat unit from base stats */
export function createPlayerUnit(
  baseStats: BaseStats,
  position: HexCoord,
  gadgets: GadgetInstance[] = []
): PlayerUnit {
  const combatStats = calculateCombatStats(baseStats);

  return {
    id: "player",
    name: "Runner",
    unitType: "player",
    position,
    maxHP: combatStats.maxHP,
    currentHP: combatStats.maxHP,
    actionPoints: 2,
    maxActionPoints: 2,
    initiative: combatStats.initiative,
    hitChance: combatStats.hitChance,
    dodgeChance: combatStats.dodgeChance,
    damage: 15 + Math.floor(baseStats.control * 0.5),
    armor: 0,
    moveRange: combatStats.moveRange,
    attackRange: 4,
    sightRange: combatStats.sightRange,
    isAlive: true,
    hasActed: false,
    isInOverwatch: false,
    overwatchRange: 4,
    statusEffects: [],
    facing: 0,
    gadgets,
    baseStats,
  };
}

/** Create enemy unit from template */
export function createEnemyUnit(
  templateId: string,
  position: HexCoord
): EnemyUnit | null {
  const template = ENEMY_TEMPLATES[templateId];
  if (!template) return null;

  return {
    id: generateUnitId(),
    name: template.name,
    unitType: "enemy",
    position,
    maxHP: template.hp,
    currentHP: template.hp,
    actionPoints: 2,
    maxActionPoints: 2,
    initiative: template.initiative,
    hitChance: 60,
    dodgeChance: 5,
    damage: template.damage,
    armor: template.armor,
    moveRange: template.moveRange,
    attackRange: template.attackRange,
    sightRange: template.sightRange,
    isAlive: true,
    hasActed: false,
    isInOverwatch: false,
    overwatchRange: template.attackRange,
    statusEffects: [],
    facing: 0,
    tier: template.tier,
    behaviorType: template.behavior,
    abilities: template.abilities,
    meshId: template.meshId,
    xpReward: template.xpReward,
    creditReward: template.creditReward,
  };
}

/** Create ally unit from template */
export function createAllyUnit(
  templateId: string,
  position: HexCoord
): AllyUnit | null {
  const template = ALLY_TEMPLATES[templateId];
  if (!template) return null;

  return {
    id: generateUnitId(),
    name: template.name,
    unitType: "ally",
    position,
    maxHP: template.hp,
    currentHP: template.hp,
    actionPoints: 2,
    maxActionPoints: 2,
    initiative: 12,
    hitChance: 65,
    dodgeChance: 10,
    damage: template.damage,
    armor: template.armor,
    moveRange: template.moveRange,
    attackRange: template.attackRange,
    sightRange: 7,
    isAlive: true,
    hasActed: false,
    isInOverwatch: false,
    overwatchRange: template.attackRange,
    statusEffects: [],
    facing: 0,
    hireCost: template.hireCost,
    abilities: template.abilities,
    aiAssisted: true,
    meshId: template.meshId,
  };
}

/** Create summoned unit */
export function createSummonUnit(
  type: "turret" | "drone" | "hologram",
  position: HexCoord,
  summonerId: string,
  duration: number
): SummonUnit {
  const configs: Record<string, Partial<SummonUnit>> = {
    turret: {
      name: "Combat Turret",
      maxHP: 30,
      damage: 12,
      moveRange: 0,
      attackRange: 4,
      abilities: ["overwatch", "suppress"],
    },
    drone: {
      name: "Combat Drone",
      maxHP: 20,
      damage: 10,
      moveRange: 4,
      attackRange: 3,
      abilities: ["scout"],
    },
    hologram: {
      name: "Decoy Hologram",
      maxHP: 1,
      damage: 0,
      moveRange: 0,
      attackRange: 0,
      abilities: ["taunt"],
    },
  };

  const config = configs[type];

  return {
    id: generateUnitId(),
    name: config.name || "Summon",
    unitType: "summon",
    position,
    maxHP: config.maxHP || 20,
    currentHP: config.maxHP || 20,
    actionPoints: 1,
    maxActionPoints: 1,
    initiative: 5,
    hitChance: 60,
    dodgeChance: 0,
    damage: config.damage || 0,
    armor: 0,
    moveRange: config.moveRange || 0,
    attackRange: config.attackRange || 0,
    sightRange: 6,
    isAlive: true,
    hasActed: false,
    isInOverwatch: type === "turret",
    overwatchRange: config.attackRange || 0,
    statusEffects: [],
    facing: 0,
    summonerId,
    duration,
    abilities: config.abilities || [],
  };
}

// ============================================================================
// Unit Helpers
// ============================================================================

/** Check if unit is alive */
export function isUnitAlive(unit: CombatUnit): boolean {
  return unit.isAlive && unit.currentHP > 0;
}

/** Check if unit can act */
export function canUnitAct(unit: CombatUnit): boolean {
  return isUnitAlive(unit) && unit.actionPoints > 0 && !unit.hasActed;
}

/** Get unit health percentage */
export function getUnitHealthPercent(unit: CombatUnit): number {
  return (unit.currentHP / unit.maxHP) * 100;
}

/** Apply damage to unit */
export function applyDamageToUnit(
  unit: CombatUnit,
  damage: number
): { finalDamage: number; killed: boolean } {
  const finalDamage = Math.max(0, damage - unit.armor);
  unit.currentHP = Math.max(0, unit.currentHP - finalDamage);

  if (unit.currentHP <= 0) {
    unit.isAlive = false;
    return { finalDamage, killed: true };
  }

  return { finalDamage, killed: false };
}

/** Heal unit */
export function healUnit(unit: CombatUnit, amount: number): number {
  const previousHP = unit.currentHP;
  unit.currentHP = Math.min(unit.maxHP, unit.currentHP + amount);
  return unit.currentHP - previousHP;
}

/** Add status effect to unit */
export function addStatusEffect(
  unit: CombatUnit,
  effect: ActiveStatusEffect
): void {
  // Check for existing effect of same type
  const existing = unit.statusEffects.find((e) => e.effect === effect.effect);
  if (existing) {
    // Refresh duration
    existing.duration = Math.max(existing.duration, effect.duration);
  } else {
    unit.statusEffects.push(effect);
  }
}

/** Remove status effect from unit */
export function removeStatusEffect(
  unit: CombatUnit,
  effectType: string
): void {
  unit.statusEffects = unit.statusEffects.filter((e) => e.effect !== effectType);
}

/** Tick status effects at turn start */
export function tickStatusEffects(unit: CombatUnit): { damage: number; expiredEffects: string[] } {
  let damage = 0;
  const expiredEffects: string[] = [];

  for (const effect of unit.statusEffects) {
    // Apply damage over time
    if (effect.damagePerTurn) {
      damage += effect.damagePerTurn;
    }

    // Decrement duration
    effect.duration--;

    if (effect.duration <= 0) {
      expiredEffects.push(effect.effect);
    }
  }

  // Remove expired effects
  unit.statusEffects = unit.statusEffects.filter((e) => e.duration > 0);

  return { damage, expiredEffects };
}

/** Calculate turn order based on initiative */
export function calculateTurnOrder(units: CombatUnit[]): string[] {
  return units
    .filter((u) => isUnitAlive(u))
    .sort((a, b) => b.initiative - a.initiative)
    .map((u) => u.id);
}
