// src/app/combat/units/enemyAI.ts
// Enemy AI behavior system

import type {
  EnemyUnit,
  CombatUnit,
  HexTile,
  HexCoord,
  CombatAction,
  MoveAction,
  AttackAction,
} from "../types";
import { hexDistance, hexKey, getTile, getPassableNeighbors } from "../grid/hexGrid";
import { findPath, getReachableHexes } from "../grid/pathfinding";
import { hasLineOfSight, getCoverBetween } from "../grid/lineOfSight";
import { isUnitAlive, getUnitHealthPercent } from "./unitTypes";

// ============================================================================
// AI Decision Types
// ============================================================================

export type AIDecision = {
  action: CombatAction | null;
  priority: number;
  reason: string;
};

export type ThreatAssessment = {
  unitId: string;
  threat: number;
  distance: number;
  inRange: boolean;
  hasLOS: boolean;
};

// ============================================================================
// AI Behaviors
// ============================================================================

/** Get AI decision for an enemy unit */
export function getEnemyAIDecision(
  enemy: EnemyUnit,
  allUnits: Map<string, CombatUnit>,
  grid: Map<string, HexTile>
): AIDecision {
  // Get potential targets (player and allies)
  const targets = Array.from(allUnits.values()).filter(
    (u) => (u.unitType === "player" || u.unitType === "ally") && isUnitAlive(u)
  );

  if (targets.length === 0) {
    return { action: null, priority: 0, reason: "No targets" };
  }

  // Assess threats
  const threats = assessThreats(enemy, targets, grid);

  // Choose action based on behavior type
  switch (enemy.behaviorType) {
    case "aggressive":
      return aggressiveBehavior(enemy, threats, grid);
    case "defensive":
      return defensiveBehavior(enemy, threats, grid);
    case "flanker":
      return flankerBehavior(enemy, threats, grid);
    case "sniper":
      return sniperBehavior(enemy, threats, grid);
    case "support":
      return supportBehavior(enemy, threats, grid);
    case "berserker":
      return berserkerBehavior(enemy, threats, grid);
    default:
      return aggressiveBehavior(enemy, threats, grid);
  }
}

// ============================================================================
// Threat Assessment
// ============================================================================

function assessThreats(
  enemy: EnemyUnit,
  targets: CombatUnit[],
  grid: Map<string, HexTile>
): ThreatAssessment[] {
  return targets.map((target) => {
    const distance = hexDistance(enemy.position, target.position);
    const inRange = distance <= enemy.attackRange;
    const hasLOS = hasLineOfSight(enemy.position, target.position, grid);

    // Calculate threat score
    let threat = 100 - getUnitHealthPercent(target); // Lower HP = higher priority
    if (target.unitType === "player") threat += 50; // Prioritize player
    if (inRange && hasLOS) threat += 30; // Can attack immediately
    threat -= distance * 5; // Closer = higher priority

    return { unitId: target.id, threat, distance, inRange, hasLOS };
  }).sort((a, b) => b.threat - a.threat);
}

// ============================================================================
// Behavior Implementations
// ============================================================================

/** Aggressive: Rush toward target, attack when possible */
function aggressiveBehavior(
  enemy: EnemyUnit,
  threats: ThreatAssessment[],
  grid: Map<string, HexTile>
): AIDecision {
  const target = threats[0];
  if (!target) return { action: null, priority: 0, reason: "No targets" };

  // If can attack, attack
  if (target.inRange && target.hasLOS && enemy.actionPoints >= 1) {
    return {
      action: createAttackAction(enemy, target.unitId),
      priority: 100,
      reason: "Target in range - attacking",
    };
  }

  // Otherwise move toward target
  const moveAction = moveTowardTarget(enemy, target, grid);
  if (moveAction) {
    return {
      action: moveAction,
      priority: 80,
      reason: "Moving toward target",
    };
  }

  return { action: null, priority: 0, reason: "Cannot act" };
}

