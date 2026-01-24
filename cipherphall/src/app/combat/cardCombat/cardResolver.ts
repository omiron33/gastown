// src/app/combat/cardCombat/cardResolver.ts
// Card effect resolution for combat

import type {
  CardCombatState,
  CardPlay,
  CardPlayResult,
  PendingAttack,
  BlockResult,
} from "./types";
import type { Card, CardEffect, CardInstance } from "../../cards/types";
import type { CombatUnit, HexCoord, HexTile } from "../types";
import { hexDistance, hexKey } from "../grid/hexGrid";
import { findPath } from "../grid/pathfinding";
import { hasLineOfSight } from "../grid/lineOfSight";
import { playCard } from "../../cards/handManager";

// ============================================================================
// Card Play Validation
// ============================================================================

export type ValidationResult = {
  valid: boolean;
  reasons: string[];
};

/** Validate a card can be played with given targets */
export function validateCardPlay(
  state: CardCombatState,
  cardInstance: CardInstance,
  card: Card,
  targetHex?: HexCoord,
  targetUnitId?: string
): ValidationResult {
  const reasons: string[] = [];

  // Check card is in hand
  const inHand = state.playerDeck.hand.some(
    (c) => c.instanceId === cardInstance.instanceId
  );
  if (!inHand) {
    reasons.push("Card is not in hand");
  }

  // Check targeting requirements
  switch (card.targeting.type) {
    case "self":
      // No target needed
      break;

    case "ally":
    case "enemy":
      if (!targetUnitId) {
        reasons.push("Card requires a unit target");
      } else {
        const targetUnit = findUnit(state, targetUnitId);
        if (!targetUnit) {
          reasons.push("Target unit not found");
        } else if (card.targeting.type === "enemy" && targetUnit.unitType === "player") {
          reasons.push("Must target an enemy");
        } else if (card.targeting.type === "ally" && targetUnit.unitType === "enemy") {
          reasons.push("Must target an ally");
        } else if (card.targeting.range !== undefined) {
          const distance = hexDistance(state.playerUnit.position, targetUnit.position);
          if (distance > card.targeting.range) {
            reasons.push("Target is out of range");
          }
        }
      }
      break;

    case "none":
      // No targeting required
      break;

    case "hex":
      if (!targetHex) {
        reasons.push("Card requires a hex target");
      } else if (card.targeting.range !== undefined) {
        const distance = hexDistance(state.playerUnit.position, targetHex);
        if (distance > card.targeting.range) {
          reasons.push("Hex is out of range");
        }
      }
      break;

    case "direction":
      // Direction cards use targetHex as direction indicator
      break;
  }

  // Check line of sight for ranged cards
  if (
    card.targeting.requiresLOS &&
    targetHex &&
    !hasLineOfSight(state.playerUnit.position, targetHex, state.hexGrid)
  ) {
    reasons.push("No line of sight to target");
  }

  return {
    valid: reasons.length === 0,
    reasons,
  };
}

// ============================================================================
// Card Resolution
// ============================================================================

/** Resolve a card play and return the result */
export function resolveCardPlay(
  state: CardCombatState,
  cardPlay: CardPlay
): { newState: CardCombatState; result: CardPlayResult } {
  let result: CardPlayResult = {
    success: true,
    cardPlay,
    message: `${cardPlay.card.name} played`,
  };

  let newState = { ...state };

  // Remove card from hand
  const deckUpdate =
    cardPlay.playedBy === "player"
      ? playCard(state.playerDeck, cardPlay.cardInstanceId)
      : playCardFromEnemy(state, cardPlay);

  if (cardPlay.playedBy === "player") {
    newState.playerDeck = deckUpdate.newState;
  }

  // Resolve each effect on the card
  for (const effect of cardPlay.card.effects) {
    const effectResult = resolveEffect(newState, cardPlay, effect);
    newState = effectResult.newState;

    // Merge effect results
    if (effectResult.damageDealt) {
      result.damageDealt = (result.damageDealt ?? 0) + effectResult.damageDealt;
    }
    if (effectResult.hexesMoved) {
      result.hexesMoved = effectResult.hexesMoved;
    }
    if (effectResult.statusApplied) {
      result.statusApplied = effectResult.statusApplied;
    }
    if (effectResult.targetKilled) {
      result.targetKilled = true;
    }
  }

  return { newState, result };
}

