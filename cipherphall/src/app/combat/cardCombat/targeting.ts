// src/app/combat/cardCombat/targeting.ts
// Target selection logic for card plays

import type { Card, CardTargeting } from "../../cards/types";
import type { CardCombatState } from "./types";
import type { HexCoord, CombatUnit, HexTile } from "../types";
import { hexDistance, hexKey, hexesInRange } from "../grid/hexGrid";
import { getReachableHexes, findPath } from "../grid/pathfinding";
import { hasLineOfSight } from "../grid/lineOfSight";

// ============================================================================
// Types
// ============================================================================

export type TargetingContext = {
  state: CardCombatState;
  card: Card;
  sourceUnit: CombatUnit;
};

export type TargetingResult = {
  validHexes: HexCoord[];
  validUnits: string[];
  requiresHexTarget: boolean;
  requiresUnitTarget: boolean;
  isSelfTarget: boolean;
};

// ============================================================================
// Main Targeting Functions
// ============================================================================

/** Get valid targets for a card */
export function getValidTargets(context: TargetingContext): TargetingResult {
  const { card, sourceUnit, state } = context;
  const targeting = card.targeting;

  // Default result
  const result: TargetingResult = {
    validHexes: [],
    validUnits: [],
    requiresHexTarget: false,
    requiresUnitTarget: false,
    isSelfTarget: false,
  };

  switch (targeting.type) {
    case "self":
      result.isSelfTarget = true;
      break;

    case "enemy":
      result.requiresUnitTarget = true;
      result.validUnits = getValidEnemyTargets(context);
      break;

    case "ally":
      result.requiresUnitTarget = true;
      result.validUnits = getValidAllyTargets(context);
      break;

    case "none":
      // No targeting needed
      break;

    case "hex":
      result.requiresHexTarget = true;
      result.validHexes = getValidHexTargets(context);
      break;

    case "direction":
      result.requiresHexTarget = true;
      result.validHexes = getValidDirectionTargets(context);
      break;
  }

  return result;
}

/** Check if a specific target is valid for a card */
export function isValidTarget(
  context: TargetingContext,
  targetHex?: HexCoord,
  targetUnitId?: string
): boolean {
  const validTargets = getValidTargets(context);

  if (validTargets.isSelfTarget) {
    return true;
  }

  if (validTargets.requiresUnitTarget && targetUnitId) {
    return validTargets.validUnits.includes(targetUnitId);
  }

  if (validTargets.requiresHexTarget && targetHex) {
    return validTargets.validHexes.some(
      (h) => h.q === targetHex.q && h.r === targetHex.r
    );
  }

  return false;
}

// ============================================================================
// Target Type Helpers
// ============================================================================

/** Get valid enemy targets */
function getValidEnemyTargets(context: TargetingContext): string[] {
  const { state, card, sourceUnit } = context;
  const range = card.targeting.range ?? Infinity;
  const requiresLOS = card.targeting.requiresLOS ?? true;

  return state.enemyUnits
    .filter((enemy) => {
      if (!enemy.isAlive) return false;

      const distance = hexDistance(sourceUnit.position, enemy.position);
      if (distance > range) return false;

      if (requiresLOS && !hasLineOfSight(sourceUnit.position, enemy.position, state.hexGrid)) {
        return false;
      }

      return true;
    })
    .map((e) => e.id);
}

/** Get valid ally targets (including self) */
function getValidAllyTargets(context: TargetingContext): string[] {
  const { state, card, sourceUnit } = context;
  const range = card.targeting.range ?? Infinity;
  const requiresLOS = card.targeting.requiresLOS ?? false;

  const allies: CombatUnit[] = [state.playerUnit];

  return allies
    .filter((ally) => {
      if (!ally.isAlive) return false;

      const distance = hexDistance(sourceUnit.position, ally.position);
      if (distance > range) return false;

      if (requiresLOS && !hasLineOfSight(sourceUnit.position, ally.position, state.hexGrid)) {
        return false;
      }

      return true;
    })
    .map((a) => a.id);
}

