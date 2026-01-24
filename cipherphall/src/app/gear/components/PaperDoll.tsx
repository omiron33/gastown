// src/app/gear/components/PaperDoll.tsx
// 2D character silhouette with equipped gear overlays

import React, { useMemo } from "react";
import type { GearItem, GearSlot } from "../types";
import { GEAR_SLOTS, RARITY_COLORS } from "../types";
import { RARITY_GLOW, LAYOUT } from "../constants";
import { useGear } from "../GearContext";

type PaperDollProps = {
  className?: string;
  width?: number;
  height?: number;
  onSlotClick?: (slot: GearSlot) => void;
  onSlotHover?: (slot: GearSlot | null) => void;
  showEffects?: boolean;
};

// Gear layer positions relative to paper doll (percentage based)
const GEAR_LAYER_POSITIONS: Record<
  GearSlot,
  { x: number; y: number; width: number; height: number; zIndex: number }
> = {
  head: { x: 35, y: 0, width: 30, height: 20, zIndex: 10 },
  shoulders: { x: 15, y: 18, width: 70, height: 15, zIndex: 8 },
  chest: { x: 25, y: 25, width: 50, height: 25, zIndex: 5 },
  hands: { x: 0, y: 40, width: 20, height: 15, zIndex: 7 },
  waist: { x: 30, y: 48, width: 40, height: 8, zIndex: 6 },
  legs: { x: 28, y: 55, width: 44, height: 30, zIndex: 4 },
  feet: { x: 25, y: 85, width: 50, height: 15, zIndex: 3 },
  back: { x: 70, y: 15, width: 25, height: 35, zIndex: 2 },
  mainHand: { x: 75, y: 35, width: 25, height: 40, zIndex: 9 },
  offHand: { x: 0, y: 35, width: 20, height: 35, zIndex: 9 },
};

type GearLayerProps = {
  slot: GearSlot;
  item: GearItem | null;
  containerWidth: number;
  containerHeight: number;
  onClick?: () => void;
  onHover?: (hovering: boolean) => void;
  showEffects?: boolean;
};

