/**
 * TradeDeck - Fixer Class Tier 1 Cyberdeck
 *
 * Theme: Economy optimization, resource management
 * Colors: Amber on warm brown
 *
 * Unique Commands:
 * - /smuggle - Activate Smuggler Slot (temporary extra job slot)
 * - /creds - Show detailed nuyen breakdown
 *
 * Passive Bonuses:
 * - +15% cred rewards on extractions
 * - Barter-oriented prompt suggestions
 *
 * Starting Programs:
 * - smuggle.exe - Extra slot activator
 * - ledger.exe - Economy tracker
 */

import React from "react";
import { CyberdeckClass, DeckVariant, CommandResult } from "../types";
import { StreetdeckBase, StreetdeckState } from "./StreetdeckBase";

// =============================================================================
// Types
// =============================================================================

export interface TradeDeckProps {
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

export function TradeDeck({
  traceLevel,
  creds,
  activeJobCount,
  isJackedIn,
  onExecuteCommand,
  onStateChange,
  children,
}: TradeDeckProps) {
  // Calculate estimated bonus
  const estimatedBonus = Math.floor(creds * 0.15);

  return (
    <StreetdeckBase
      variant={DeckVariant.TradeDeck}
      playerClass={CyberdeckClass.Fixer}
      traceLevel={traceLevel}
      creds={creds}
      activeJobCount={activeJobCount}
      isJackedIn={isJackedIn}
      onExecuteCommand={onExecuteCommand}
      onStateChange={onStateChange}
    >
      {/* Fixer-specific HUD overlay */}
      <div className="trade-deck-hud">
        <div className="hud-market-ticker">
          <MarketTicker />
        </div>
        <div className="hud-bonus-indicator">
          <span className="bonus-label">FIXER BONUS:</span>
          <span className="bonus-value">+15%</span>
          <span className="bonus-estimate">(≈¥{estimatedBonus.toLocaleString()})</span>
        </div>
      </div>

      {/* Main content area */}
      <div className="trade-deck-content">{children}</div>

      {/* Trade status footer */}
      <div className="trade-deck-footer">
        <div className="market-status">
          <span className="market-icon">◈</span>
          <span className="market-label">MARKET STATUS</span>
          <span className="market-value">
            {creds > 10000 ? "BULLISH" : creds > 5000 ? "STABLE" : "VOLATILE"}
          </span>
        </div>
        <div className="route-status">
          <span className="route-icon">⇄</span>
          <span className="route-label">ROUTES</span>
          <span className="route-value">CLEAR</span>
        </div>
      </div>
    </StreetdeckBase>
  );
}

// =============================================================================
// Market Ticker Component
// =============================================================================

function MarketTicker() {
  // Simulated market data
  const marketItems = [
    { symbol: "DATA", change: "+2.3%" },
    { symbol: "CRED", change: "+0.8%" },
    { symbol: "ICE", change: "-1.2%" },
    { symbol: "SOFT", change: "+4.1%" },
    { symbol: "HARD", change: "-0.5%" },
  ];

  return (
    <div className="market-ticker">
      <div className="ticker-scroll">
        {marketItems.map((item, i) => (
          <span
            key={i}
            className={`ticker-item ${item.change.startsWith("+") ? "positive" : "negative"}`}
          >
            {item.symbol} {item.change}
          </span>
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// Barter Prompt Suggestions
// =============================================================================

/**
 * Get barter-oriented prompt suggestions for the Fixer class
 */
export function getBarterPromptSuggestions(): string[] {
  return [
    "Find the most valuable data targets in this system",
    "Optimize extraction for maximum yield",
    "Identify opportunities for parallel operations",
    "Calculate the cost-benefit of this approach",
    "Find a way to complete this job with minimal resources",
    "Locate hidden assets or caches",
    "Analyze market value of extracted data",
    "Plan an efficient multi-target extraction route",
  ];
}

/**
 * Modify prompt to add economy-oriented context
 */
export function addBarterContext(prompt: string): string {
  const barterPrefixes = [
    "Maximize yield while: ",
    "Optimize for efficiency: ",
    "Find the most valuable approach to: ",
  ];

  // Check if prompt already has barter context
  const hasBarterContext = barterPrefixes.some(
    (prefix) =>
      prompt.toLowerCase().includes(prefix.toLowerCase().trim())
  );

  if (hasBarterContext) {
    return prompt;
  }

  // Add barter context for value-oriented operations
  const valueKeywords = ["get", "extract", "find", "collect", "gather"];
  if (valueKeywords.some((kw) => prompt.toLowerCase().includes(kw))) {
    return `Maximize yield while: ${prompt}`;
  }

  return prompt;
}

/**
 * Calculate cred bonus for a job result
 */
export function calculateFixerBonus(baseCreds: number): number {
  const FIXER_BONUS_RATE = 0.15;
  return Math.floor(baseCreds * FIXER_BONUS_RATE);
}

export default TradeDeck;
