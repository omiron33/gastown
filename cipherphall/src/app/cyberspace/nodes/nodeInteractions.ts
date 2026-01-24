// src/app/cyberspace/nodes/nodeInteractions.ts
// Node interaction handlers for cyberspace gameplay

import type {
  CyberNode,
  CyberPlayer,
  CyberRunState,
  NodeType,
  ProgramInstance,
} from "../types";
import { NODE_AP_COSTS, PROGRAM_CATALOG } from "../types";
import { canInteract, getInteractionCost } from "./nodeTypes";

// ============================================================================
// Interaction Result Types
// ============================================================================

export type InteractionResult = {
  success: boolean;
  nodeId: string;
  nodeType: NodeType;
  message: string;

  // Effects
  dataExtracted?: number;
  traceReduced?: number;
  programGranted?: ProgramInstance;
  nodeDisabled?: boolean;
  objectiveProgress?: number;
  triggerJackout?: boolean;
  triggerVictory?: boolean;

  // Side effects
  iceDisabled?: string[];
  nodesRevealed?: string[];
};

export type InteractionValidation = {
  valid: boolean;
  reason?: string;
  apCost: number;
};

// ============================================================================
// Interaction Validation
// ============================================================================

/**
 * Validate if a node can be interacted with.
 */
export function validateInteraction(
  node: CyberNode,
  player: CyberPlayer
): InteractionValidation {
  // Check if node can be interacted with
  if (!canInteract(node)) {
    return {
      valid: false,
      reason: `Cannot interact with ${node.type} node`,
      apCost: 0,
    };
  }

  // Check AP cost
  const apCost = getInteractionCost(node);
  if (player.actionPoints < apCost) {
    return {
      valid: false,
      reason: `Not enough AP (need ${apCost}, have ${player.actionPoints})`,
      apCost,
    };
  }

  // Check if player is at the node
  if (player.currentNodeId !== node.id) {
    return {
      valid: false,
      reason: "Must be at the node to interact",
      apCost,
    };
  }

  // Check node state
  if (node.state !== "active") {
    return {
      valid: false,
      reason: `Node is ${node.state}`,
      apCost,
    };
  }

  return {
    valid: true,
    apCost,
  };
}

// ============================================================================
// Interaction Handlers
// ============================================================================

/**
 * Handle interaction with a data node.
 * Extracts credits/XP.
 */
export function handleDataInteraction(node: CyberNode): InteractionResult {
  const dataValue = node.dataValue ?? 50;

  return {
    success: true,
    nodeId: node.id,
    nodeType: "data",
    message: `Extracted ${dataValue} credits worth of data`,
    dataExtracted: dataValue,
    nodeDisabled: true,
    objectiveProgress: 1,
  };
}

/**
 * Handle interaction with a cache node.
 * Grants a random or specific program.
 */
export function handleCacheInteraction(
  node: CyberNode,
  availablePrograms: string[]
): InteractionResult {
  let programGranted: ProgramInstance | undefined;
  let message = "Cache is empty";

  if (node.programReward) {
    // Specific program reward
    const template = PROGRAM_CATALOG.find((p) => p.id === node.programReward);
    if (template) {
      programGranted = {
        templateId: template.id,
        instanceId: `prog_${Date.now()}`,
        currentCooldown: 0,
      };
      message = `Acquired program: ${template.name}`;
    }
  } else if (availablePrograms.length > 0) {
    // Random program from available pool
    const randomIndex = Math.floor(Math.random() * availablePrograms.length);
    const programId = availablePrograms[randomIndex];
    const template = PROGRAM_CATALOG.find((p) => p.id === programId);

    if (template) {
      programGranted = {
        templateId: template.id,
        instanceId: `prog_${Date.now()}`,
        currentCooldown: 0,
      };
      message = `Found program: ${template.name}`;
    }
  }

  return {
    success: true,
    nodeId: node.id,
    nodeType: "cache",
    message,
    programGranted,
    nodeDisabled: true,
  };
}

/**
 * Handle interaction with a purge node.
 * Reduces trace meter.
 */
export function handlePurgeInteraction(node: CyberNode): InteractionResult {
  const traceReduction = node.traceReduction ?? 20;

  return {
    success: true,
    nodeId: node.id,
    nodeType: "purge",
    message: `Trace reduced by ${traceReduction}`,
    traceReduced: traceReduction,
    nodeDisabled: true,
  };
}

/**
 * Handle interaction with a security node.
 * Disables associated ICE.
 */
export function handleSecurityInteraction(
  node: CyberNode,
  allNodes: Map<string, CyberNode>
): InteractionResult {
  const disabledIce = [...node.guardingIceIds];
  const revealedNodes: string[] = [];

  // Security nodes often reveal nearby hidden nodes
  for (const [nodeId, otherNode] of allNodes) {
    if (otherNode.state === "hidden") {
      // 50% chance to reveal each hidden node
      if (Math.random() < 0.5) {
        revealedNodes.push(nodeId);
      }
    }
  }

  return {
    success: true,
    nodeId: node.id,
    nodeType: "security",
    message: `Security disabled. ${disabledIce.length} ICE deactivated.`,
    iceDisabled: disabledIce,
    nodesRevealed: revealedNodes,
    nodeDisabled: true,
  };
}

/**
 * Handle interaction with the core node.
 * Primary objective completion.
 */
export function handleCoreInteraction(node: CyberNode): InteractionResult {
  return {
    success: true,
    nodeId: node.id,
    nodeType: "core",
    message: "System core accessed. Objective complete!",
    triggerVictory: true,
    nodeDisabled: true,
  };
}

/**
 * Handle interaction with a backdoor node.
 * Hidden exit with bonus rewards.
 */
