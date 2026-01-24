// src/app/combat/gadgets/gadgetExecutor.ts
// Gadget execution logic for combat

import type {
  GadgetInstance,
  HexCoord,
  HexTile,
  CombatUnit,
  Deployable,
  HazardZone,
  ActionResult,
} from "../types";
import type { BaseStats } from "../../gear/types";
import { GADGET_CATALOG, calculateGadgetDamage, calculateGadgetHeal } from "./gadgetCatalog";
import { hexesInRange, hexKey, getTile } from "../grid/hexGrid";
import { applyDamageToUnit, healUnit, addStatusEffect, createSummonUnit } from "../units";

// ============================================================================
// Gadget Execution Result
// ============================================================================

export type GadgetExecutionResult = {
  success: boolean;
  message: string;
  damageDealt: Map<string, number>;
  unitsKilled: string[];
  deployablesCreated: Deployable[];
  hazardsCreated: HazardZone[];
  apCost: number;
  chargesUsed: number;
};

// ============================================================================
// Main Execution Function
// ============================================================================

/** Execute a gadget */
export function executeGadget(
  gadget: GadgetInstance,
  userStats: BaseStats,
  targetCoord: HexCoord | null,
  targetUnitId: string | null,
  userId: string,
  units: Map<string, CombatUnit>,
  grid: Map<string, HexTile>
): GadgetExecutionResult {
  const template = GADGET_CATALOG[gadget.templateId];

  if (!template) {
    return {
      success: false,
      message: "Gadget not found",
      damageDealt: new Map(),
      unitsKilled: [],
      deployablesCreated: [],
      hazardsCreated: [],
      apCost: 0,
      chargesUsed: 0,
    };
  }

  if (gadget.currentCharges <= 0) {
    return {
      success: false,
      message: "No charges remaining",
      damageDealt: new Map(),
      unitsKilled: [],
      deployablesCreated: [],
      hazardsCreated: [],
      apCost: 0,
      chargesUsed: 0,
    };
  }

  // Execute based on gadget type
  switch (template.type) {
    case "thrown":
      return executeThrownGadget(gadget, template, userStats, targetCoord!, units, grid);

    case "deployable":
      return executeDeployableGadget(gadget, template, userStats, targetCoord!, userId, units, grid);

    case "consumable":
      return executeConsumableGadget(gadget, template, userStats, targetUnitId || userId, units);

    case "device":
      return executeDeviceGadget(gadget, template, userStats, targetCoord, userId, units, grid);

    default:
      return {
        success: false,
        message: "Unknown gadget type",
        damageDealt: new Map(),
        unitsKilled: [],
        deployablesCreated: [],
        hazardsCreated: [],
        apCost: 0,
        chargesUsed: 0,
      };
  }
}

// ============================================================================
// Thrown Gadget Execution
// ============================================================================

function executeThrownGadget(
  gadget: GadgetInstance,
  template: (typeof GADGET_CATALOG)[string],
  userStats: BaseStats,
  targetCoord: HexCoord,
  units: Map<string, CombatUnit>,
  grid: Map<string, HexTile>
): GadgetExecutionResult {
  const result: GadgetExecutionResult = {
    success: true,
    message: `${template.name} thrown!`,
    damageDealt: new Map(),
    unitsKilled: [],
    deployablesCreated: [],
    hazardsCreated: [],
    apCost: template.apCost,
    chargesUsed: 1,
  };

  // Get affected hexes
  const radius = template.radius || 1;
  const affectedHexes = hexesInRange(targetCoord, radius);
  const damage = calculateGadgetDamage(gadget.templateId, userStats);

  // Apply damage to units in range
  for (const hex of affectedHexes) {
    for (const [unitId, unit] of units) {
      if (unit.position.q === hex.q && unit.position.r === hex.r) {
        // Don't damage friendly units (simplified)
        if (unit.unitType === "enemy" || unit.unitType === "ally") {
          const { finalDamage, killed } = applyDamageToUnit(unit, damage);
          result.damageDealt.set(unitId, finalDamage);
          if (killed) {
            result.unitsKilled.push(unitId);
          }
        }

        // Apply status effect if any
        if (template.statusEffect && template.duration) {
          addStatusEffect(unit, {
            effect: template.statusEffect,
            duration: template.duration,
            damagePerTurn: template.statusEffect === "burning" ? 10 : undefined,
          });
        }
      }
    }
  }

  // Create hazard zone for incendiary
  if (template.statusEffect === "burning" && template.duration) {
    result.hazardsCreated.push({
      id: `hazard_${Date.now()}`,
      type: "fire",
      hexes: affectedHexes,
      damage: 10,
      duration: template.duration,
    });
  }

  // Update gadget charges
  gadget.currentCharges--;
  if (template.cooldown > 0) {
    gadget.cooldownRemaining = template.cooldown;
  }

  return result;
}

