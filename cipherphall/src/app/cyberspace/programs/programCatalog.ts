// src/app/cyberspace/programs/programCatalog.ts
// Full catalog of 15 deployable programs for Ether Run

import type { Program, ProgramCategory, ProgramRarity } from "../types";

// ============================================================================
// Program Definitions
// ============================================================================

export const PROGRAM_CATALOG: Record<string, Program> = {
  // ========================================
  // Attack Programs
  // ========================================
  spike: {
    id: "spike",
    name: "Spike",
    description: "Basic attack program. Deals damage based on Control stat.",
    category: "attack",
    rarity: "common",
    apCost: 1,
    cooldown: 0,
    effects: [
      { type: "damage", target: "single", value: 15, statScaling: { stat: "control", multiplier: 1 } },
    ],
    targetType: "enemy",
    range: 2,
    icon: "icon_program_spike",
  },

  shatter: {
    id: "shatter",
    name: "Shatter",
    description: "Powerful attack that ignores enemy armor.",
    category: "attack",
    rarity: "uncommon",
    apCost: 2,
    cooldown: 2,
    effects: [
      { type: "damage", target: "single", value: 25, ignoreArmor: true },
    ],
    targetType: "enemy",
    range: 2,
    icon: "icon_program_shatter",
  },

  cascade: {
    id: "cascade",
    name: "Cascade",
    description: "Area attack hitting all enemies in range.",
    category: "attack",
    rarity: "rare",
    apCost: 2,
    cooldown: 3,
    effects: [
      { type: "damage", target: "aoe", value: 20, radius: 2, statScaling: { stat: "control", multiplier: 0.5 } },
    ],
    targetType: "area",
    range: 3,
    icon: "icon_program_cascade",
  },

  black_hammer: {
    id: "black_hammer",
    name: "Black Hammer",
    description: "Instantly destroys ICE below 40% integrity.",
    category: "attack",
    rarity: "legendary",
    apCost: 2,
    cooldown: 5,
    effects: [
      { type: "execute", target: "single", threshold: 0.4 },
    ],
    targetType: "enemy",
    range: 2,
    icon: "icon_program_black_hammer",
  },

  // ========================================
  // Defense Programs
  // ========================================
  shield: {
    id: "shield",
    name: "Shield",
    description: "Blocks incoming damage for one turn.",
    category: "defense",
    rarity: "common",
    apCost: 1,
    cooldown: 2,
    effects: [
      { type: "buff", target: "self", buff: "shielded", value: 20, duration: 1 },
    ],
    targetType: "self",
    range: 0,
    icon: "icon_program_shield",
  },

  mirage: {
    id: "mirage",
    name: "Mirage",
    description: "Creates distortions that cause enemies to miss.",
    category: "defense",
    rarity: "uncommon",
    apCost: 1,
    cooldown: 3,
    effects: [
      { type: "buff", target: "self", buff: "evasion", value: 50, duration: 2 },
    ],
    targetType: "self",
    range: 0,
    icon: "icon_program_mirage",
  },

  fortress: {
    id: "fortress",
    name: "Fortress",
    description: "Complete immunity for one turn.",
    category: "defense",
    rarity: "rare",
    apCost: 2,
    cooldown: 5,
    effects: [
      { type: "buff", target: "self", buff: "invulnerable", value: 1, duration: 1 },
    ],
    targetType: "self",
    range: 0,
    icon: "icon_program_fortress",
  },

  // ========================================
  // Utility Programs
  // ========================================
  ping: {
    id: "ping",
    name: "Ping",
    description: "Reveals hidden nodes and ICE in range.",
    category: "utility",
    rarity: "common",
    apCost: 1,
    cooldown: 1,
    effects: [
      { type: "reveal", target: "area", radius: 3 },
    ],
    targetType: "area",
    range: 0,
    icon: "icon_program_ping",
  },

  cloak: {
    id: "cloak",
    name: "Cloak",
    description: "Reduces Trace accumulation significantly.",
    category: "utility",
    rarity: "uncommon",
    apCost: 1,
    cooldown: 4,
    effects: [
      { type: "buff", target: "self", buff: "cloaked", value: 50, duration: 3 },
    ],
    targetType: "self",
    range: 0,
    icon: "icon_program_cloak",
  },

  decrypt: {
    id: "decrypt",
    name: "Decrypt",
    description: "Unlocks locked nodes or pathways.",
    category: "utility",
    rarity: "common",
    apCost: 1,
    cooldown: 0,
    effects: [
      { type: "unlock", target: "single" },
    ],
    targetType: "node",
    range: 1,
    icon: "icon_program_decrypt",
  },

  purge: {
    id: "purge",
    name: "Purge",
    description: "Removes debuffs and reduces Trace meter.",
    category: "utility",
    rarity: "rare",
    apCost: 1,
    cooldown: 4,
    effects: [
      { type: "cleanse", target: "self" },
      { type: "trace_reduce", target: "self", value: 10 },
    ],
    targetType: "self",
    range: 0,
    icon: "icon_program_purge",
  },

  overclock: {
    id: "overclock",
    name: "Overclock",
    description: "Grants bonus action points this turn.",
    category: "utility",
    rarity: "legendary",
    apCost: 2,
    cooldown: 6,
    effects: [
      { type: "ap_boost", target: "self", value: 2 },
    ],
    targetType: "self",
    range: 0,
    icon: "icon_program_overclock",
  },

  // ========================================
  // Movement Programs
  // ========================================
  warp: {
    id: "warp",
    name: "Warp",
    description: "Teleport to a node within range.",
    category: "movement",
    rarity: "uncommon",
    apCost: 1,
    cooldown: 2,
    effects: [
      { type: "teleport", target: "node", range: 3 },
    ],
    targetType: "node",
    range: 3,
    icon: "icon_program_warp",
  },

  ghost_step: {
    id: "ghost_step",
    name: "Ghost Step",
    description: "Ignore traps and hazards for this turn.",
    category: "movement",
    rarity: "rare",
    apCost: 1,
    cooldown: 3,
    effects: [
      { type: "buff", target: "self", buff: "ghost", value: 1, duration: 1 },
    ],
    targetType: "self",
    range: 0,
    icon: "icon_program_ghost_step",
  },

  phase: {
    id: "phase",
    name: "Phase",
    description: "Pass through Firewalls without triggering them.",
    category: "movement",
    rarity: "legendary",
    apCost: 2,
    cooldown: 5,
    effects: [
      { type: "buff", target: "self", buff: "phased", value: 1, duration: 2 },
    ],
    targetType: "self",
    range: 0,
    icon: "icon_program_phase",
  },
};

// ============================================================================
// Catalog Helpers
// ============================================================================

export function getProgramsByCategory(category: ProgramCategory): Program[] {
  return Object.values(PROGRAM_CATALOG).filter((p) => p.category === category);
}

export function getProgramsByRarity(rarity: ProgramRarity): Program[] {
  return Object.values(PROGRAM_CATALOG).filter((p) => p.rarity === rarity);
}

export function getStarterPrograms(): Program[] {
  // Default programs for new players
  return [
    PROGRAM_CATALOG.spike,
    PROGRAM_CATALOG.shield,
    PROGRAM_CATALOG.ping,
  ];
}

export function getProgramById(id: string): Program | undefined {
  return PROGRAM_CATALOG[id];
}

// ============================================================================
// Rarity Colors
// ============================================================================

export const RARITY_COLORS: Record<ProgramRarity, string> = {
  common: "#9ca3af",     // gray
  uncommon: "#22c55e",   // green
  rare: "#3b82f6",       // blue
  legendary: "#f97316",  // orange
};

// ============================================================================
// Category Icons
// ============================================================================

export const CATEGORY_ICONS: Record<ProgramCategory, string> = {
  attack: "⚔️",
  defense: "🛡️",
  utility: "🔧",
  movement: "💨",
};