/** Resolve a single effect */
function resolveEffect(
  state: CardCombatState,
  cardPlay: CardPlay,
  effect: CardEffect
): {
  newState: CardCombatState;
  damageDealt?: number;
  hexesMoved?: HexCoord[];
  statusApplied?: string;
  targetKilled?: boolean;
} {
  switch (effect.type) {
    case "move":
      return resolveMovementEffect(state, cardPlay, effect);

    case "damage":
      return resolveDamageEffect(state, cardPlay, effect);

    case "block":
      // Block effects are handled reactively, not proactively
      return { newState: state };

    case "armor":
      return resolveArmorEffect(state, cardPlay, effect);

    case "status":
      return resolveStatusEffect(state, cardPlay, effect);

    case "summon":
      return resolveSummonEffect(state, cardPlay, effect);

    case "buff":
      return resolveBuffEffect(state, cardPlay, effect);

    case "draw":
      return resolveDrawEffect(state, cardPlay, effect);

    case "heal":
      return resolveHealEffect(state, cardPlay, effect);

    case "displace":
      return resolveDisplaceEffect(state, cardPlay, effect);

    default:
      return { newState: state };
  }
}

// ============================================================================
// Effect Resolvers
// ============================================================================

/** Resolve movement effect */
function resolveMovementEffect(
  state: CardCombatState,
  cardPlay: CardPlay,
  effect: { type: "move"; distance: number; canDash?: boolean; teleport?: boolean }
): { newState: CardCombatState; hexesMoved?: HexCoord[] } {
  if (!cardPlay.targetHex) {
    return { newState: state };
  }

  const unitId = cardPlay.playedBy === "player"
    ? state.playerUnit.id
    : state.enemyUnits[state.activeEnemyIndex]?.id;

  const unit = findUnit(state, unitId ?? "");
  if (!unit) return { newState: state };

  // Find path to target
  const pathResult = findPath(
    unit.position,
    cardPlay.targetHex,
    state.hexGrid,
    effect.distance
  );

  if (!pathResult.found || pathResult.path.length === 0) {
    return { newState: state };
  }

  // Limit path to card's movement value
  const limitedPath = pathResult.path.slice(0, effect.distance + 1);
  const finalHex = limitedPath[limitedPath.length - 1];

  // Update unit position
  const newState = updateUnitPosition(state, unitId ?? "", finalHex);

  return {
    newState,
    hexesMoved: limitedPath,
  };
}

/** Resolve damage effect */
function resolveDamageEffect(
  state: CardCombatState,
  cardPlay: CardPlay,
  effect: { type: "damage"; amount: number; damageType: string }
): { newState: CardCombatState; damageDealt?: number; targetKilled?: boolean } {
  if (!cardPlay.targetUnitId) {
    return { newState: state };
  }

  const targetUnit = findUnit(state, cardPlay.targetUnitId);
  if (!targetUnit || !targetUnit.isAlive) {
    return { newState: state };
  }

  // Calculate damage (could factor in armor here)
  let damage = effect.amount;

  // Apply armor reduction
  if (effect.damageType !== "true") {
    damage = Math.max(0, damage - targetUnit.armor);
  }

  // Apply damage
  const newHP = Math.max(0, targetUnit.currentHP - damage);
  const killed = newHP <= 0;

  const newState = updateUnitHP(state, cardPlay.targetUnitId, newHP, killed);

  return {
    newState,
    damageDealt: damage,
    targetKilled: killed,
  };
}

/** Resolve armor effect (adds temporary armor) */
function resolveArmorEffect(
  state: CardCombatState,
  cardPlay: CardPlay,
  effect: { type: "armor"; amount: number; duration?: number }
): { newState: CardCombatState } {
  const unitId = cardPlay.playedBy === "player"
    ? state.playerUnit.id
    : cardPlay.targetUnitId ?? state.enemyUnits[state.activeEnemyIndex]?.id;

  if (!unitId) return { newState: state };

  // Add armor to unit
  const newState = updateUnitArmor(state, unitId, effect.amount);

  return { newState };
}