// ============================================================================
// Deployable Gadget Execution
// ============================================================================

function executeDeployableGadget(
  gadget: GadgetInstance,
  template: (typeof GADGET_CATALOG)[string],
  userStats: BaseStats,
  targetCoord: HexCoord,
  userId: string,
  units: Map<string, CombatUnit>,
  grid: Map<string, HexTile>
): GadgetExecutionResult {
  const result: GadgetExecutionResult = {
    success: true,
    message: `${template.name} deployed!`,
    damageDealt: new Map(),
    unitsKilled: [],
    deployablesCreated: [],
    hazardsCreated: [],
    apCost: template.apCost,
    chargesUsed: 1,
  };

  // Check if hex is valid for deployment
  const tile = getTile(grid, targetCoord);
  if (!tile || tile.type === "blocked" || tile.occupiedBy) {
    result.success = false;
    result.message = "Invalid deployment location";
    result.chargesUsed = 0;
    return result;
  }

  // Create deployable based on type
  const deployable: Deployable = {
    id: `deploy_${Date.now()}`,
    type: gadget.templateId,
    position: targetCoord,
    ownerId: userId,
    hp: gadget.templateId === "smart_turret" ? 30 :
        gadget.templateId === "shield_projector" ? 50 : 10,
    duration: template.duration || 5,
    damage: template.damage ? calculateGadgetDamage(gadget.templateId, userStats) : undefined,
    range: template.range,
  };

  result.deployablesCreated.push(deployable);

  // Update gadget charges
  gadget.currentCharges--;

  return result;
}

// ============================================================================
// Consumable Gadget Execution
// ============================================================================

function executeConsumableGadget(
  gadget: GadgetInstance,
  template: (typeof GADGET_CATALOG)[string],
  userStats: BaseStats,
  targetUnitId: string,
  units: Map<string, CombatUnit>
): GadgetExecutionResult {
  const result: GadgetExecutionResult = {
    success: true,
    message: `${template.name} used!`,
    damageDealt: new Map(),
    unitsKilled: [],
    deployablesCreated: [],
    hazardsCreated: [],
    apCost: template.apCost,
    chargesUsed: 1,
  };

  const targetUnit = units.get(targetUnitId);
  if (!targetUnit) {
    result.success = false;
    result.message = "Target not found";
    result.chargesUsed = 0;
    return result;
  }

  // Handle healing
  if (template.healAmount) {
    const healAmount = calculateGadgetHeal(gadget.templateId, userStats);
    const healed = healUnit(targetUnit, healAmount);
    result.message = `${template.name}: Healed ${healed} HP`;
  }

  // Handle stim pack (AP boost)
  if (gadget.templateId === "stim_pack") {
    targetUnit.actionPoints += 1;
    result.message = `${template.name}: +1 AP`;
  }

  // Update gadget charges
  gadget.currentCharges--;

  return result;
}

// ============================================================================
// Device Gadget Execution
// ============================================================================

