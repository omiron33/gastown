// src/app/cyberspace/ice/iceAI.ts
// ICE AI pathfinding, spawn triggers, and tactical decisions

import type {
  ICEInstance,
  ICEType,
  CyberNode,
  CyberPlayer,
  NodeConnection,
  CyberPosition,
} from "../types";
import { ICE_BEHAVIORS, TRACE_THRESHOLDS } from "../types";
import { buildAdjacencyMap, findPath, bfsPath, getNeighbors, type AdjacencyMap } from "../nodes/pathfinding";
import {
  createTracker,
  createBlackIce,
  createScanner,
  createProbe,
  isIceAlive,
  ICE_SPAWN_WEIGHTS,
  type DifficultyLevel,
} from "./iceTypes";
import { pickWeighted, shuffle } from "../nodes/nodeGenerator";

// ============================================================================
// AI State
// ============================================================================

export type IceAIState = {
  adjacencyMap: AdjacencyMap;
  patrolPaths: Map<string, string[]>;
  spawnedTrackers: number;
  spawnedBlackIce: boolean;
  lastAlertTurn: number;
};

/** Initialize AI state */
export function createIceAIState(
  connections: NodeConnection[]
): IceAIState {
  return {
    adjacencyMap: buildAdjacencyMap(connections, true),
    patrolPaths: new Map(),
    spawnedTrackers: 0,
    spawnedBlackIce: false,
    lastAlertTurn: 0,
  };
}

// ============================================================================
// Pathfinding for ICE
// ============================================================================

/**
 * Find the next node to move toward a target.
 * Returns the first step in the path, or null if no path exists.
 */
export function findNextMoveToward(
  currentNodeId: string,
  targetNodeId: string,
  nodes: Map<string, CyberNode>,
  adjacency: AdjacencyMap
): string | null {
  if (currentNodeId === targetNodeId) return null;

  const path = findPath(currentNodeId, targetNodeId, nodes, adjacency);

  if (path.found && path.path.length > 1) {
    return path.path[1]; // First step after current position
  }

  // Fallback to BFS if A* fails
  const bfsResult = bfsPath(currentNodeId, targetNodeId, adjacency);
  if (bfsResult.found && bfsResult.path.length > 1) {
    return bfsResult.path[1];
  }

  return null;
}

/**
 * Find the next node to move away from a target.
 * Used for retreat behavior.
 */
export function findNextMoveAway(
  currentNodeId: string,
  threatNodeId: string,
  nodes: Map<string, CyberNode>,
  adjacency: AdjacencyMap
): string | null {
  const neighbors = getNeighbors(currentNodeId, adjacency);
  if (neighbors.length === 0) return null;

  const currentNode = nodes.get(currentNodeId);
  const threatNode = nodes.get(threatNodeId);
  if (!currentNode || !threatNode) return neighbors[0];

  // Find neighbor that maximizes distance from threat
  let bestNeighbor: string | null = null;
  let bestDistance = -Infinity;

  for (const neighborId of neighbors) {
    const neighbor = nodes.get(neighborId);
    if (!neighbor) continue;

    const distance = Math.sqrt(
      Math.pow(neighbor.position.x - threatNode.position.x, 2) +
      Math.pow(neighbor.position.y - threatNode.position.y, 2) +
      Math.pow(neighbor.position.z - threatNode.position.z, 2)
    );

    if (distance > bestDistance) {
      bestDistance = distance;
      bestNeighbor = neighborId;
    }
  }

  return bestNeighbor;
}

// ============================================================================
// Patrol Path Generation
// ============================================================================

/**
 * Generate a patrol path for a probe.
 * Creates a loop starting from the home node.
 */
