/**
 * ShadowDeck - Decker Class Tier 1 Cyberdeck
 *
 * Theme: Stealth extraction, trace minimization
 * Colors: Cyan on dark blue
 *
 * Unique Commands:
 * - /veil - Activate Veil Protocol (reduce trace visibility)
 * - /trace - Show detailed trace analysis
 *
 * Passive Bonuses:
 * - -10% trace accumulation on jobs
 * - Stealth-oriented prompt suggestions
 *
 * Starting Programs:
 * - veil.exe - Basic stealth module
 * - trace-shear.exe - Trace reduction tool
 */

import React from "react";
import { CyberdeckClass, DeckVariant, CommandResult } from "../types";
import { StreetdeckBase, StreetdeckState } from "./StreetdeckBase";

// =============================================================================
// Types
// =============================================================================

export interface ShadowDeckProps {
  /** Current trace level (0-100) */
  traceLevel: number;
  /** Current creds */
  creds: number;
  /** Number of active jobs */
  activeJobCount: number;
  /** Whether jacked into the Matrix */
  isJackedIn: boolean;
  /** Callback when a command is executed */
  onExecuteCommand?: (command: string, result: CommandResult) => void;
  /** Callback when deck state changes */
  onStateChange?: (changes: Partial<StreetdeckState>) => void;
  /** Children to render (typically MatrixStream + CommandLine) */
  children?: React.ReactNode;
}

// =============================================================================
// Component
// =============================================================================

export function ShadowDeck({
  traceLevel,
  creds,
  activeJobCount,
  isJackedIn,
  onExecuteCommand,
  onStateChange,
  children,
}: ShadowDeckProps) {
  return (
    <StreetdeckBase
      variant={DeckVariant.ShadowDeck}
      playerClass={CyberdeckClass.Decker}
      traceLevel={traceLevel}
      creds={creds}
      activeJobCount={activeJobCount}
      isJackedIn={isJackedIn}
      onExecuteCommand={onExecuteCommand}
      onStateChange={onStateChange}
    >
      {/* Decker-specific HUD overlay */}
      <div className="shadow-deck-hud">
        <div className="hud-scanlines" />
        <div className="hud-trace-warning">
          {traceLevel >= 75 && (
            <div className="trace-alert pulse">
              ⚠ TRACE CRITICAL - RECOMMEND /veil
            </div>
          )}
        </div>
      </div>

      {/* Main content area */}
      <div className="shadow-deck-content">{children}</div>

      {/* Stealth indicator */}
      <div className="shadow-deck-footer">
        <div className="stealth-mode">
          <span className="stealth-icon">◇</span>
          <span className="stealth-label">STEALTH MODE</span>
          <span className="stealth-value">
            {traceLevel < 25 ? "OPTIMAL" : traceLevel < 50 ? "ACTIVE" : "COMPROMISED"}
          </span>
        </div>
      </div>
    </StreetdeckBase>
  );
}

// =============================================================================
// Stealth Prompt Suggestions
// =============================================================================

/**
 * Get stealth-oriented prompt suggestions for the Decker class
 */
export function getStealthPromptSuggestions(): string[] {
  return [
    "Extract data quietly without triggering alerts",
    "Create a backdoor that avoids detection",
    "Scan target for vulnerabilities without leaving traces",
    "Deploy a silent monitoring script",
    "Exfiltrate files using encrypted channels",
    "Map the network topology covertly",
    "Install a persistent but hidden access point",
    "Gather credentials through passive observation",
  ];
}

/**
 * Modify prompt to add stealth-oriented context
 */
export function addStealthContext(prompt: string): string {
  const stealthPrefixes = [
    "Minimize trace signature while: ",
    "Covertly ",
    "Without triggering alerts, ",
    "Using stealth protocols, ",
  ];

  // Check if prompt already has stealth context
  const hasStealthContext = stealthPrefixes.some(
    (prefix) =>
      prompt.toLowerCase().includes(prefix.toLowerCase().trim())
  );

  if (hasStealthContext) {
    return prompt;
  }

  // Add stealth context for extraction/access operations
  const extractionKeywords = ["extract", "access", "get", "download", "copy", "steal"];
  if (extractionKeywords.some((kw) => prompt.toLowerCase().includes(kw))) {
    return `Minimize trace signature while: ${prompt}`;
  }

  return prompt;
}

export default ShadowDeck;