/** Get valid hex targets for movement or AOE */
function getValidHexTargets(context: TargetingContext): HexCoord[] {
  const { state, card, sourceUnit } = context;
  const range = card.targeting.range ?? card.value;

  // For movement cards, get reachable hexes
  if (card.type === "traverse") {
    const reachable = getReachableHexes(sourceUnit.position, range, state.hexGrid);
    return Array.from(reachable.keys()).map((key) => {
      const [q, r] = key.split(",").map(Number);
      return { q, r };
    });
  }

  // For AOE/targeted cards, get all hexes in range
  const allHexes = hexesInRange(sourceUnit.position, range);

  // Filter out blocked hexes and apply LOS if required
  return allHexes.filter((hex: HexCoord) => {
    const tile = state.hexGrid.get(hexKey(hex));
    if (!tile) return false;
    if (tile.type === "blocked") return false;

    if (card.targeting.requiresLOS) {
      return hasLineOfSight(sourceUnit.position, hex, state.hexGrid);
    }

    return true;
  });
}

/** Get valid direction targets (adjacent hexes) */
function getValidDirectionTargets(context: TargetingContext): HexCoord[] {
  const { sourceUnit } = context;

  // Return the 6 adjacent hexes
  const directions = [
    { q: 1, r: 0 },
    { q: 1, r: -1 },
    { q: 0, r: -1 },
    { q: -1, r: 0 },
    { q: -1, r: 1 },
    { q: 0, r: 1 },
  ];

  return directions.map((d) => ({
    q: sourceUnit.position.q + d.q,
    r: sourceUnit.position.r + d.r,
  }));
}

// ============================================================================
// Movement Path Calculation
// ============================================================================

/** Get movement path preview for a movement card */
export function getMovementPath(
  state: CardCombatState,
  sourceUnit: CombatUnit,
  targetHex: HexCoord,
  maxDistance: number
): HexCoord[] | null {
  const pathResult = findPath(
    sourceUnit.position,
    targetHex,
    state.hexGrid,
    maxDistance
  );

  if (!pathResult.found) return null;

  // Limit to max distance
  return pathResult.path.slice(0, maxDistance + 1);
}

// ============================================================================
// Range Visualization
// ============================================================================

/** Get hexes to highlight for attack range */
export function getAttackRangeHexes(
  state: CardCombatState,
  sourceUnit: CombatUnit,
  range: number,
  requiresLOS: boolean
): HexCoord[] {
  const allHexes = hexesInRange(sourceUnit.position, range);

  return allHexes.filter((hex: HexCoord) => {
    const tile = state.hexGrid.get(hexKey(hex));
    if (!tile) return false;

    if (requiresLOS) {
      return hasLineOfSight(sourceUnit.position, hex, state.hexGrid);
    }

    return true;
  });
}

/** Get hexes to highlight for movement range */
export function getMovementRangeHexes(
  state: CardCombatState,
  sourceUnit: CombatUnit,
  range: number
): HexCoord[] {
  const reachable = getReachableHexes(sourceUnit.position, range, state.hexGrid);
  return Array.from(reachable.keys()).map((key) => {
    const [q, r] = key.split(",").map(Number);
    return { q, r };
  });
}

// ============================================================================
// Line of Sight Helpers
// ============================================================================

/** Check if unit can see target */
export function canSeeTarget(
  state: CardCombatState,
  sourceUnit: CombatUnit,
  targetHex: HexCoord
): boolean {
  return hasLineOfSight(sourceUnit.position, targetHex, state.hexGrid);
}

/** Get hexes that block LOS from source to target */
export function getBlockingHexes(
  state: CardCombatState,
  sourceHex: HexCoord,
  targetHex: HexCoord
): HexCoord[] {
  // This would trace the line and return blocking hexes
  // Simplified implementation
  return [];
}
