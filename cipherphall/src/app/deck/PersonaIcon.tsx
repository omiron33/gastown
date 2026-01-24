// src/app/deck/PersonaIcon.tsx
// PersonaIcon - Runner visualization for Matrix personas
// Shows metatype, status, and runner callsign

import React from "react";

// =============================================================================
// Types
// =============================================================================

export type RunnerMetatype = "human" | "elf" | "dwarf" | "ork" | "troll";
export type RunnerClass = "decker" | "samurai" | "rigger" | "mage" | "face";
export type RunnerStatus = "idle" | "jacked" | "combat" | "extracted" | "flatlined";

export interface PersonaIconProps {
  /** Runner's street name */
  callsign: string;
  /** Runner metatype */
  metatype?: RunnerMetatype;
  /** Runner class/archetype */
  runnerClass?: RunnerClass;
  /** Current status */
  status?: RunnerStatus;
  /** Progress percentage (0-100) */
  progress?: number;
  /** Size variant */
  size?: "sm" | "md" | "lg";
  /** Whether to show the callsign label */
  showLabel?: boolean;
  /** Click handler */
  onClick?: () => void;
}

// =============================================================================
// Data
// =============================================================================

const METATYPE_ICONS: Record<RunnerMetatype, string> = {
  human: "👤",
  elf: "🧝",
  dwarf: "🧔",
  ork: "👹",
  troll: "🗿",
};

const CLASS_ICONS: Record<RunnerClass, string> = {
  decker: "🖥️",
  samurai: "⚔️",
  rigger: "🤖",
  mage: "🔮",
  face: "🎭",
};

const STATUS_COLORS: Record<RunnerStatus, string> = {
  idle: "#666666",
  jacked: "#00ffff",
  combat: "#ff0040",
  extracted: "#ffd700",
  flatlined: "#ff0040",
};

// =============================================================================
// Component
// =============================================================================

export function PersonaIcon({
  callsign,
  metatype = "human",
  runnerClass = "decker",
  status = "idle",
  progress = 0,
  size = "md",
  showLabel = true,
  onClick,
}: PersonaIconProps) {
  // Calculate ring stroke properties
  const ringRadius = size === "sm" ? 16 : size === "lg" ? 28 : 22;
  const strokeWidth = size === "sm" ? 2 : size === "lg" ? 4 : 3;
  const circumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  // Get size class
  const sizeClass = `persona-icon--${size}`;

  // Get status class
  const statusClass = `persona-icon--${status}`;

  return (
    <div
      className={`persona-icon ${sizeClass} ${statusClass} ${onClick ? "persona-icon--clickable" : ""}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      title={`${callsign} - ${metatype} ${runnerClass}`}
    >
      {/* Progress ring */}
      {status === "jacked" && progress > 0 && (
        <svg className="persona-icon__ring" viewBox="0 0 64 64">
          {/* Background ring */}
          <circle
            cx="32"
            cy="32"
            r={ringRadius}
            fill="none"
            stroke="rgba(0, 255, 255, 0.2)"
            strokeWidth={strokeWidth}
          />
          {/* Progress ring */}
          <circle
            cx="32"
            cy="32"
            r={ringRadius}
            fill="none"
            stroke={STATUS_COLORS[status]}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 32 32)"
            style={{ transition: "stroke-dashoffset 0.3s ease" }}
          />
        </svg>
      )}

      {/* Icon container */}
      <div
        className="persona-icon__avatar"
        style={{ borderColor: STATUS_COLORS[status] }}
      >
        <span className="persona-icon__metatype">{METATYPE_ICONS[metatype]}</span>
        <span className="persona-icon__class">{CLASS_ICONS[runnerClass]}</span>
      </div>

      {/* Status indicator */}
      <div
        className="persona-icon__status"
        style={{ backgroundColor: STATUS_COLORS[status] }}
      />

      {/* Callsign label */}
      {showLabel && (
        <div className="persona-icon__label">
          <span className="persona-icon__callsign">{callsign}</span>
          {status === "jacked" && progress > 0 && (
            <span className="persona-icon__progress">{progress}%</span>
          )}
        </div>
      )}

      {/* Flatline effect */}
      {status === "flatlined" && (
        <div className="persona-icon__flatline">
          <span>✗</span>
        </div>
      )}

      {/* Extraction effect */}
      {status === "extracted" && (
        <div className="persona-icon__extracted">
          <span>✓</span>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Utility Functions
// =============================================================================

/** Generate a random runner persona */
export function generatePersona(): {
  callsign: string;
  metatype: RunnerMetatype;
  runnerClass: RunnerClass;
} {
  const CALLSIGNS = [
    "RAZOR", "GHOST", "SPIKE", "BLADE", "CHROME", "NEON", "SHADOW",
    "CIPHER", "HAVOC", "STATIC", "FLICKER", "VOID", "PIXEL", "GLITCH",
    "ZERO", "VECTOR", "DAEMON", "ROGUE", "VIPER", "ECHO"
  ];

  const METATYPES: RunnerMetatype[] = ["human", "elf", "dwarf", "ork", "troll"];
  const CLASSES: RunnerClass[] = ["decker", "samurai", "rigger", "mage", "face"];

  return {
    callsign: CALLSIGNS[Math.floor(Math.random() * CALLSIGNS.length)],
    metatype: METATYPES[Math.floor(Math.random() * METATYPES.length)],
    runnerClass: CLASSES[Math.floor(Math.random() * CLASSES.length)],
  };
}

export default PersonaIcon;
