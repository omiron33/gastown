// src/app/combat/cardCombat/enemyCardAI.ts
// Enemy AI for card-based combat

import type { CardCombatState, CardPlay } from "./types";
import type { Card, CardInstance, DeckState } from "../../cards/types";
import type { CombatUnit, HexCoord, EnemyBehavior } from "../types";
import { hexDistance } from "../grid/hexGrid";
import { hasLineOfSight } from "../grid/lineOfSight";
import { getValidTargets, getMovementPath, TargetingContext } from "./targeting";
import { getCard } from "../../cards/cardRegistry";

// ============================================================================
// Types
// ============================================================================

export type AIDecision = {
  action: "play_card" | "pass";
  cardPlay?: CardPlay;
  priority: number;
  reason: string;
};

export type CardEvaluation = {
  card: Card;
  instance: CardInstance;
  score: number;
  targetHex?: HexCoord;
  targetUnitId?: string;
  reason: string;
};

// ============================================================================
// Main AI Decision Function
// ============================================================================

/** Get AI decision for enemy's turn */
export function getEnemyCardDecision(
  state: CardCombatState,
  enemy: CombatUnit,
  enemyDeck: DeckState,
  behavior: EnemyBehavior = "aggressive"
): AIDecision {
  // Get cards in hand
  const hand = enemyDeck.hand;

  if (hand.length === 0) {
    return {
      action: "pass",
      priority: 0,
      reason: "No cards in hand",
    };
  }

  // Evaluate each card
  const evaluations: CardEvaluation[] = [];

  for (const instance of hand) {
    const card = getCard(instance.cardId);
    if (!card) continue;

    const evaluation = evaluateCard(state, enemy, card, instance, behavior);
    if (evaluation.score > 0) {
      evaluations.push(evaluation);
    }
  }

  // Sort by score (highest first)
  evaluations.sort((a, b) => b.score - a.score);

  // If no good plays, consider passing
  if (evaluations.length === 0 || evaluations[0].score < getPassThreshold(behavior)) {
    return {
      action: "pass",
      priority: 0,
      reason: "No good plays available",
    };
  }

  // Play best card
  const best = evaluations[0];
  return {
    action: "play_card",
    cardPlay: {
      cardInstanceId: best.instance.instanceId,
      card: best.card,
      playedBy: "enemy",
      targetHex: best.targetHex,
      targetUnitId: best.targetUnitId,
      timestamp: Date.now(),
    },
    priority: best.score,
    reason: best.reason,
  };
}

// ============================================================================
// Card Evaluation
// ============================================================================

/** Evaluate a single card for the AI */
function evaluateCard(
  state: CardCombatState,
  enemy: CombatUnit,
  card: Card,
  instance: CardInstance,
  behavior: EnemyBehavior
): CardEvaluation {
  const context: TargetingContext = {
    state,
    card,
    sourceUnit: enemy,
  };

  const validTargets = getValidTargets(context);

  // Base evaluation by card type
  switch (card.type) {
    case "strike":
      return evaluateStrikeCard(state, enemy, card, instance, validTargets, behavior);

    case "traverse":
      return evaluateTraverseCard(state, enemy, card, instance, validTargets, behavior);

    case "deflect":
      return evaluateDeflectCard(state, enemy, card, instance, behavior);

    case "plating":
      return evaluatePlatingCard(state, enemy, card, instance, behavior);

    case "hack":
      return evaluateHackCard(state, enemy, card, instance, validTargets, behavior);

    case "tech":
      return evaluateTechCard(state, enemy, card, instance, validTargets, behavior);

    case "neural":
      return evaluateNeuralCard(state, enemy, card, instance, behavior);

    default:
      return {
        card,
        instance,
        score: 0,
        reason: "Unknown card type",
      };
  }
}

// ============================================================================
// Card Type Evaluators
// ============================================================================

