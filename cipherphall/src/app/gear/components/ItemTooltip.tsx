// src/app/gear/components/ItemTooltip.tsx
// Tooltip component for displaying gear item details

import React from "react";
import type { GearItem, GearStatModifiers } from "../types";
import { RARITY_COLORS, SLOT_DISPLAY_NAMES } from "../types";
import {
  RARITY_DISPLAY_NAMES,
  STAT_DISPLAY_NAMES,
  STAT_ICONS,
  PERCENTAGE_STATS,
  MULTIPLIER_STATS,
  LAYOUT,
} from "../constants";

type ItemTooltipProps = {
  item: GearItem;
  comparison?: GearStatModifiers | null;
  showEquipHint?: boolean;
  style?: React.CSSProperties;
};

/** Format stat value based on type */
function formatStatValue(stat: string, value: number): string {
  if (PERCENTAGE_STATS.includes(stat as (typeof PERCENTAGE_STATS)[number])) {
    return `${value}%`;
  }
  if (MULTIPLIER_STATS.includes(stat as (typeof MULTIPLIER_STATS)[number])) {
    return `${value.toFixed(1)}x`;
  }
  return value.toString();
}

/** Render a stat row with optional comparison */
function StatRow({
  stat,
  value,
  diff,
}: {
  stat: string;
  value: number;
  diff?: number;
}) {
  const icon = STAT_ICONS[stat] ?? "";
  const name = STAT_DISPLAY_NAMES[stat] ?? stat;
  const formattedValue = formatStatValue(stat, value);

  let diffDisplay = null;
  if (diff !== undefined && diff !== 0) {
    const color = diff > 0 ? "#1eff00" : "#ff4040";
    const sign = diff > 0 ? "+" : "";
    diffDisplay = (
      <span style={{ color, marginLeft: 8, fontSize: "0.85em" }}>
        ({sign}{formatStatValue(stat, diff)})
      </span>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "2px 0",
        fontSize: "0.9em",
      }}
    >
      <span style={{ color: "#aaa" }}>
        {icon} {name}
      </span>
      <span style={{ color: "#fff" }}>
        +{formattedValue}
        {diffDisplay}
      </span>
    </div>
  );
}

export function ItemTooltip({
  item,
  comparison,
  showEquipHint = true,
  style,
}: ItemTooltipProps) {
  const rarityColor = RARITY_COLORS[item.rarity];
  const rarityName = RARITY_DISPLAY_NAMES[item.rarity];
  const slotName = SLOT_DISPLAY_NAMES[item.slot];

  // Get stats as entries
  const statEntries = Object.entries(item.stats ?? {}).filter(
    ([, value]) => typeof value === "number" && value !== 0
  ) as [string, number][];

  return (
    <div
      style={{
        backgroundColor: "#1a1a1a",
        border: `1px solid ${rarityColor}`,
        borderRadius: LAYOUT.borderRadius,
        padding: 12,
        minWidth: LAYOUT.tooltipWidth,
        maxWidth: LAYOUT.tooltipWidth,
        boxShadow: `0 4px 20px rgba(0,0,0,0.8), 0 0 10px ${rarityColor}40`,
        fontFamily: "monospace",
        ...style,
      }}
    >
      {/* Header: Name + Rarity */}
      <div style={{ marginBottom: 8 }}>
        <div
          style={{
            color: rarityColor,
            fontWeight: "bold",
            fontSize: "1.1em",
            marginBottom: 2,
          }}
        >
          {item.name}
        </div>
        <div
          style={{
            color: "#888",
            fontSize: "0.85em",
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <span>{slotName}</span>
          <span style={{ color: rarityColor }}>{rarityName}</span>
        </div>
      </div>

      {/* Divider */}
      <div
        style={{
          borderTop: "1px solid #333",
          margin: "8px 0",
        }}
      />

      {/* Stats */}
      {statEntries.length > 0 && (
        <div style={{ marginBottom: 8 }}>
          {statEntries.map(([stat, value]) => (
            <StatRow
              key={stat}
              stat={stat}
              value={value}
              diff={comparison?.[stat as keyof GearStatModifiers]}
            />
          ))}
        </div>
      )}

      {/* Level requirement */}
      {item.requiredLevel > 1 && (
        <div
          style={{
            fontSize: "0.85em",
            color: "#888",
            marginBottom: 4,
          }}
        >
          Requires Level {item.requiredLevel}
        </div>
      )}

      {/* Description */}
      {item.description && (
        <div
          style={{
            fontSize: "0.85em",
            color: "#aaa",
            marginTop: 8,
            lineHeight: 1.4,
          }}
        >
          {item.description}
        </div>
      )}

      {/* Flavor text */}
      {item.flavorText && (
        <div
          style={{
            fontSize: "0.85em",
            color: "#ffcc00",
            fontStyle: "italic",
            marginTop: 8,
            lineHeight: 1.4,
          }}
        >
          "{item.flavorText}"
        </div>
      )}

      {/* Equip hint */}
      {showEquipHint && (
        <div
          style={{
            fontSize: "0.75em",
            color: "#666",
            marginTop: 12,
            textAlign: "center",
            borderTop: "1px solid #333",
            paddingTop: 8,
          }}
        >
          Right-click to equip | Drag to equipment slot
        </div>
      )}
    </div>
  );
}

export default ItemTooltip;
