// src/app/cyberspace/state.ts
// Zustand store for Ether Run cyberspace state management

// @ts-nocheck
import create from "zustand";
import { immer } from "zustand/middleware/immer";
import type { BaseStats } from "../gear/types";
import {
  type CyberNode,
  type CyberPlayer,
  type CyberRunState,
  type CyberMission,
  type CyberUIState,
  type CyberAction,
  type CyberEvent,
  type ICEInstance,
  type NodeConnection,
  type ProgramInstance,
  type TurnPhase,
  type SelectedEntity,
  type PlayerBuff,
  type PlayerDebuff,
  type MissionResult,
  type ICEType,
  calculateCyberStats,
  calculateDamage,
  getTraceLevel,
  TRACE_THRESHOLDS,
  PROGRAM_CATALOG,
  ICE_BEHAVIORS,
  getIceStats,
  ICE_TYPE_TIERS,
  NODE_AP_COSTS,
} from "./types";

// ============================================================================
// Store Types
// ============================================================================

type CyberStoreState = {
  // Run state (null when not in cyberspace)
  run: CyberRunState | null;

  // UI state
  ui: CyberUIState;

  // Player base stats (from gear context)
  baseStats: BaseStats | null;

  // Deck building (available programs)
  availablePrograms: ProgramInstance[];

  // Historical results
  completedRuns: MissionResult[];

  // Loading state
  isLoading: boolean;
  error: string | null;
};

type CyberStoreActions = {
  // Run lifecycle
  startRun: (mission: CyberMission, baseStats: BaseStats, deck: ProgramInstance[]) => void;
  endRun: (victory: boolean) => MissionResult | null;
  resetRun: () => void;

  // Player actions
  moveToNode: (nodeId: string) => boolean;
  interactWithNode: () => boolean;
  useProgram: (programId: string, targetId?: string) => boolean;
  attackIce: (iceId: string) => boolean;
  endTurn: () => void;
  jackOut: () => void;

  // Turn management
  advancePhase: () => void;
  processIcePhase: () => void;
  processSystemPhase: () => void;

  // State modifiers
  applyDamageToPlayer: (damage: number) => void;
  applyDamageToIce: (iceId: string, damage: number) => void;
  addTrace: (amount: number) => void;
  removeTrace: (amount: number) => void;
  addBuff: (buff: PlayerBuff) => void;
  addDebuff: (debuff: PlayerDebuff) => void;
  removeBuff: (buffId: string) => void;
  removeDebuff: (debuffId: string) => void;
  spawnIce: (iceType: ICEType, nodeId: string) => void;
  revealNode: (nodeId: string) => void;
  unlockConnection: (fromNodeId: string, toNodeId: string) => void;

  // UI actions
  selectEntity: (entity: SelectedEntity) => void;
  hoverNode: (nodeId: string | null) => void;
  hoverIce: (iceId: string | null) => void;
  selectProgram: (programId: string | null) => void;
  toggleMinimap: () => void;
  toggleTurnLog: () => void;
  setCameraFocus: (focus: "overview" | "player" | "target") => void;
  enterTargetingMode: (validTargets: string[]) => void;
  exitTargetingMode: () => void;

  // Data management
  setBaseStats: (stats: BaseStats) => void;
  setAvailablePrograms: (programs: ProgramInstance[]) => void;
  clearError: () => void;
};

type CyberStore = CyberStoreState & CyberStoreActions;

// ============================================================================
// Initial State
// ============================================================================

const initialUIState: CyberUIState = {
  selectedEntity: null,
  hoveredNodeId: null,
  hoveredIceId: null,
  selectedProgramId: null,
  showMinimap: true,
  showTurnLog: true,
  cameraFocus: "player",
  targetingMode: false,
  validTargets: [],
};

const initialState: CyberStoreState = {
  run: null,
  ui: initialUIState,
  baseStats: null,
  availablePrograms: [],
  completedRuns: [],
  isLoading: false,
  error: null,
};

// ============================================================================
// Helper Functions
// ============================================================================

/** Generate unique ID */
function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