/** Defensive: Take cover, shoot from distance */
function defensiveBehavior(
  enemy: EnemyUnit,
  threats: ThreatAssessment[],
  grid: Map<string, HexTile>
): AIDecision {
  const target = threats[0];
  if (!target) return { action: null, priority: 0, reason: "No targets" };

  // Check if in cover
  const currentTile = getTile(grid, enemy.position);
  const inCover = currentTile?.coverType !== "none";

  // If not in cover but can shoot, prioritize getting to cover
  if (!inCover && enemy.actionPoints >= 1) {
    const coverHex = findNearestCover(enemy.position, grid, 3);
    if (coverHex) {
      const path = findPath(enemy.position, coverHex, grid, enemy.moveRange);
      if (path.found && path.cost <= enemy.moveRange) {
        return {
          action: createMoveAction(enemy, path.path),
          priority: 90,
          reason: "Moving to cover",
        };
      }
    }
  }

  // If can attack, attack
  if (target.inRange && target.hasLOS && enemy.actionPoints >= 1) {
    return {
      action: createAttackAction(enemy, target.unitId),
      priority: 100,
      reason: "Shooting from cover",
    };
  }

  return { action: null, priority: 0, reason: "Holding position" };
}

/** Flanker: Circle around to attack from sides */
function flankerBehavior(
  enemy: EnemyUnit,
  threats: ThreatAssessment[],
  grid: Map<string, HexTile>
): AIDecision {
  const target = threats[0];
  if (!target) return { action: null, priority: 0, reason: "No targets" };

  // Try to find a flanking position
  if (enemy.actionPoints >= 1) {
    const flankHex = findFlankingPosition(enemy, target, grid);
    if (flankHex) {
      const path = findPath(enemy.position, flankHex, grid, enemy.moveRange);
      if (path.found && path.cost <= enemy.moveRange) {
        return {
          action: createMoveAction(enemy, path.path),
          priority: 85,
          reason: "Flanking target",
        };
      }
    }
  }

  // If in range, attack
  if (target.inRange && target.hasLOS && enemy.actionPoints >= 1) {
    return {
      action: createAttackAction(enemy, target.unitId),
      priority: 100,
      reason: "Attacking from flank",
    };
  }

  // Fall back to aggressive movement
  return aggressiveBehavior(enemy, threats, grid);
}

/** Sniper: Stay at range, use overwatch */
function sniperBehavior(
  enemy: EnemyUnit,
  threats: ThreatAssessment[],
  grid: Map<string, HexTile>
): AIDecision {
  const target = threats[0];
  if (!target) return { action: null, priority: 0, reason: "No targets" };

  // If too close, move away
  if (target.distance < 4 && enemy.actionPoints >= 1) {
    const retreatHex = findRetreatPosition(enemy, target, grid);
    if (retreatHex) {
      const path = findPath(enemy.position, retreatHex, grid, enemy.moveRange);
      if (path.found) {
        return {
          action: createMoveAction(enemy, path.path),
          priority: 95,
          reason: "Maintaining distance",
        };
      }
    }
  }

  // Attack if in range
  if (target.inRange && target.hasLOS && enemy.actionPoints >= 1) {
    return {
      action: createAttackAction(enemy, target.unitId),
      priority: 100,
      reason: "Sniping target",
    };
  }

  return { action: null, priority: 0, reason: "Holding overwatch position" };
}

/** Support: Buff allies, debuff enemies */
function supportBehavior(
  enemy: EnemyUnit,
  threats: ThreatAssessment[],
  grid: Map<string, HexTile>
): AIDecision {
  // Support AI would use abilities - simplified for now
  const target = threats[0];
  if (!target) return { action: null, priority: 0, reason: "No targets" };

  // Attack if can
  if (target.inRange && target.hasLOS && enemy.actionPoints >= 1) {
    return {
      action: createAttackAction(enemy, target.unitId),
      priority: 80,
      reason: "Supporting attack",
    };
  }

  // Move toward allies or stay back
  return defensiveBehavior(enemy, threats, grid);
}