function GearLayer({
  slot,
  item,
  containerWidth,
  containerHeight,
  onClick,
  onHover,
  showEffects = true,
}: GearLayerProps) {
  const pos = GEAR_LAYER_POSITIONS[slot];

  const style: React.CSSProperties = {
    position: "absolute",
    left: `${pos.x}%`,
    top: `${pos.y}%`,
    width: `${pos.width}%`,
    height: `${pos.height}%`,
    zIndex: pos.zIndex,
    cursor: item ? "pointer" : "default",
    transition: "transform 0.2s ease, box-shadow 0.2s ease",
  };

  if (!item) {
    // Empty slot indicator
    return (
      <div
        style={{
          ...style,
          backgroundColor: "rgba(50, 50, 50, 0.3)",
          border: "1px dashed #333",
          borderRadius: LAYOUT.borderRadius,
          opacity: 0.5,
        }}
        onClick={onClick}
        onMouseEnter={() => onHover?.(true)}
        onMouseLeave={() => onHover?.(false)}
      />
    );
  }

  const rarityColor = RARITY_COLORS[item.rarity];
  const glowEffect = showEffects ? RARITY_GLOW[item.rarity] : "none";

  return (
    <div
      style={{
        ...style,
        backgroundColor: rarityColor + "40",
        border: `2px solid ${rarityColor}`,
        borderRadius: LAYOUT.borderRadius,
        boxShadow: glowEffect,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
      onClick={onClick}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      title={item.name}
    >
      {item.iconPath ? (
        <img
          src={item.iconPath}
          alt={item.name}
          style={{
            maxWidth: "90%",
            maxHeight: "90%",
            objectFit: "contain",
          }}
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
      ) : (
        <div
          style={{
            fontSize: "0.6em",
            color: rarityColor,
            textAlign: "center",
            fontWeight: "bold",
          }}
        >
          {slot.charAt(0).toUpperCase()}
        </div>
      )}
    </div>
  );
}

export function PaperDoll({
  className,
  width = 200,
  height = 350,
  onSlotClick,
  onSlotHover,
  showEffects = true,
}: PaperDollProps) {
  const { state } = useGear();
  const { equipped } = state;

  // Count equipped items for visual feedback
  const equippedCount = useMemo(() => {
    let count = 0;
    for (const item of equipped.values()) {
      if (item) count++;
    }
    return count;
  }, [equipped]);

  return (
    <div
      className={className}
      style={{
        width,
        height,
        position: "relative",
        backgroundColor: "rgba(0, 0, 0, 0.3)",
        borderRadius: LAYOUT.borderRadius,
        border: "1px solid #333",
        overflow: "hidden",
      }}
    >
      {/* Background silhouette */}
      <svg
        viewBox="0 0 100 175"
        style={{
          position: "absolute",
          width: "100%",
          height: "100%",
          opacity: 0.2,
        }}
      >
        {/* Simple humanoid silhouette */}
        <ellipse cx="50" cy="18" rx="12" ry="15" fill="#555" /> {/* Head */}
        <rect x="30" y="33" width="40" height="45" rx="5" fill="#555" />{" "}
        {/* Torso */}
        <rect x="22" y="35" width="12" height="40" rx="4" fill="#555" />{" "}
        {/* Left arm */}
        <rect x="66" y="35" width="12" height="40" rx="4" fill="#555" />{" "}
        {/* Right arm */}
        <rect x="32" y="78" width="16" height="50" rx="5" fill="#555" />{" "}
        {/* Left leg */}
        <rect x="52" y="78" width="16" height="50" rx="5" fill="#555" />{" "}
        {/* Right leg */}
        <rect x="30" y="128" width="18" height="12" rx="3" fill="#555" />{" "}
        {/* Left foot */}
        <rect x="52" y="128" width="18" height="12" rx="3" fill="#555" />{" "}
        {/* Right foot */}
      </svg>

      {/* Gear layers */}
      {GEAR_SLOTS.map((slot) => (
        <GearLayer
          key={slot}
          slot={slot}
          item={equipped.get(slot) ?? null}
          containerWidth={width}
          containerHeight={height}
          onClick={() => onSlotClick?.(slot)}
          onHover={(hovering) => onSlotHover?.(hovering ? slot : null)}
          showEffects={showEffects}
        />
      ))}

      {/* Equipped count badge */}
      <div
        style={{
          position: "absolute",
          bottom: 8,
          right: 8,
          backgroundColor: "rgba(0, 0, 0, 0.7)",
          borderRadius: 10,
          padding: "2px 8px",
          fontSize: "0.75em",
          color: equippedCount === 10 ? "#1eff00" : "#888",
        }}
      >
        {equippedCount}/10
      </div>

      {/* Legendary effect particles */}
      {showEffects && (
        <LegendaryParticles equipped={equipped} width={width} height={height} />
      )}
    </div>
  );
}

// Particle effect for legendary items
function LegendaryParticles({
  equipped,
  width,
  height,
}: {
  equipped: Map<GearSlot, GearItem | null>;
  width: number;
  height: number;
}) {
  const hasLegendary = useMemo(() => {
    for (const item of equipped.values()) {
      if (item?.rarity === "legendary") return true;
    }
    return false;
  }, [equipped]);

  if (!hasLegendary) return null;

  // Simple CSS particle animation
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {Array.from({ length: 5 }, (_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: 4,
            height: 4,
            backgroundColor: "#ff8000",
            borderRadius: "50%",
            left: `${20 + Math.random() * 60}%`,
            top: `${100 + i * 10}%`,
            animation: `float-up ${2 + Math.random()}s ease-out infinite`,
            animationDelay: `${i * 0.3}s`,
            opacity: 0.6,
            boxShadow: "0 0 6px #ff8000",
          }}
        />
      ))}
      <style>{`
        @keyframes float-up {
          0% {
            transform: translateY(0) scale(1);
            opacity: 0.6;
          }
          100% {
            transform: translateY(-${height}px) scale(0);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}

export default PaperDoll;
