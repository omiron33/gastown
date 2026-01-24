// src/app/cyberspace/programs/programExecutor.ts
// Program execution logic for Ether Run

import type {
  Program,
  ProgramEffect,
  CyberspaceState,
  ICE,
  CyberNode,
  PlayerStats,
} from "../types";
import { PROGRAM_CATALOG } from "./programCatalog";

// ============================================================================
// Execution Result
// ============================================================================

export type ExecutionResult = {
  success: boolean;
  effects: AppliedEffect[];
  message: string;
  traceGenerated: number;
  cooldownSet: number;
};

export type AppliedEffect = {
  type: string;
  targetId: string;
  value: number;
  description: string;
};

// ============================================================================
// Program Executor
// ============================================================================

export function executeProgram(
  programId: string,
  targetId: string | null,
  state: CyberspaceState,
  playerStats: PlayerStats
): ExecutionResult {
  const program = PROGRAM_CATALOG[programId];

  if (!program) {
    return {
      success: false,
      effects: [],
      message: "Program not found",
      traceGenerated: 0,
      cooldownSet: 0,
    };
  }

  // Check AP cost
  if (state.currentAP < program.apCost) {
    return {
      success: false,
      effects: [],
      message: "Insufficient AP",
      traceGenerated: 0,
      cooldownSet: 0,
    };
  }

  // Check cooldown
  const cooldown = state.programCooldowns[programId] ?? 0;
  if (cooldown > 0) {
    return {
      success: false,
      effects: [],
      message: `On cooldown (${cooldown} turns)`,
      traceGenerated: 0,
      cooldownSet: 0,
    };
  }

  // Execute effects
  const appliedEffects: AppliedEffect[] = [];
  let totalTrace = 2; // Base trace for using any program

  for (const effect of program.effects) {
    const result = applyEffect(effect, targetId, state, playerStats);
    appliedEffects.push(...result.effects);
    totalTrace += result.traceGenerated;
  }

  return {
    success: true,
    effects: appliedEffects,
    message: `${program.name} executed successfully`,
    traceGenerated: totalTrace,
    cooldownSet: program.cooldown,
  };
}

// ============================================================================
// Effect Application
// ============================================================================

