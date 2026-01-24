// src/app/combat/actions/combatActions.ts
// Combat action execution

import type {
  CombatUnit,
  HexTile,
  HexCoord,
  MoveAction,
  AttackAction,
  GadgetAction,
  OverwatchAction,
  ActionResult,
  CoverType,
} from "../types";
import { hexKey, getTile, hexDistance } from "../grid/hexGrid";
import { findPath } from "../grid/pathfinding";
import { hasLineOfSight, getCoverBetween, getCoverDodgeBonus, getElevationBonus } from "../grid/lineOfSight";
import { applyDamageToUnit, isUnitAlive } from "../units";

// ============================================================================
// Move Action
// ============================================================================

/** Execute a move action */
export function executeMoveAction(
  action: MoveAction,
  unit: CombatUnit,
  grid: Map<string, HexTile>
): ActionResult {
  if (unit.actionPoints < action.apCost) {
    return {
      success: false,
      action,
      message: "Not enough AP to move",
    };
  }

  // Validate path
  if (action.path.length < 2) {
    return {
      success: false,
      action,
      message: "Invalid path",
    };
  }

  // Check if destination is valid
  const destination = action.path[action.path.length - 1];
  const destTile = getTile(grid, destination);

  if (!destTile || destTile.type === "blocked" || destTile.occupiedBy) {
    return {
      success: false,
      action,
      message: "Destination blocked",
    };
  }

  // Update grid occupancy
  const startTile = getTile(grid, unit.position);
  if (startTile) {
    startTile.occupiedBy = null;
  }
  destTile.occupiedBy = unit.id;

  // Update unit position
  unit.position = destination;
  unit.actionPoints -= action.apCost;

  return {
    success: true,
    action,
    message: `Moved to (${destination.q}, ${destination.r})`,
  };
}

/** Get valid move destinations for a unit */
export function getValidMoveDestinations(
  unit: CombatUnit,
  grid: Map<string, HexTile>
): HexCoord[] {
  const results: HexCoord[] = [];
  const range = unit.moveRange;

  // BFS to find reachable hexes
  const visited = new Set<string>();
  const queue: Array<{ coord: HexCoord; cost: number }> = [
    { coord: unit.position, cost: 0 },
  ];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const key = hexKey(current.coord);

    if (visited.has(key)) continue;
    visited.add(key);

    if (key !== hexKey(unit.position)) {
      const tile = getTile(grid, current.coord);
      if (tile && !tile.occupiedBy && tile.type !== "blocked") {
        results.push(current.coord);
      }
    }

    // Check neighbors
    const neighbors = [
      { q: current.coord.q + 1, r: current.coord.r },
      { q: current.coord.q - 1, r: current.coord.r },
      { q: current.coord.q, r: current.coord.r + 1 },
      { q: current.coord.q, r: current.coord.r - 1 },
      { q: current.coord.q + 1, r: current.coord.r - 1 },
      { q: current.coord.q - 1, r: current.coord.r + 1 },
    ];

    for (const neighbor of neighbors) {
      const neighborTile = getTile(grid, neighbor);
      if (!neighborTile) continue;

      const moveCost = neighborTile.type === "difficult" ? 2 : 1;
      const newCost = current.cost + moveCost;

      if (newCost <= range && !visited.has(hexKey(neighbor))) {
        queue.push({ coord: neighbor, cost: newCost });
      }
    }
  }

  return results;
}

// ============================================================================
// Attack Action
// ============================================================================

/** Execute an attack action */
export function executeAttackAction(
  action: AttackAction,
  attacker: CombatUnit,
  defender: CombatUnit,
  grid: Map<string, HexTile>
): ActionResult {
  if (attacker.actionPoints < action.apCost) {
    return {
      success: false,
      action,
      message: "Not enough AP to attack",
    };
  }

  // Check range
  const distance = hexDistance(attacker.position, defender.position);
  if (distance > attacker.attackRange) {
    return {
      success: false,
      action,
      message: "Target out of range",
    };
  }

  // Check line of sight
  if (!hasLineOfSight(attacker.position, defender.position, grid)) {
    return {
      success: false,
      action,
      message: "No line of sight",
    };
  }

  // Calculate hit chance
  const cover = getCoverBetween(attacker.position, defender.position, grid);
  const coverPenalty = getCoverDodgeBonus(cover);
  const elevationBonus = getElevationBonus(attacker.position, defender.position, grid);
  const finalHitChance = Math.max(5, Math.min(95,
    attacker.hitChance - defender.dodgeChance - coverPenalty + elevationBonus
  ));

  // Roll for hit
  const roll = Math.random() * 100;
  const hit = roll <= finalHitChance;

  attacker.actionPoints -= action.apCost;

  if (!hit) {
    return {
      success: true,
      action,
      message: `Attack missed! (${Math.round(finalHitChance)}% chance)`,
    };
  }

  // Apply damage
  const { finalDamage, killed } = applyDamageToUnit(defender, action.damage);

  return {
    success: true,
    action,
    damageDealt: finalDamage,
    targetKilled: killed,
    message: killed
      ? `${defender.name} destroyed! (${finalDamage} damage)`
      : `Hit for ${finalDamage} damage!`,
  };
}

