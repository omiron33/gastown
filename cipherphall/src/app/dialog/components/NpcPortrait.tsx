// src/app/dialog/components/NpcPortrait.tsx
// NPC portrait display with emotion states

import React from "react";
import type { NpcData, EmotionType } from "../types";
import { EMOTION_COLORS } from "../constants";

type NpcPortraitProps = {
  npc: NpcData;
  emotion: EmotionType;
  size?: "small" | "medium" | "large";
};

export function NpcPortrait({
  npc,
  emotion,
  size = "medium",
}: NpcPortraitProps) {
  const accentColor = EMOTION_COLORS[emotion];
  const hasPortrait = npc.portraitPath && !npc.portraitPath.includes("undefined");

  return (
    <div
      className={`npc-portrait npc-portrait--${size}`}
      style={{ "--portrait-accent": accentColor } as React.CSSProperties}
    >
      {/* Portrait frame */}
      <div className="npc-portrait__frame">
        {hasPortrait ? (
          <img
            src={npc.portraitPath}
            alt={npc.name}
            className="npc-portrait__image"
            onError={(e) => {
              // Fallback to silhouette
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <div className="npc-portrait__silhouette">
            <SilhouetteIcon />
          </div>
        )}

        {/* Emotion indicator */}
        <div
          className="npc-portrait__emotion"
          title={emotion}
          style={{ backgroundColor: accentColor }}
        />
      </div>

      {/* Hologram effect for hologram mode */}
      <div className="npc-portrait__hologram-lines" />
    </div>
  );
}

// Fallback silhouette SVG
function SilhouetteIcon() {
  return (
    <svg
      viewBox="0 0 100 100"
      className="npc-portrait__silhouette-svg"
      fill="currentColor"
    >
      <circle cx="50" cy="35" r="20" />
      <ellipse cx="50" cy="85" rx="35" ry="25" />
    </svg>
  );
}