export function generatePatrolPath(
  homeNodeId: string,
  nodes: Map<string, CyberNode>,
  adjacency: AdjacencyMap,
  maxLength: number = 4
): string[] {
  const path: string[] = [homeNodeId];
  const visited = new Set<string>([homeNodeId]);

  let current = homeNodeId;

  // Build outward path
  for (let i = 0; i < Math.floor(maxLength / 2); i++) {
    const neighbors = getNeighbors(current, adjacency)
      .filter((n) => !visited.has(n));

    if (neighbors.length === 0) break;

    // Prefer nodes with fewer connections (edges of network)
    neighbors.sort((a, b) => {
      const aConnections = getNeighbors(a, adjacency).length;
      const bConnections = getNeighbors(b, adjacency).length;
      return aConnections - bConnections;
    });

    const next = neighbors[0];
    path.push(next);
    visited.add(next);
    current = next;
  }

  // Build return path (reverse, excluding endpoints)
  const returnPath = path.slice(1, -1).reverse();
  path.push(...returnPath);

  return path;
}

/**
 * Assign patrol paths to all probe ICE.
 */
export function assignPatrolPaths(
  iceList: ICEInstance[],
  nodes: Map<string, CyberNode>,
  adjacency: AdjacencyMap
): Map<string, string[]> {
  const paths = new Map<string, string[]>();

  for (const ice of iceList) {
    if (ice.type !== "probe") continue;

    const path = generatePatrolPath(ice.currentNodeId, nodes, adjacency);
    paths.set(ice.id, path);
  }

  return paths;
}

// ============================================================================
// Spawn Triggers
// ============================================================================

export type SpawnTriggerResult = {
  shouldSpawn: boolean;
  iceType: ICEType;
  spawnNodeId: string;
  reason: string;
};

/**
 * Check if trace level triggers ICE spawn.
 */
export function checkTraceSpawnTrigger(
  currentTrace: number,
  aiState: IceAIState,
  nodes: Map<string, CyberNode>,
  currentTurn: number
): SpawnTriggerResult | null {
  // Prevent spam spawning (minimum 3 turns between spawns)
  if (currentTurn - aiState.lastAlertTurn < 3) {
    return null;
  }

  // Check tracker spawn (60% trace)
  if (currentTrace >= TRACE_THRESHOLDS.critical && aiState.spawnedTrackers < 2) {
    const securityNodes = Array.from(nodes.values())
      .filter((n) => n.type === "security" && n.state === "active");

    if (securityNodes.length > 0) {
      const spawnNode = securityNodes[Math.floor(Math.random() * securityNodes.length)];
      return {
        shouldSpawn: true,
        iceType: "tracker",
        spawnNodeId: spawnNode.id,
        reason: `Trace reached ${currentTrace}% - Tracker deployed`,
      };
    }
  }

  // Check Black ICE spawn (90% trace, once only)
  if (currentTrace >= TRACE_THRESHOLDS.maximum - 10 && !aiState.spawnedBlackIce) {
    const coreNode = Array.from(nodes.values())
      .find((n) => n.type === "core");

    if (coreNode) {
      return {
        shouldSpawn: true,
        iceType: "blackIce",
        spawnNodeId: coreNode.id,
        reason: `Trace critical at ${currentTrace}% - BLACK ICE ACTIVATED`,
      };
    }
  }

  return null;
}

/**
 * Spawn ICE from trigger result.
 */
export function spawnFromTrigger(
  trigger: SpawnTriggerResult,
  nodes: Map<string, CyberNode>,
  aiState: IceAIState,
  difficulty: DifficultyLevel = "medium"
): ICEInstance | null {
  const node = nodes.get(trigger.spawnNodeId);
  if (!node) return null;

  let ice: ICEInstance | null = null;

  switch (trigger.iceType) {
    case "tracker":
      ice = createTracker(node.id, node.position, difficulty);
      ice.isActive = true;
      aiState.spawnedTrackers++;
      break;

    case "blackIce":
      ice = createBlackIce(node.id, node.position, difficulty);
      ice.isActive = true;
      aiState.spawnedBlackIce = true;
      break;
  }

  return ice;
}

// ============================================================================
// Alert System
// ============================================================================

/**
 * Alert all ICE when player is detected.
 */
