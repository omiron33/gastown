/**
 * MayorTerminalBase - Base component for Tier 3 cyberdecks
 *
 * Provides common functionality shared by all Mayor Terminal variants:
 * - Phantom Terminal (Decker)
 * - Syndicate Terminal (Fixer)
 * - Aegis Terminal (Architect)
 *
 * Tier 3 Features:
 * - Full TUI access
 * - Unlimited concurrent jobs
 * - Convoy management
 * - Overseer powers
 */

import React, { useCallback, useState, useEffect, useRef } from "react";
import {
  CyberdeckClass,
  DeckVariant,
  CommandResult,
} from "../types";
import { getDeckConfig } from "../registry";
import { TUIBridge, createTUIBridge, TUIState } from "./tuiBridge";

// =============================================================================
// Types
// =============================================================================

export interface MayorTerminalBaseProps {
  /** The deck variant to render */
  variant: DeckVariant;
  /** Current player class */
  playerClass: CyberdeckClass;
  /** Current trace level */
  traceLevel: number;
  /** Current creds */
  creds: number;
  /** Active jobs */
  activeJobs: { id: string; status: string; prompt?: string }[];
  /** Active convoys */
  convoys: { id: string; name: string; jobs: string[]; status: string }[];
  /** Town roster */
  roster: { callsign: string; class: string; status: string }[];
  /** Whether the deck is currently jacked in */
  isJackedIn: boolean;
  /** Faction data */
  faction: {
    id: string;
    name: string;
    territory: string[];
    resources: number;
  };
  /** Callback when a command should be executed */
  onExecuteCommand?: (command: string, result: CommandResult) => void;
  /** Callback when TUI state changes */
  onTUIStateChange?: (state: TUIState) => void;
  /** Children to render inside the terminal frame */
  children?: React.ReactNode;
}

export interface MayorTerminalState {
  tuiConnected: boolean;
  currentPanel: string;
  overseerPowersActive: boolean;
  tuiOutput: string[];
}

// =============================================================================
// Hook: useMayorTerminalState
// =============================================================================

export function useMayorTerminalState(
  playerClass: CyberdeckClass,
  onTUIStateChange?: (state: TUIState) => void
) {
  const [state, setState] = useState<MayorTerminalState>({
    tuiConnected: false,
    currentPanel: "Runner Grid",
    overseerPowersActive: false,
    tuiOutput: [],
  });

  const bridgeRef = useRef<TUIBridge | null>(null);

  // Initialize TUI bridge
  useEffect(() => {
    const classMap: Record<CyberdeckClass, "decker" | "fixer" | "architect"> = {
      [CyberdeckClass.Decker]: "decker",
      [CyberdeckClass.Fixer]: "fixer",
      [CyberdeckClass.Architect]: "architect",
    };

    bridgeRef.current = createTUIBridge(classMap[playerClass]);

    return () => {
      if (bridgeRef.current) {
        bridgeRef.current.disconnect();
      }
    };
  }, [playerClass]);

  const connectTUI = useCallback(async () => {
    if (!bridgeRef.current) return false;

    const success = await bridgeRef.current.connect();
    if (success) {
      setState((prev) => ({ ...prev, tuiConnected: true }));

      // Set up output listener
      bridgeRef.current.onOutput((line) => {
        setState((prev) => ({
          ...prev,
          tuiOutput: [...prev.tuiOutput.slice(-99), line],
        }));
      });

      if (onTUIStateChange) {
        onTUIStateChange(bridgeRef.current.getState());
      }
    }
    return success;
  }, [onTUIStateChange]);

  const disconnectTUI = useCallback(async () => {
    if (!bridgeRef.current) return;
    await bridgeRef.current.disconnect();
    setState((prev) => ({ ...prev, tuiConnected: false }));
  }, []);

  const sendTUICommand = useCallback(async (command: string) => {
    if (!bridgeRef.current || !state.tuiConnected) {
      return { success: false, output: "TUI not connected" };
    }
    return bridgeRef.current.sendCommand(command);
  }, [state.tuiConnected]);

  const switchPanel = useCallback(async (panel: string) => {
    if (!bridgeRef.current) return false;
    const success = await bridgeRef.current.switchPanel(panel);
    if (success) {
      setState((prev) => ({ ...prev, currentPanel: panel }));
    }
    return success;
  }, []);

  const activateOverseerPowers = useCallback(() => {
    setState((prev) => ({ ...prev, overseerPowersActive: true }));
  }, []);

  return {
    state,
    bridge: bridgeRef.current,
    connectTUI,
    disconnectTUI,
    sendTUICommand,
    switchPanel,
    activateOverseerPowers,
  };
}