/** Check if player can move to node */
function canMoveToNode(
  state: CyberRunState,
  targetNodeId: string
): { valid: boolean; reason?: string } {
  if (state.player.actionPoints < 1) {
    return { valid: false, reason: "Not enough AP" };
  }

  // Check if node is adjacent (connected)
  const isConnected = state.connections.some(
    (c) =>
      (c.fromNodeId === state.player.currentNodeId && c.toNodeId === targetNodeId) ||
      (c.toNodeId === state.player.currentNodeId && c.fromNodeId === targetNodeId)
  );

  if (!isConnected) {
    return { valid: false, reason: "Node not adjacent" };
  }

  // Check if connection is locked
  const connection = state.connections.find(
    (c) =>
      (c.fromNodeId === state.player.currentNodeId && c.toNodeId === targetNodeId) ||
      (c.toNodeId === state.player.currentNodeId && c.fromNodeId === targetNodeId)
  );

  if (connection?.isLocked) {
    return { valid: false, reason: "Path is locked" };
  }

  return { valid: true };
}

/** Check if node can be interacted with */
function canInteractWithNode(node: CyberNode): boolean {
  return (
    node.state === "active" &&
    ["data", "cache", "purge", "security", "core", "backdoor"].includes(node.type)
  );
}

/** Check if program can be used */
function canUseProgram(
  state: CyberRunState,
  programId: string
): { valid: boolean; reason?: string } {
  const program = state.player.programs.find((p) => p.templateId === programId);

  if (!program) {
    return { valid: false, reason: "Program not in deck" };
  }

  if (program.currentCooldown > 0) {
    return { valid: false, reason: `On cooldown (${program.currentCooldown} turns)` };
  }

  const template = PROGRAM_CATALOG.find((p) => p.id === programId);
  if (!template) {
    return { valid: false, reason: "Unknown program" };
  }

  if (state.player.actionPoints < template.apCost) {
    return { valid: false, reason: "Not enough AP" };
  }

  return { valid: true };
}

/** Calculate distance between nodes (for pathfinding) */
function getNodeDistance(
  fromNodeId: string,
  toNodeId: string,
  nodes: Map<string, CyberNode>
): number {
  const from = nodes.get(fromNodeId);
  const to = nodes.get(toNodeId);

  if (!from || !to) return Infinity;

  return Math.sqrt(
    Math.pow(to.position.x - from.position.x, 2) +
    Math.pow(to.position.y - from.position.y, 2) +
    Math.pow(to.position.z - from.position.z, 2)
  );
}

/** Get adjacent nodes */
function getAdjacentNodes(
  nodeId: string,
  connections: NodeConnection[]
): string[] {
  return connections
    .filter((c) => c.fromNodeId === nodeId || c.toNodeId === nodeId)
    .map((c) => (c.fromNodeId === nodeId ? c.toNodeId : c.fromNodeId));
}

// ============================================================================
// Store Creation
// ============================================================================