export function alertAllIce(
  iceList: ICEInstance[],
  playerNodeId: string,
  aiState: IceAIState
): void {
  for (const ice of iceList) {
    if (!isIceAlive(ice)) continue;

    // Hunters and Black ICE always pursue
    const behavior = ICE_BEHAVIORS[ice.type];
    if (behavior.pursuesPlayer) {
      ice.isAlerted = true;
      ice.targetNodeId = playerNodeId;
    }

    // Activate dormant ICE
    if (!ice.isActive && behavior.spawnThreshold) {
      ice.isActive = true;
    }
  }
}

/**
 * Check if any ICE can detect the player.
 */
export function checkPlayerDetection(
  iceList: ICEInstance[],
  player: CyberPlayer,
  nodes: Map<string, CyberNode>
): { detected: boolean; detectors: string[] } {
  const detectors: string[] = [];

  for (const ice of iceList) {
    if (!ice.isActive || !isIceAlive(ice)) continue;

    // Check if on same node
    if (ice.currentNodeId === player.currentNodeId) {
      detectors.push(ice.id);
      continue;
    }

    // Check detection range (for scanners mainly)
    const iceNode = nodes.get(ice.currentNodeId);
    const playerNode = nodes.get(player.currentNodeId);

    if (iceNode && playerNode) {
      const distance = Math.sqrt(
        Math.pow(iceNode.position.x - playerNode.position.x, 2) +
        Math.pow(iceNode.position.y - playerNode.position.y, 2) +
        Math.pow(iceNode.position.z - playerNode.position.z, 2)
      );

      // Scanners have limited range
      if (ice.type === "scanner" && distance <= 5) {
        detectors.push(ice.id);
      }
    }
  }

  return {
    detected: detectors.length > 0,
    detectors,
  };
}

// ============================================================================
// Initial ICE Placement
// ============================================================================

export type IcePlacementConfig = {
  totalIce: number;
  difficulty: DifficultyLevel;
  guaranteeWarden: boolean;
  excludeTypes?: ICEType[];
};

/**
 * Generate initial ICE placement for a mission.
 */
export function generateInitialIcePlacement(
  nodes: Map<string, CyberNode>,
  connections: NodeConnection[],
  config: IcePlacementConfig,
  rng: () => number
): ICEInstance[] {
  const iceList: ICEInstance[] = [];
  const adjacency = buildAdjacencyMap(connections, true);

  // Get valid placement nodes (exclude entry)
  const validNodes = Array.from(nodes.values())
    .filter((n) => n.type !== "entry");

  if (validNodes.length === 0) return iceList;

  // Determine ICE types to spawn
  const excludeTypes = new Set(config.excludeTypes ?? []);
  if (!config.guaranteeWarden) {
    excludeTypes.add("warden");
  }

  // Exclude spawn-triggered types
  excludeTypes.add("tracker");
  excludeTypes.add("blackIce");

  const availableTypes = (Object.keys(ICE_SPAWN_WEIGHTS) as ICEType[])
    .filter((type) => !excludeTypes.has(type));

  const weights = availableTypes.map((type) => ICE_SPAWN_WEIGHTS[type]);

  // Place ICE
  const usedNodes = new Set<string>();

  for (let i = 0; i < config.totalIce; i++) {
    // Pick ICE type
    const iceType = pickWeighted(availableTypes, weights, rng);

    // Pick node (prefer specific node types for certain ICE)
    let targetNode: CyberNode | undefined;

    switch (iceType) {
      case "sentinel":
        targetNode = validNodes.find(
          (n) => !usedNodes.has(n.id) && (n.type === "core" || n.type === "security")
        );
        break;

      case "firewall":
        targetNode = validNodes.find(
          (n) => !usedNodes.has(n.id) && n.type === "firewall"
        );
        break;

      case "warden":
        targetNode = validNodes.find(
          (n) => n.type === "core"
        );
        break;

      default:
        // Random valid node
        const available = validNodes.filter((n) => !usedNodes.has(n.id));
        if (available.length > 0) {
          targetNode = available[Math.floor(rng() * available.length)];
        }
    }

    if (!targetNode) continue;

    // Create ICE
    let ice: ICEInstance;

    switch (iceType) {
      case "scanner":
        ice = createScanner(targetNode.id, targetNode.position, config.difficulty);
        break;

      case "probe":
        ice = createProbe(
          targetNode.id,
          targetNode.position,
          generatePatrolPath(targetNode.id, nodes, adjacency),
          config.difficulty
        );
        break;

      default:
        ice = {
          id: `ice_${i + 1}`,
          type: iceType,
          tier: "patrol",
          position: { ...targetNode.position },
          currentNodeId: targetNode.id,
          maxHP: 30,
          currentHP: 30,
          damage: 10,
          armor: 0,
          isActive: true,
          isAlerted: false,
          patrolIndex: 0,
          targetNodeId: null,
          shieldAmount: 0,
          stunTurns: 0,
        };
    }

    iceList.push(ice);
    usedNodes.add(targetNode.id);
  }

  return iceList;
}

