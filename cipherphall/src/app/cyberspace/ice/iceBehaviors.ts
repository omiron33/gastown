// src/app/cyberspace/ice/iceBehaviors.ts
// ICE behavior handlers for each ICE type

import type {
  ICEInstance,
  ICEType,
  CyberPlayer,
  CyberPosition,
  NodeConnection,
  CyberNode,
} from "../types";
import { ICE_BEHAVIORS } from "../types";
import { canIceAct, isIceAlive } from "./iceTypes";

// ============================================================================
// Behavior Result Types
// ============================================================================

export type IceMoveResult = {
  moved: boolean;
  fromNodeId: string;
  toNodeId: string;
  newPosition: CyberPosition;
};

export type IceAttackResult = {
  attacked: boolean;
  damage: number;
  targetId: string;
  isLethal: boolean;
  message: string;
};

export type IceTraceResult = {
  addedTrace: boolean;
  amount: number;
  message: string;
};

export type IceShieldResult = {
  shielded: boolean;
  targets: string[];
  shieldAmount: number;
};

export type IceBehaviorResult = {
  iceId: string;
  iceType: ICEType;
  move?: IceMoveResult;
  attack?: IceAttackResult;
  trace?: IceTraceResult;
  shield?: IceShieldResult;
  skipped: boolean;
  skipReason?: string;
};

// ============================================================================
// Behavior Configuration
// ============================================================================

/** Detection range for each ICE type */
export const ICE_DETECTION_RANGE: Record<ICEType, number> = {
  scanner: 3,       // Short range, static
  probe: 4,         // Medium range, moving
  tracker: Infinity, // Infinite (always pursues)
  sentinel: 5,      // Medium range
  firewall: 2,      // Short range
  traceDaemon: 4,   // Medium range
  blackIce: Infinity, // Infinite (always pursues)
  warden: 6,        // Large range
};

/** Attack range for each ICE type */
export const ICE_ATTACK_RANGE: Record<ICEType, number> = {
  scanner: 0,       // No attack
  probe: 1,         // Melee
  tracker: 1,       // Melee
  sentinel: 2,      // Short range
  firewall: 0,      // Counter-attack only
  traceDaemon: 0,   // No attack
  blackIce: 1,      // Melee lethal
  warden: 3,        // Long range
};

// ============================================================================
// Position Helpers
// ============================================================================

/** Calculate distance between positions */
function getPositionDistance(a: CyberPosition, b: CyberPosition): number {
  return Math.sqrt(
    Math.pow(b.x - a.x, 2) +
    Math.pow(b.y - a.y, 2) +
    Math.pow(b.z - a.z, 2)
  );
}

/** Check if player is within detection range */
export function isPlayerInRange(
  ice: ICEInstance,
  player: CyberPlayer,
  range?: number
): boolean {
  const detectionRange = range ?? ICE_DETECTION_RANGE[ice.type];
  if (detectionRange === Infinity) return true;

  return getPositionDistance(ice.position, player.position) <= detectionRange;
}

/** Check if player is in attack range */
export function isPlayerInAttackRange(
  ice: ICEInstance,
  player: CyberPlayer
): boolean {
  const attackRange = ICE_ATTACK_RANGE[ice.type];
  if (attackRange === 0) return false;

  return ice.currentNodeId === player.currentNodeId ||
    getPositionDistance(ice.position, player.position) <= attackRange;
}

// ============================================================================
// Individual ICE Behaviors
// ============================================================================

/**
 * Scanner behavior: Static, adds trace when player is nearby.
 */
export function processScannerBehavior(
  ice: ICEInstance,
  player: CyberPlayer
): IceBehaviorResult {
  if (!canIceAct(ice)) {
    return {
      iceId: ice.id,
      iceType: "scanner",
      skipped: true,
      skipReason: "Cannot act",
    };
  }

  const behavior = ICE_BEHAVIORS.scanner;
  const inRange = isPlayerInRange(ice, player);

  if (inRange && behavior.addsTrace) {
    return {
      iceId: ice.id,
      iceType: "scanner",
      trace: {
        addedTrace: true,
        amount: behavior.tracePerTurn,
        message: `Scanner detected player. +${behavior.tracePerTurn} trace.`,
      },
      skipped: false,
    };
  }

  return {
    iceId: ice.id,
    iceType: "scanner",
    skipped: true,
    skipReason: "Player not in range",
  };
}

/**
 * Probe behavior: Patrols fixed path, attacks on contact.
 */
