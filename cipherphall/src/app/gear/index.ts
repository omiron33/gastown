// src/app/gear/index.ts
// Barrel export for the gear system module

// Types
export type {
  GearSlot,
  GearRarity,
  BaseStats,
  CombatStats,
  GearStatModifiers,
  DerivedStats,
  AttachOffset,
  GearTemplate,
  GearItem,
  InventoryPosition,
  DragState,
  CompareState,
  GearState,
  PlayerGearResponse,
  EquipResult,
  UnequipResult,
  GearErrorCode,
  GearError,
  GearSortOption,
  GearFilterOptions,
} from "./types";

// Constants and enums
export {
  GEAR_SLOTS,
  GEAR_RARITIES,
  RARITY_COLORS,
  RARITY_SORT_ORDER,
  SLOT_DISPLAY_NAMES,
  SLOT_ATTACHMENT_POINTS,
  DEFAULT_BASE_STATS,
  DEFAULT_COMBAT_STATS,
  DEFAULT_DRAG_STATE,
  INVENTORY_CONFIG,
} from "./types";

// UI constants
export {
  SLOT_POSITIONS,
  SLOT_PLACEHOLDER_ICONS,
  SLOT_DESCRIPTIONS,
  RARITY_DISPLAY_NAMES,
  RARITY_GRADIENTS,
  RARITY_GLOW,
  STAT_DISPLAY_NAMES,
  STAT_ICONS,
  PERCENTAGE_STATS,
  MULTIPLIER_STATS,
  GEAR_SOUNDS,
  ANIMATION_TIMINGS,
  LAYOUT,
  STARTER_GEAR,
  KEYBOARD_SHORTCUTS,
} from "./constants";

// Context and hooks
export {
  GearProvider,
  useGear,
  calculateGearBonuses,
  calculateDerivedStats,
  compareItems,
} from "./GearContext";

// UI Components
export {
  ItemIcon,
  ItemTooltip,
  InventorySlot,
  InventoryGrid,
  EquipmentSlot,
  EquipmentPanel,
  StatsPanel,
  PaperDoll,
  GearAttachment,
  SLOT_ATTACHMENT_OFFSETS,
  SLOT_DEFAULT_SCALES,
} from "./components";
