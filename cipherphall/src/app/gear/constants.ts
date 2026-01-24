// src/app/gear/constants.ts
// UI constants, slot configurations, and styling for the gear system

import type { GearSlot, GearRarity, GearTemplate } from "./types";

// ============================================================================
// Slot Configuration
// ============================================================================

/** Position of each equipment slot in the paper doll UI (CSS grid positions) */
export const SLOT_POSITIONS: Record<GearSlot, { row: number; col: number }> = {
  head: { row: 1, col: 1 },
  back: { row: 1, col: 3 },
  shoulders: { row: 2, col: 1 },
  chest: { row: 3, col: 1 },
  hands: { row: 3, col: 3 },
  waist: { row: 4, col: 1 },
  legs: { row: 5, col: 1 },
  feet: { row: 5, col: 3 },
  mainHand: { row: 6, col: 1 },
  offHand: { row: 6, col: 3 },
};

/** Default icons for empty slots (by slot type) */
export const SLOT_PLACEHOLDER_ICONS: Record<GearSlot, string> = {
  head: "icons/slots/head-empty.svg",
  shoulders: "icons/slots/shoulders-empty.svg",
  chest: "icons/slots/chest-empty.svg",
  hands: "icons/slots/hands-empty.svg",
  waist: "icons/slots/waist-empty.svg",
  legs: "icons/slots/legs-empty.svg",
  feet: "icons/slots/feet-empty.svg",
  back: "icons/slots/back-empty.svg",
  mainHand: "icons/slots/mainhand-empty.svg",
  offHand: "icons/slots/offhand-empty.svg",
};

/** Slot descriptions shown in tooltips */
export const SLOT_DESCRIPTIONS: Record<GearSlot, string> = {
  head: "Neural interfaces, visors, and helmets",
  shoulders: "Pauldrons and sensor arrays",
  chest: "Armor vests and exosuits",
  hands: "Gloves and cybernetic hands",
  waist: "Utility belts and power cores",
  legs: "Armor pants and leg augments",
  feet: "Boots and jump jets",
  back: "Cloaks, jetpacks, and backpacks",
  mainHand: "Primary weapons and hacking tools",
  offHand: "Shields, secondary weapons, and tools",
};

// ============================================================================
// Rarity Configuration
// ============================================================================

/** Rarity display names */
export const RARITY_DISPLAY_NAMES: Record<GearRarity, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
};

/** Rarity background gradients for item cards */
export const RARITY_GRADIENTS: Record<GearRarity, string> = {
  common: "linear-gradient(135deg, #2a2a2a 0%, #1a1a1a 100%)",
  uncommon: "linear-gradient(135deg, #1a3a1a 0%, #0a1f0a 100%)",
  rare: "linear-gradient(135deg, #1a2a4a 0%, #0a1530 100%)",
  epic: "linear-gradient(135deg, #3a1a4a 0%, #200a30 100%)",
  legendary: "linear-gradient(135deg, #4a2a1a 0%, #301505 100%)",
};

/** Rarity glow effects for equipped items */
export const RARITY_GLOW: Record<GearRarity, string> = {
  common: "none",
  uncommon: "0 0 8px rgba(30, 255, 0, 0.3)",
  rare: "0 0 10px rgba(0, 112, 221, 0.4)",
  epic: "0 0 12px rgba(163, 53, 238, 0.5)",
  legendary: "0 0 15px rgba(255, 128, 0, 0.6)",
};

// ============================================================================
// Stat Configuration
// ============================================================================

/** Display names for stats */
export const STAT_DISPLAY_NAMES: Record<string, string> = {
  // Base stats
  perception: "Perception",
  control: "Control",
  flow: "Flow",
  nerve: "Nerve",
  reputation: "Reputation",
  // Combat stats
  armor: "Armor",
  energy: "Energy",
  hackPower: "Hack Power",
  cooldownReduction: "Cooldown Reduction",
  critChance: "Crit Chance",
  critDamage: "Crit Damage",
  // Derived stats
  effectiveHealth: "Effective Health",
  effectiveDamage: "Effective Damage",
  effectiveSpeed: "Effective Speed",
};

/** Stat icons */
export const STAT_ICONS: Record<string, string> = {
  perception: "👁️",
  control: "🎯",
  flow: "⚡",
  nerve: "💪",
  reputation: "⭐",
  armor: "🛡️",
  energy: "🔋",
  hackPower: "💻",
  cooldownReduction: "⏱️",
  critChance: "💥",
  critDamage: "🔥",
};

/** Stats that display as percentages */
export const PERCENTAGE_STATS = [
  "armor",
  "cooldownReduction",
  "critChance",
] as const;

/** Stats that display as multipliers */
export const MULTIPLIER_STATS = ["critDamage"] as const;

// ============================================================================
// Sound Effects
// ============================================================================

/** Sound effect paths for gear actions */
export const GEAR_SOUNDS = {
  equip: "/sounds/ui/equip.mp3",
  unequip: "/sounds/ui/unequip.mp3",
  hover: "/sounds/ui/hover-tick.mp3",
  error: "/sounds/ui/error-buzz.mp3",
  drop: "/sounds/ui/drop.mp3",
  levelUp: "/sounds/ui/level-up.mp3",
  legendary: "/sounds/ui/legendary-fanfare.mp3",
} as const;

// ============================================================================
// Animation Timings
// ============================================================================

