// src/app/cards/effects.ts
// Card effect resolution logic

import type {
  Card,
  CardEffect,
  MoveEffect,
  DamageEffect,
  BlockEffect,
  ArmorEffect,
  StatusEffect,
  SummonEffect,
  BuffEffect,
  DrawEffect,
  HealEffect,
  DisplaceEffect,
} from "./types";
import type { HexCoord } from "../combat/types";

// ============================================================================
// Effect Resolution Context
// ============================================================================

/** Context for resolving card effects */
export type EffectContext = {
  /** Source unit ID */
  sourceId: string;

  /** Target unit ID (if applicable) */
  targetId?: string;

  /** Target hex (if applicable) */
  targetHex?: HexCoord;

  /** Current game state reference */
  gameState: GameStateRef;
};

/** Minimal game state interface for effect resolution */
export type GameStateRef = {
  /** Get unit position */
  getUnitPosition: (unitId: string) => HexCoord | undefined;

  /** Get unit HP */
  getUnitHP: (unitId: string) => number;

  /** Get unit max HP */
  getUnitMaxHP: (unitId: string) => number;

  /** Get unit armor */
  getUnitArmor: (unitId: string) => number;

  /** Get distance between units */
  getDistance: (unitA: string, unitB: string) => number;

  /** Check line of sight */
  hasLineOfSight: (from: HexCoord, to: HexCoord) => boolean;

  /** Get units in AOE */
  getUnitsInRadius: (center: HexCoord, radius: number) => string[];
};

// ============================================================================
// Effect Result Types
// ============================================================================

export type EffectResult =
  | MoveResult
  | DamageResult
  | BlockResult
  | ArmorResult
  | StatusResult
  | SummonResult
  | BuffResult
  | DrawResult
  | HealResult
  | DisplaceResult;

export type MoveResult = {
  type: "move";
  unitId: string;
  fromHex: HexCoord;
  toHex: HexCoord;
  path: HexCoord[];
};

export type DamageResult = {
  type: "damage";
  targetId: string;
  rawDamage: number;
  armorReduced: number;
  finalDamage: number;
  remainingHP: number;
  killed: boolean;
};

export type BlockResult = {
  type: "block";
  targetId: string;
  blocked: boolean;
  damageBlocked?: number;
  rollResult?: number;
};

export type ArmorResult = {
  type: "armor";
  targetId: string;
  armorGained: number;
  duration?: number;
};

export type StatusResult = {
  type: "status";
  targetId: string;
  statusId: string;
  duration: number;
  isDebuff: boolean;
};

export type SummonResult = {
  type: "summon";
  summonId: string;
  summonUnitId: string;
  position: HexCoord;
  duration?: number;
};

export type BuffResult = {
  type: "buff";
  targetId: string;
  statMods: Record<string, number>;
  duration: number;
};

export type DrawResult = {
  type: "draw";
  cardsDrawn: string[];
};

export type HealResult = {
  type: "heal";
  targetId: string;
  healAmount: number;
  newHP: number;
  overhealed: number;
};

export type DisplaceResult = {
  type: "displace";
  targetId: string;
  fromHex: HexCoord;
  toHex: HexCoord;
  direction: "push" | "pull";
};

// ============================================================================
// Effect Validators
// ============================================================================

/** Check if a move effect is valid */
export function validateMoveEffect(
  effect: MoveEffect,
  context: EffectContext,
  targetHex: HexCoord
): { valid: boolean; reason?: string } {
  const sourcePos = context.gameState.getUnitPosition(context.sourceId);
  if (!sourcePos) {
    return { valid: false, reason: "Source unit not found" };
  }

  // Check if target hex is in range
  const distance = Math.abs(sourcePos.q - targetHex.q) +
    Math.abs(sourcePos.r - targetHex.r) +
    Math.abs(-sourcePos.q - sourcePos.r - (-targetHex.q - targetHex.r));
  const hexDist = distance / 2;

  if (hexDist > effect.distance) {
    return { valid: false, reason: "Target hex out of range" };
  }

  // For teleport, check LOS
  if (effect.teleport) {
    if (!context.gameState.hasLineOfSight(sourcePos, targetHex)) {
      return { valid: false, reason: "No line of sight for teleport" };
    }
  }

  return { valid: true };
}

/** Check if a damage effect is valid */
export function validateDamageEffect(
  effect: DamageEffect,
  context: EffectContext
): { valid: boolean; reason?: string } {
  if (!context.targetId) {
    return { valid: false, reason: "No target specified" };
  }

  const sourcePos = context.gameState.getUnitPosition(context.sourceId);
  const targetPos = context.gameState.getUnitPosition(context.targetId);

  if (!sourcePos || !targetPos) {
    return { valid: false, reason: "Unit positions not found" };
  }

  return { valid: true };
}

// ============================================================================
// Effect Resolvers
// ============================================================================

