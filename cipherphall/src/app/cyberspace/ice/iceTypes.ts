// src/app/cyberspace/ice/iceTypes.ts
// ICE (Intrusion Countermeasures Electronics) type definitions and configuration

import type {
  ICEType,
  ICETier,
  ICEInstance,
  ICEBehavior,
  CyberPosition,
  CyberNode,
} from "../types";
import {
  ICE_TYPES,
  ICE_TIERS,
  ICE_TYPE_TIERS,
  ICE_TIER_STATS,
  ICE_BEHAVIORS,
} from "../types";

// ============================================================================
// ICE Configuration
// ============================================================================

/** ICE spawn weights for mission generation (higher = more common) */
export const ICE_SPAWN_WEIGHTS: Record<ICEType, number> = {
  scanner: 30,      // Very common sentry
  probe: 25,        // Common patrol
  tracker: 10,      // Spawns dynamically
  sentinel: 8,      // Guards important nodes
  firewall: 12,     // Path blockers
  traceDaemon: 15,  // Trace builders
  blackIce: 2,      // Rare but deadly
  warden: 1,        // Boss only
};

/** ICE descriptions for UI */
export const ICE_DESCRIPTIONS: Record<ICEType, string> = {
  scanner: "Static security eye. Adds trace when nearby.",
  probe: "Patrolling drone. Follows fixed route.",
  tracker: "Hunter program. Pursues intruders.",
  sentinel: "Heavy guard. Shields nearby ICE.",
  firewall: "Path blocker. Reflects damage.",
  traceDaemon: "Trace accumulator. No damage but high trace.",
  blackIce: "Lethal program. Instant jack-out on kill.",
  warden: "System boss. Multi-phase threat.",
};

/** ICE visual colors for rendering */
export const ICE_COLORS: Record<ICETier, string> = {
  sentry: "#00ff88",     // Green - weak
  patrol: "#00ffff",     // Cyan - moderate
  hunter: "#ff9900",     // Orange - dangerous
  guardian: "#ff00ff",   // Magenta - strong
  apex: "#ff0000",       // Red - deadly
};

/** ICE mesh IDs for 3D rendering */
export const ICE_MESH_IDS: Record<ICEType, string> = {
  scanner: "cyber_ice_scanner",
  probe: "cyber_ice_probe",
  tracker: "cyber_ice_tracker",
  sentinel: "cyber_ice_sentinel",
  firewall: "cyber_ice_firewall",
  traceDaemon: "cyber_ice_trace_daemon",
  blackIce: "cyber_ice_black",
  warden: "cyber_ice_warden",
};

// ============================================================================
// ICE Stats Calculation
// ============================================================================

/** Difficulty multipliers for ICE stats */
export const DIFFICULTY_MULTIPLIERS = {
  easy: { hp: 0.7, damage: 0.7, trace: 0.5 },
  medium: { hp: 1.0, damage: 1.0, trace: 1.0 },
  hard: { hp: 1.3, damage: 1.3, trace: 1.5 },
  extreme: { hp: 1.6, damage: 1.5, trace: 2.0 },
} as const;

export type DifficultyLevel = keyof typeof DIFFICULTY_MULTIPLIERS;

/** Calculate ICE stats with difficulty scaling */
export function calculateIceStats(
  iceType: ICEType,
  difficulty: DifficultyLevel = "medium"
): { hp: number; damage: number; armor: number } {
  const tier = ICE_TYPE_TIERS[iceType];
  const baseStats = ICE_TIER_STATS[tier];
  const mult = DIFFICULTY_MULTIPLIERS[difficulty];

  return {
    hp: Math.round(baseStats.baseHP * mult.hp),
    damage: Math.round(baseStats.baseDamage * mult.damage),
    armor: tier === "guardian" ? 5 : tier === "apex" ? 10 : 0,
  };
}

// ============================================================================
// ICE Factory
// ============================================================================

let iceIdCounter = 0;