/** Resolve status effect */
function resolveStatusEffect(
  state: CardCombatState,
  cardPlay: CardPlay,
  effect: { type: "status"; statusId: string; duration: number; stacks?: number; isDebuff: boolean }
): { newState: CardCombatState; statusApplied?: string } {
  if (!cardPlay.targetUnitId) {
    return { newState: state };
  }

  // Add status to target (simplified - would need full status system)
  return {
    newState: state,
    statusApplied: effect.statusId,
  };
}

/** Resolve summon effect */
function resolveSummonEffect(
  state: CardCombatState,
  cardPlay: CardPlay,
  effect: { type: "summon"; summonId: string; count: number; duration?: number }
): { newState: CardCombatState } {
  // Summon would create a new unit at target hex
  // Simplified for now
  return { newState: state };
}

/** Resolve buff effect */
function resolveBuffEffect(
  state: CardCombatState,
  cardPlay: CardPlay,
  effect: { type: "buff"; statMod: Partial<Record<string, number>>; duration: number }
): { newState: CardCombatState } {
  // Apply stat modifications (simplified)
  return { newState: state };
}

/** Resolve draw effect */
function resolveDrawEffect(
  state: CardCombatState,
  cardPlay: CardPlay,
  effect: { type: "draw"; count: number }
): { newState: CardCombatState } {
  // Draw additional cards
  // This would integrate with handManager
  return { newState: state };
}

/** Resolve heal effect */
function resolveHealEffect(
  state: CardCombatState,
  cardPlay: CardPlay,
  effect: { type: "heal"; amount: number }
): { newState: CardCombatState } {
  const unitId = cardPlay.playedBy === "player"
    ? state.playerUnit.id
    : cardPlay.targetUnitId ?? state.enemyUnits[state.activeEnemyIndex]?.id;

  if (!unitId) return { newState: state };

  const unit = findUnit(state, unitId);
  if (!unit) return { newState: state };

  const newHP = Math.min(unit.maxHP, unit.currentHP + effect.amount);
  const newState = updateUnitHP(state, unitId, newHP, false);

  return { newState };
}

/** Resolve displace effect (push/pull) */
function resolveDisplaceEffect(
  state: CardCombatState,
  cardPlay: CardPlay,
  effect: { type: "displace"; direction: "push" | "pull"; distance: number }
): { newState: CardCombatState } {
  // Push or pull target unit
  // Simplified for now
  return { newState: state };
}

// ============================================================================
// Block Resolution
// ============================================================================

/** Create a pending attack that can be blocked */
export function createPendingAttack(
  state: CardCombatState,
  attackerUnitId: string,
  defenderUnitId: string,
  card: Card,
  baseDamage: number
): CardCombatState {
  const pendingAttack: PendingAttack = {
    attackerUnitId,
    defenderUnitId,
    card,
    baseDamage,
    attackTimestamp: Date.now(),
  };

  return {
    ...state,
    pendingAttack,
    awaitingBlockResponse: true,
  };
}

