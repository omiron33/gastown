// src/app/gear/GearContext.tsx
// React context for gear system state management with Tauri IPC integration

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useMemo,
  useEffect,
  type ReactNode,
} from "react";
import {
  getPlayerGear,
  getGearCatalog,
  equipGear,
  unequipGear,
  grantGear,
  removeGear,
} from "../tauri/client";
import type {
  DbGearTemplate,
  DbGearItem,
  PlayerGearState,
  GearSlot,
  GearStatModifiers,
} from "../tauri/types";
import {
  GEAR_SLOTS,
  DEFAULT_BASE_STATS,
  DEFAULT_COMBAT_STATS,
  DEFAULT_DRAG_STATE,
  type GearItem,
  type BaseStats,
  type CombatStats,
  type DerivedStats,
  type DragState,
  type CompareState,
  type GearFilterOptions,
  type GearSortOption,
  RARITY_SORT_ORDER,
} from "./types";

// ============================================================================
// State Types
// ============================================================================

type GearContextState = {
  // Data
  playerId: string | null;
  inventory: GearItem[];
  equipped: Map<GearSlot, GearItem | null>;
  catalog: DbGearTemplate[];
  baseStats: BaseStats;

  // Calculated
  calculatedStats: DerivedStats;
  gearBonuses: GearStatModifiers;

  // UI state
  selectedItem: GearItem | null;
  compareState: CompareState | null;
  dragState: DragState;
  sortBy: GearSortOption;
  filterOptions: GearFilterOptions;

  // Loading/error
  isLoading: boolean;
  error: string | null;
};

// ============================================================================
// Actions
// ============================================================================

type GearAction =
  | { type: "SET_PLAYER_ID"; playerId: string }
  | { type: "SET_LOADING"; isLoading: boolean }
  | { type: "SET_ERROR"; error: string | null }
  | { type: "SET_CATALOG"; catalog: DbGearTemplate[] }
  | {
      type: "SET_GEAR_STATE";
      inventory: GearItem[];
      equipped: Map<GearSlot, GearItem | null>;
      baseStats: BaseStats;
    }
  | { type: "OPTIMISTIC_EQUIP"; slot: GearSlot; item: GearItem }
  | { type: "OPTIMISTIC_UNEQUIP"; slot: GearSlot; inventorySlot: number }
  | { type: "ADD_TO_INVENTORY"; item: GearItem }
  | { type: "REMOVE_FROM_INVENTORY"; itemId: string }
  | { type: "SET_SELECTED_ITEM"; item: GearItem | null }
  | { type: "SET_COMPARE_STATE"; compareState: CompareState | null }
  | { type: "SET_DRAG_STATE"; dragState: DragState }
  | { type: "SET_SORT_BY"; sortBy: GearSortOption }
  | { type: "SET_FILTER_OPTIONS"; filterOptions: GearFilterOptions }
  | { type: "ROLLBACK"; previousState: Partial<GearContextState> };

// ============================================================================
// Stat Calculation Functions
// ============================================================================

/** Sum all stat modifiers from equipped gear */
function calculateGearBonuses(
  equipped: Map<GearSlot, GearItem | null>
): GearStatModifiers {
  const bonuses: GearStatModifiers = {};

  for (const item of equipped.values()) {
    if (!item?.stats) continue;

    for (const [key, value] of Object.entries(item.stats)) {
      if (typeof value === "number") {
        const statKey = key as keyof GearStatModifiers;
        bonuses[statKey] = (bonuses[statKey] ?? 0) + value;
      }
    }
  }

  return bonuses;
}

