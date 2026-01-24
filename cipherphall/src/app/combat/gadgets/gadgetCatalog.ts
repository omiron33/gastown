// src/app/combat/gadgets/gadgetCatalog.ts
// Gadget definitions for tactical combat

import type { GadgetTemplate, GadgetType, StatusEffect, GadgetInstance } from "../types";
import type { BaseStats } from "../../gear/types";

// ============================================================================
// Gadget Catalog
// ============================================================================

export const GADGET_CATALOG: Record<string, GadgetTemplate> = {
  // ========================================
  // Offensive Gadgets (Thrown)
  // ========================================
  frag_grenade: {
    id: "frag_grenade",
    name: "Frag Grenade",
    description: "Deals 25 damage in a 2-hex radius.",
    type: "thrown",
    apCost: 1,
    cooldown: 0,
    maxCharges: 3,
    damage: 25,
    radius: 2,
    range: 5,
    statScaling: { stat: "control", multiplier: 0.5 },
    iconPath: "icon_gadget_frag",
    meshId: "gadget_frag_grenade",
  },
  emp_grenade: {
    id: "emp_grenade",
    name: "EMP Grenade",
    description: "Disables electronics and drones for 2 turns.",
    type: "thrown",
    apCost: 1,
    cooldown: 0,
    maxCharges: 2,
    damage: 10,
    radius: 2,
    range: 5,
    duration: 2,
    statusEffect: "empDisabled",
    statScaling: { stat: "perception", multiplier: 0.3 },
    iconPath: "icon_gadget_emp",
    meshId: "gadget_emp_grenade",
  },
  incendiary: {
    id: "incendiary",
    name: "Incendiary Grenade",
    description: "Creates a fire hazard dealing 10 damage per turn.",
    type: "thrown",
    apCost: 1,
    cooldown: 0,
    maxCharges: 2,
    damage: 10,
    radius: 2,
    range: 4,
    duration: 3,
    statusEffect: "burning",
    statScaling: { stat: "control", multiplier: 0.3 },
    iconPath: "icon_gadget_incendiary",
  },

  // ========================================
  // Offensive Gadgets (Deployable)
  // ========================================
  shock_mine: {
    id: "shock_mine",
    name: "Shock Mine",
    description: "Triggered proximity mine that stuns for 1 turn.",
    type: "deployable",
    apCost: 1,
    cooldown: 0,
    maxCharges: 3,
    damage: 15,
    duration: 1,
    statusEffect: "stunned",
    statScaling: { stat: "control", multiplier: 0.4 },
    iconPath: "icon_gadget_mine",
    meshId: "gadget_mine",
  },
  smart_turret: {
    id: "smart_turret",
    name: "Smart Turret",
    description: "Deployable turret that auto-attacks nearby enemies.",
    type: "deployable",
    apCost: 2,
    cooldown: 0,
    maxCharges: 1,
    damage: 12,
    range: 4,
    duration: 5,
    statScaling: { stat: "control", multiplier: 0.5 },
    iconPath: "icon_gadget_turret",
    meshId: "gadget_turret",
  },
  seeker_drone: {
    id: "seeker_drone",
    name: "Seeker Drone",
    description: "Chases target and explodes on contact.",
    type: "deployable",
    apCost: 1,
    cooldown: 0,
    maxCharges: 2,
    damage: 20,
    range: 6,
    duration: 3,
    statScaling: { stat: "flow", multiplier: 0.4 },
    iconPath: "icon_gadget_drone",
    meshId: "gadget_drone",
  },

  // ========================================
  // Defensive Gadgets
  // ========================================
  smoke_grenade: {
    id: "smoke_grenade",
    name: "Smoke Grenade",
    description: "Blocks line of sight in a 3-hex area.",
    type: "thrown",
    apCost: 1,
    cooldown: 0,
    maxCharges: 3,
    radius: 3,
    range: 5,
    duration: 3,
    iconPath: "icon_gadget_smoke",
  },
  shield_projector: {
    id: "shield_projector",
    name: "Shield Projector",
    description: "Creates temporary cover for 3 turns.",
    type: "deployable",
    apCost: 1,
    cooldown: 0,
    maxCharges: 2,
    duration: 3,
    statScaling: { stat: "nerve", multiplier: 0.3 },
    iconPath: "icon_gadget_shield",
    meshId: "gadget_shield",
  },
  decoy_hologram: {
    id: "decoy_hologram",
    name: "Decoy Hologram",
    description: "Creates a hologram that draws enemy fire.",
    type: "deployable",
    apCost: 1,
    cooldown: 0,
    maxCharges: 2,
    duration: 3,
    statScaling: { stat: "perception", multiplier: 0.2 },
    iconPath: "icon_gadget_hologram",
  },

  // ========================================
  // Consumables
  // ========================================
  med_injector: {
    id: "med_injector",
    name: "Med Injector",
    description: "Instantly heals 30 HP.",
    type: "consumable",
    apCost: 1,
    cooldown: 0,
    maxCharges: 3,
    healAmount: 30,
    statScaling: { stat: "nerve", multiplier: 0.5 },
    iconPath: "icon_gadget_medkit",
  },
  stim_pack: {
    id: "stim_pack",
    name: "Stim Pack",
    description: "Gain +1 AP this turn (once per combat).",
    type: "consumable",
    apCost: 0,
    cooldown: 0,
    maxCharges: 1,
    statScaling: { stat: "flow", multiplier: 0.1 },
    iconPath: "icon_gadget_stim",
  },

  // ========================================
  // Utility Gadgets
  // ========================================
  scanner_pulse: {
    id: "scanner_pulse",
    name: "Scanner Pulse",
    description: "Reveals all enemies through walls.",
    type: "device",
    apCost: 1,
    cooldown: 3,
    maxCharges: 99,
    radius: 8,
    statScaling: { stat: "perception", multiplier: 0.5 },
    iconPath: "icon_gadget_scanner",
  },
  jammer: {
    id: "jammer",
    name: "Jammer",
    description: "Blocks enemy abilities in a radius.",
    type: "deployable",
    apCost: 1,
    cooldown: 0,
    maxCharges: 1,
    radius: 3,
    duration: 3,
    statScaling: { stat: "control", multiplier: 0.3 },
    iconPath: "icon_gadget_jammer",
  },
  grapple_hook: {
    id: "grapple_hook",
    name: "Grapple Hook",
    description: "Move to any hex within 4 range.",
    type: "device",
    apCost: 1,
    cooldown: 2,
    maxCharges: 99,
    range: 4,
    statScaling: { stat: "flow", multiplier: 0.2 },
    iconPath: "icon_gadget_grapple",
  },
  breach_charge: {
    id: "breach_charge",
    name: "Breach Charge",
    description: "Destroys cover and walls.",
    type: "deployable",
    apCost: 1,
    cooldown: 0,
    maxCharges: 2,
    damage: 50,
    radius: 1,
    iconPath: "icon_gadget_breach",
  },
};

