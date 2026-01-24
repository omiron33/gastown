// src/app/gear/components/InventorySlot.tsx
// Individual inventory slot with drag-and-drop support

import React, { useState, useRef, useCallback } from "react";
import type { GearItem, GearSlot, DragState } from "../types";
import { RARITY_COLORS } from "../types";
import { LAYOUT, ANIMATION_TIMINGS } from "../constants";
import { ItemIcon } from "./ItemIcon";
import { ItemTooltip } from "./ItemTooltip";
import { useGear } from "../GearContext";

type InventorySlotProps = {
  slotIndex: number;
  item?: GearItem | null;
  isSelected?: boolean;
  onSelect?: (item: GearItem | null) => void;
  onEquip?: (item: GearItem) => void;
  onDrop?: (item: GearItem) => void;
};

export function InventorySlot({
  slotIndex,
  item,
  isSelected,
  onSelect,
  onEquip,
  onDrop,
}: InventorySlotProps) {
  const { state, setDragState, setCompareItem, calculateComparison } = useGear();
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const tooltipTimerRef = useRef<number | null>(null);
  const slotRef = useRef<HTMLDivElement>(null);

  const { dragState } = state;
  const isDragging = dragState.isDragging && dragState.dragItem?.instanceId === item?.instanceId;
  const isValidDropTarget =
    dragState.isDragging &&
    dragState.dragSource === "equipped" &&
    !item; // Can drop equipped item into empty slot

  // Handle tooltip show/hide with delay
  const handleMouseEnter = useCallback(
    (e: React.MouseEvent) => {
      if (!item || dragState.isDragging) return;

      tooltipTimerRef.current = window.setTimeout(() => {
        setShowTooltip(true);
        setTooltipPosition({
          x: e.clientX + 12,
          y: e.clientY + 12,
        });
        setCompareItem(item);
      }, ANIMATION_TIMINGS.tooltipDelay);
    },
    [item, dragState.isDragging, setCompareItem]
  );

  const handleMouseLeave = useCallback(() => {
    if (tooltipTimerRef.current) {
      clearTimeout(tooltipTimerRef.current);
      tooltipTimerRef.current = null;
    }
    setShowTooltip(false);
    setCompareItem(null);
  }, [setCompareItem]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (showTooltip) {
      setTooltipPosition({
        x: e.clientX + 12,
        y: e.clientY + 12,
      });
    }
  }, [showTooltip]);

  // Click handler
  const handleClick = useCallback(() => {
    onSelect?.(item ?? null);
  }, [item, onSelect]);

  // Context menu (right-click to equip)
  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      if (item) {
        onEquip?.(item);
      }
    },
    [item, onEquip]
  );

  // Drag handlers
  const handleDragStart = useCallback(
    (e: React.DragEvent) => {
      if (!item) {
        e.preventDefault();
        return;
      }

      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", item.instanceId);

      // Calculate valid drop targets (equipment slot matching item's slot)
      const validTargets: (GearSlot | number)[] = [item.slot];
      // Also allow dropping to other inventory slots
      for (let i = 0; i < 36; i++) {
        if (i !== slotIndex) validTargets.push(i);
      }

      setDragState({
        isDragging: true,
        dragSource: "inventory",
        dragItem: item,
        dragSourceSlot: slotIndex,
        validDropTargets: validTargets,
      });

      handleMouseLeave();
    },
    [item, slotIndex, setDragState, handleMouseLeave]
  );

  const handleDragEnd = useCallback(() => {
    setDragState({
      isDragging: false,
      dragSource: null,
      dragItem: null,
      dragSourceSlot: null,
      validDropTargets: [],
    });
  }, [setDragState]);

  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      if (isValidDropTarget) {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
      }
    },
    [isValidDropTarget]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      if (dragState.dragItem && isValidDropTarget) {
        onDrop?.(dragState.dragItem);
      }
    },
    [dragState.dragItem, isValidDropTarget, onDrop]
  );

  // Style calculations
  const borderColor = isSelected
    ? "#fff"
    : item
    ? RARITY_COLORS[item.rarity] + "80"
    : "#333";

  const backgroundColor = isValidDropTarget
    ? "rgba(30, 255, 0, 0.1)"
    : isSelected
    ? "rgba(255, 255, 255, 0.1)"
    : "rgba(0, 0, 0, 0.3)";

  // Get comparison if showing tooltip
  const comparison = showTooltip && item ? calculateComparison(item) : null;

  return (
    <>
      <div
        ref={slotRef}
        draggable={!!item}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onMouseMove={handleMouseMove}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        style={{
          width: LAYOUT.slotSize,
          height: LAYOUT.slotSize,
          backgroundColor,
          border: `1px solid ${borderColor}`,
          borderRadius: LAYOUT.borderRadius,
          cursor: item ? "pointer" : "default",
          opacity: isDragging ? ANIMATION_TIMINGS.dragOpacity : 1,
          transition: `
            border-color ${ANIMATION_TIMINGS.slotHighlight}ms ease,
            background-color ${ANIMATION_TIMINGS.slotHighlight}ms ease,
            transform ${ANIMATION_TIMINGS.equipBounce}ms ease
          `,
          transform: isSelected ? "scale(1.05)" : "scale(1)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          userSelect: "none",
        }}
        tabIndex={0}
        role="button"
        aria-label={item ? `${item.name} in inventory slot ${slotIndex + 1}` : `Empty inventory slot ${slotIndex + 1}`}
      >
        {item && (
          <ItemIcon
            item={item}
            size={LAYOUT.slotSize - 8}
            showRarityBorder={false}
            showRarityGlow={false}
          />
        )}

        {/* Drop target highlight */}
        {isValidDropTarget && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              border: "2px dashed #1eff00",
              borderRadius: LAYOUT.borderRadius,
              pointerEvents: "none",
            }}
          />
        )}
      </div>

      {/* Tooltip portal */}
      {showTooltip && item && (
        <div
          style={{
            position: "fixed",
            left: tooltipPosition.x,
            top: tooltipPosition.y,
            zIndex: 10000,
            pointerEvents: "none",
          }}
        >
          <ItemTooltip item={item} comparison={comparison} />
        </div>
      )}
    </>
  );
}

export default InventorySlot;