/** Calculate derived stats from base stats + gear bonuses */
function calculateDerivedStats(
  baseStats: BaseStats,
  gearBonuses: GearStatModifiers
): DerivedStats {
  // Combine base + gear
  const perception = baseStats.perception + (gearBonuses.perception ?? 0);
  const control = baseStats.control + (gearBonuses.control ?? 0);
  const flow = baseStats.flow + (gearBonuses.flow ?? 0);
  const nerve = baseStats.nerve + (gearBonuses.nerve ?? 0);
  const reputation = baseStats.reputation + (gearBonuses.reputation ?? 0);

  // Combat stats (from gear only, with defaults)
  const armor = DEFAULT_COMBAT_STATS.armor + (gearBonuses.armor ?? 0);
  const energy = DEFAULT_COMBAT_STATS.energy + (gearBonuses.energy ?? 0);
  const hackPower =
    DEFAULT_COMBAT_STATS.hackPower + (gearBonuses.hackPower ?? 0);
  const cooldownReduction =
    DEFAULT_COMBAT_STATS.cooldownReduction +
    (gearBonuses.cooldownReduction ?? 0);
  const critChance =
    DEFAULT_COMBAT_STATS.critChance + (gearBonuses.critChance ?? 0);
  const critDamage =
    DEFAULT_COMBAT_STATS.critDamage + (gearBonuses.critDamage ?? 0);

  // Derived calculations
  const effectiveHealth = nerve * (1 + armor / 100);
  const effectiveDamage = control * (1 + (critChance / 100) * (critDamage - 1));
  const effectiveSpeed = flow * (1 + cooldownReduction / 100);

  return {
    perception,
    control,
    flow,
    nerve,
    reputation,
    armor,
    energy,
    hackPower,
    cooldownReduction,
    critChance,
    critDamage,
    effectiveHealth,
    effectiveDamage,
    effectiveSpeed,
  };
}

/** Compare two items and calculate stat differences */
function compareItems(
  current: GearItem | null,
  candidate: GearItem
): GearStatModifiers {
  const diffs: GearStatModifiers = {};
  const candidateStats = candidate.stats ?? {};
  const currentStats = current?.stats ?? {};

  // All possible stat keys
  const allKeys = new Set([
    ...Object.keys(candidateStats),
    ...Object.keys(currentStats),
  ]);

  for (const key of allKeys) {
    const statKey = key as keyof GearStatModifiers;
    const candidateValue =
      (candidateStats[statKey] as number | undefined) ?? 0;
    const currentValue = (currentStats[statKey] as number | undefined) ?? 0;
    const diff = candidateValue - currentValue;
    if (diff !== 0) {
      diffs[statKey] = diff;
    }
  }

  return diffs;
}

// ============================================================================
// Reducer
// ============================================================================

const initialState: GearContextState = {
  playerId: null,
  inventory: [],
  equipped: new Map(GEAR_SLOTS.map((slot) => [slot, null])),
  catalog: [],
  baseStats: DEFAULT_BASE_STATS,
  calculatedStats: calculateDerivedStats(DEFAULT_BASE_STATS, {}),
  gearBonuses: {},
  selectedItem: null,
  compareState: null,
  dragState: DEFAULT_DRAG_STATE,
  sortBy: "rarity",
  filterOptions: {},
  isLoading: false,
  error: null,
};