function applyEffect(
  effect: ProgramEffect,
  targetId: string | null,
  state: CyberspaceState,
  playerStats: PlayerStats
): { effects: AppliedEffect[]; traceGenerated: number } {
  const effects: AppliedEffect[] = [];
  let traceGenerated = 0;

  switch (effect.type) {
    case "damage": {
      if (!targetId) break;

      let damage = effect.value;

      // Apply stat scaling
      if (effect.statScaling) {
        const statValue = playerStats[effect.statScaling.stat] ?? 0;
        damage += Math.floor(statValue * effect.statScaling.multiplier);
      }

      if (effect.target === "aoe" && effect.radius) {
        // Find all ICE in range
        const targetNode = state.nodes.find((n) => n.id === targetId);
        if (targetNode) {
          const iceInRange = state.ice.filter((ice) => {
            const iceNode = state.nodes.find((n) => n.id === ice.currentNodeId);
            if (!iceNode) return false;
            return getNodeDistance(targetNode, iceNode) <= effect.radius!;
          });

          iceInRange.forEach((ice) => {
            effects.push({
              type: "damage",
              targetId: ice.id,
              value: damage,
              description: `${ice.name} takes ${damage} damage`,
            });
          });
        }
      } else {
        effects.push({
          type: "damage",
          targetId,
          value: damage,
          description: `Target takes ${damage} damage`,
        });
      }
      break;
    }

    case "execute": {
      if (!targetId) break;
      const ice = state.ice.find((i) => i.id === targetId);
      if (ice && ice.currentHP / ice.maxHP <= effect.threshold!) {
        effects.push({
          type: "execute",
          targetId,
          value: ice.currentHP,
          description: `${ice.name} executed!`,
        });
      } else {
        effects.push({
          type: "execute_fail",
          targetId: targetId ?? "",
          value: 0,
          description: "Target above execution threshold",
        });
      }
      break;
    }

    case "buff": {
      effects.push({
        type: "buff",
        targetId: "player",
        value: effect.value,
        description: `Applied ${effect.buff} (${effect.duration} turns)`,
      });
      break;
    }

    case "reveal": {
      const radius = effect.radius ?? 2;
      const playerNode = state.nodes.find((n) => n.id === state.playerNodeId);
      if (playerNode) {
        state.nodes.forEach((node) => {
          if (getNodeDistance(playerNode, node) <= radius && !node.revealed) {
            effects.push({
              type: "reveal",
              targetId: node.id,
              value: 1,
              description: `Revealed ${node.type} node`,
            });
          }
        });
        state.ice.forEach((ice) => {
          if (!ice.revealed) {
            const iceNode = state.nodes.find((n) => n.id === ice.currentNodeId);
            if (iceNode && getNodeDistance(playerNode, iceNode) <= radius) {
              effects.push({
                type: "reveal_ice",
                targetId: ice.id,
                value: 1,
                description: `Revealed ${ice.type} ICE`,
              });
            }
          }
        });
      }
      break;
    }

    case "unlock": {
      if (!targetId) break;
      const node = state.nodes.find((n) => n.id === targetId);
      if (node && node.state === "locked") {
        effects.push({
          type: "unlock",
          targetId,
          value: 1,
          description: `Unlocked ${node.type} node`,
        });
      }
      break;
    }

    case "cleanse": {
      effects.push({
        type: "cleanse",
        targetId: "player",
        value: 1,
        description: "Removed all debuffs",
      });
      break;
    }

    case "trace_reduce": {
      effects.push({
        type: "trace_reduce",
        targetId: "player",
        value: effect.value,
        description: `Reduced trace by ${effect.value}`,
      });
      traceGenerated -= effect.value; // Negative trace
      break;
    }

    case "ap_boost": {
      effects.push({
        type: "ap_boost",
        targetId: "player",
        value: effect.value,
        description: `Gained ${effect.value} AP`,
      });
      break;
    }

    case "teleport": {
      if (!targetId) break;
      effects.push({
        type: "teleport",
        targetId,
        value: 1,
        description: "Teleported to target node",
      });
      break;
    }
  }

  return { effects, traceGenerated };
}

// ============================================================================
// Helpers
// ============================================================================

function getNodeDistance(a: CyberNode, b: CyberNode): number {
  // Simple grid distance for now
  const dx = a.position.x - b.position.x;
  const dy = a.position.y - b.position.y;
  return Math.abs(dx) + Math.abs(dy);
}

// ============================================================================
// Validation
// ============================================================================

export function canUseProgram(
  programId: string,
  state: CyberspaceState
): { canUse: boolean; reason?: string } {
  const program = PROGRAM_CATALOG[programId];

  if (!program) {
    return { canUse: false, reason: "Program not found" };
  }

  if (state.currentAP < program.apCost) {
    return { canUse: false, reason: `Requires ${program.apCost} AP` };
  }

  const cooldown = state.programCooldowns[programId] ?? 0;
  if (cooldown > 0) {
    return { canUse: false, reason: `Cooldown: ${cooldown} turns` };
  }

  return { canUse: true };
}

export function getValidTargets(
  programId: string,
  state: CyberspaceState
): string[] {
  const program = PROGRAM_CATALOG[programId];
  if (!program) return [];

  const playerNode = state.nodes.find((n) => n.id === state.playerNodeId);
  if (!playerNode) return [];

  switch (program.targetType) {
    case "self":
      return ["player"];

    case "enemy":
      return state.ice
        .filter((ice) => {
          const iceNode = state.nodes.find((n) => n.id === ice.currentNodeId);
          if (!iceNode) return false;
          return getNodeDistance(playerNode, iceNode) <= program.range;
        })
        .map((ice) => ice.id);

    case "node":
      return state.nodes
        .filter((node) => {
          if (node.id === playerNode.id) return false;
          return getNodeDistance(playerNode, node) <= program.range;
        })
        .map((node) => node.id);

    case "area":
      return state.nodes
        .filter((node) => getNodeDistance(playerNode, node) <= program.range)
        .map((node) => node.id);

    default:
      return [];
  }
}