export function processProbeBehavior(
  ice: ICEInstance,
  player: CyberPlayer,
  patrolPath: string[],
  nodes: Map<string, CyberNode>
): IceBehaviorResult {
  if (!canIceAct(ice)) {
    return {
      iceId: ice.id,
      iceType: "probe",
      skipped: true,
      skipReason: "Cannot act",
    };
  }

  const result: IceBehaviorResult = {
    iceId: ice.id,
    iceType: "probe",
    skipped: false,
  };

  // Attack if on same node as player
  if (isPlayerInAttackRange(ice, player)) {
    result.attack = {
      attacked: true,
      damage: ice.damage,
      targetId: "player",
      isLethal: false,
      message: `Probe attacks for ${ice.damage} damage.`,
    };
  }

  // Move along patrol path
  if (patrolPath.length > 0) {
    ice.patrolIndex = (ice.patrolIndex + 1) % patrolPath.length;
    const nextNodeId = patrolPath[ice.patrolIndex];
    const nextNode = nodes.get(nextNodeId);

    if (nextNode) {
      const fromNodeId = ice.currentNodeId;
      ice.currentNodeId = nextNodeId;
      ice.position = { ...nextNode.position };

      result.move = {
        moved: true,
        fromNodeId,
        toNodeId: nextNodeId,
        newPosition: ice.position,
      };
    }
  }

  return result;
}

/**
 * Tracker behavior: Pursues player, attacks on contact.
 */
export function processTrackerBehavior(
  ice: ICEInstance,
  player: CyberPlayer,
  findPath: (from: string, to: string) => string | null
): IceBehaviorResult {
  if (!canIceAct(ice)) {
    return {
      iceId: ice.id,
      iceType: "tracker",
      skipped: true,
      skipReason: "Cannot act",
    };
  }

  const result: IceBehaviorResult = {
    iceId: ice.id,
    iceType: "tracker",
    skipped: false,
  };

  // Attack if on same node as player
  if (isPlayerInAttackRange(ice, player)) {
    result.attack = {
      attacked: true,
      damage: ice.damage,
      targetId: "player",
      isLethal: false,
      message: `Tracker attacks for ${ice.damage} damage!`,
    };
    return result;
  }

  // Move toward player
  ice.targetNodeId = player.currentNodeId;
  const nextNodeId = findPath(ice.currentNodeId, player.currentNodeId);

  if (nextNodeId && nextNodeId !== ice.currentNodeId) {
    const fromNodeId = ice.currentNodeId;
    ice.currentNodeId = nextNodeId;
    // Position will be updated by the caller with node position

    result.move = {
      moved: true,
      fromNodeId,
      toNodeId: nextNodeId,
      newPosition: ice.position, // Will be updated
    };
  }

  return result;
}

/**
 * Sentinel behavior: Guards position, shields nearby ICE.
 */
export function processSentinelBehavior(
  ice: ICEInstance,
  player: CyberPlayer,
  nearbyIce: ICEInstance[]
): IceBehaviorResult {
  if (!canIceAct(ice)) {
    return {
      iceId: ice.id,
      iceType: "sentinel",
      skipped: true,
      skipReason: "Cannot act",
    };
  }

  const result: IceBehaviorResult = {
    iceId: ice.id,
    iceType: "sentinel",
    skipped: false,
  };

  // Attack if player in range
  if (isPlayerInAttackRange(ice, player)) {
    result.attack = {
      attacked: true,
      damage: ice.damage,
      targetId: "player",
      isLethal: false,
      message: `Sentinel attacks for ${ice.damage} damage.`,
    };
  }

  // Shield nearby ICE
  const shieldTargets: string[] = [];
  const shieldAmount = 10;

  for (const ally of nearbyIce) {
    if (ally.id === ice.id) continue;
    if (!isIceAlive(ally)) continue;

    const distance = getPositionDistance(ice.position, ally.position);
    if (distance <= 5) {
      ally.shieldAmount += shieldAmount;
      shieldTargets.push(ally.id);
    }
  }

  if (shieldTargets.length > 0) {
    result.shield = {
      shielded: true,
      targets: shieldTargets,
      shieldAmount,
    };
  }

  return result;
}

/**
 * Firewall ICE behavior: Blocks path, reflects damage on attack.
 */
export function processFirewallIceBehavior(
  ice: ICEInstance,
  _player: CyberPlayer
): IceBehaviorResult {
  if (!canIceAct(ice)) {
    return {
      iceId: ice.id,
      iceType: "firewall",
      skipped: true,
      skipReason: "Cannot act",
    };
  }

  // Firewall is passive - only acts when attacked
  return {
    iceId: ice.id,
    iceType: "firewall",
    skipped: true,
    skipReason: "Passive - counter-attacks only",
  };
}

/**
 * Trace Daemon behavior: Adds trace, no direct attack.
 */
export function processTraceDaemonBehavior(
  ice: ICEInstance,
  player: CyberPlayer
): IceBehaviorResult {
  if (!canIceAct(ice)) {
    return {
      iceId: ice.id,
      iceType: "traceDaemon",
      skipped: true,
      skipReason: "Cannot act",
    };
  }

  const behavior = ICE_BEHAVIORS.traceDaemon;

  return {
    iceId: ice.id,
    iceType: "traceDaemon",
    trace: {
      addedTrace: true,
      amount: behavior.tracePerTurn,
      message: `Trace Daemon increases trace by ${behavior.tracePerTurn}.`,
    },
    skipped: false,
  };
}

/**
 * Black ICE behavior: Pursues and kills.
 */