function executeDeviceGadget(
  gadget: GadgetInstance,
  template: (typeof GADGET_CATALOG)[string],
  userStats: BaseStats,
  targetCoord: HexCoord | null,
  userId: string,
  units: Map<string, CombatUnit>,
  grid: Map<string, HexTile>
): GadgetExecutionResult {
  const result: GadgetExecutionResult = {
    success: true,
    message: `${template.name} activated!`,
    damageDealt: new Map(),
    unitsKilled: [],
    deployablesCreated: [],
    hazardsCreated: [],
    apCost: template.apCost,
    chargesUsed: template.maxCharges < 99 ? 1 : 0, // Rechargeable devices don't use charges
  };

  // Handle scanner pulse (reveals enemies)
  if (gadget.templateId === "scanner_pulse") {
    // In full implementation, this would set visibility flags
    result.message = "Scanner pulse: All enemies revealed!";
  }

  // Handle grapple hook (teleport)
  if (gadget.templateId === "grapple_hook" && targetCoord) {
    const user = units.get(userId);
    if (user) {
      user.position = targetCoord;
      result.message = "Grappled to target location!";
    }
  }

  // Set cooldown for devices
  if (template.cooldown > 0) {
    gadget.cooldownRemaining = template.cooldown;
  }

  return result;
}

// ============================================================================
// Deployable Processing
// ============================================================================

/** Process deployables at turn end */
export function processDeployables(
  deployables: Deployable[],
  units: Map<string, CombatUnit>,
  grid: Map<string, HexTile>
): { damageDealt: Map<string, number>; expiredIds: string[] } {
  const damageDealt = new Map<string, number>();
  const expiredIds: string[] = [];

  for (const dep of deployables) {
    // Turrets attack
    if (dep.type === "smart_turret" && dep.damage && dep.range) {
      // Find nearest enemy in range
      for (const [unitId, unit] of units) {
        if (unit.unitType === "enemy" && unit.isAlive) {
          const dist = Math.abs(unit.position.q - dep.position.q) +
                       Math.abs(unit.position.r - dep.position.r);
          if (dist <= dep.range) {
            const { finalDamage } = applyDamageToUnit(unit, dep.damage);
            damageDealt.set(unitId, finalDamage);
            break; // Only attack one target per turn
          }
        }
      }
    }

    // Mines trigger on enemy stepping on them
    if (dep.type === "shock_mine") {
      for (const [unitId, unit] of units) {
        if (unit.unitType === "enemy" &&
            unit.position.q === dep.position.q &&
            unit.position.r === dep.position.r) {
          if (dep.damage) {
            const { finalDamage } = applyDamageToUnit(unit, dep.damage);
            damageDealt.set(unitId, finalDamage);
          }
          addStatusEffect(unit, { effect: "stunned", duration: 1 });
          expiredIds.push(dep.id); // Mine is consumed
          break;
        }
      }
    }

    // Decrement duration
    dep.duration--;
    if (dep.duration <= 0) {
      expiredIds.push(dep.id);
    }
  }

  return { damageDealt, expiredIds };
}

/** Process hazard zones */
export function processHazards(
  hazards: HazardZone[],
  units: Map<string, CombatUnit>
): { damageDealt: Map<string, number>; expiredIds: string[] } {
  const damageDealt = new Map<string, number>();
  const expiredIds: string[] = [];

  for (const hazard of hazards) {
    // Apply damage to units standing in hazard
    for (const hex of hazard.hexes) {
      for (const [unitId, unit] of units) {
        if (unit.isAlive &&
            unit.position.q === hex.q &&
            unit.position.r === hex.r) {
          const { finalDamage } = applyDamageToUnit(unit, hazard.damage);
          const current = damageDealt.get(unitId) || 0;
          damageDealt.set(unitId, current + finalDamage);
        }
      }
    }

    // Decrement duration
    hazard.duration--;
    if (hazard.duration <= 0) {
      expiredIds.push(hazard.id);
    }
  }

  return { damageDealt, expiredIds };
}