// =============================================================================
// Component: MayorTerminalBase
// =============================================================================

export function MayorTerminalBase({
  variant,
  playerClass,
  traceLevel,
  creds,
  activeJobs,
  convoys,
  roster,
  isJackedIn,
  faction,
  onExecuteCommand,
  onTUIStateChange,
  children,
}: MayorTerminalBaseProps) {
  const config = getDeckConfig(variant);
  const {
    state,
    connectTUI,
    disconnectTUI,
    switchPanel,
  } = useMayorTerminalState(playerClass, onTUIStateChange);

  // Auto-connect when jacked in
  useEffect(() => {
    if (isJackedIn && !state.tuiConnected) {
      connectTUI();
    } else if (!isJackedIn && state.tuiConnected) {
      disconnectTUI();
    }
  }, [isJackedIn, state.tuiConnected, connectTUI, disconnectTUI]);

  // Get available panels
  const panels = config.tuiPanels || [
    "Runner Grid",
    "Operations",
    "Intel",
    "Settings",
  ];

  return (
    <div
      className={`mayor-terminal ${config.theme.className}`}
      style={
        {
          "--deck-primary": config.theme.primary,
          "--deck-accent": config.theme.accent,
          "--deck-background": config.theme.background,
          "--deck-text": config.theme.text,
        } as React.CSSProperties
      }
    >
      {/* Terminal Header */}
      <div className="mayor-terminal-header">
        <div className="mayor-terminal-name">
          <span className="mayor-terminal-icon">◈◈◈</span>
          {config.name}
          <span className="mayor-terminal-tier">OVERSEER</span>
        </div>
        <div className="mayor-terminal-mode">
          {config.tuiMode || "Command Mode"}
        </div>
        <div className="mayor-terminal-status">
          {state.tuiConnected ? (
            <span className="status-linked">◈ TUI LINKED</span>
          ) : (
            <span className="status-disconnected">○ STANDBY</span>
          )}
        </div>
      </div>

      {/* Panel Tabs */}
      <div className="mayor-terminal-panels">
        {panels.map((panel) => (
          <button
            key={panel}
            className={`panel-tab ${state.currentPanel === panel ? "active" : ""}`}
            onClick={() => switchPanel(panel)}
          >
            {panel}
          </button>
        ))}
      </div>

      {/* Overseer Status Bar */}
      <div className="mayor-terminal-overseer">
        <div className="overseer-faction">
          <span className="faction-icon">◈</span>
          <span className="faction-name">{faction.name}</span>
          <span className="faction-territory">
            {faction.territory.length} territories
          </span>
        </div>
        <div className="overseer-stats">
          <span className="stat">
            <span className="stat-label">RUNNERS:</span>
            <span className="stat-value">{roster.length}</span>
          </span>
          <span className="stat">
            <span className="stat-label">CONVOYS:</span>
            <span className="stat-value">{convoys.length}</span>
          </span>
          <span className="stat">
            <span className="stat-label">JOBS:</span>
            <span className="stat-value">{activeJobs.length}/∞</span>
          </span>
          <span className="stat">
            <span className="stat-label">CREDS:</span>
            <span className="stat-value">¥{creds.toLocaleString()}</span>
          </span>
        </div>
      </div>

      {/* Overseer Powers Indicator */}
      {state.overseerPowersActive && (
        <div className="mayor-terminal-powers">
          <span className="powers-icon">◈◈◈</span>
          <span className="powers-label">OVERSEER POWERS ACTIVE</span>
          <span className="powers-desc">{config.flavorText}</span>
        </div>
      )}

      {/* Main Content */}
      <div className="mayor-terminal-content">{children}</div>

      {/* TUI Output Feed */}
      {state.tuiOutput.length > 0 && (
        <div className="mayor-terminal-tui-feed">
          <div className="tui-feed-header">TUI OUTPUT</div>
          <div className="tui-feed-content">
            {state.tuiOutput.slice(-5).map((line, i) => (
              <div key={i} className="tui-feed-line">
                {line}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Terminal Footer */}
      <div className="mayor-terminal-footer">
        <div className="footer-trace">
          <span className="trace-label">TRACE:</span>
          <span className={`trace-value ${traceLevel > 0 ? "visible" : "hidden"}`}>
            {traceLevel > 0 ? `${traceLevel}%` : "IMMUNE"}
          </span>
        </div>
        <div className="footer-resources">
          <span className="resources-label">RESOURCES:</span>
          <span className="resources-value">{faction.resources}</span>
        </div>
        <div className="footer-flavor">
          <em>"{config.flavorText}"</em>
        </div>
      </div>
    </div>
  );
}

export default MayorTerminalBase;