/** Berserker: More aggressive at low HP */
function berserkerBehavior(
  enemy: EnemyUnit,
  threats: ThreatAssessment[],
  grid: Map<string, HexTile>
): AIDecision {
  const healthPercent = getUnitHealthPercent(enemy);
  const target = threats[0];
  if (!target) return { action: null, priority: 0, reason: "No targets" };

  // Enrage at low health - always rush
  const isEnraged = healthPercent < 50;

  // If can attack, attack
  if (target.inRange && target.hasLOS && enemy.actionPoints >= 1) {
    return {
      action: createAttackAction(enemy, target.unitId),
      priority: isEnraged ? 120 : 100,
      reason: isEnraged ? "ENRAGED - attacking!" : "Attacking",
    };
  }

  // Move toward target (more aggressively if enraged)
  const moveAction = moveTowardTarget(enemy, target, grid);
  if (moveAction) {
    return {
      action: moveAction,
      priority: isEnraged ? 100 : 80,
      reason: isEnraged ? "ENRAGED - charging!" : "Moving to engage",
    };
  }

  return { action: null, priority: 0, reason: "Cannot act" };
}

// ============================================================================
// Helper Functions
// ============================================================================

function createAttackAction(enemy: EnemyUnit, targetId: string): AttackAction {
  return {
    type: "attack",
    unitId: enemy.id,
    targetId,
    hitChance: enemy.hitChance,
    damage: enemy.damage,
    apCost: 1,
  };
}

function createMoveAction(enemy: EnemyUnit, path: HexCoord[]): MoveAction {
  return {
    type: "move",
    unitId: enemy.id,
    path,
    apCost: 1,
  };
}

function moveTowardTarget(
  enemy: EnemyUnit,
  target: ThreatAssessment,
  grid: Map<string, HexTile>
): MoveAction | null {
  const reachable = getReachableHexes(enemy.position, enemy.moveRange, grid);

  // Find hex closest to target within move range
  let bestHex: HexCoord | null = null;
  let bestDistance = target.distance;

  for (const [key] of reachable) {
    const [q, r] = key.split(",").map(Number);
    const hex: HexCoord = { q, r };

    // Get target position from ThreatAssessment (would need full unit access in real impl)
    // Simplified: just move toward where we think target is
    const distToTarget = Math.abs(hex.q) + Math.abs(hex.r); // Simplified
    if (distToTarget < bestDistance) {
      bestDistance = distToTarget;
      bestHex = hex;
    }
  }

  if (bestHex && hexKey(bestHex) !== hexKey(enemy.position)) {
    const path = findPath(enemy.position, bestHex, grid, enemy.moveRange);
    if (path.found) {
      return createMoveAction(enemy, path.path);
    }
  }

  return null;
}

function findNearestCover(
  position: HexCoord,
  grid: Map<string, HexTile>,
  maxRange: number
): HexCoord | null {
  const reachable = getReachableHexes(position, maxRange, grid);

  for (const [key] of reachable) {
    const [q, r] = key.split(",").map(Number);
    const tile = getTile(grid, { q, r });
    if (tile && tile.coverType !== "none") {
      return { q, r };
    }
  }

  return null;
}

function findFlankingPosition(
  enemy: EnemyUnit,
  target: ThreatAssessment,
  grid: Map<string, HexTile>
): HexCoord | null {
  // Simplified: find position to the side of the target
  const reachable = getReachableHexes(enemy.position, enemy.moveRange, grid);

  for (const [key] of reachable) {
    const [q, r] = key.split(",").map(Number);
    const hex: HexCoord = { q, r };
    const tile = getTile(grid, hex);

    if (tile && !tile.occupiedBy) {
      // Check if this position provides a different angle
      // Simplified logic - would need target position
      return hex;
    }
  }

  return null;
}

function findRetreatPosition(
  enemy: EnemyUnit,
  target: ThreatAssessment,
  grid: Map<string, HexTile>
): HexCoord | null {
  const reachable = getReachableHexes(enemy.position, enemy.moveRange, grid);

  let bestHex: HexCoord | null = null;
  let bestDistance = target.distance;

  for (const [key] of reachable) {
    const [q, r] = key.split(",").map(Number);
    const hex: HexCoord = { q, r };

    // Move away from where we think target is
    const dist = Math.abs(hex.q) + Math.abs(hex.r);
    if (dist > bestDistance) {
      bestDistance = dist;
      bestHex = hex;
    }
  }

  return bestHex;
}
