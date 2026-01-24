// src/app/cards/ui/CardComponent.tsx
// Single card display component

import { useCallback, useState } from "react";
import type { Card, CardRarity } from "../types";
import {
  CARD_TYPE_INFO,
  CARD_RARITY_INFO,
  getCardTypeColor,
  getCardRarityColor,
} from "../types";
import { getEffectDescription } from "../effects";

// ============================================================================
// Types
// ============================================================================

export type CardComponentProps = {
  /** Card definition */
  card: Card;

  /** Card instance ID (for selection tracking) */
  instanceId?: string;

  /** Whether card is selected */
  isSelected?: boolean;

  /** Whether card is being previewed (hovered) */
  isPreviewed?: boolean;

  /** Whether card can be played */
  isPlayable?: boolean;

  /** Whether card is exhausted */
  isExhausted?: boolean;

  /** Size variant */
  size?: "small" | "medium" | "large";

  /** Click handler */
  onClick?: (instanceId: string) => void;

  /** Hover handlers */
  onMouseEnter?: (instanceId: string) => void;
  onMouseLeave?: () => void;

  /** Additional CSS class */
  className?: string;
};

// ============================================================================
// Size Configuration
// ============================================================================

const SIZE_CONFIG = {
  small: {
    width: 80,
    height: 120,
    fontSize: 8,
    padding: 4,
    iconSize: 12,
  },
  medium: {
    width: 140,
    height: 200,
    fontSize: 11,
    padding: 8,
    iconSize: 18,
  },
  large: {
    width: 220,
    height: 320,
    fontSize: 14,
    padding: 12,
    iconSize: 24,
  },
};

// ============================================================================
// Component
// ============================================================================

export function CardComponent({
  card,
  instanceId = "",
  isSelected = false,
  isPreviewed = false,
  isPlayable = true,
  isExhausted = false,
  size = "medium",
  onClick,
  onMouseEnter,
  onMouseLeave,
  className = "",
}: CardComponentProps) {
  const config = SIZE_CONFIG[size];
  const typeInfo = CARD_TYPE_INFO[card.type];
  const rarityInfo = CARD_RARITY_INFO[card.rarity];

  const handleClick = useCallback(() => {
    if (onClick && !isExhausted) {
      onClick(instanceId);
    }
  }, [onClick, instanceId, isExhausted]);

  const handleMouseEnter = useCallback(() => {
    if (onMouseEnter) {
      onMouseEnter(instanceId);
    }
  }, [onMouseEnter, instanceId]);

  // Get primary effect description
  const primaryEffect = card.effects[0];
  const effectText = primaryEffect
    ? getEffectDescription(primaryEffect)
    : "";

  return (
    <div
      className={`card-component card-component--${size} ${className}`}
      style={{
        width: config.width,
        height: config.height,
        padding: config.padding,
        fontSize: config.fontSize,
        backgroundColor: "#1a1a2e",
        border: `2px solid ${isSelected ? "#00ffff" : typeInfo.color}`,
        borderRadius: 8,
        display: "flex",
        flexDirection: "column",
        cursor: isPlayable && !isExhausted ? "pointer" : "not-allowed",
        opacity: isExhausted ? 0.5 : 1,
        transform: isSelected
          ? "translateY(-8px) scale(1.05)"
          : isPreviewed
          ? "translateY(-4px)"
          : "none",
        transition: "transform 0.15s ease, box-shadow 0.15s ease",
        boxShadow: isSelected
          ? `0 0 20px ${typeInfo.color}80`
          : isPreviewed
          ? `0 0 12px ${typeInfo.color}40`
          : "0 2px 8px rgba(0,0,0,0.5)",
        position: "relative",
        overflow: "hidden",
        fontFamily: "'JetBrains Mono', monospace",
      }}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {/* Rarity glow effect */}
      {rarityInfo.glowIntensity > 0 && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: `radial-gradient(ellipse at center, ${rarityInfo.color}${Math.round(
              rarityInfo.glowIntensity * 30
            ).toString(16)} 0%, transparent 70%)`,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Header: Type badge + Value */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: config.padding / 2,
        }}
      >
        <span
          style={{
            backgroundColor: typeInfo.color,
            color: "#000",
            padding: "2px 6px",
            borderRadius: 4,
            fontSize: config.fontSize * 0.85,
            fontWeight: 600,
            textTransform: "uppercase",
          }}
        >
          {typeInfo.displayName}
        </span>
        <span
          style={{
            backgroundColor: "rgba(255,255,255,0.1)",
            color: typeInfo.color,
            padding: "2px 8px",
            borderRadius: 4,
            fontWeight: 700,
            fontSize: config.fontSize * 1.2,
          }}
        >
          {card.value}
        </span>
      </div>

      {/* Card name */}
      <div
        style={{
          fontWeight: 600,
          color: "#fff",
          marginBottom: config.padding / 2,
          fontSize: config.fontSize * 1.1,
          textShadow: `0 0 8px ${typeInfo.color}80`,
        }}
      >
        {card.name}
      </div>

      {/* Effect text */}
      <div
        style={{
          flex: 1,
          color: "#ccc",
          fontSize: config.fontSize * 0.9,
          lineHeight: 1.4,
        }}
      >
        {effectText}
      </div>

      {/* Keywords */}
      {size !== "small" && card.keywords.length > 0 && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 4,
            marginTop: config.padding / 2,
          }}
        >
          {card.keywords.slice(0, 3).map((keyword) => (
            <span
              key={keyword}
              style={{
                backgroundColor: "rgba(255,255,255,0.05)",
                color: "#888",
                padding: "1px 4px",
                borderRadius: 2,
                fontSize: config.fontSize * 0.75,
                textTransform: "uppercase",
              }}
            >
              {keyword}
            </span>
          ))}
        </div>
      )}

      {/* Rarity indicator */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          marginTop: config.padding / 2,
        }}
      >
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            backgroundColor: rarityInfo.color,
            boxShadow:
              rarityInfo.glowIntensity > 0
                ? `0 0 6px ${rarityInfo.color}`
                : "none",
          }}
        />
      </div>

      {/* Flavor text (large only) */}
      {size === "large" && card.flavorText && (
        <div
          style={{
            marginTop: config.padding,
            paddingTop: config.padding / 2,
            borderTop: "1px solid rgba(255,255,255,0.1)",
            color: "#666",
            fontSize: config.fontSize * 0.8,
            fontStyle: "italic",
          }}
        >
          "{card.flavorText}"
        </div>
      )}

      {/* Reactive indicator */}
      {card.isReactive && (
        <div
          style={{
            position: "absolute",
            top: config.padding,
            right: config.padding,
            width: config.iconSize,
            height: config.iconSize,
            borderRadius: "50%",
            backgroundColor: "#ff6b35",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: config.iconSize * 0.6,
            color: "#fff",
            fontWeight: 700,
          }}
          title="Reactive - Can be played on enemy turn"
        >
          R
        </div>
      )}

      {/* Exhausted overlay */}
      {isExhausted && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#ff4444",
            fontWeight: 700,
            fontSize: config.fontSize * 1.2,
            textTransform: "uppercase",
          }}
        >
          Exhausted
        </div>
      )}
    </div>
  );
}

export default CardComponent;