/** Calculate attack preview (hit chance, damage) */
export function calculateAttackPreview(
  attacker: CombatUnit,
  defender: CombatUnit,
  grid: Map<string, HexTile>
): {
  hitChance: number;
  damage: number;
  coverType: CoverType;
  coverPenalty: number;
  elevationBonus: number;
  canAttack: boolean;
  reason?: string;
} {
  const distance = hexDistance(attacker.position, defender.position);

  if (distance > attacker.attackRange) {
    return {
      hitChance: 0,
      damage: 0,
      coverType: "none",
      coverPenalty: 0,
      elevationBonus: 0,
      canAttack: false,
      reason: "Out of range",
    };
  }

  if (!hasLineOfSight(attacker.position, defender.position, grid)) {
    return {
      hitChance: 0,
      damage: 0,
      coverType: "none",
      coverPenalty: 0,
      elevationBonus: 0,
      canAttack: false,
      reason: "No line of sight",
    };
  }

  const coverType = getCoverBetween(attacker.position, defender.position, grid);
  const coverPenalty = getCoverDodgeBonus(coverType);
  const elevationBonus = getElevationBonus(attacker.position, defender.position, grid);

  const hitChance = Math.max(5, Math.min(95,
    attacker.hitChance - defender.dodgeChance - coverPenalty + elevationBonus
  ));

  const damage = Math.max(0, attacker.damage - defender.armor);

  return {
    hitChance,
    damage,
    coverType,
    coverPenalty,
    elevationBonus,
    canAttack: true,
  };
}

/** Get valid attack targets for a unit */
export function getValidAttackTargets(
  unit: CombatUnit,
  allUnits: Map<string, CombatUnit>,
  grid: Map<string, HexTile>
): string[] {
  const targets: string[] = [];

  for (const [id, target] of allUnits) {
    if (id === unit.id) continue;
    if (!isUnitAlive(target)) continue;

    // Check if enemy (player attacks enemies, enemies attack player/allies)
    const isValidTarget =
      (unit.unitType === "player" || unit.unitType === "ally") &&
      (target.unitType === "enemy") ||
      (unit.unitType === "enemy") &&
      (target.unitType === "player" || target.unitType === "ally");

    if (!isValidTarget) continue;

    const distance = hexDistance(unit.position, target.position);
    if (distance > unit.attackRange) continue;

    if (hasLineOfSight(unit.position, target.position, grid)) {
      targets.push(id);
    }
  }

  return targets;
}

// ============================================================================
// Overwatch Action
// ============================================================================

/** Set a unit to overwatch mode */
export function executeOverwatchAction(
  action: OverwatchAction,
  unit: CombatUnit
): ActionResult {
  if (unit.actionPoints < action.apCost) {
    return {
      success: false,
      action,
      message: "Not enough AP for overwatch",
    };
  }

  unit.actionPoints -= action.apCost;
  unit.isInOverwatch = true;
  unit.overwatchRange = action.range;

  return {
    success: true,
    action,
    message: `${unit.name} is now on overwatch`,
  };
}

/** Check if overwatch triggers for a moving enemy */
export function checkOverwatchTrigger(
  movingUnit: CombatUnit,
  overwatchUnits: CombatUnit[],
  grid: Map<string, HexTile>
): { triggeredBy: CombatUnit; attack: AttackAction } | null {
  for (const watcher of overwatchUnits) {
    if (!watcher.isInOverwatch) continue;
    if (!isUnitAlive(watcher)) continue;

    const distance = hexDistance(watcher.position, movingUnit.position);
    if (distance > watcher.overwatchRange) continue;

    if (hasLineOfSight(watcher.position, movingUnit.position, grid)) {
      // Trigger overwatch attack
      watcher.isInOverwatch = false;

      return {
        triggeredBy: watcher,
        attack: {
          type: "attack",
          unitId: watcher.id,
          targetId: movingUnit.id,
          hitChance: watcher.hitChance,
          damage: watcher.damage,
          apCost: 0, // Free attack
        },
      };
    }
  }

  return null;
}