export function handleBackdoorInteraction(node: CyberNode): InteractionResult {
  return {
    success: true,
    nodeId: node.id,
    nodeType: "backdoor",
    message: "Backdoor accessed. Clean exit with bonus!",
    triggerJackout: true,
    triggerVictory: true,
    dataExtracted: 100, // Bonus for finding backdoor
    nodeDisabled: true,
  };
}

// ============================================================================
// Trap Handling
// ============================================================================

export type TrapResult = {
  triggered: boolean;
  damage: number;
  revealed: boolean;
  message: string;
};

/**
 * Handle trap trigger when player enters a trap node.
 */
export function handleTrapTrigger(
  node: CyberNode,
  player: CyberPlayer
): TrapResult {
  // Check for Ghost Step buff
  const hasGhostStep = player.buffs.some((b) => b.effect.type === "ignoreTraps");

  if (hasGhostStep) {
    return {
      triggered: false,
      damage: 0,
      revealed: true,
      message: "Ghost Step active - trap avoided!",
    };
  }

  const damage = node.trapDamage ?? 15;

  return {
    triggered: true,
    damage,
    revealed: true,
    message: `Trap triggered! Took ${damage} damage.`,
  };
}

/**
 * Check if a trap can be detected (based on Perception).
 */
export function canDetectTrap(
  node: CyberNode,
  perception: number
): { detected: boolean; chance: number } {
  if (node.type !== "trap" || node.state !== "hidden") {
    return { detected: false, chance: 0 };
  }

  // Detection chance: 10% base + 5% per Perception
  const chance = Math.min(0.1 + perception * 0.05, 0.9);
  const detected = Math.random() < chance;

  return { detected, chance };
}

// ============================================================================
// Master Interaction Handler
// ============================================================================

/**
 * Process interaction with any node type.
 */
export function processNodeInteraction(
  node: CyberNode,
  player: CyberPlayer,
  runState: CyberRunState
): InteractionResult {
  // Validate first
  const validation = validateInteraction(node, player);
  if (!validation.valid) {
    return {
      success: false,
      nodeId: node.id,
      nodeType: node.type,
      message: validation.reason ?? "Cannot interact",
    };
  }

  // Handle by node type
  switch (node.type) {
    case "data":
      return handleDataInteraction(node);

    case "cache":
      // Get available programs (not in player deck)
      const deckPrograms = player.programs.map((p) => p.templateId);
      const availablePrograms = PROGRAM_CATALOG
        .filter((p) => !deckPrograms.includes(p.id))
        .map((p) => p.id);
      return handleCacheInteraction(node, availablePrograms);

    case "purge":
      return handlePurgeInteraction(node);

    case "security":
      return handleSecurityInteraction(node, runState.nodes);

    case "core":
      return handleCoreInteraction(node);

    case "backdoor":
      return handleBackdoorInteraction(node);

    default:
      return {
        success: false,
        nodeId: node.id,
        nodeType: node.type,
        message: `No interaction available for ${node.type}`,
      };
  }
}

// ============================================================================
// Firewall Handling
// ============================================================================

export type FirewallCheck = {
  blocked: boolean;
  canPhase: boolean;
  canDecrypt: boolean;
  lockLevel: number;
  message: string;
};

/**
 * Check if passage through a firewall is possible.
 */
export function checkFirewallPassage(
  node: CyberNode,
  player: CyberPlayer
): FirewallCheck {
  if (node.type !== "firewall") {
    return {
      blocked: false,
      canPhase: false,
      canDecrypt: false,
      lockLevel: 0,
      message: "Not a firewall",
    };
  }

  // Check for Phase buff
  const hasPhase = player.buffs.some((b) => b.effect.type === "phaseThrough");

  // Check for Decrypt program
  const hasDecrypt = player.programs.some(
    (p) => p.templateId === "decrypt" && p.currentCooldown === 0
  );

  return {
    blocked: true,
    canPhase: hasPhase,
    canDecrypt: hasDecrypt,
    lockLevel: 1, // Default lock level
    message: hasPhase
      ? "Phase active - can pass through"
      : hasDecrypt
        ? "Decrypt available - can unlock"
        : "Firewall blocked. Need Decrypt or Phase.",
  };
}

// ============================================================================
// Node Discovery
// ============================================================================

/**
 * Reveal nodes adjacent to the current position.
 */
export function discoverAdjacentNodes(
  currentNodeId: string,
  connections: { fromNodeId: string; toNodeId: string }[],
  nodes: Map<string, CyberNode>
): string[] {
  const revealed: string[] = [];

  for (const conn of connections) {
    let adjacentId: string | null = null;

    if (conn.fromNodeId === currentNodeId) {
      adjacentId = conn.toNodeId;
    } else if (conn.toNodeId === currentNodeId) {
      adjacentId = conn.fromNodeId;
    }

    if (adjacentId) {
      const node = nodes.get(adjacentId);
      if (node && node.state === "hidden") {
        revealed.push(adjacentId);
      }
    }
  }

  return revealed;
}

/**
 * Reveal nodes within a range (for Ping program).
 */
export function revealNodesInRange(
  centerPosition: { x: number; y: number; z: number },
  range: number,
  nodes: Map<string, CyberNode>
): string[] {
  const revealed: string[] = [];

  for (const [nodeId, node] of nodes) {
    if (node.state !== "hidden") continue;

    const distance = Math.sqrt(
      Math.pow(node.position.x - centerPosition.x, 2) +
      Math.pow(node.position.y - centerPosition.y, 2) +
      Math.pow(node.position.z - centerPosition.z, 2)
    );

    if (distance <= range) {
      revealed.push(nodeId);
    }
  }

  return revealed;
}
