// src/app/gear/components/EquipmentSlot.tsx
// Individual equipment slot with drag-and-drop support

import React, { useState, useRef, useCallback } from "react";
import type { GearItem, GearSlot } from "../types";
import { RARITY_COLORS, SLOT_DISPLAY_NAMES } from "../types";
import {
  RARITY_GLOW,
  SLOT_DESCRIPTIONS,
  LAYOUT,
  ANIMATION_TIMINGS,
} from "../constants";
import { ItemIcon } from "./ItemIcon";
import { ItemTooltip } from "./ItemTooltip";
import { useGear } from "../GearContext";

type EquipmentSlotProps = {
  slot: GearSlot;
  item?: GearItem | null;
  onUnequip?: (slot: GearSlot) => void;
  onEquip?: (slot: GearSlot, item: GearItem) => void;
};

export function EquipmentSlot({
  slot,
  item,
  onUnequip,
  onEquip,
}: EquipmentSlotProps) {
  const { state, setDragState, setCompareItem } = useGear();
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);
  const tooltipTimerRef = useRef<number | null>(null);

  const { dragState } = state;
  const isDragging =
    dragState.isDragging && dragState.dragItem?.instanceId === item?.instanceId;
  const isValidDropTarget =
    dragState.isDragging &&
    dragState.dragSource === "inventory" &&
    dragState.dragItem?.slot === slot;

  // Handle tooltip
  const handleMouseEnter = useCallback(
    (e: React.MouseEvent) => {
      setIsHovering(true);
      if (dragState.isDragging) return;

      tooltipTimerRef.current = window.setTimeout(() => {
        setShowTooltip(true);
        setTooltipPosition({
          x: e.clientX + 12,
          y: e.clientY + 12,
        });
        if (item) {
          setCompareItem(item);
        }
      }, ANIMATION_TIMINGS.tooltipDelay);
    },
    [item, dragState.isDragging, setCompareItem]
  );

  const handleMouseLeave = useCallback(() => {
    setIsHovering(false);
    if (tooltipTimerRef.current) {
      clearTimeout(tooltipTimerRef.current);
      tooltipTimerRef.current = null;
    }
    setShowTooltip(false);
    setCompareItem(null);
  }, [setCompareItem]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (showTooltip) {
        setTooltipPosition({
          x: e.clientX + 12,
          y: e.clientY + 12,
        });
      }
    },
    [showTooltip]
  );

  // Click to unequip
  const handleClick = useCallback(() => {
    if (item) {
      onUnequip?.(slot);
    }
  }, [item, slot, onUnequip]);

  // Context menu (right-click to unequip)
  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      if (item) {
        onUnequip?.(slot);
      }
    },
    [item, slot, onUnequip]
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

      // Valid drop targets: inventory slots
      const validTargets: (GearSlot | number)[] = [];
      for (let i = 0; i < 36; i++) {
        validTargets.push(i);
      }

      setDragState({
        isDragging: true,
        dragSource: "equipped",
        dragItem: item,
        dragSourceSlot: slot,
        validDropTargets: validTargets,
      });

      handleMouseLeave();
    },
    [item, slot, setDragState, handleMouseLeave]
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
        onEquip?.(slot, dragState.dragItem);
      }
    },
    [dragState.dragItem, isValidDropTarget, slot, onEquip]
  );

  // Styling
  const slotName = SLOT_DISPLAY_NAMES[slot];
  const slotDescription = SLOT_DESCRIPTIONS[slot];

  const borderColor = item
    ? RARITY_COLORS[item.rarity]
    : isValidDropTarget
    ? "#1eff00"
    : isHovering
    ? "#555"
    : "#333";

  const glowEffect = item ? RARITY_GLOW[item.rarity] : "none";

  const backgroundColor = isValidDropTarget
    ? "rgba(30, 255, 0, 0.15)"
    : item
    ? "rgba(0, 0, 0, 0.4)"
    : "rgba(0, 0, 0, 0.2)";

  return (
    <>
      <div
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
          width: LAYOUT.equipmentSlotSize,
          height: LAYOUT.equipmentSlotSize,
          backgroundColor,
          border: `2px solid ${borderColor}`,
          borderRadius: LAYOUT.borderRadius,
          boxShadow: glowEffect,
          cursor: item ? "pointer" : "default",
          opacity: isDragging ? ANIMATION_TIMINGS.dragOpacity : 1,
          transition: `
            border-color ${ANIMATION_TIMINGS.slotHighlight}ms ease,
            background-color ${ANIMATION_TIMINGS.slotHighlight}ms ease,
            box-shadow ${ANIMATION_TIMINGS.slotHighlight}ms ease,
            transform ${ANIMATION_TIMINGS.equipBounce}ms ease
          `,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          userSelect: "none",
        }}
        tabIndex={0}
        role="button"
        aria-label={item ? `${item.name} equipped in ${slotName}` : `Empty ${slotName} slot`}
        title={item ? undefined : slotDescription}
      >
        {item ? (
          <ItemIcon
            item={item}
            size={LAYOUT.equipmentSlotSize - 12}
            showRarityBorder={false}
            showRarityGlow={false}
          />
        ) : (
          <ItemIcon
            slot={slot}
            size={LAYOUT.equipmentSlotSize - 12}
            showRarityBorder={false}
            showRarityGlow={false}
          />
        )}

        {/* Drop target highlight */}
        {isValidDropTarget && (
          <div
            style={{
              position: "absolute",
              inset: -2,
              border: "2px dashed #1eff00",
              borderRadius: LAYOUT.borderRadius,
              pointerEvents: "none",
              animation: "pulse 1s infinite",
            }}
          />
        )}

        {/* Slot label (shown when empty) */}
        {!item && (
          <div
            style={{
              position: "absolute",
              bottom: -18,
              fontSize: "0.7em",
              color: "#666",
              whiteSpace: "nowrap",
            }}
          >
            {slotName}
          </div>
        )}
      </div>

      {/* Tooltip */}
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
          <ItemTooltip item={item} showEquipHint={false} />
        </div>
      )}

      {/* Empty slot tooltip */}
      {showTooltip && !item && (
        <div
          style={{
            position: "fixed",
            left: tooltipPosition.x,
            top: tooltipPosition.y,
            zIndex: 10000,
            pointerEvents: "none",
            backgroundColor: "#1a1a1a",
            border: "1px solid #444",
            borderRadius: LAYOUT.borderRadius,
            padding: 12,
            maxWidth: 200,
          }}
        >
          <div style={{ fontWeight: "bold", color: "#ccc", marginBottom: 4 }}>
            {slotName}
          </div>
          <div style={{ fontSize: "0.85em", color: "#888" }}>
            {slotDescription}
          </div>
          <div
            style={{
              fontSize: "0.75em",
              color: "#666",
              marginTop: 8,
              borderTop: "1px solid #333",
              paddingTop: 8,
            }}
          >
            Drag item here to equip
          </div>
        </div>
      )}
    </>
  );
}

export default EquipmentSlot;