export const useCyberStore = create<CyberStore>(
  immer((set, get) => ({
    ...initialState,

    // ========================================================================
    // Run Lifecycle
    // ========================================================================

    startRun: (mission, baseStats, deck) => {
      const cyberStats = calculateCyberStats(baseStats);

      // Create initial player state
      const player: CyberPlayer = {
        position: { x: 0, y: 0, z: 0 },
        currentNodeId: "entry",
        actionPoints: 2,
        maxActionPoints: 2,
        bonusAP: 0,
        integrity: cyberStats.integrity,
        maxIntegrity: cyberStats.maxIntegrity,
        shieldAmount: 0,
        trace: 0,
        traceResistance: cyberStats.traceResistance,
        hackPower: cyberStats.hackPower,
        buffs: [],
        debuffs: [],
        programs: deck.map((p) => ({ ...p, currentCooldown: 0 })),
        maxProgramSlots: cyberStats.programSlots,
      };

      // Generate nodes (simplified - full generation in nodeGenerator.ts)
      const nodes = new Map<string, CyberNode>();
      const entryNode: CyberNode = {
        id: "entry",
        type: "entry",
        position: { x: 0, y: 0, z: 0 },
        state: "active",
        label: "Entry Point",
        guardingIceIds: [],
        isObjective: false,
        isDiscovered: true,
      };
      nodes.set("entry", entryNode);

      // Create run state
      const run: CyberRunState = {
        runId: generateId(),
        missionId: mission.id,
        currentTurn: 1,
        currentPhase: "player",
        forcedJackoutTurns: null,
        player,
        nodes,
        connections: [],
        ice: new Map(),
        objective: mission.objective,
        objectiveProgress: 0,
        objectiveTarget: mission.requiredDataNodes ?? 1,
        isComplete: false,
        isVictory: false,
        actionHistory: [],
      };

      set((state) => {
        state.run = run;
        state.baseStats = baseStats;
        state.ui = initialUIState;
        state.error = null;
      });
    },

    endRun: (victory) => {
      const { run } = get();
      if (!run) return null;

      const result: MissionResult = {
        missionId: run.missionId,
        success: victory,
        objectiveCompleted: run.objectiveProgress >= run.objectiveTarget,
        turnsElapsed: run.currentTurn,
        iceDestroyed: 0, // TODO: track this
        dataExtracted: run.objectiveProgress,
        traceAtEnd: run.player.trace,
        integrityAtEnd: run.player.integrity,
        programsLost: [], // TODO: track this
        creditsEarned: victory ? 100 : 0, // TODO: calculate from mission
        xpEarned: victory ? 50 : 10,
        programsGained: [],
      };

      set((state) => {
        state.completedRuns.push(result);
        state.run = null;
      });

      return result;
    },

    resetRun: () => {
      set((state) => {
        state.run = null;
        state.ui = initialUIState;
      });
    },

    // ========================================================================
    // Player Actions
    // ========================================================================

    moveToNode: (nodeId) => {
      const { run } = get();
      if (!run || run.currentPhase !== "player") return false;

      const check = canMoveToNode(run, nodeId);
      if (!check.valid) {
        set((state) => {
          state.error = check.reason ?? "Cannot move";
        });
        return false;
      }

      const targetNode = run.nodes.get(nodeId);
      if (!targetNode) return false;

      set((state) => {
        if (!state.run) return;

        // Spend AP
        state.run.player.actionPoints -= 1;

        // Move player
        state.run.player.currentNodeId = nodeId;
        state.run.player.position = { ...targetNode.position };

        // Record action
        state.run.actionHistory.push({
          type: "move",
          fromNodeId: run.player.currentNodeId,
          toNodeId: nodeId,
        });

        // Discover the node
        const node = state.run.nodes.get(nodeId);
        if (node) {
          node.isDiscovered = true;
        }

        // Reveal adjacent nodes
        const adjacent = getAdjacentNodes(nodeId, state.run.connections);
        for (const adjId of adjacent) {
          const adjNode = state.run.nodes.get(adjId);
          if (adjNode && adjNode.state === "hidden") {
            adjNode.state = "revealed";
          }
        }

        // Check for trap trigger
        if (targetNode.type === "trap" && !state.run.player.buffs.some((b) => b.effect.type === "ignoreTraps")) {
          // Trap triggers - apply damage
          const damage = targetNode.trapDamage ?? 10;
          state.run.player.integrity -= damage;
          state.run.actionHistory.push({
            type: "iceAttack",
            iceId: "trap",
            damage,
          });
        }
      });

      return true;
    },

    interactWithNode: () => {
      const { run } = get();
      if (!run || run.currentPhase !== "player") return false;

      const currentNode = run.nodes.get(run.player.currentNodeId);
      if (!currentNode || !canInteractWithNode(currentNode)) return false;

      const apCost = NODE_AP_COSTS[currentNode.type];
      if (run.player.actionPoints < apCost) {
        set((state) => {
          state.error = "Not enough AP";
        });
        return false;
      }

      set((state) => {
        if (!state.run) return;

        // Spend AP
        state.run.player.actionPoints -= apCost;

        // Record action
        state.run.actionHistory.push({
          type: "interact",
          nodeId: currentNode.id,
        });

        // Process node interaction
        const node = state.run.nodes.get(currentNode.id);
        if (!node) return;

        switch (node.type) {
          case "data":
            // Extract data
            state.run.objectiveProgress += node.dataValue ?? 1;
            node.state = "disabled";
            break;

          case "cache":
            // Grant program reward
            // TODO: add program to deck
            node.state = "disabled";
            break;

          case "purge":
            // Reduce trace
            const reduction = node.traceReduction ?? 20;
            state.run.player.trace = Math.max(0, state.run.player.trace - reduction);
            node.state = "disabled";
            break;

          case "security":
            // Disable security - reduces ICE
            node.state = "disabled";
            // TODO: disable associated ICE
            break;

          case "core":
            // Complete objective
            state.run.objectiveProgress = state.run.objectiveTarget;
            state.run.isComplete = true;
            state.run.isVictory = true;
            break;

          case "backdoor":
            // Hidden exit - instant jack out with bonus
            state.run.isComplete = true;
            state.run.isVictory = true;
            break;
        }

        // Check objective completion
        if (state.run.objectiveProgress >= state.run.objectiveTarget) {
          state.run.isComplete = true;
          state.run.isVictory = true;
        }
      });

      return true;
    },

    useProgram: (programId, targetId) => {
      const { run, baseStats } = get();
      if (!run || run.currentPhase !== "player" || !baseStats) return false;

      const check = canUseProgram(run, programId);
      if (!check.valid) {
        set((state) => {
          state.error = check.reason ?? "Cannot use program";
        });
        return false;
      }

      const template = PROGRAM_CATALOG.find((p) => p.id === programId);
      if (!template) return false;

      set((state) => {
        if (!state.run) return;

        // Spend AP
        state.run.player.actionPoints -= template.apCost;

        // Start cooldown
        const program = state.run.player.programs.find((p) => p.templateId === programId);
        if (program) {
          program.currentCooldown = template.cooldown;
        }

        // Record action
        state.run.actionHistory.push({
          type: "useProgram",
          programId,
          targetId,
        });

        // Apply program effects
        switch (programId) {
          case "spike":
          case "shatter":
          case "cascade":
          case "blackHammer": {
            if (!targetId) break;
            const ice = state.run.ice.get(targetId);
            if (!ice) break;

            let damage = template.damage ?? 0;
            if (template.damage) {
              damage = calculateDamage(template.damage, baseStats.control);
            }

            if (template.executionThreshold && ice.currentHP / ice.maxHP * 100 < template.executionThreshold) {
              ice.currentHP = 0;
            } else {
              if (template.ignoresArmor) {
                ice.currentHP -= damage;
              } else {
                ice.currentHP -= Math.max(0, damage - ice.armor);
              }
            }

            // Remove destroyed ICE
            if (ice.currentHP <= 0) {
              state.run.ice.delete(targetId);
            }
            break;
          }

          case "shield":
            state.run.player.shieldAmount += template.shieldAmount ?? 20;
            break;

          case "mirage":
            state.run.player.buffs.push({
              id: generateId(),
              name: "Mirage",
              duration: template.duration ?? 2,
              effect: { type: "dodgeChance", value: 50 },
            });
            break;

          case "fortress":
            state.run.player.buffs.push({
              id: generateId(),
              name: "Fortress",
              duration: template.duration ?? 1,
              effect: { type: "immunity" },
            });
            break;

          case "ping": {
            // Reveal nodes in range
            const range = template.revealRange ?? 3;
            const currentPos = state.run.player.position;
            for (const [nodeId, node] of state.run.nodes) {
              const dist = Math.sqrt(
                Math.pow(node.position.x - currentPos.x, 2) +
                Math.pow(node.position.y - currentPos.y, 2) +
                Math.pow(node.position.z - currentPos.z, 2)
              );
              if (dist <= range) {
                node.isDiscovered = true;
                if (node.state === "hidden") {
                  node.state = "revealed";
                }
              }
            }
            break;
          }

          case "cloak":
            state.run.player.buffs.push({
              id: generateId(),
              name: "Cloak",
              duration: template.duration ?? 3,
              effect: { type: "traceReduction", value: 50 },
            });
            break;

          case "decrypt": {
            // Unlock a connection
            if (!targetId) break;
            const connection = state.run.connections.find(
              (c) =>
                (c.fromNodeId === state.run!.player.currentNodeId && c.toNodeId === targetId) ||
                (c.toNodeId === state.run!.player.currentNodeId && c.fromNodeId === targetId)
            );
            if (connection) {
              connection.isLocked = false;
            }
            break;
          }

          case "purge": {
            // Remove debuff and reduce trace
            if (state.run.player.debuffs.length > 0) {
              state.run.player.debuffs.shift();
            }
            state.run.player.trace = Math.max(0, state.run.player.trace - (template.traceReduction ?? 10));
            break;
          }

          case "overclock":
            state.run.player.bonusAP += 2;
            state.run.player.actionPoints += 2;
            break;

          case "warp": {
            // Teleport to target node
            if (!targetId) break;
            const targetNode = state.run.nodes.get(targetId);
            if (!targetNode) break;

            const dist = getNodeDistance(state.run.player.currentNodeId, targetId, state.run.nodes);
            if (dist <= (template.teleportRange ?? 3)) {
              state.run.player.currentNodeId = targetId;
              state.run.player.position = { ...targetNode.position };
            }
            break;
          }

          case "ghostStep":
            state.run.player.buffs.push({
              id: generateId(),
              name: "Ghost Step",
              duration: 1,
              effect: { type: "ignoreTraps" },
            });
            break;

          case "phase":
            state.run.player.buffs.push({
              id: generateId(),
              name: "Phase",
              duration: 1,
              effect: { type: "phaseThrough" },
            });
            break;
        }
      });

      return true;
    },

    attackIce: (iceId) => {
      const { run, baseStats } = get();
      if (!run || run.currentPhase !== "player" || !baseStats) return false;

      if (run.player.actionPoints < 1) {
        set((state) => {
          state.error = "Not enough AP";
        });
        return false;
      }

      const ice = run.ice.get(iceId);
      if (!ice) return false;

      // Check if ICE is adjacent
      if (ice.currentNodeId !== run.player.currentNodeId) {
        set((state) => {
          state.error = "ICE is not adjacent";
        });
        return false;
      }

      set((state) => {
        if (!state.run || !baseStats) return;

        // Spend AP
        state.run.player.actionPoints -= 1;

        // Basic attack damage (Control-based)
        const damage = calculateDamage(10, baseStats.control);

        // Record action
        state.run.actionHistory.push({
          type: "attack",
          targetIceId: iceId,
        });

        // Apply damage
        const targetIce = state.run.ice.get(iceId);
        if (targetIce) {
          targetIce.currentHP -= Math.max(0, damage - targetIce.armor);

          // Remove destroyed ICE
          if (targetIce.currentHP <= 0) {
            state.run.ice.delete(iceId);
          }
        }
      });

      return true;
    },

    endTurn: () => {
      const { run } = get();
      if (!run || run.currentPhase !== "player") return;

      set((state) => {
        if (!state.run) return;

        state.run.actionHistory.push({ type: "endTurn" });
        state.run.currentPhase = "ice";
      });

      // Process ICE phase automatically
      get().processIcePhase();
    },

    jackOut: () => {
      const { endRun, run } = get();
      if (!run) return;

      set((state) => {
        if (!state.run) return;
        state.run.actionHistory.push({ type: "jackOut" });
      });

      // End run as success (player chose to leave)
      endRun(run.objectiveProgress >= run.objectiveTarget);
    },

    // ========================================================================
    // Turn Management
    // ========================================================================

    advancePhase: () => {
      const { run, processIcePhase, processSystemPhase } = get();
      if (!run) return;

      set((state) => {
        if (!state.run) return;

        switch (state.run.currentPhase) {
          case "player":
            state.run.currentPhase = "ice";
            break;
          case "ice":
            state.run.currentPhase = "system";
            break;
          case "system":
            state.run.currentPhase = "player";
            state.run.currentTurn += 1;

            // Reset AP
            state.run.player.actionPoints = state.run.player.maxActionPoints;
            state.run.player.bonusAP = 0;

            // Tick cooldowns
            for (const program of state.run.player.programs) {
              if (program.currentCooldown > 0) {
                program.currentCooldown -= 1;
              }
            }

            // Tick buffs
            state.run.player.buffs = state.run.player.buffs
              .map((b) => ({ ...b, duration: b.duration - 1 }))
              .filter((b) => b.duration > 0);

            // Tick debuffs
            state.run.player.debuffs = state.run.player.debuffs
              .map((d) => ({ ...d, duration: d.duration - 1 }))
              .filter((d) => d.duration > 0);

            break;
        }
      });

      // Auto-process NPC phases
      const currentState = get();
      if (currentState.run?.currentPhase === "ice") {
        processIcePhase();
      } else if (currentState.run?.currentPhase === "system") {
        processSystemPhase();
      }
    },

    processIcePhase: () => {
      const { run } = get();
      if (!run) return;

      set((state) => {
        if (!state.run) return;

        // Process each active ICE
        for (const [iceId, ice] of state.run.ice) {
          if (!ice.isActive || ice.stunTurns > 0) {
            if (ice.stunTurns > 0) {
              ice.stunTurns -= 1;
            }
            continue;
          }

          const behavior = ICE_BEHAVIORS[ice.type];

          // Add trace for trace-adding ICE
          if (behavior.addsTrace) {
            const traceAmount = behavior.tracePerTurn;
            state.run.player.trace = Math.min(100, state.run.player.trace + traceAmount);
            state.run.actionHistory.push({
              type: "traceGain",
              amount: traceAmount,
            });
          }

          // Move patrol ICE
          if (!behavior.isStationary && behavior.patrolPath && behavior.patrolPath.length > 0) {
            ice.patrolIndex = (ice.patrolIndex + 1) % behavior.patrolPath.length;
            const newNodeId = behavior.patrolPath[ice.patrolIndex];
            ice.currentNodeId = newNodeId;

            const node = state.run.nodes.get(newNodeId);
            if (node) {
              ice.position = { ...node.position };
            }

            state.run.actionHistory.push({
              type: "iceMove",
              iceId,
              toNodeId: newNodeId,
            });
          }

          // Hunter ICE pursuit
          if (behavior.pursuesPlayer) {
            // Simple chase - move toward player (A* would be in iceAI.ts)
            const playerNodeId = state.run.player.currentNodeId;
            const adjacent = getAdjacentNodes(ice.currentNodeId, state.run.connections);

            // Find closest adjacent node to player
            let closestDist = Infinity;
            let closestNode = ice.currentNodeId;

            for (const adjId of adjacent) {
              const dist = getNodeDistance(adjId, playerNodeId, state.run.nodes);
              if (dist < closestDist) {
                closestDist = dist;
                closestNode = adjId;
              }
            }

            if (closestNode !== ice.currentNodeId) {
              ice.currentNodeId = closestNode;
              const node = state.run.nodes.get(closestNode);
              if (node) {
                ice.position = { ...node.position };
              }

              state.run.actionHistory.push({
                type: "iceMove",
                iceId,
                toNodeId: closestNode,
              });
            }
          }

          // Attack if on same node as player
          if (ice.currentNodeId === state.run.player.currentNodeId) {
            const isImmune = state.run.player.buffs.some((b) => b.effect.type === "immunity");
            if (!isImmune) {
              const hasDodge = state.run.player.buffs.some((b) => b.effect.type === "dodgeChance");
              const dodgeRoll = Math.random() * 100;
              const dodgeChance = hasDodge ? 50 : 0;

              if (dodgeRoll >= dodgeChance) {
                let damage = ice.damage;

                // Apply shield first
                if (state.run.player.shieldAmount > 0) {
                  const shieldAbsorb = Math.min(state.run.player.shieldAmount, damage);
                  state.run.player.shieldAmount -= shieldAbsorb;
                  damage -= shieldAbsorb;
                }

                state.run.player.integrity -= damage;

                state.run.actionHistory.push({
                  type: "iceAttack",
                  iceId,
                  damage,
                });

                // Black ICE kills player
                if (behavior.isLethal && state.run.player.integrity <= 0) {
                  state.run.isComplete = true;
                  state.run.isVictory = false;
                }
              }
            }
          }
        }

        // Move to system phase
        state.run.currentPhase = "system";
      });

      // Auto-process system phase
      get().processSystemPhase();
    },

    processSystemPhase: () => {
      const { run, spawnIce } = get();
      if (!run) return;

      set((state) => {
        if (!state.run) return;

        const traceLevel = getTraceLevel(state.run.player.trace);

        // Check for forced jack-out
        if (traceLevel === "maximum") {
          if (state.run.forcedJackoutTurns === null) {
            state.run.forcedJackoutTurns = 2;
          } else {
            state.run.forcedJackoutTurns -= 1;
            if (state.run.forcedJackoutTurns <= 0) {
              state.run.isComplete = true;
              state.run.isVictory = false;
            }
          }
        } else {
          state.run.forcedJackoutTurns = null;
        }

        // Check for player death
        if (state.run.player.integrity <= 0) {
          state.run.isComplete = true;
          state.run.isVictory = false;
        }

        // Apply DoT debuffs
        for (const debuff of state.run.player.debuffs) {
          if (debuff.effect.type === "damageOverTime") {
            state.run.player.integrity -= debuff.effect.value;
          }
        }

        // Move to player phase
        state.run.currentPhase = "player";
        state.run.currentTurn += 1;

        // Reset AP
        state.run.player.actionPoints = state.run.player.maxActionPoints + state.run.player.bonusAP;
        state.run.player.bonusAP = 0;

        // Tick cooldowns
        for (const program of state.run.player.programs) {
          if (program.currentCooldown > 0) {
            program.currentCooldown -= 1;
          }
        }

        // Tick buffs
        state.run.player.buffs = state.run.player.buffs
          .map((b) => ({ ...b, duration: b.duration - 1 }))
          .filter((b) => b.duration > 0);

        // Tick debuffs
        state.run.player.debuffs = state.run.player.debuffs
          .map((d) => ({ ...d, duration: d.duration - 1 }))
          .filter((d) => d.duration > 0);
      });

      // Check for ICE spawn based on trace level
      const currentTrace = get().run?.player.trace ?? 0;
      if (currentTrace >= TRACE_THRESHOLDS.critical) {
        // Spawn tracker if none exist
        const hasTracker = Array.from(get().run?.ice.values() ?? []).some(
          (ice) => ice.type === "tracker"
        );
        if (!hasTracker) {
          // Find a node to spawn at
          const nodes = Array.from(get().run?.nodes.values() ?? []);
          const spawnNode = nodes.find((n) => n.type === "security" && n.state === "active");
          if (spawnNode) {
            spawnIce("tracker", spawnNode.id);
          }
        }
      }
    },

    // ========================================================================
    // State Modifiers
    // ========================================================================

    applyDamageToPlayer: (damage) => {
      set((state) => {
        if (!state.run) return;

        // Check immunity
        if (state.run.player.buffs.some((b) => b.effect.type === "immunity")) {
          return;
        }

        // Apply shield first
        if (state.run.player.shieldAmount > 0) {
          const shieldAbsorb = Math.min(state.run.player.shieldAmount, damage);
          state.run.player.shieldAmount -= shieldAbsorb;
          damage -= shieldAbsorb;
        }

        state.run.player.integrity -= damage;

        if (state.run.player.integrity <= 0) {
          state.run.isComplete = true;
          state.run.isVictory = false;
        }
      });
    },

    applyDamageToIce: (iceId, damage) => {
      set((state) => {
        if (!state.run) return;

        const ice = state.run.ice.get(iceId);
        if (!ice) return;

        ice.currentHP -= Math.max(0, damage - ice.armor);

        if (ice.currentHP <= 0) {
          state.run.ice.delete(iceId);
        }
      });
    },

    addTrace: (amount) => {
      set((state) => {
        if (!state.run) return;

        // Apply trace resistance
        const cloakBuff = state.run.player.buffs.find((b) => b.effect.type === "traceReduction");
        let reduction = state.run.player.traceResistance;

        if (cloakBuff && cloakBuff.effect.type === "traceReduction") {
          reduction += cloakBuff.effect.value / 100;
        }

        const adjustedAmount = amount * (1 - reduction);
        state.run.player.trace = Math.min(100, state.run.player.trace + adjustedAmount);

        state.run.actionHistory.push({
          type: "traceGain",
          amount: adjustedAmount,
        });
      });
    },

    removeTrace: (amount) => {
      set((state) => {
        if (!state.run) return;
        state.run.player.trace = Math.max(0, state.run.player.trace - amount);
      });
    },

    addBuff: (buff) => {
      set((state) => {
        if (!state.run) return;
        state.run.player.buffs.push(buff);
      });
    },

    addDebuff: (debuff) => {
      set((state) => {
        if (!state.run) return;
        state.run.player.debuffs.push(debuff);
      });
    },

    removeBuff: (buffId) => {
      set((state) => {
        if (!state.run) return;
        state.run.player.buffs = state.run.player.buffs.filter((b) => b.id !== buffId);
      });
    },

    removeDebuff: (debuffId) => {
      set((state) => {
        if (!state.run) return;
        state.run.player.debuffs = state.run.player.debuffs.filter((d) => d.id !== debuffId);
      });
    },

    spawnIce: (iceType, nodeId) => {
      set((state) => {
        if (!state.run) return;

        const node = state.run.nodes.get(nodeId);
        if (!node) return;

        const stats = getIceStats(iceType);
        const tier = ICE_TYPE_TIERS[iceType];
        const behavior = ICE_BEHAVIORS[iceType];

        const ice: ICEInstance = {
          id: generateId(),
          type: iceType,
          tier,
          position: { ...node.position },
          currentNodeId: nodeId,
          maxHP: stats.hp,
          currentHP: stats.hp,
          damage: stats.damage,
          armor: 0,
          isActive: true,
          isAlerted: behavior.pursuesPlayer,
          patrolIndex: 0,
          targetNodeId: behavior.pursuesPlayer ? state.run.player.currentNodeId : null,
          shieldAmount: 0,
          stunTurns: 0,
        };

        state.run.ice.set(ice.id, ice);

        state.run.actionHistory.push({
          type: "spawnIce",
          iceType,
          nodeId,
        });
      });
    },

    revealNode: (nodeId) => {
      set((state) => {
        if (!state.run) return;

        const node = state.run.nodes.get(nodeId);
        if (node) {
          node.isDiscovered = true;
          if (node.state === "hidden") {
            node.state = "revealed";
          }
        }
      });
    },

    unlockConnection: (fromNodeId, toNodeId) => {
      set((state) => {
        if (!state.run) return;

        const connection = state.run.connections.find(
          (c) =>
            (c.fromNodeId === fromNodeId && c.toNodeId === toNodeId) ||
            (c.toNodeId === fromNodeId && c.fromNodeId === toNodeId)
        );

        if (connection) {
          connection.isLocked = false;
        }
      });
    },

    // ========================================================================
    // UI Actions
    // ========================================================================

    selectEntity: (entity) => {
      set((state) => {
        state.ui.selectedEntity = entity;
      });
    },

    hoverNode: (nodeId) => {
      set((state) => {
        state.ui.hoveredNodeId = nodeId;
      });
    },

    hoverIce: (iceId) => {
      set((state) => {
        state.ui.hoveredIceId = iceId;
      });
    },

    selectProgram: (programId) => {
      set((state) => {
        state.ui.selectedProgramId = programId;
      });
    },

    toggleMinimap: () => {
      set((state) => {
        state.ui.showMinimap = !state.ui.showMinimap;
      });
    },

    toggleTurnLog: () => {
      set((state) => {
        state.ui.showTurnLog = !state.ui.showTurnLog;
      });
    },

    setCameraFocus: (focus) => {
      set((state) => {
        state.ui.cameraFocus = focus;
      });
    },

    enterTargetingMode: (validTargets) => {
      set((state) => {
        state.ui.targetingMode = true;
        state.ui.validTargets = validTargets;
      });
    },

    exitTargetingMode: () => {
      set((state) => {
        state.ui.targetingMode = false;
        state.ui.validTargets = [];
        state.ui.selectedProgramId = null;
      });
    },

    // ========================================================================
    // Data Management
    // ========================================================================

    setBaseStats: (stats) => {
      set((state) => {
        state.baseStats = stats;
      });
    },

    setAvailablePrograms: (programs) => {
      set((state) => {
        state.availablePrograms = programs;
      });
    },

    clearError: () => {
      set((state) => {
        state.error = null;
      });
    },
  }))
);

// ============================================================================
// Selectors
// ============================================================================

/** Get current run state (null if not in cyberspace) */
export const selectRun = (state: CyberStore) => state.run;

/** Get player state (null if no run) */
export const selectPlayer = (state: CyberStore) => state.run?.player ?? null;

/** Get all nodes as array */
export const selectNodes = (state: CyberStore) =>
  state.run ? Array.from(state.run.nodes.values()) : [];

/** Get all ICE as array */
export const selectIce = (state: CyberStore) =>
  state.run ? Array.from(state.run.ice.values()) : [];

/** Get current trace level */
export const selectTraceLevel = (state: CyberStore) =>
  state.run ? getTraceLevel(state.run.player.trace) : "normal";

/** Check if run is complete */
export const selectIsComplete = (state: CyberStore) => state.run?.isComplete ?? false;

/** Check if run was victory */
export const selectIsVictory = (state: CyberStore) => state.run?.isVictory ?? false;

/** Get current phase */
export const selectCurrentPhase = (state: CyberStore) => state.run?.currentPhase ?? null;

/** Get available programs for deck building */
export const selectAvailablePrograms = (state: CyberStore) => state.availablePrograms;

/** Get UI state */
export const selectUI = (state: CyberStore) => state.ui;
