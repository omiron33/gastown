// src/app/gear/components/InventoryGrid.tsx
// 6x6 inventory grid with drag-and-drop support

import React, { useCallback, useMemo, useEffect, useRef } from "react";
import type { GearItem, GearSortOption } from "../types";
import { INVENTORY_CONFIG } from "../types";
import { LAYOUT } from "../constants";
import { InventorySlot } from "./InventorySlot";
import { useGear } from "../GearContext";

type InventoryGridProps = {
  className?: string;
  showHeader?: boolean;
  showSortControls?: boolean;
};

const SORT_OPTIONS: { value: GearSortOption; label: string }[] = [
  { value: "rarity", label: "Rarity" },
  { value: "name", label: "Name" },
  { value: "slot", label: "Slot" },
  { value: "level", label: "Level" },
  { value: "acquired", label: "Recent" },
];

export function InventoryGrid({
  className,
  showHeader = true,
  showSortControls = true,
}: InventoryGridProps) {
  const {
    state,
    filteredInventory,
    equipItem,
    selectItem,
    setSortBy,
  } = useGear();

  const gridRef = useRef<HTMLDivElement>(null);
  const focusedSlotRef = useRef<number>(0);

  // Create slot map for efficient lookup
  const slotMap = useMemo(() => {
    const map = new Map<number, GearItem>();
    for (const item of filteredInventory) {
      if (item.inventorySlot !== undefined) {
        map.set(item.inventorySlot, item);
      }
    }
    return map;
  }, [filteredInventory]);

  // Handle equip action
  const handleEquip = useCallback(
    async (item: GearItem) => {
      await equipItem(item.slot, item);
    },
    [equipItem]
  );

  // Handle item selection
  const handleSelect = useCallback(
    (item: GearItem | null) => {
      selectItem(item);
    },
    [selectItem]
  );

  // Handle sort change
  const handleSortChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      setSortBy(e.target.value as GearSortOption);
    },
    [setSortBy]
  );

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const currentSlot = focusedSlotRef.current;
      let newSlot = currentSlot;

      switch (e.key) {
        case "ArrowRight":
          newSlot = Math.min(currentSlot + 1, INVENTORY_CONFIG.totalSlots - 1);
          e.preventDefault();
          break;
        case "ArrowLeft":
          newSlot = Math.max(currentSlot - 1, 0);
          e.preventDefault();
          break;
        case "ArrowDown":
          newSlot = Math.min(
            currentSlot + INVENTORY_CONFIG.cols,
            INVENTORY_CONFIG.totalSlots - 1
          );
          e.preventDefault();
          break;
        case "ArrowUp":
          newSlot = Math.max(currentSlot - INVENTORY_CONFIG.cols, 0);
          e.preventDefault();
          break;
        case "Enter":
        case " ": {
          const item = slotMap.get(currentSlot);
          if (item) {
            handleEquip(item);
          }
          e.preventDefault();
          break;
        }
        case "Tab":
          // Let default tab behavior work, but update focus tracking
          if (e.shiftKey) {
            newSlot = Math.max(currentSlot - 1, 0);
          } else {
            newSlot = Math.min(currentSlot + 1, INVENTORY_CONFIG.totalSlots - 1);
          }
          break;
        default:
          return;
      }

      focusedSlotRef.current = newSlot;

      // Focus the slot element
      const slotElements = gridRef.current?.querySelectorAll('[role="button"]');
      if (slotElements && slotElements[newSlot]) {
        (slotElements[newSlot] as HTMLElement).focus();
      }
    },
    [slotMap, handleEquip]
  );

  // Focus first slot on mount
  useEffect(() => {
    const slotElements = gridRef.current?.querySelectorAll('[role="button"]');
    if (slotElements && slotElements[0]) {
      // Don't auto-focus, just make it focusable
    }
  }, []);

  // Calculate used/total slots
  const usedSlots = filteredInventory.length;
  const totalSlots = INVENTORY_CONFIG.totalSlots;

  return (
    <div className={className}>
      {/* Header */}
      {showHeader && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: LAYOUT.panelGap,
            padding: "0 4px",
          }}
        >
          <div
            style={{
              fontWeight: "bold",
              fontSize: "1em",
              color: "#ccc",
            }}
          >
            Inventory
            <span
              style={{
                fontSize: "0.85em",
                color: "#888",
                marginLeft: 8,
              }}
            >
              ({usedSlots}/{totalSlots})
            </span>
          </div>

          {showSortControls && (
            <select
              value={state.sortBy}
              onChange={handleSortChange}
              style={{
                backgroundColor: "#2a2a2a",
                color: "#ccc",
                border: "1px solid #444",
                borderRadius: LAYOUT.borderRadius,
                padding: "4px 8px",
                fontSize: "0.85em",
                cursor: "pointer",
              }}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Sort: {opt.label}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Grid */}
      <div
        ref={gridRef}
        onKeyDown={handleKeyDown}
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${INVENTORY_CONFIG.cols}, ${LAYOUT.slotSize}px)`,
          gridTemplateRows: `repeat(${INVENTORY_CONFIG.rows}, ${LAYOUT.slotSize}px)`,
          gap: 4,
          padding: 4,
          backgroundColor: "rgba(0, 0, 0, 0.2)",
          borderRadius: LAYOUT.borderRadius,
          border: "1px solid #333",
        }}
        role="grid"
        aria-label="Inventory grid"
      >
        {Array.from({ length: INVENTORY_CONFIG.totalSlots }, (_, index) => {
          const item = slotMap.get(index) ?? null;
          return (
            <InventorySlot
              key={index}
              slotIndex={index}
              item={item}
              isSelected={
                state.selectedItem?.instanceId === item?.instanceId && !!item
              }
              onSelect={handleSelect}
              onEquip={handleEquip}
            />
          );
        })}
      </div>

      {/* Empty state */}
      {usedSlots === 0 && (
        <div
          style={{
            textAlign: "center",
            color: "#666",
            padding: "20px 0",
            fontSize: "0.9em",
          }}
        >
          Your inventory is empty
        </div>
      )}
    </div>
  );
}

export default InventoryGrid;
