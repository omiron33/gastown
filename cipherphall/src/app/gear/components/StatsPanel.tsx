// src/app/gear/components/StatsPanel.tsx
// Display character statistics with gear bonuses

import React, { useMemo } from "react";
import type { GearStatModifiers } from "../types";
import {
  STAT_DISPLAY_NAMES,
  STAT_ICONS,
  PERCENTAGE_STATS,
  MULTIPLIER_STATS,
  LAYOUT,
  ANIMATION_TIMINGS,
} from "../constants";
import { useGear } from "../GearContext";

type StatsPanelProps = {
  className?: string;
  showHeader?: boolean;
  showDerivedStats?: boolean;
  compactMode?: boolean;
};

/** Format stat value based on type */
function formatStatValue(stat: string, value: number): string {
  if (PERCENTAGE_STATS.includes(stat as (typeof PERCENTAGE_STATS)[number])) {
    return `${value.toFixed(0)}%`;
  }
  if (MULTIPLIER_STATS.includes(stat as (typeof MULTIPLIER_STATS)[number])) {
    return `${value.toFixed(2)}x`;
  }
  return value.toFixed(0);
}

type StatRowProps = {
  stat: string;
  baseValue: number;
  gearBonus: number;
  totalValue: number;
  comparisonDiff?: number;
  maxValue?: number;
  compact?: boolean;
};