/** Resolve a damage effect */
export function resolveDamageEffect(
  effect: DamageEffect,
  context: EffectContext
): DamageResult | null {
  if (!context.targetId) return null;

  const targetHP = context.gameState.getUnitHP(context.targetId);
  const targetArmor = context.gameState.getUnitArmor(context.targetId);

  // Calculate armor reduction (piercing ignores some armor)
  const effectiveArmor = Math.max(0, targetArmor - (effect.piercing ?? 0));
  const armorReduced = Math.min(effectiveArmor, effect.amount);
  const finalDamage = Math.max(0, effect.amount - armorReduced);

  const remainingHP = targetHP - finalDamage;
  const killed = remainingHP <= 0;

  return {
    type: "damage",
    targetId: context.targetId,
    rawDamage: effect.amount,
    armorReduced,
    finalDamage,
    remainingHP: Math.max(0, remainingHP),
    killed,
  };
}

/** Resolve a block effect */
export function resolveBlockEffect(
  effect: BlockEffect,
  incomingDamage: number
): BlockResult {
  // Roll for block
  const roll = Math.random() * 100;
  const blocked = roll < effect.chance;

  if (blocked) {
    const damageBlocked = effect.damageReduction
      ? Math.min(incomingDamage, effect.damageReduction)
      : incomingDamage;

    return {
      type: "block",
      targetId: "", // Filled by caller
      blocked: true,
      damageBlocked,
      rollResult: roll,
    };
  }

  return {
    type: "block",
    targetId: "",
    blocked: false,
    rollResult: roll,
  };
}

/** Resolve a heal effect */
export function resolveHealEffect(
  effect: HealEffect,
  context: EffectContext
): HealResult {
  const targetId = context.targetId ?? context.sourceId;
  const currentHP = context.gameState.getUnitHP(targetId);
  const maxHP = context.gameState.getUnitMaxHP(targetId);

  const healAmount = effect.amount;
  const newHP = Math.min(maxHP, currentHP + healAmount);
  const overhealed = Math.max(0, currentHP + healAmount - maxHP);

  return {
    type: "heal",
    targetId,
    healAmount: newHP - currentHP,
    newHP,
    overhealed,
  };
}

// ============================================================================
// Card Play Validation
// ============================================================================

/** Validate that a card can be played with the given target */
export function validateCardPlay(
  card: Card,
  context: EffectContext
): { valid: boolean; reasons: string[] } {
  const reasons: string[] = [];

  // Check targeting requirements
  const targeting = card.targeting;

  switch (targeting.type) {
    case "none":
    case "self":
      // Always valid
      break;

    case "enemy":
    case "ally":
      if (!context.targetId) {
        reasons.push("Card requires a target unit");
      }
      break;

    case "hex":
      if (!context.targetHex) {
        reasons.push("Card requires a target hex");
      }
      break;
  }

  // Check range if applicable
  if (targeting.range && context.targetHex) {
    const sourcePos = context.gameState.getUnitPosition(context.sourceId);
    if (sourcePos) {
      const dist = Math.max(
        Math.abs(sourcePos.q - context.targetHex.q),
        Math.abs(sourcePos.r - context.targetHex.r),
        Math.abs(
          -sourcePos.q - sourcePos.r - (-context.targetHex.q - context.targetHex.r)
        )
      );
      if (dist > targeting.range) {
        reasons.push(`Target out of range (max ${targeting.range})`);
      }
      if (targeting.minRange && dist < targeting.minRange) {
        reasons.push(`Target too close (min ${targeting.minRange})`);
      }
    }
  }

  // Check LOS if required
  if (targeting.requiresLOS && context.targetHex) {
    const sourcePos = context.gameState.getUnitPosition(context.sourceId);
    if (sourcePos && !context.gameState.hasLineOfSight(sourcePos, context.targetHex)) {
      reasons.push("No line of sight to target");
    }
  }

  return {
    valid: reasons.length === 0,
    reasons,
  };
}

// ============================================================================
// Effect Description Helpers
// ============================================================================

/** Generate a human-readable description of an effect */
export function getEffectDescription(effect: CardEffect): string {
  switch (effect.type) {
    case "move":
      if (effect.teleport) {
        return `Teleport up to ${effect.distance} hexes`;
      }
      if (effect.canDash) {
        return `Move up to ${effect.distance} hexes (ignores difficult terrain)`;
      }
      return `Move up to ${effect.distance} hexes`;

    case "damage":
      let dmgDesc = `Deal ${effect.amount} ${effect.damageType} damage`;
      if (effect.piercing) {
        dmgDesc += ` (piercing ${effect.piercing})`;
      }
      if (effect.aoe) {
        dmgDesc += " (area)";
      }
      return dmgDesc;

    case "block":
      return `${effect.chance}% chance to block`;

    case "armor":
      if (effect.duration) {
        return `+${effect.amount} armor for ${effect.duration} turns`;
      }
      return `+${effect.amount} armor`;

    case "status":
      return `Apply ${effect.statusId} for ${effect.duration} turns`;

    case "summon":
      return `Summon ${effect.summonId}`;

    case "buff":
      const mods = Object.entries(effect.statMod)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => `+${v} ${k}`)
        .join(", ");
      return `${mods} for ${effect.duration} turns`;

    case "draw":
      return `Draw ${effect.count} card${effect.count > 1 ? "s" : ""}`;

    case "heal":
      return `Restore ${effect.amount} HP`;

    case "displace":
      return `${effect.direction === "push" ? "Push" : "Pull"} ${effect.distance} hexes`;

    default: {
      // Exhaustiveness check - this should never be reached
      const _exhaustive: never = effect;
      return `Unknown effect`;
    }
  }
}