export const ANIMATION_TIMINGS = {
  tooltipDelay: 200,      // ms before showing tooltip
  tooltipFade: 150,       // ms tooltip fade duration
  equipBounce: 300,       // ms equip animation
  slotHighlight: 200,     // ms slot highlight transition
  dragOpacity: 0.7,       // opacity of dragged item
  statUpdate: 400,        // ms stat bar animation
} as const;

// ============================================================================
// Layout Constants
// ============================================================================

export const LAYOUT = {
  inventoryGridCols: 6,
  inventoryGridRows: 6,
  slotSize: 48,           // px, size of inventory slot
  equipmentSlotSize: 56,  // px, size of equipment slot
  tooltipWidth: 280,      // px, tooltip max width
  panelGap: 16,           // px, gap between panels
  borderRadius: 4,        // px, corner radius
} as const;

// ============================================================================
// Starter Gear Definitions (for seeding)
// ============================================================================

export const STARTER_GEAR: Omit<GearTemplate, "id" | "createdAt">[] = [
  {
    slug: "worn-neural-jack",
    name: "Worn Neural Jack",
    description: "A basic neural interface. Scratched but functional.",
    flavorText: "Standard issue for Latchpoint's newest arrivals.",
    slot: "head",
    rarity: "common",
    requiredLevel: 1,
    stats: { perception: 1 },
    iconPath: "icons/gear/head/worn-neural-jack.png",
  },
  {
    slug: "street-runner-vest",
    name: "Street Runner Vest",
    description: "Lightweight armor favored by courier runners.",
    flavorText: "Flexible enough to run, tough enough to survive.",
    slot: "chest",
    rarity: "common",
    requiredLevel: 1,
    stats: { nerve: 2, armor: 5 },
    iconPath: "icons/gear/chest/street-runner-vest.png",
  },
  {
    slug: "data-gloves",
    name: "Data Gloves",
    description: "Haptic feedback gloves for terminal interaction.",
    slot: "hands",
    rarity: "common",
    requiredLevel: 1,
    stats: { control: 1, hackPower: 2 },
    iconPath: "icons/gear/hands/data-gloves.png",
  },
  {
    slug: "utility-belt",
    name: "Utility Belt",
    description: "Standard belt with tool pouches.",
    slot: "waist",
    rarity: "common",
    requiredLevel: 1,
    stats: { flow: 1 },
    iconPath: "icons/gear/waist/utility-belt.png",
  },
  {
    slug: "runner-boots",
    name: "Runner Boots",
    description: "Soft-soled boots for quiet movement.",
    slot: "feet",
    rarity: "common",
    requiredLevel: 1,
    stats: { flow: 2 },
    iconPath: "icons/gear/feet/runner-boots.png",
  },
  {
    slug: "basic-sidearm",
    name: "Basic Sidearm",
    description: "Standard issue pistol. Reliable if unimpressive.",
    flavorText: "Point and click interface.",
    slot: "mainHand",
    rarity: "common",
    requiredLevel: 1,
    stats: { control: 1 },
    meshId: "gear_pistol_basic",
    attachPoint: "attach_hand_r",
    iconPath: "icons/gear/weapon/basic-sidearm.png",
  },
  // Quest reward gear (uncommon)
  {
    slug: "signal-spike-visor",
    name: "Signal Spike Visor",
    description: "Enhanced visor with signal detection overlay.",
    flavorText: "See what others miss.",
    slot: "head",
    rarity: "uncommon",
    requiredLevel: 2,
    stats: { perception: 3, hackPower: 1 },
    iconPath: "icons/gear/head/signal-spike-visor.png",
  },
  {
    slug: "reinforced-exoframe",
    name: "Reinforced Exoframe",
    description: "Light exoskeleton with ballistic weave.",
    slot: "chest",
    rarity: "uncommon",
    requiredLevel: 2,
    stats: { nerve: 4, armor: 12 },
    iconPath: "icons/gear/chest/reinforced-exoframe.png",
  },
  {
    slug: "quickdraw-holster",
    name: "Quickdraw Holster",
    description: "Magnetic holster for rapid weapon access.",
    slot: "waist",
    rarity: "uncommon",
    requiredLevel: 2,
    stats: { flow: 2, cooldownReduction: 5 },
    iconPath: "icons/gear/waist/quickdraw-holster.png",
  },
  {
    slug: "modded-sidearm",
    name: "Modded Sidearm",
    description: "Custom pistol with improved accuracy.",
    slot: "mainHand",
    rarity: "uncommon",
    requiredLevel: 2,
    stats: { control: 3, critChance: 5 },
    meshId: "gear_pistol_modded",
    attachPoint: "attach_hand_r",
    iconPath: "icons/gear/weapon/modded-sidearm.png",
  },
];

// ============================================================================
// Keyboard Shortcuts
// ============================================================================

export const KEYBOARD_SHORTCUTS = {
  openInventory: ["i", "c"],        // Open gear/inventory screen
  closePanel: ["Escape"],           // Close any open panel
  equipSelected: ["Enter"],         // Equip selected item
  dropSelected: ["Delete"],         // Drop selected item (with confirm)
  nextSlot: ["Tab"],                // Move to next slot
  prevSlot: ["Shift+Tab"],          // Move to previous slot
  sortByRarity: ["r"],              // Sort inventory by rarity
  sortByName: ["n"],                // Sort inventory by name
} as const;