/** Generate a unique ICE ID */
export function generateIceId(): string {
  return `ice_${++iceIdCounter}`;
}

/** Reset the ICE ID counter (for new runs) */
export function resetIceIdCounter(): void {
  iceIdCounter = 0;
}

/** Create a new ICE instance */
export function createIce(
  type: ICEType,
  nodeId: string,
  position: CyberPosition,
  difficulty: DifficultyLevel = "medium",
  overrides: Partial<ICEInstance> = {}
): ICEInstance {
  const tier = ICE_TYPE_TIERS[type];
  const behavior = ICE_BEHAVIORS[type];
  const stats = calculateIceStats(type, difficulty);

  return {
    id: generateIceId(),
    type,
    tier,
    position: { ...position },
    currentNodeId: nodeId,
    maxHP: stats.hp,
    currentHP: stats.hp,
    damage: stats.damage,
    armor: stats.armor,
    isActive: !behavior.spawnThreshold, // Inactive if spawn-triggered
    isAlerted: false,
    patrolIndex: 0,
    targetNodeId: null,
    shieldAmount: 0,
    stunTurns: 0,
    ...overrides,
  };
}

/** Create a scanner (static sentry) */
export function createScanner(
  nodeId: string,
  position: CyberPosition,
  difficulty?: DifficultyLevel
): ICEInstance {
  return createIce("scanner", nodeId, position, difficulty);
}

/** Create a probe (patrol) */
export function createProbe(
  nodeId: string,
  position: CyberPosition,
  patrolPath: string[],
  difficulty?: DifficultyLevel
): ICEInstance {
  return createIce("probe", nodeId, position, difficulty, {
    patrolIndex: 0,
  });
}

/** Create a tracker (hunter) */
export function createTracker(
  nodeId: string,
  position: CyberPosition,
  difficulty?: DifficultyLevel
): ICEInstance {
  return createIce("tracker", nodeId, position, difficulty, {
    isActive: false, // Spawns when trace hits threshold
    isAlerted: true,
  });
}

/** Create a sentinel (guardian) */
export function createSentinel(
  nodeId: string,
  position: CyberPosition,
  difficulty?: DifficultyLevel
): ICEInstance {
  return createIce("sentinel", nodeId, position, difficulty);
}

/** Create a firewall ICE */
export function createFirewallIce(
  nodeId: string,
  position: CyberPosition,
  difficulty?: DifficultyLevel
): ICEInstance {
  return createIce("firewall", nodeId, position, difficulty);
}

/** Create a trace daemon */
export function createTraceDaemon(
  nodeId: string,
  position: CyberPosition,
  difficulty?: DifficultyLevel
): ICEInstance {
  return createIce("traceDaemon", nodeId, position, difficulty);
}

/** Create black ICE (lethal) */
export function createBlackIce(
  nodeId: string,
  position: CyberPosition,
  difficulty?: DifficultyLevel
): ICEInstance {
  return createIce("blackIce", nodeId, position, difficulty, {
    isActive: false, // Only spawns at critical trace
    isAlerted: true,
  });
}

/** Create a warden (boss) */
export function createWarden(
  nodeId: string,
  position: CyberPosition,
  difficulty?: DifficultyLevel
): ICEInstance {
  return createIce("warden", nodeId, position, difficulty, {
    isActive: true,
    isAlerted: false,
  });
}

// ============================================================================
// ICE State Helpers
// ============================================================================

/** Check if ICE is alive */
export function isIceAlive(ice: ICEInstance): boolean {
  return ice.currentHP > 0;
}

/** Check if ICE is active and can act */
export function canIceAct(ice: ICEInstance): boolean {
  return ice.isActive && ice.currentHP > 0 && ice.stunTurns === 0;
}

/** Get ICE health percentage */
export function getIceHealthPercent(ice: ICEInstance): number {
  return (ice.currentHP / ice.maxHP) * 100;
}