/** Evaluate strike (attack) cards */
function evaluateStrikeCard(
  state: CardCombatState,
  enemy: CombatUnit,
  card: Card,
  instance: CardInstance,
  validTargets: ReturnType<typeof getValidTargets>,
  behavior: EnemyBehavior
): CardEvaluation {
  // No valid targets
  if (validTargets.validUnits.length === 0) {
    return { card, instance, score: 0, reason: "No valid targets" };
  }

  // Find best target (lowest HP, prioritize player)
  let bestTarget: string | undefined;
  let bestScore = 0;

  for (const targetId of validTargets.validUnits) {
    const target = targetId === state.playerUnit.id
      ? state.playerUnit
      : state.enemyUnits.find((e) => e.id === targetId);

    if (!target || !target.isAlive) continue;

    let score = 100; // Base score for having a valid attack

    // Bonus for low HP targets
    const hpPercent = target.currentHP / target.maxHP;
    score += (1 - hpPercent) * 50;

    // Bonus for player target
    if (target.unitType === "player") {
      score += 30;
    }

    // Bonus if attack would kill
    const damageEffect = card.effects.find((e) => e.type === "damage");
    if (damageEffect && damageEffect.type === "damage") {
      if (damageEffect.amount >= target.currentHP) {
        score += 100; // Lethal bonus
      }
    }

    // Behavior modifiers
    if (behavior === "aggressive" || behavior === "berserker") {
      score += 20;
    }

    if (score > bestScore) {
      bestScore = score;
      bestTarget = targetId;
    }
  }

  if (!bestTarget) {
    return { card, instance, score: 0, reason: "No valid targets" };
  }

  return {
    card,
    instance,
    score: bestScore,
    targetUnitId: bestTarget,
    reason: "Attack target in range",
  };
}

/** Evaluate traverse (movement) cards */
function evaluateTraverseCard(
  state: CardCombatState,
  enemy: CombatUnit,
  card: Card,
  instance: CardInstance,
  validTargets: ReturnType<typeof getValidTargets>,
  behavior: EnemyBehavior
): CardEvaluation {
  const distanceToPlayer = hexDistance(enemy.position, state.playerUnit.position);

  // If already in attack range, movement is less valuable
  if (distanceToPlayer <= enemy.attackRange) {
    // Unless we're a sniper trying to maintain distance
    if (behavior === "sniper" && distanceToPlayer < 4) {
      // Find hex farther from player
      const retreatHex = findBestRetreatHex(state, enemy, validTargets.validHexes);
      if (retreatHex) {
        return {
          card,
          instance,
          score: 80,
          targetHex: retreatHex,
          reason: "Maintaining distance",
        };
      }
    }

    return {
      card,
      instance,
      score: 10,
      reason: "Already in attack range",
    };
  }

  // Find hex that gets us closer to player
  const approachHex = findBestApproachHex(state, enemy, validTargets.validHexes);
  if (!approachHex) {
    return { card, instance, score: 0, reason: "No valid movement" };
  }

  let score = 60; // Base movement score

  // Bonus based on how much closer we get
  const newDistance = hexDistance(approachHex, state.playerUnit.position);
  const improvement = distanceToPlayer - newDistance;
  score += improvement * 15;

  // Behavior modifiers
  if (behavior === "aggressive" || behavior === "flanker" || behavior === "berserker") {
    score += 20;
  } else if (behavior === "defensive") {
    score -= 20;
  }

  return {
    card,
    instance,
    score,
    targetHex: approachHex,
    reason: "Moving toward target",
  };
}

/** Evaluate deflect (block) cards - usually held for reactive use */
function evaluateDeflectCard(
  state: CardCombatState,
  enemy: CombatUnit,
  card: Card,
  instance: CardInstance,
  behavior: EnemyBehavior
): CardEvaluation {
  // Blocks are typically reactive - low proactive value
  // But defensive AI might value holding them
  let score = 5;

  if (behavior === "defensive") {
    score = 2; // Want to keep for blocking
  }

  return {
    card,
    instance,
    score,
    reason: "Block card - saving for defense",
  };
}

/** Evaluate plating (armor) cards */
function evaluatePlatingCard(
  state: CardCombatState,
  enemy: CombatUnit,
  card: Card,
  instance: CardInstance,
  behavior: EnemyBehavior
): CardEvaluation {
  // More valuable when low HP
  const hpPercent = enemy.currentHP / enemy.maxHP;
  let score = 30 + (1 - hpPercent) * 40;

  if (behavior === "defensive") {
    score += 20;
  }

  return {
    card,
    instance,
    score,
    reason: "Applying armor",
  };
}

/** Evaluate hack (debuff) cards */
function evaluateHackCard(
  state: CardCombatState,
  enemy: CombatUnit,
  card: Card,
  instance: CardInstance,
  validTargets: ReturnType<typeof getValidTargets>,
  behavior: EnemyBehavior
): CardEvaluation {
  if (validTargets.validUnits.length === 0) {
    return { card, instance, score: 0, reason: "No valid targets" };
  }

  // Prefer debuffing the player
  const targetId = validTargets.validUnits.includes(state.playerUnit.id)
    ? state.playerUnit.id
    : validTargets.validUnits[0];

  let score = 50;

  if (behavior === "support") {
    score += 30;
  }

  return {
    card,
    instance,
    score,
    targetUnitId: targetId,
    reason: "Applying debuff",
  };
}