function gearReducer(
  state: GearContextState,
  action: GearAction
): GearContextState {
  switch (action.type) {
    case "SET_PLAYER_ID":
      return { ...state, playerId: action.playerId };

    case "SET_LOADING":
      return { ...state, isLoading: action.isLoading };

    case "SET_ERROR":
      return { ...state, error: action.error, isLoading: false };

    case "SET_CATALOG":
      return { ...state, catalog: action.catalog };

    case "SET_GEAR_STATE": {
      const gearBonuses = calculateGearBonuses(action.equipped);
      const calculatedStats = calculateDerivedStats(
        action.baseStats,
        gearBonuses
      );
      return {
        ...state,
        inventory: action.inventory,
        equipped: action.equipped,
        baseStats: action.baseStats,
        gearBonuses,
        calculatedStats,
        isLoading: false,
        error: null,
      };
    }

    case "OPTIMISTIC_EQUIP": {
      const newEquipped = new Map(state.equipped);
      const previousItem = newEquipped.get(action.slot);
      newEquipped.set(action.slot, action.item);

      // Remove from inventory
      let newInventory = state.inventory.filter(
        (i) => i.instanceId !== action.item.instanceId
      );

      // If there was a previous item, add it back to inventory
      if (previousItem) {
        newInventory = [
          ...newInventory,
          { ...previousItem, inventorySlot: findNextSlot(newInventory) },
        ];
      }

      const gearBonuses = calculateGearBonuses(newEquipped);
      const calculatedStats = calculateDerivedStats(state.baseStats, gearBonuses);

      return {
        ...state,
        equipped: newEquipped,
        inventory: newInventory,
        gearBonuses,
        calculatedStats,
      };
    }

    case "OPTIMISTIC_UNEQUIP": {
      const newEquipped = new Map(state.equipped);
      const item = newEquipped.get(action.slot);
      newEquipped.set(action.slot, null);

      let newInventory = state.inventory;
      if (item) {
        newInventory = [
          ...state.inventory,
          { ...item, inventorySlot: action.inventorySlot },
        ];
      }

      const gearBonuses = calculateGearBonuses(newEquipped);
      const calculatedStats = calculateDerivedStats(state.baseStats, gearBonuses);

      return {
        ...state,
        equipped: newEquipped,
        inventory: newInventory,
        gearBonuses,
        calculatedStats,
      };
    }

    case "ADD_TO_INVENTORY": {
      return {
        ...state,
        inventory: [...state.inventory, action.item],
      };
    }

    case "REMOVE_FROM_INVENTORY": {
      return {
        ...state,
        inventory: state.inventory.filter(
          (i) => i.instanceId !== action.itemId
        ),
      };
    }

    case "SET_SELECTED_ITEM":
      return { ...state, selectedItem: action.item };

    case "SET_COMPARE_STATE":
      return { ...state, compareState: action.compareState };

    case "SET_DRAG_STATE":
      return { ...state, dragState: action.dragState };

    case "SET_SORT_BY":
      return { ...state, sortBy: action.sortBy };

    case "SET_FILTER_OPTIONS":
      return { ...state, filterOptions: action.filterOptions };

    case "ROLLBACK":
      return { ...state, ...action.previousState };

    default:
      return state;
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/** Find next available inventory slot */
function findNextSlot(inventory: GearItem[]): number {
  const usedSlots = new Set(
    inventory.map((i) => i.inventorySlot).filter((s) => s !== undefined)
  );
  for (let i = 0; i < 36; i++) {
    if (!usedSlots.has(i)) return i;
  }
  return 0; // Fallback
}

/** Convert DB item to GearItem (adds template fields) */
function dbItemToGearItem(item: DbGearItem): GearItem {
  return {
    id: item.id,
    slug: item.slug,
    name: item.name,
    description: item.description,
    flavorText: item.flavorText ?? undefined,
    slot: item.slot,
    rarity: item.rarity,
    requiredLevel: item.requiredLevel,
    requiredClass: item.requiredClass ?? undefined,
    stats: item.stats,
    meshId: item.meshId ?? undefined,
    iconPath: item.iconPath ?? undefined,
    attachPoint: item.attachPoint ?? undefined,
    attachOffset: item.attachOffset ?? undefined,
    attachScale: item.attachScale ?? undefined,
    setId: item.setId ?? undefined,
    tags: item.tags ?? undefined,
    createdAt: item.createdAt,
    instanceId: item.instanceId,
    templateId: item.templateId,
    acquiredAt: item.acquiredAt,
    inventorySlot: item.inventorySlot ?? undefined,
  };
}

// ============================================================================
// Context Definition
// ============================================================================

type GearContextValue = {
  // State
  state: GearContextState;

  // Computed values
  sortedInventory: GearItem[];
  filteredInventory: GearItem[];

  // Actions
  loadPlayerGear: (playerId: string) => Promise<void>;
  loadCatalog: () => Promise<void>;
  equipItem: (slot: GearSlot, item: GearItem) => Promise<boolean>;
  unequipItem: (slot: GearSlot) => Promise<boolean>;
  grantItem: (templateId: string) => Promise<GearItem | null>;
  dropItem: (itemId: string) => Promise<boolean>;
  selectItem: (item: GearItem | null) => void;
  setCompareItem: (item: GearItem | null) => void;
  setDragState: (dragState: DragState) => void;
  setSortBy: (sortBy: GearSortOption) => void;
  setFilterOptions: (options: GearFilterOptions) => void;
  refreshGear: () => Promise<void>;

  // Calculation helpers
  calculateComparison: (candidate: GearItem) => GearStatModifiers;
  getEquippedInSlot: (slot: GearSlot) => GearItem | null;
};

const GearContext = createContext<GearContextValue | null>(null);

// ============================================================================
// Provider Component
// ============================================================================

type GearProviderProps = {
  children: ReactNode;
  playerId?: string;
};

export function GearProvider({ children, playerId }: GearProviderProps) {
  const [state, dispatch] = useReducer(gearReducer, initialState);

  // Set player ID when prop changes
  useEffect(() => {
    if (playerId && playerId !== state.playerId) {
      dispatch({ type: "SET_PLAYER_ID", playerId });
    }
  }, [playerId, state.playerId]);

  // Load gear catalog on mount
  const loadCatalog = useCallback(async () => {
    const result = await getGearCatalog();
    if (result.ok && result.data) {
      dispatch({ type: "SET_CATALOG", catalog: result.data });
    }
  }, []);

  // Load player gear state
  const loadPlayerGear = useCallback(async (pid: string) => {
    dispatch({ type: "SET_LOADING", isLoading: true });
    dispatch({ type: "SET_PLAYER_ID", playerId: pid });

    const result = await getPlayerGear(pid);

    if (result.ok && result.data) {
      const data: PlayerGearState = result.data;

      // Convert inventory items
      const inventory = data.inventory.map(dbItemToGearItem);

      // Convert equipped items to Map
      const equipped = new Map<GearSlot, GearItem | null>();
      for (const slot of GEAR_SLOTS) {
        const item = data.equipped[slot];
        equipped.set(slot, item ? dbItemToGearItem(item) : null);
      }

      // Convert base stats
      const baseStats: BaseStats = {
        perception: data.baseStats.perception,
        control: data.baseStats.control,
        flow: data.baseStats.flow,
        nerve: data.baseStats.nerve,
        reputation: data.baseStats.reputation,
      };

      dispatch({
        type: "SET_GEAR_STATE",
        inventory,
        equipped,
        baseStats,
      });
    } else {
      dispatch({
        type: "SET_ERROR",
        error: result.error?.message ?? "Failed to load gear",
      });
    }
  }, []);

  // Refresh current player's gear
  const refreshGear = useCallback(async () => {
    if (state.playerId) {
      await loadPlayerGear(state.playerId);
    }
  }, [state.playerId, loadPlayerGear]);

  // Equip item with optimistic update
  const equipItem = useCallback(
    async (slot: GearSlot, item: GearItem): Promise<boolean> => {
      if (!state.playerId) return false;

      // Store previous state for rollback
      const previousInventory = [...state.inventory];
      const previousEquipped = new Map(state.equipped);

      // Optimistic update
      dispatch({ type: "OPTIMISTIC_EQUIP", slot, item });

      // Call backend
      const result = await equipGear(state.playerId, slot, item.instanceId);

      if (!result.ok) {
        // Rollback on error
        const gearBonuses = calculateGearBonuses(previousEquipped);
        const calculatedStats = calculateDerivedStats(
          state.baseStats,
          gearBonuses
        );
        dispatch({
          type: "ROLLBACK",
          previousState: {
            inventory: previousInventory,
            equipped: previousEquipped,
            gearBonuses,
            calculatedStats,
          },
        });
        dispatch({
          type: "SET_ERROR",
          error: result.error?.message ?? "Failed to equip item",
        });
        return false;
      }

      return true;
    },
    [state.playerId, state.inventory, state.equipped, state.baseStats]
  );

  // Unequip item with optimistic update
  const unequipItem = useCallback(
    async (slot: GearSlot): Promise<boolean> => {
      if (!state.playerId) return false;

      // Store previous state for rollback
      const previousInventory = [...state.inventory];
      const previousEquipped = new Map(state.equipped);

      // Find next inventory slot
      const nextSlot = findNextSlot(state.inventory);

      // Optimistic update
      dispatch({ type: "OPTIMISTIC_UNEQUIP", slot, inventorySlot: nextSlot });

      // Call backend
      const result = await unequipGear(state.playerId, slot);

      if (!result.ok) {
        // Rollback on error
        const gearBonuses = calculateGearBonuses(previousEquipped);
        const calculatedStats = calculateDerivedStats(
          state.baseStats,
          gearBonuses
        );
        dispatch({
          type: "ROLLBACK",
          previousState: {
            inventory: previousInventory,
            equipped: previousEquipped,
            gearBonuses,
            calculatedStats,
          },
        });
        dispatch({
          type: "SET_ERROR",
          error: result.error?.message ?? "Failed to unequip item",
        });
        return false;
      }

      return true;
    },
    [state.playerId, state.inventory, state.equipped, state.baseStats]
  );

  // Grant new item from template
  const grantItem = useCallback(
    async (templateId: string): Promise<GearItem | null> => {
      if (!state.playerId) return null;

      const result = await grantGear(state.playerId, templateId);

      if (result.ok && result.data) {
        const item = dbItemToGearItem(result.data);
        dispatch({ type: "ADD_TO_INVENTORY", item });
        return item;
      }

      dispatch({
        type: "SET_ERROR",
        error: result.error?.message ?? "Failed to grant item",
      });
      return null;
    },
    [state.playerId]
  );

  // Drop/remove item from inventory
  const dropItem = useCallback(
    async (itemId: string): Promise<boolean> => {
      if (!state.playerId) return false;

      const result = await removeGear(state.playerId, itemId);

      if (result.ok) {
        dispatch({ type: "REMOVE_FROM_INVENTORY", itemId });
        return true;
      }

      dispatch({
        type: "SET_ERROR",
        error: result.error?.message ?? "Failed to remove item",
      });
      return false;
    },
    [state.playerId]
  );

  // UI state setters
  const selectItem = useCallback((item: GearItem | null) => {
    dispatch({ type: "SET_SELECTED_ITEM", item });
  }, []);

  const setCompareItem = useCallback(
    (item: GearItem | null) => {
      if (!item) {
        dispatch({ type: "SET_COMPARE_STATE", compareState: null });
        return;
      }

      const equippedInSlot = state.equipped.get(item.slot) ?? null;
      const statDiffs = compareItems(equippedInSlot, item);

      dispatch({
        type: "SET_COMPARE_STATE",
        compareState: {
          hoveredItem: item,
          equippedInSlot,
          statDiffs,
        },
      });
    },
    [state.equipped]
  );

  const setDragState = useCallback((dragState: DragState) => {
    dispatch({ type: "SET_DRAG_STATE", dragState });
  }, []);

  const setSortBy = useCallback((sortBy: GearSortOption) => {
    dispatch({ type: "SET_SORT_BY", sortBy });
  }, []);

  const setFilterOptions = useCallback((filterOptions: GearFilterOptions) => {
    dispatch({ type: "SET_FILTER_OPTIONS", filterOptions });
  }, []);

  // Calculation helpers
  const calculateComparison = useCallback(
    (candidate: GearItem): GearStatModifiers => {
      const equippedInSlot = state.equipped.get(candidate.slot) ?? null;
      return compareItems(equippedInSlot, candidate);
    },
    [state.equipped]
  );

  const getEquippedInSlot = useCallback(
    (slot: GearSlot): GearItem | null => {
      return state.equipped.get(slot) ?? null;
    },
    [state.equipped]
  );

  // Sorted inventory
  const sortedInventory = useMemo(() => {
    const items = [...state.inventory];

    switch (state.sortBy) {
      case "name":
        items.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "rarity":
        items.sort(
          (a, b) => RARITY_SORT_ORDER[b.rarity] - RARITY_SORT_ORDER[a.rarity]
        );
        break;
      case "slot":
        items.sort(
          (a, b) =>
            GEAR_SLOTS.indexOf(a.slot) - GEAR_SLOTS.indexOf(b.slot)
        );
        break;
      case "level":
        items.sort((a, b) => b.requiredLevel - a.requiredLevel);
        break;
      case "acquired":
        items.sort(
          (a, b) =>
            new Date(b.acquiredAt).getTime() - new Date(a.acquiredAt).getTime()
        );
        break;
    }

    return items;
  }, [state.inventory, state.sortBy]);

  // Filtered inventory
  const filteredInventory = useMemo(() => {
    let items = sortedInventory;
    const { slot, rarity, minLevel, maxLevel, search } = state.filterOptions;

    if (slot) {
      items = items.filter((i) => i.slot === slot);
    }
    if (rarity) {
      items = items.filter((i) => i.rarity === rarity);
    }
    if (minLevel !== undefined) {
      items = items.filter((i) => i.requiredLevel >= minLevel);
    }
    if (maxLevel !== undefined) {
      items = items.filter((i) => i.requiredLevel <= maxLevel);
    }
    if (search) {
      const searchLower = search.toLowerCase();
      items = items.filter(
        (i) =>
          i.name.toLowerCase().includes(searchLower) ||
          i.description.toLowerCase().includes(searchLower)
      );
    }

    return items;
  }, [sortedInventory, state.filterOptions]);

  // Load initial data
  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (playerId) {
      loadPlayerGear(playerId);
    }
  }, [playerId, loadPlayerGear]);

  const value: GearContextValue = {
    state,
    sortedInventory,
    filteredInventory,
    loadPlayerGear,
    loadCatalog,
    equipItem,
    unequipItem,
    grantItem,
    dropItem,
    selectItem,
    setCompareItem,
    setDragState,
    setSortBy,
    setFilterOptions,
    refreshGear,
    calculateComparison,
    getEquippedInSlot,
  };

  return <GearContext.Provider value={value}>{children}</GearContext.Provider>;
}

// ============================================================================
// Hook
// ============================================================================

export function useGear(): GearContextValue {
  const context = useContext(GearContext);
  if (!context) {
    throw new Error("useGear must be used within a GearProvider");
  }
  return context;
}

// Export calculation functions for testing
export { calculateGearBonuses, calculateDerivedStats, compareItems };
