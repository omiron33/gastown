/**
 * GridDeck - Architect Class Tier 1 Cyberdeck
 *
 * Theme: Defensive operations, construct deployment
 * Colors: Red on dark tactical
 *
 * Unique Commands:
 * - /aegis - Deploy Aegis Construct (reduce next trace spike)
 * - /grid - Show defensive grid status
 *
 * Passive Bonuses:
 * - +1 retry on job failures (construct absorbs first failure)
 * - Defensive prompt suggestions
 *
 * Starting Programs:
 * - aegis.exe - Construct deployer
 * - stabilize.exe - Grid stabilization tool
 */

import React from "react";
import { CyberdeckClass, DeckVariant, CommandResult } from "../types";
import { StreetdeckBase, StreetdeckState } from "./StreetdeckBase";

// =============================================================================
// Types
// =============================================================================

export interface GridDeckProps {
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

export function GridDeck({
  traceLevel,
  creds,
  activeJobCount,
  isJackedIn,
  onExecuteCommand,
  onStateChange,
  children,
}: GridDeckProps) {
  return (
    <StreetdeckBase
      variant={DeckVariant.GridDeck}
      playerClass={CyberdeckClass.Architect}
      traceLevel={traceLevel}
      creds={creds}
      activeJobCount={activeJobCount}
      isJackedIn={isJackedIn}
      onExecuteCommand={onExecuteCommand}
      onStateChange={onStateChange}
    >
      {/* Architect-specific HUD overlay */}
      <div className="grid-deck-hud">
        <div className="hud-grid-display">
          <GridVisualization activeJobCount={activeJobCount} />
        </div>
        <div className="hud-defense-indicator">
          <span className="defense-label">DEFENSE MODE:</span>
          <span className="defense-value">ACTIVE</span>
        </div>
      </div>

      {/* Main content area */}
      <div className="grid-deck-content">{children}</div>

      {/* Grid status footer */}
      <div className="grid-deck-footer">
        <div className="construct-status">
          <span className="construct-icon">◈</span>
          <span className="construct-label">CONSTRUCT</span>
          <span className="construct-value">READY</span>
        </div>
        <div className="stability-status">
          <span className="stability-icon">▣</span>
          <span className="stability-label">GRID</span>
          <span className="stability-value">
            {traceLevel < 50 ? "STABLE" : "TURBULENT"}
          </span>
        </div>
        <div className="retry-status">
          <span className="retry-icon">↻</span>
          <span className="retry-label">RETRY</span>
          <span className="retry-value">+1</span>
        </div>
      </div>
    </StreetdeckBase>
  );
}

// =============================================================================
// Grid Visualization Component
// =============================================================================

function GridVisualization({ activeJobCount }: { activeJobCount: number }) {
  // 5x5 grid visualization
  const gridSize = 5;
  const centerX = Math.floor(gridSize / 2);
  const centerY = Math.floor(gridSize / 2);

  return (
    <div className="grid-visualization">
      {Array.from({ length: gridSize }).map((_, y) => (
        <div key={y} className="grid-row">
          {Array.from({ length: gridSize }).map((_, x) => {
            const isCenter = x === centerX && y === centerY;
            const isInner =
              Math.abs(x - centerX) <= 1 && Math.abs(y - centerY) <= 1;
            const isActive = activeJobCount > 0 && isInner && !isCenter;

            return (
              <div
                key={x}
                className={`grid-cell ${isCenter ? "center" : ""} ${isInner ? "inner" : ""} ${isActive ? "active" : ""}`}
              >
                {isCenter ? "★" : isInner ? (isActive ? "◈" : "◇") : "■"}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// =============================================================================
// Defensive Prompt Suggestions
// =============================================================================

/**
 * Get defensive-oriented prompt suggestions for the Architect class
 */
export function getDefensivePromptSuggestions(): string[] {
  return [
    "Build a robust solution with error handling",
    "Create a failsafe mechanism for this operation",
    "Design a system that can recover from failures",
    "Implement redundancy in this approach",
    "Construct a defensive architecture for the task",
    "Build with stability as the primary concern",
    "Create multiple fallback paths for completion",
    "Design for resilience against interruption",
  ];
}

/**
 * Modify prompt to add defensive-oriented context
 */
export function addDefensiveContext(prompt: string): string {
  const defensivePrefixes = [
    "Build with resilience: ",
    "Construct with error handling: ",
    "Design for stability while: ",
  ];

  // Check if prompt already has defensive context
  const hasDefensiveContext = defensivePrefixes.some(
    (prefix) =>
      prompt.toLowerCase().includes(prefix.toLowerCase().trim())
  );

  if (hasDefensiveContext) {
    return prompt;
  }

  // Add defensive context for build/create operations
  const buildKeywords = ["build", "create", "make", "implement", "design", "construct"];
  if (buildKeywords.some((kw) => prompt.toLowerCase().includes(kw))) {
    return `Build with resilience: ${prompt}`;
  }

  return prompt;
}

/**
 * Check if a job failure should be absorbed by Architect's passive
 */
export function shouldAbsorbFailure(
  retriesUsed: number,
  constructActive: boolean
): boolean {
  // Architect gets +1 retry, construct can absorb one additional failure
  const baseRetries = 1;
  const constructBonus = constructActive ? 1 : 0;
  const totalRetries = baseRetries + constructBonus;

  return retriesUsed < totalRetries;
}

export default GridDeck;
