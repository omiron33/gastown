// src/app/gear/components/ItemIcon.tsx
// Renders a gear item icon with rarity effects

import React from "react";
import type { GearItem, GearSlot, GearRarity } from "../types";
import { RARITY_COLORS } from "../types";
import {
  RARITY_GLOW,
  SLOT_PLACEHOLDER_ICONS,
  LAYOUT,
} from "../constants";

type ItemIconProps = {
  item?: GearItem | null;
  slot?: GearSlot;
  size?: number;
  showRarityBorder?: boolean;
  showRarityGlow?: boolean;
  className?: string;
};

/** Fallback colored rectangle when no icon is available */
function FallbackIcon({
  rarity,
  slot,
  size,
}: {
  rarity?: GearRarity;
  slot?: GearSlot;
  size: number;
}) {
  const bgColor = rarity ? RARITY_COLORS[rarity] + "40" : "#333";
  const borderColor = rarity ? RARITY_COLORS[rarity] : "#555";

  // Simple slot letter as placeholder
  const slotLetter = slot ? slot.charAt(0).toUpperCase() : "?";

  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: bgColor,
        border: `2px solid ${borderColor}`,
        borderRadius: LAYOUT.borderRadius,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: size * 0.4,
        fontWeight: "bold",
        color: borderColor,
        textShadow: "0 1px 2px rgba(0,0,0,0.5)",
      }}
    >
      {slotLetter}
    </div>
  );
}

export function ItemIcon({
  item,
  slot,
  size = LAYOUT.slotSize,
  showRarityBorder = true,
  showRarityGlow = true,
  className,
}: ItemIconProps) {
  const rarity = item?.rarity;
  const iconPath = item?.iconPath;
  const itemSlot = item?.slot ?? slot;

  const borderColor = rarity && showRarityBorder ? RARITY_COLORS[rarity] : "transparent";
  const glowEffect = rarity && showRarityGlow ? RARITY_GLOW[rarity] : "none";

  // If we have an icon path, try to render it
  if (iconPath) {
    return (
      <div
        className={className}
        style={{
          width: size,
          height: size,
          borderRadius: LAYOUT.borderRadius,
          border: `2px solid ${borderColor}`,
          boxShadow: glowEffect,
          overflow: "hidden",
          backgroundColor: "#1a1a1a",
        }}
      >
        <img
          src={iconPath}
          alt={item?.name ?? "Item"}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
          }}
          onError={(e) => {
            // Hide broken images
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
      </div>
    );
  }

  // Use placeholder icon if available
  if (itemSlot && SLOT_PLACEHOLDER_ICONS[itemSlot]) {
    return (
      <div
        className={className}
        style={{
          width: size,
          height: size,
          borderRadius: LAYOUT.borderRadius,
          border: `2px solid ${borderColor}`,
          boxShadow: glowEffect,
          overflow: "hidden",
          backgroundColor: "#1a1a1a",
          padding: size * 0.15,
        }}
      >
        <img
          src={SLOT_PLACEHOLDER_ICONS[itemSlot]}
          alt={itemSlot}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            opacity: item ? 1 : 0.3,
          }}
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
      </div>
    );
  }

  // Fallback to colored rectangle
  return (
    <div
      className={className}
      style={{
        borderRadius: LAYOUT.borderRadius,
        boxShadow: glowEffect,
        overflow: "hidden",
      }}
    >
      <FallbackIcon rarity={rarity} slot={itemSlot} size={size} />
    </div>
  );
}

export default ItemIcon;