export function processBlackIceBehavior(
  ice: ICEInstance,
  player: CyberPlayer,
  findPath: (from: string, to: string) => string | null
): IceBehaviorResult {
  if (!canIceAct(ice)) {
    return {
      iceId: ice.id,
      iceType: "blackIce",
      skipped: true,
      skipReason: "Cannot act",
    };
  }

  const result: IceBehaviorResult = {
    iceId: ice.id,
    iceType: "blackIce",
    skipped: false,
  };

  // Attack if on same node as player - LETHAL
  if (isPlayerInAttackRange(ice, player)) {
    result.attack = {
      attacked: true,
      damage: ice.damage,
      targetId: "player",
      isLethal: true,
      message: `BLACK ICE STRIKES! ${ice.damage} damage. LETHAL if HP reaches 0!`,
    };
    return result;
  }

  // Move toward player
  ice.targetNodeId = player.currentNodeId;
  const nextNodeId = findPath(ice.currentNodeId, player.currentNodeId);

  if (nextNodeId && nextNodeId !== ice.currentNodeId) {
    const fromNodeId = ice.currentNodeId;
    ice.currentNodeId = nextNodeId;

    result.move = {
      moved: true,
      fromNodeId,
      toNodeId: nextNodeId,
      newPosition: ice.position,
    };
  }

  return result;
}

/**
 * Warden behavior: Boss with multiple abilities.
 */
export function processWardenBehavior(
  ice: ICEInstance,
  player: CyberPlayer,
  nearbyIce: ICEInstance[]
): IceBehaviorResult {
  if (!canIceAct(ice)) {
    return {
      iceId: ice.id,
      iceType: "warden",
      skipped: true,
      skipReason: "Cannot act",
    };
  }

  const result: IceBehaviorResult = {
    iceId: ice.id,
    iceType: "warden",
    skipped: false,
  };

  const behavior = ICE_BEHAVIORS.warden;

  // Add trace
  if (behavior.addsTrace) {
    result.trace = {
      addedTrace: true,
      amount: behavior.tracePerTurn,
      message: `Warden presence increases trace by ${behavior.tracePerTurn}.`,
    };
  }

  // Attack if player in range
  if (isPlayerInAttackRange(ice, player)) {
    result.attack = {
      attacked: true,
      damage: ice.damage,
      targetId: "player",
      isLethal: false,
      message: `Warden attacks for ${ice.damage} damage!`,
    };
  }

  // Shield nearby ICE
  if (behavior.shieldsAllies) {
    const shieldTargets: string[] = [];
    const shieldAmount = 15;

    for (const ally of nearbyIce) {
      if (ally.id === ice.id) continue;
      if (!isIceAlive(ally)) continue;

      const distance = getPositionDistance(ice.position, ally.position);
      if (distance <= 8) {
        ally.shieldAmount += shieldAmount;
        shieldTargets.push(ally.id);
      }
    }

    if (shieldTargets.length > 0) {
      result.shield = {
        shielded: true,
        targets: shieldTargets,
        shieldAmount,
      };
    }
  }

  return result;
}

// ============================================================================
// Master Behavior Processor
// ============================================================================

/**
 * Process behavior for any ICE type.
 */
export function processIceBehavior(
  ice: ICEInstance,
  player: CyberPlayer,
  context: {
    nodes: Map<string, CyberNode>;
    connections: NodeConnection[];
    allIce: ICEInstance[];
    patrolPaths: Map<string, string[]>;
    findPath: (from: string, to: string) => string | null;
  }
): IceBehaviorResult {
  switch (ice.type) {
    case "scanner":
      return processScannerBehavior(ice, player);

    case "probe":
      const patrolPath = context.patrolPaths.get(ice.id) ?? [];
      return processProbeBehavior(ice, player, patrolPath, context.nodes);

    case "tracker":
      return processTrackerBehavior(ice, player, context.findPath);

    case "sentinel":
      return processSentinelBehavior(ice, player, context.allIce);

    case "firewall":
      return processFirewallIceBehavior(ice, player);

    case "traceDaemon":
      return processTraceDaemonBehavior(ice, player);

    case "blackIce":
      return processBlackIceBehavior(ice, player, context.findPath);

    case "warden":
      return processWardenBehavior(ice, player, context.allIce);

    default:
      return {
        iceId: ice.id,
        iceType: ice.type,
        skipped: true,
        skipReason: `Unknown ICE type: ${ice.type}`,
      };
  }
}

// ============================================================================
// Counter-Attack Logic (for Firewall)
// ============================================================================

export type CounterAttackResult = {
  counters: boolean;
  damage: number;
  message: string;
};

/**
 * Process counter-attack when player attacks ICE.
 */
export function processCounterAttack(
  ice: ICEInstance,
  incomingDamage: number
): CounterAttackResult {
  const behavior = ICE_BEHAVIORS[ice.type];

  if (!behavior.reflectsDamage) {
    return { counters: false, damage: 0, message: "" };
  }

  // Reflect 50% of damage
  const reflectedDamage = Math.floor(incomingDamage * 0.5);

  return {
    counters: true,
    damage: reflectedDamage,
    message: `${ice.type} reflects ${reflectedDamage} damage back!`,
  };
}