function StatRow({
  stat,
  baseValue,
  gearBonus,
  totalValue,
  comparisonDiff,
  maxValue = 100,
  compact,
}: StatRowProps) {
  const icon = STAT_ICONS[stat] ?? "";
  const name = STAT_DISPLAY_NAMES[stat] ?? stat;

  // Calculate bar width (cap at 100%)
  const barWidth = Math.min((totalValue / maxValue) * 100, 100);

  // Determine bar color based on stat type
  const getBarColor = (statName: string): string => {
    switch (statName) {
      case "perception":
        return "#00bfff";
      case "control":
        return "#ff6b00";
      case "flow":
        return "#00ff88";
      case "nerve":
        return "#ff4444";
      case "reputation":
        return "#ffcc00";
      case "armor":
        return "#888";
      case "energy":
        return "#4488ff";
      case "hackPower":
        return "#ff00ff";
      case "cooldownReduction":
        return "#88ff00";
      case "critChance":
        return "#ff8800";
      case "critDamage":
        return "#ff0088";
      default:
        return "#666";
    }
  };

  const barColor = getBarColor(stat);

  return (
    <div
      style={{
        marginBottom: compact ? 6 : 10,
      }}
    >
      {/* Stat name and values */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 2,
        }}
      >
        <span style={{ color: "#aaa", fontSize: compact ? "0.8em" : "0.9em" }}>
          {icon} {name}
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Total value */}
          <span
            style={{
              color: "#fff",
              fontWeight: "bold",
              fontFamily: "monospace",
              fontSize: compact ? "0.85em" : "0.95em",
            }}
          >
            {formatStatValue(stat, totalValue)}
          </span>

          {/* Gear bonus */}
          {gearBonus !== 0 && (
            <span
              style={{
                color: gearBonus > 0 ? "#1eff00" : "#ff4040",
                fontSize: compact ? "0.75em" : "0.8em",
                fontFamily: "monospace",
              }}
            >
              ({gearBonus > 0 ? "+" : ""}
              {formatStatValue(stat, gearBonus)})
            </span>
          )}

          {/* Comparison diff */}
          {comparisonDiff !== undefined && comparisonDiff !== 0 && (
            <span
              style={{
                color: comparisonDiff > 0 ? "#1eff00" : "#ff4040",
                fontSize: compact ? "0.7em" : "0.75em",
                fontFamily: "monospace",
                backgroundColor:
                  comparisonDiff > 0
                    ? "rgba(30, 255, 0, 0.1)"
                    : "rgba(255, 64, 64, 0.1)",
                padding: "1px 4px",
                borderRadius: 2,
              }}
            >
              {comparisonDiff > 0 ? "+" : ""}
              {formatStatValue(stat, comparisonDiff)}
            </span>
          )}
        </span>
      </div>

      {/* Progress bar */}
      {!compact && (
        <div
          style={{
            height: 4,
            backgroundColor: "#222",
            borderRadius: 2,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${barWidth}%`,
              backgroundColor: barColor,
              transition: `width ${ANIMATION_TIMINGS.statUpdate}ms ease`,
            }}
          />
        </div>
      )}
    </div>
  );
}

export function StatsPanel({
  className,
  showHeader = true,
  showDerivedStats = true,
  compactMode = false,
}: StatsPanelProps) {
  const { state } = useGear();
  const { baseStats, gearBonuses, calculatedStats, compareState } = state;

  // Get comparison diffs if hovering an item
  const comparisonDiffs = compareState?.statDiffs ?? {};

  // Base stats section
  const baseStatEntries: [string, number, number, number][] = [
    [
      "perception",
      baseStats.perception,
      gearBonuses.perception ?? 0,
      calculatedStats.perception,
    ],
    [
      "control",
      baseStats.control,
      gearBonuses.control ?? 0,
      calculatedStats.control,
    ],
    ["flow", baseStats.flow, gearBonuses.flow ?? 0, calculatedStats.flow],
    ["nerve", baseStats.nerve, gearBonuses.nerve ?? 0, calculatedStats.nerve],
    [
      "reputation",
      baseStats.reputation,
      gearBonuses.reputation ?? 0,
      calculatedStats.reputation,
    ],
  ];

  // Combat stats section
  const combatStatEntries: [string, number, number][] = [
    ["armor", calculatedStats.armor, gearBonuses.armor ?? 0],
    ["hackPower", calculatedStats.hackPower, gearBonuses.hackPower ?? 0],
    [
      "cooldownReduction",
      calculatedStats.cooldownReduction,
      gearBonuses.cooldownReduction ?? 0,
    ],
    ["critChance", calculatedStats.critChance, gearBonuses.critChance ?? 0],
    ["critDamage", calculatedStats.critDamage, gearBonuses.critDamage ?? 0],
    ["energy", calculatedStats.energy, gearBonuses.energy ?? 0],
  ];

  // Derived stats section
  const derivedStatEntries: [string, number][] = [
    ["effectiveHealth", calculatedStats.effectiveHealth],
    ["effectiveDamage", calculatedStats.effectiveDamage],
    ["effectiveSpeed", calculatedStats.effectiveSpeed],
  ];

  return (
    <div className={className}>
      {/* Header */}
      {showHeader && (
        <div
          style={{
            fontWeight: "bold",
            fontSize: "1em",
            color: "#ccc",
            marginBottom: LAYOUT.panelGap,
            padding: "0 4px",
          }}
        >
          Statistics
        </div>
      )}

      <div
        style={{
          backgroundColor: "rgba(0, 0, 0, 0.2)",
          borderRadius: LAYOUT.borderRadius,
          border: "1px solid #333",
          padding: LAYOUT.panelGap,
        }}
      >
        {/* Base Stats */}
        <div style={{ marginBottom: compactMode ? 12 : 16 }}>
          <div
            style={{
              fontSize: "0.8em",
              color: "#666",
              marginBottom: 8,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            Base Stats
          </div>
          {baseStatEntries.map(([stat, base, gear, total]) => (
            <StatRow
              key={stat}
              stat={stat}
              baseValue={base}
              gearBonus={gear}
              totalValue={total}
              comparisonDiff={
                comparisonDiffs[stat as keyof GearStatModifiers] as
                  | number
                  | undefined
              }
              maxValue={20}
              compact={compactMode}
            />
          ))}
        </div>

        {/* Combat Stats */}
        <div style={{ marginBottom: compactMode ? 12 : 16 }}>
          <div
            style={{
              fontSize: "0.8em",
              color: "#666",
              marginBottom: 8,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              borderTop: "1px solid #333",
              paddingTop: 8,
            }}
          >
            Combat Stats
          </div>
          {combatStatEntries.map(([stat, total, gear]) => (
            <StatRow
              key={stat}
              stat={stat}
              baseValue={0}
              gearBonus={gear}
              totalValue={total}
              comparisonDiff={
                comparisonDiffs[stat as keyof GearStatModifiers] as
                  | number
                  | undefined
              }
              maxValue={stat === "critDamage" ? 3 : 100}
              compact={compactMode}
            />
          ))}
        </div>

        {/* Derived Stats */}
        {showDerivedStats && (
          <div>
            <div
              style={{
                fontSize: "0.8em",
                color: "#666",
                marginBottom: 8,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                borderTop: "1px solid #333",
                paddingTop: 8,
              }}
            >
              Derived Stats
            </div>
            {derivedStatEntries.map(([stat, value]) => (
              <div
                key={stat}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: compactMode ? 4 : 6,
                  fontSize: compactMode ? "0.8em" : "0.85em",
                }}
              >
                <span style={{ color: "#888" }}>
                  {STAT_DISPLAY_NAMES[stat] ?? stat}
                </span>
                <span
                  style={{
                    color: "#ffcc00",
                    fontWeight: "bold",
                    fontFamily: "monospace",
                  }}
                >
                  {value.toFixed(1)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default StatsPanel;
