// src/app/gear/types.ts
// Complete type definitions for the Inventory & Gear UI System

// ============================================================================
// Enums & Constants
// ============================================================================

export const GEAR_SLOTS = [
  "head",
  "shoulders",
  "chest",
  "hands",
  "waist",
  "legs",
  "feet",
  "back",
  "mainHand",
  "offHand",
] as const;

export type GearSlot = (typeof GEAR_SLOTS)[number];

export const GEAR_RARITIES = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
] as const;

export type GearRarity = (typeof GEAR_RARITIES)[number];

export const RARITY_COLORS: Record<GearRarity, string> = {
  common: "#9d9d9d",     // Gray
  uncommon: "#1eff00",   // Green
  rare: "#0070dd",       // Blue
  epic: "#a335ee",       // Purple
  legendary: "#ff8000",  // Orange
};

export const RARITY_SORT_ORDER: Record<GearRarity, number> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
};

export const SLOT_DISPLAY_NAMES: Record<GearSlot, string> = {
  head: "Head",
  shoulders: "Shoulders",
  chest: "Chest",
  hands: "Hands",
  waist: "Waist",
  legs: "Legs",
  feet: "Feet",
  back: "Back",
  mainHand: "Main Hand",
  offHand: "Off Hand",
};

export const SLOT_ATTACHMENT_POINTS: Record<GearSlot, string> = {
  head: "attach_head",
  shoulders: "attach_shoulders",
  chest: "attach_chest",
  hands: "attach_hand_l",
  waist: "attach_waist",
  legs: "attach_legs",
  feet: "attach_feet",
  back: "attach_back",
  mainHand: "attach_hand_r",
  offHand: "attach_hand_l_weapon",
};

// ============================================================================
// Stat Types
// ============================================================================

/** Base character stats (matches existing progression stats) */
export type BaseStats = {
  perception: number;  // Detection, awareness, crit chance
  control: number;     // Accuracy, stability, hack success
  flow: number;        // Speed, cooldowns, energy regen
  nerve: number;       // Health, damage resist, composure
  reputation: number;  // NPC reactions, prices, quest access
};

/** Additional combat stats from gear */
export type CombatStats = {
  armor: number;              // Damage reduction (0-100%)
  energy: number;             // Resource pool for abilities
  hackPower: number;          // Effectiveness in cyberspace
  cooldownReduction: number;  // Faster ability usage (0-50%)
  critChance: number;         // Critical hit chance (0-100%)
  critDamage: number;         // Critical hit multiplier (1.5-3.0)
};

/** Stats that gear can modify */
export type GearStatModifiers = Partial<BaseStats & CombatStats>;

/** Fully calculated stats including base + gear */
export type DerivedStats = BaseStats & CombatStats & {
  effectiveHealth: number;    // nerve * (1 + armor/100)
  effectiveDamage: number;    // control * (1 + critChance * critDamage)
  effectiveSpeed: number;     // flow * (1 + cooldownReduction/100)
};

// ============================================================================
// Gear Item Types
// ============================================================================

/** 3D attachment offset */
export type AttachOffset = {
  x: number;
  y: number;
  z: number;
};

/** Gear item template (shared definition) */
export type GearTemplate = {
  id: string;                           // UUID
  slug: string;                         // URL-safe identifier
  name: string;                         // Display name
  description: string;                  // Functional description
  flavorText?: string;                  // Lore/story text
  slot: GearSlot;                       // Which slot it equips to
  rarity: GearRarity;                   // Rarity tier
  requiredLevel: number;                // Minimum player level
  requiredClass?: string[];             // null = all classes allowed
  stats: GearStatModifiers;             // Stat bonuses
  meshId?: string;                      // Asset manifest reference
  iconPath?: string;                    // 2D icon for UI
  attachPoint?: string;                 // Override default attachment
  attachOffset?: AttachOffset;
  attachScale?: number;
  setId?: string;                       // For gear set bonuses
  tags?: string[];                      // Searchable tags
  createdAt?: string;                   // ISO timestamp
};

/** Gear item instance (owned by player) */
export type GearItem = GearTemplate & {
  instanceId: string;             // Unique instance UUID
  templateId: string;             // Reference to template
  acquiredAt: string;             // ISO timestamp
  inventorySlot?: number;         // Position in inventory grid (null if equipped)
};

/** Inventory position tracking */
export type InventoryPosition = {
  itemId: string;
  slot: number;  // 0-35 for 6x6 grid
};

// ============================================================================
// UI State Types
// ============================================================================

/** Drag and drop state */
export type DragState = {
  isDragging: boolean;
  dragSource: "inventory" | "equipped" | null;
  dragItem: GearItem | null;
  dragSourceSlot: number | GearSlot | null;
  validDropTargets: (GearSlot | number)[];
};

/** Tooltip comparison state */
export type CompareState = {
  hoveredItem: GearItem | null;
  equippedInSlot: GearItem | null;  // What's currently equipped in that slot
  statDiffs: GearStatModifiers;     // Difference if equipped
};

/** Full gear context state */
export type GearState = {
  // Data
  inventory: GearItem[];
  equipped: Map<GearSlot, GearItem | null>;
  calculatedStats: DerivedStats;

  // UI state
  selectedItem: GearItem | null;
  compareState: CompareState | null;
  dragState: DragState;

  // Loading/error
  isLoading: boolean;
  error: string | null;
};

// ============================================================================
// API Response Types (match Rust backend)
// ============================================================================

export type PlayerGearResponse = {
  inventory: GearItem[];
  equipped: Record<GearSlot, GearItem | null>;
  baseStats: BaseStats;
};

export type EquipResult = {
  success: boolean;
  previousItem: GearItem | null;  // Item that was unequipped
  newItem: GearItem;              // Item that was equipped
  slot: GearSlot;
};

export type UnequipResult = {
  success: boolean;
  item: GearItem;                 // Item that was unequipped
  slot: GearSlot;
  newInventorySlot: number;       // Where it went in inventory
};

// ============================================================================
// Utility Types
// ============================================================================

/** Error codes for gear operations */
export type GearErrorCode =
  | "SLOT_MISMATCH"
  | "LEVEL_REQUIRED"
  | "CLASS_REQUIRED"
  | "INVENTORY_FULL"
  | "ITEM_NOT_FOUND"
  | "DB_ERROR"
  | "TIMEOUT";

/** Gear operation error */
export type GearError = {
  code: GearErrorCode;
  message: string;
  details?: Record<string, unknown>;
};

/** Sort options for inventory */
export type GearSortOption =
  | "name"
  | "rarity"
  | "slot"
  | "level"
  | "acquired";

/** Filter options for inventory */
export type GearFilterOptions = {
  slot?: GearSlot;
  rarity?: GearRarity;
  minLevel?: number;
  maxLevel?: number;
  search?: string;
};

// ============================================================================
// Default Values
// ============================================================================

export const DEFAULT_BASE_STATS: BaseStats = {
  perception: 5,
  control: 5,
  flow: 5,
  nerve: 5,
  reputation: 0,
};

export const DEFAULT_COMBAT_STATS: CombatStats = {
  armor: 0,
  energy: 100,
  hackPower: 0,
  cooldownReduction: 0,
  critChance: 5,
  critDamage: 1.5,
};

export const DEFAULT_DRAG_STATE: DragState = {
  isDragging: false,
  dragSource: null,
  dragItem: null,
  dragSourceSlot: null,
  validDropTargets: [],
};

/** Inventory grid configuration */
export const INVENTORY_CONFIG = {
  rows: 6,
  cols: 6,
  totalSlots: 36,
} as const;
