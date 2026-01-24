/**
 * BreachConsole - Decker Class Tier 2 Cyberdeck
 *
 * Theme: Multi-vector infiltration, parallel stealth ops
 * Colors: Teal/cyan on dark
 *
 * Unique Commands:
 * - /phantom - Run job in phantom mode
 * - /breach <n> - Execute parallel stealth extractions
 * - /ghost - Emergency extraction
 * - /mask - Apply identity mask to all jobs
 *
 * Passive Bonuses:
 * - Up to 5 concurrent jobs
 * - -25% trace accumulation
 * - Access to Syndicate data fence
 */

import React from "react";
import { CyberdeckClass, DeckVariant, CommandResult } from "../types";
import { RigConsoleBase, RigConsoleState } from "./RigConsoleBase";

// =============================================================================
// Types
// =============================================================================

export interface BreachConsoleProps {
  traceLevel: number;
  creds: number;
  activeJobs: { id: string; status: string; prompt?: string }[];
  isJackedIn: boolean;
  faction?: {
    id: string;
    mayorContact: string;
    reputation: number;
  };
  onExecuteCommand?: (command: string, result: CommandResult) => void;
  onStateChange?: (changes: Partial<RigConsoleState>) => void;
  children?: React.ReactNode;
}

// =============================================================================
// Component
// =============================================================================

export function BreachConsole({
  traceLevel,
  creds,
  activeJobs,
  isJackedIn,
  faction,
  onExecuteCommand,
  onStateChange,
  children,
}: BreachConsoleProps) {
  // Calculate threat assessment
  const phantomActive = false; // Would come from state
  const threatLevel =
    traceLevel < 20 ? "GHOST" :
    traceLevel < 40 ? "SHADOW" :
    traceLevel < 60 ? "VISIBLE" :
    "EXPOSED";

  return (
    <RigConsoleBase
      variant={DeckVariant.BreachConsole}
      playerClass={CyberdeckClass.Decker}
      traceLevel={traceLevel}
      creds={creds}
      activeJobs={activeJobs}
      isJackedIn={isJackedIn}
      faction={faction || {
        id: "syndicate",
        mayorContact: "Kira Tanaka",
        reputation: 50,
      }}
      onExecuteCommand={onExecuteCommand}
      onStateChange={onStateChange}
    >
      {/* Decker-specific HUD */}
      <div className="breach-console-hud">
        {/* Phantom Network Visualization */}
        <div className="phantom-network">
          <div className="network-grid">
            {Array.from({ length: 25 }).map((_, i) => (
              <div
                key={i}
                className={`network-node ${
                  activeJobs.length > 0 && i % 7 === 0 ? "active" : ""
                } ${i === 12 ? "center" : ""}`}
              />
            ))}
          </div>
          <div className="network-label">PHANTOM NET</div>
        </div>

        {/* Threat Assessment */}
        <div className="threat-assessment">
          <div className="threat-header">THREAT LEVEL</div>
          <div className={`threat-value threat-${threatLevel.toLowerCase()}`}>
            {threatLevel}
          </div>
          <div className="threat-bar">
            <div
              className="threat-fill"
              style={{ width: `${traceLevel}%` }}
            />
          </div>
        </div>

        {/* Breach Vectors */}
        <div className="breach-vectors">
          <div className="vectors-header">BREACH VECTORS</div>
          <div className="vectors-display">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className={`vector ${i < activeJobs.length ? "deployed" : "ready"}`}
              >
                {i < activeJobs.length ? "◈" : "◇"}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="breach-console-content">{children}</div>

      {/* Syndicate Intel Feed */}
      <div className="breach-console-intel">
        <div className="intel-header">
          <span className="intel-icon">◈</span>
          SYNDICATE INTEL
        </div>
        <div className="intel-feed">
          <div className="intel-item">Vex Lumen: Refinery processing nominal</div>
          <div className="intel-item">Silas Grey: No active corp traces</div>
          <div className="intel-item">Dogs Network: 3 operatives available</div>
        </div>
      </div>
    </RigConsoleBase>
  );
}

export default BreachConsole;