/** Resolve a block attempt */
export function resolveBlock(
  state: CardCombatState,
  blockCardInstance: CardInstance | null,
  blockCard: Card | null
): { newState: CardCombatState; result: BlockResult } {
  if (!state.pendingAttack) {
    return {
      newState: state,
      result: {
        attempted: false,
        damageBlocked: 0,
        damageRemaining: 0,
        fullBlock: false,
      },
    };
  }

  const { baseDamage } = state.pendingAttack;

  // No block attempted
  if (!blockCardInstance || !blockCard) {
    return {
      newState: {
        ...state,
        pendingAttack: null,
        awaitingBlockResponse: false,
      },
      result: {
        attempted: false,
        damageBlocked: 0,
        damageRemaining: baseDamage,
        fullBlock: false,
      },
    };
  }

  // Find block effect on card
  const blockEffect = blockCard.effects.find((e) => e.type === "block");
  if (!blockEffect || blockEffect.type !== "block") {
    return {
      newState: {
        ...state,
        pendingAttack: null,
        awaitingBlockResponse: false,
      },
      result: {
        attempted: true,
        blockCardId: blockCardInstance.instanceId,
        blockValue: 0,
        damageBlocked: 0,
        damageRemaining: baseDamage,
        fullBlock: false,
      },
    };
  }

  // Roll for block (simplified - could add dice rolling)
  const blockValue = blockEffect.chance;
  const rollSucceeded = Math.random() * 100 < blockValue;

  let damageBlocked = 0;
  let damageRemaining = baseDamage;

  if (rollSucceeded) {
    // Full block
    damageBlocked = baseDamage;
    damageRemaining = 0;
  }

  // Remove block card from defender's hand
  let newState = { ...state };
  if (state.pendingAttack.defenderUnitId === state.playerUnit.id) {
    newState.playerDeck = playCard(
      state.playerDeck,
      blockCardInstance.instanceId
    ).newState;
  }

  return {
    newState: {
      ...newState,
      pendingAttack: null,
      awaitingBlockResponse: false,
    },
    result: {
      attempted: true,
      blockCardId: blockCardInstance.instanceId,
      blockValue,
      damageBlocked,
      damageRemaining,
      fullBlock: damageRemaining === 0,
    },
  };
}

// ============================================================================
// Helper Functions
// ============================================================================

/** Find a unit by ID */
function findUnit(
  state: CardCombatState,
  unitId: string
): CombatUnit | null {
  if (state.playerUnit.id === unitId) {
    return state.playerUnit;
  }
  return state.enemyUnits.find((e) => e.id === unitId) ?? null;
}

/** Update unit position */
function updateUnitPosition(
  state: CardCombatState,
  unitId: string,
  newPosition: HexCoord
): CardCombatState {
  if (state.playerUnit.id === unitId) {
    return {
      ...state,
      playerUnit: {
        ...state.playerUnit,
        position: newPosition,
      },
    };
  }

  const newEnemies = state.enemyUnits.map((e) =>
    e.id === unitId ? { ...e, position: newPosition } : e
  );

  return {
    ...state,
    enemyUnits: newEnemies,
  };
}

/** Update unit HP */
function updateUnitHP(
  state: CardCombatState,
  unitId: string,
  newHP: number,
  killed: boolean
): CardCombatState {
  if (state.playerUnit.id === unitId) {
    return {
      ...state,
      playerUnit: {
        ...state.playerUnit,
        currentHP: newHP,
        isAlive: !killed,
      },
    };
  }

  const newEnemies = state.enemyUnits.map((e) =>
    e.id === unitId ? { ...e, currentHP: newHP, isAlive: !killed } : e
  );

  return {
    ...state,
    enemyUnits: newEnemies,
  };
}

/** Update unit armor */
function updateUnitArmor(
  state: CardCombatState,
  unitId: string,
  armorBonus: number
): CardCombatState {
  if (state.playerUnit.id === unitId) {
    return {
      ...state,
      playerUnit: {
        ...state.playerUnit,
        armor: state.playerUnit.armor + armorBonus,
      },
    };
  }

  const newEnemies = state.enemyUnits.map((e) =>
    e.id === unitId ? { ...e, armor: e.armor + armorBonus } : e
  );

  return {
    ...state,
    enemyUnits: newEnemies,
  };
}

/** Play card from enemy's deck */
function playCardFromEnemy(
  state: CardCombatState,
  cardPlay: CardPlay
): { newState: typeof state.playerDeck } {
  // Get the active enemy's deck
  const activeEnemy = state.enemyUnits[state.activeEnemyIndex];
  if (!activeEnemy) {
    return { newState: state.playerDeck }; // Fallback
  }

  const enemyDeck = state.enemyDecks.get(activeEnemy.id);
  if (!enemyDeck) {
    return { newState: state.playerDeck };
  }

  return playCard(enemyDeck, cardPlay.cardInstanceId);
}