/** Check if ICE is damaged */
export function isIceDamaged(ice: ICEInstance): boolean {
  return ice.currentHP < ice.maxHP;
}

/** Check if ICE is low health */
export function isIceLowHealth(ice: ICEInstance, threshold: number = 30): boolean {
  return getIceHealthPercent(ice) <= threshold;
}

// ============================================================================
// ICE Targeting
// ============================================================================

/** Get ICE threat level (for targeting priority) */
export function getIceThreatLevel(ice: ICEInstance): number {
  const behavior = ICE_BEHAVIORS[ice.type];

  let threat = 0;

  // Base threat by tier
  switch (ice.tier) {
    case "sentry":
      threat = 1;
      break;
    case "patrol":
      threat = 2;
      break;
    case "hunter":
      threat = 4;
      break;
    case "guardian":
      threat = 3;
      break;
    case "apex":
      threat = 5;
      break;
  }

  // Modifiers
  if (behavior.isLethal) threat += 3;
  if (behavior.pursuesPlayer) threat += 2;
  if (behavior.addsTrace) threat += 1;
  if (behavior.shieldsAllies) threat += 1;

  return threat;
}

/** Sort ICE by threat level (highest first) */
export function sortIceByThreat(iceList: ICEInstance[]): ICEInstance[] {
  return [...iceList].sort((a, b) => getIceThreatLevel(b) - getIceThreatLevel(a));
}

/** Sort ICE by distance to player */
export function sortIceByDistance(
  iceList: ICEInstance[],
  playerPosition: CyberPosition
): ICEInstance[] {
  return [...iceList].sort((a, b) => {
    const distA = Math.sqrt(
      Math.pow(a.position.x - playerPosition.x, 2) +
      Math.pow(a.position.y - playerPosition.y, 2) +
      Math.pow(a.position.z - playerPosition.z, 2)
    );
    const distB = Math.sqrt(
      Math.pow(b.position.x - playerPosition.x, 2) +
      Math.pow(b.position.y - playerPosition.y, 2) +
      Math.pow(b.position.z - playerPosition.z, 2)
    );
    return distA - distB;
  });
}

// ============================================================================
// ICE Placement
// ============================================================================

/** Get nodes suitable for ICE placement by type */
export function getValidIcePlacementNodes(
  iceType: ICEType,
  nodes: Map<string, CyberNode>
): string[] {
  const validNodes: string[] = [];

  for (const [nodeId, node] of nodes) {
    // Skip entry node
    if (node.type === "entry") continue;

    // Type-specific placement rules
    switch (iceType) {
      case "scanner":
        // Scanners near data or security nodes
        if (["data", "security", "relay"].includes(node.type)) {
          validNodes.push(nodeId);
        }
        break;

      case "sentinel":
        // Sentinels guard core and important nodes
        if (["core", "security", "backdoor"].includes(node.type)) {
          validNodes.push(nodeId);
        }
        break;

      case "firewall":
        // Firewall ICE on firewall nodes
        if (node.type === "firewall") {
          validNodes.push(nodeId);
        }
        break;

      case "warden":
        // Warden at core only
        if (node.type === "core") {
          validNodes.push(nodeId);
        }
        break;

      default:
        // Other ICE can be placed anywhere except entry
        validNodes.push(nodeId);
    }
  }

  return validNodes;
}

/** Place ICE on a node and update node's guarding list */
export function placeIceOnNode(
  ice: ICEInstance,
  node: CyberNode
): void {
  ice.currentNodeId = node.id;
  ice.position = { ...node.position };

  if (!node.guardingIceIds.includes(ice.id)) {
    node.guardingIceIds.push(ice.id);
  }
}

/** Remove ICE from a node */
export function removeIceFromNode(
  ice: ICEInstance,
  node: CyberNode
): void {
  const index = node.guardingIceIds.indexOf(ice.id);
  if (index !== -1) {
    node.guardingIceIds.splice(index, 1);
  }
}