// ============================================================================
// Gadget Categories
// ============================================================================

export const OFFENSIVE_GADGETS = [
  "frag_grenade",
  "emp_grenade",
  "incendiary",
  "shock_mine",
  "smart_turret",
  "seeker_drone",
];

export const DEFENSIVE_GADGETS = [
  "smoke_grenade",
  "shield_projector",
  "decoy_hologram",
  "med_injector",
  "stim_pack",
];

export const UTILITY_GADGETS = [
  "scanner_pulse",
  "jammer",
  "grapple_hook",
  "breach_charge",
];

// ============================================================================
// Gadget Helpers
// ============================================================================

/** Get gadget template by ID */
export function getGadgetTemplate(gadgetId: string): GadgetTemplate | undefined {
  return GADGET_CATALOG[gadgetId];
}

/** Get gadgets by type */
export function getGadgetsByType(type: GadgetType): GadgetTemplate[] {
  return Object.values(GADGET_CATALOG).filter((g) => g.type === type);
}

/** Create gadget instance from template */
export function createGadgetInstance(templateId: string): GadgetInstance | null {
  const template = GADGET_CATALOG[templateId];
  if (!template) return null;

  return {
    templateId,
    currentCharges: template.maxCharges,
    cooldownRemaining: 0,
  };
}

/** Check if gadget can be used */
export function canUseGadget(instance: GadgetInstance, currentAP: number): boolean {
  const template = GADGET_CATALOG[instance.templateId];
  if (!template) return false;

  return (
    instance.currentCharges > 0 &&
    instance.cooldownRemaining === 0 &&
    currentAP >= template.apCost
  );
}

/** Calculate gadget damage with stat scaling */
export function calculateGadgetDamage(
  gadgetId: string,
  stats: BaseStats
): number {
  const template = GADGET_CATALOG[gadgetId];
  if (!template || !template.damage) return 0;

  let damage = template.damage;

  if (template.statScaling) {
    const statValue = stats[template.statScaling.stat];
    damage += Math.floor(statValue * template.statScaling.multiplier);
  }

  return damage;
}

/** Calculate heal amount with stat scaling */
export function calculateGadgetHeal(
  gadgetId: string,
  stats: BaseStats
): number {
  const template = GADGET_CATALOG[gadgetId];
  if (!template || !template.healAmount) return 0;

  let heal = template.healAmount;

  if (template.statScaling) {
    const statValue = stats[template.statScaling.stat];
    heal += Math.floor(statValue * template.statScaling.multiplier);
  }

  return heal;
}

/** Tick gadget cooldowns */
export function tickGadgetCooldowns(gadgets: GadgetInstance[]): void {
  for (const gadget of gadgets) {
    if (gadget.cooldownRemaining > 0) {
      gadget.cooldownRemaining--;
    }
  }
}

/** Get starter gadgets for new players */
export function getStarterGadgets(): GadgetInstance[] {
  return [
    createGadgetInstance("frag_grenade")!,
    createGadgetInstance("med_injector")!,
    createGadgetInstance("smoke_grenade")!,
  ];
}
