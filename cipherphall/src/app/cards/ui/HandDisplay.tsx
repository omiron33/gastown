// src/app/cards/ui/HandDisplay.tsx
// Hand display component - shows cards in a fan layout at bottom of screen

import { useCallback, useMemo } from "react";
import type { Card, CardInstance } from "../types";
import { CardComponent } from "./CardComponent";

// ============================================================================
// Types
// ============================================================================

export type HandDisplayProps = {
  /** Cards in hand with their definitions */
  hand: Array<{ instance: CardInstance; card: Card }>;

  /** Currently selected card instance ID */
  selectedCardId?: string | null;

  /** Currently previewed card instance ID */
  previewedCardId?: string | null;

  /** Whether cards can be played */
  canPlay?: boolean;

  /** Card click handler */
  onCardClick?: (instanceId: string) => void;

  /** Card hover start handler */
  onCardHover?: (instanceId: string) => void;

  /** Card hover end handler */
  onCardHoverEnd?: () => void;

  /** Maximum cards to show before stacking */
  maxVisible?: number;

  /** Position on screen */
  position?: "bottom" | "left" | "right";
};

// ============================================================================
// Configuration
// ============================================================================

const HAND_CONFIG = {
  // Card sizing
  cardWidth: 100,
  cardHeight: 150,

  // Fan layout
  maxFanAngle: 20, // Max rotation in degrees
  cardSpacing: 80, // Base horizontal spacing
  hoverLift: 30, // Pixels to lift on hover
  selectLift: 50, // Pixels to lift when selected

  // Container
  containerPadding: 20,
  bottomOffset: 20,
};

// ============================================================================
// Component
// ============================================================================

export function HandDisplay({
  hand,
  selectedCardId,
  previewedCardId,
  canPlay = true,
  onCardClick,
  onCardHover,
  onCardHoverEnd,
  maxVisible = 10,
  position = "bottom",
}: HandDisplayProps) {
  // Calculate card positions
  const cardPositions = useMemo(() => {
    const count = Math.min(hand.length, maxVisible);
    if (count === 0) return [];

    const positions: Array<{
      x: number;
      rotation: number;
      zIndex: number;
    }> = [];

    // Calculate total width
    const totalWidth = (count - 1) * HAND_CONFIG.cardSpacing;
    const startX = -totalWidth / 2;

    // Calculate rotation spread
    const rotationStep = count > 1
      ? (HAND_CONFIG.maxFanAngle * 2) / (count - 1)
      : 0;

    for (let i = 0; i < count; i++) {
      const x = startX + i * HAND_CONFIG.cardSpacing;
      const rotation = -HAND_CONFIG.maxFanAngle + i * rotationStep;
      const zIndex = i + 1;

      positions.push({ x, rotation, zIndex });
    }

    return positions;
  }, [hand.length, maxVisible]);

  // Handlers
  const handleCardClick = useCallback(
    (instanceId: string) => {
      if (canPlay && onCardClick) {
        onCardClick(instanceId);
      }
    },
    [canPlay, onCardClick]
  );

  const handleCardHover = useCallback(
    (instanceId: string) => {
      if (onCardHover) {
        onCardHover(instanceId);
      }
    },
    [onCardHover]
  );

  if (hand.length === 0) {
    return (
      <div
        style={{
          position: "fixed",
          bottom: HAND_CONFIG.bottomOffset,
          left: "50%",
          transform: "translateX(-50%)",
          color: "#666",
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 14,
          padding: "12px 24px",
          backgroundColor: "rgba(0,0,0,0.6)",
          borderRadius: 8,
          border: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        No cards in hand
      </div>
    );
  }

  return (
    <div
      className="hand-display"
      style={{
        position: "fixed",
        bottom: HAND_CONFIG.bottomOffset,
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        padding: HAND_CONFIG.containerPadding,
        pointerEvents: "none", // Allow click-through except on cards
        zIndex: 1000,
      }}
    >
      {/* Hand counter */}
      <div
        style={{
          position: "absolute",
          top: -30,
          left: "50%",
          transform: "translateX(-50%)",
          backgroundColor: "rgba(0,0,0,0.7)",
          color: "#888",
          padding: "4px 12px",
          borderRadius: 4,
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 11,
          border: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        Hand: {hand.length}
      </div>

      {/* Cards */}
      <div
        style={{
          position: "relative",
          width: Math.max(300, cardPositions.length * HAND_CONFIG.cardSpacing + HAND_CONFIG.cardWidth),
          height: HAND_CONFIG.cardHeight + HAND_CONFIG.selectLift + 20,
        }}
      >
        {hand.slice(0, maxVisible).map((entry, index) => {
          const pos = cardPositions[index];
          if (!pos) return null;

          const isSelected = entry.instance.instanceId === selectedCardId;
          const isPreviewed = entry.instance.instanceId === previewedCardId;
          const isPlayable = canPlay && !entry.instance.exhausted;

          // Calculate vertical offset
          let yOffset = 0;
          if (isSelected) {
            yOffset = -HAND_CONFIG.selectLift;
          } else if (isPreviewed) {
            yOffset = -HAND_CONFIG.hoverLift;
          }

          return (
            <div
              key={entry.instance.instanceId}
              style={{
                position: "absolute",
                left: "50%",
                bottom: 0,
                transform: `
                  translateX(calc(-50% + ${pos.x}px))
                  translateY(${yOffset}px)
                  rotate(${isSelected || isPreviewed ? 0 : pos.rotation}deg)
                `,
                transformOrigin: "bottom center",
                zIndex: isSelected ? 100 : isPreviewed ? 50 : pos.zIndex,
                transition: "transform 0.15s ease, z-index 0s",
                pointerEvents: "auto", // Enable clicks on cards
              }}
            >
              <CardComponent
                card={entry.card}
                instanceId={entry.instance.instanceId}
                isSelected={isSelected}
                isPreviewed={isPreviewed}
                isPlayable={isPlayable}
                isExhausted={entry.instance.exhausted}
                size="small"
                onClick={handleCardClick}
                onMouseEnter={handleCardHover}
                onMouseLeave={onCardHoverEnd}
              />
            </div>
          );
        })}
      </div>

      {/* Overflow indicator */}
      {hand.length > maxVisible && (
        <div
          style={{
            position: "absolute",
            right: -40,
            bottom: HAND_CONFIG.cardHeight / 2,
            backgroundColor: "rgba(0,0,0,0.8)",
            color: "#888",
            padding: "4px 8px",
            borderRadius: 4,
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 10,
          }}
        >
          +{hand.length - maxVisible}
        </div>
      )}
    </div>
  );
}

export default HandDisplay;