// ============================================================================
// Combat Resolution
// ============================================================================

export type CombatResult = {
  damage: number;
  isCritical: boolean;
  isKill: boolean;
  message: string;
};

/**
 * Calculate damage from player attack on ICE.
 */
export function calculatePlayerDamageToIce(
  baseDamage: number,
  control: number,
  ice: ICEInstance,
  ignoresArmor: boolean = false
): CombatResult {
  // Scaling: +10% damage per Control point
  const scaledDamage = Math.floor(baseDamage * (1 + control * 0.1));

  // Apply armor reduction unless ignored
  const armorReduction = ignoresArmor ? 0 : ice.armor;
  const finalDamage = Math.max(1, scaledDamage - armorReduction);

  // Check for critical (5% base + 1% per Control)
  const critChance = 0.05 + control * 0.01;
  const isCritical = Math.random() < critChance;
  const critDamage = isCritical ? Math.floor(finalDamage * 1.5) : finalDamage;

  // Apply shield first
  let damageAfterShield = critDamage;
  if (ice.shieldAmount > 0) {
    const shieldAbsorbed = Math.min(ice.shieldAmount, critDamage);
    ice.shieldAmount -= shieldAbsorbed;
    damageAfterShield -= shieldAbsorbed;
  }

  // Apply damage
  ice.currentHP -= damageAfterShield;
  const isKill = ice.currentHP <= 0;

  return {
    damage: damageAfterShield,
    isCritical,
    isKill,
    message: isCritical
      ? `CRITICAL HIT! ${damageAfterShield} damage to ${ice.type}${isKill ? " - DESTROYED" : ""}`
      : `${damageAfterShield} damage to ${ice.type}${isKill ? " - DESTROYED" : ""}`,
  };
}

/**
 * Calculate damage from ICE attack on player.
 */
export function calculateIceDamageToPlayer(
  ice: ICEInstance,
  player: CyberPlayer
): CombatResult {
  let damage = ice.damage;

  // Check for immunity buff
  const isImmune = player.buffs.some((b) => b.effect.type === "immunity");
  if (isImmune) {
    return {
      damage: 0,
      isCritical: false,
      isKill: false,
      message: "Attack blocked by Fortress!",
    };
  }

  // Check for dodge
  const hasDodge = player.buffs.some((b) => b.effect.type === "dodgeChance");
  if (hasDodge && Math.random() < 0.5) {
    return {
      damage: 0,
      isCritical: false,
      isKill: false,
      message: "Attack dodged with Mirage!",
    };
  }

  // Apply shield
  if (player.shieldAmount > 0) {
    const shieldAbsorbed = Math.min(player.shieldAmount, damage);
    player.shieldAmount -= shieldAbsorbed;
    damage -= shieldAbsorbed;
  }

  // Apply damage
  player.integrity -= damage;
  const isKill = player.integrity <= 0;

  // Check for Black ICE lethal
  const behavior = ICE_BEHAVIORS[ice.type];
  const isLethal = behavior.isLethal && isKill;

  return {
    damage,
    isCritical: false,
    isKill,
    message: isLethal
      ? `BLACK ICE KILLS! ${damage} damage - FORCED JACK-OUT`
      : `${ice.type} attacks for ${damage} damage${isKill ? " - DEFEATED" : ""}`,
  };
}