/** Evaluate tech (summon/gadget) cards */
function evaluateTechCard(
  state: CardCombatState,
  enemy: CombatUnit,
  card: Card,
  instance: CardInstance,
  validTargets: ReturnType<typeof getValidTargets>,
  behavior: EnemyBehavior
): CardEvaluation {
  // Summons are generally good
  let score = 45;

  if (behavior === "support") {
    score += 20;
  }

  // Find a good hex to deploy
  const deployHex = validTargets.validHexes[0];

  return {
    card,
    instance,
    score,
    targetHex: deployHex,
    reason: "Deploying tech",
  };
}

/** Evaluate neural (buff) cards */
function evaluateNeuralCard(
  state: CardCombatState,
  enemy: CombatUnit,
  card: Card,
  instance: CardInstance,
  behavior: EnemyBehavior
): CardEvaluation {
  // Buffs are good before attacking
  let score = 40;

  if (behavior === "berserker") {
    const hpPercent = enemy.currentHP / enemy.maxHP;
    if (hpPercent < 0.5) {
      score += 30; // Enraged bonus
    }
  }

  return {
    card,
    instance,
    score,
    reason: "Applying buff",
  };
}

// ============================================================================
// Pathfinding Helpers
// ============================================================================

/** Find best hex to approach the player */
function findBestApproachHex(
  state: CardCombatState,
  enemy: CombatUnit,
  validHexes: HexCoord[]
): HexCoord | undefined {
  if (validHexes.length === 0) return undefined;

  let bestHex: HexCoord | undefined;
  let bestDistance = Infinity;

  for (const hex of validHexes) {
    const distance = hexDistance(hex, state.playerUnit.position);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestHex = hex;
    }
  }

  return bestHex;
}

/** Find best hex to retreat from the player */
function findBestRetreatHex(
  state: CardCombatState,
  enemy: CombatUnit,
  validHexes: HexCoord[]
): HexCoord | undefined {
  if (validHexes.length === 0) return undefined;

  let bestHex: HexCoord | undefined;
  let bestDistance = 0;

  for (const hex of validHexes) {
    const distance = hexDistance(hex, state.playerUnit.position);
    if (distance > bestDistance) {
      bestDistance = distance;
      bestHex = hex;
    }
  }

  return bestHex;
}

// ============================================================================
// Behavior Configuration
// ============================================================================

/** Get pass threshold based on behavior */
function getPassThreshold(behavior: EnemyBehavior): number {
  switch (behavior) {
    case "aggressive":
    case "berserker":
      return 20; // Rarely pass
    case "defensive":
    case "sniper":
      return 40; // More willing to wait
    case "flanker":
      return 30;
    case "support":
      return 35;
    default:
      return 30;
  }
}

// ============================================================================
// Block Decision
// ============================================================================

/** Decide whether to block an incoming attack */
export function shouldBlock(
  state: CardCombatState,
  enemy: CombatUnit,
  enemyDeck: DeckState,
  incomingDamage: number,
  behavior: EnemyBehavior
): { shouldBlock: boolean; blockCard: CardInstance | null } {
  // Find block cards in hand
  const blockCards = enemyDeck.hand.filter((instance) => {
    const card = getCard(instance.cardId);
    return card?.type === "deflect";
  });

  if (blockCards.length === 0) {
    return { shouldBlock: false, blockCard: null };
  }

  // Calculate if blocking is worth it
  const hpPercent = enemy.currentHP / enemy.maxHP;
  const wouldKill = incomingDamage >= enemy.currentHP;

  // Always try to block lethal damage
  if (wouldKill) {
    return { shouldBlock: true, blockCard: blockCards[0] };
  }

  // Defensive enemies block more often
  if (behavior === "defensive" && hpPercent < 0.7) {
    return { shouldBlock: true, blockCard: blockCards[0] };
  }

  // Block big hits when low
  if (hpPercent < 0.4 && incomingDamage > enemy.maxHP * 0.2) {
    return { shouldBlock: true, blockCard: blockCards[0] };
  }

  // Aggressive enemies rarely block
  if (behavior === "aggressive" || behavior === "berserker") {
    return { shouldBlock: false, blockCard: null };
  }

  // Default: block medium+ damage when below half HP
  if (hpPercent < 0.5 && incomingDamage > enemy.maxHP * 0.15) {
    return { shouldBlock: true, blockCard: blockCards[0] };
  }

  return { shouldBlock: false, blockCard: null };
}
