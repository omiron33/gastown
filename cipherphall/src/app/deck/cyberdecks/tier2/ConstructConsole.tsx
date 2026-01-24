/**
 * ConstructConsole - Architect Class Tier 2 Cyberdeck
 *
 * Theme: Grid shaping, defensive orchestration, construct armies
 * Colors: Red/tactical on dark
 *
 * Unique Commands:
 * - /construct <type> - Deploy specialized construct
 * - /fortify - Boost all jobs' defensive rating
 * - /stabilize <zone> - Reduce trace spikes
 * - /grid-shape - Reshape local Matrix topology
 *
 * Passive Bonuses:
 * - Jobs have +50% failure resistance
 * - Constructs persist across job boundaries
 * - Access to construct upgrade vendors
 */

import React from "react";
import { CyberdeckClass, DeckVariant, CommandResult } from "../types";
import { RigConsoleBase, RigConsoleState } from "./RigConsoleBase";

// =============================================================================
// Types
// =============================================================================

export interface ConstructConsoleProps {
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

export function ConstructConsole({
  traceLevel,
  creds,
  activeJobs,
  isJackedIn,
  faction,
  onExecuteCommand,
  onStateChange,
  children,
}: ConstructConsoleProps) {
  // Grid stability
  const gridStability =
    traceLevel < 25 ? "OPTIMAL" :
    traceLevel < 50 ? "STABLE" :
    traceLevel < 75 ? "UNSTABLE" :
    "CRITICAL";

  // Defense rating
  const defenseRating = 50 + (activeJobs.length > 0 ? 50 : 0);

  return (
    <RigConsoleBase
      variant={DeckVariant.ConstructConsole}
      playerClass={CyberdeckClass.Architect}
      traceLevel={traceLevel}
      creds={creds}
      activeJobs={activeJobs}
      isJackedIn={isJackedIn}
      faction={faction || {
        id: "circuit",
        mayorContact: "Vesper Thorne",
        reputation: 50,
      }}
      onExecuteCommand={onExecuteCommand}
      onStateChange={onStateChange}
    >
      {/* Architect-specific HUD */}
      <div className="construct-console-hud">
        {/* Grid Topology */}
        <div className="grid-topology">
          <div className="topology-header">GRID TOPOLOGY</div>
          <div className="topology-map">
            {Array.from({ length: 7 }).map((_, row) => (
              <div key={row} className="topology-row">
                {Array.from({ length: 7 }).map((_, col) => {
                  const isCenter = row === 3 && col === 3;
                  const isInner = Math.abs(row - 3) <= 1 && Math.abs(col - 3) <= 1;
                  const hasJob = activeJobs.length > 0 && isInner && !isCenter;
                  return (
                    <div
                      key={col}
                      className={`topology-node ${isCenter ? "center" : ""} ${isInner ? "inner" : ""} ${hasJob ? "active" : ""}`}
                    >
                      {isCenter ? "★" : isInner ? (hasJob ? "◈" : "◇") : "·"}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div className={`topology-status status-${gridStability.toLowerCase()}`}>
            {gridStability}
          </div>
        </div>

        {/* Construct Array */}
        <div className="construct-array">
          <div className="array-header">CONSTRUCT ARRAY</div>
          <div className="construct-slots">
            <div className="construct-slot shield">
              <div className="construct-icon">◈</div>
              <div className="construct-label">SHIELD</div>
              <div className="construct-status">READY</div>
            </div>
            <div className="construct-slot attack">
              <div className="construct-icon">◈</div>
              <div className="construct-label">ATTACK</div>
              <div className="construct-status">READY</div>
            </div>
            <div className="construct-slot support">
              <div className="construct-icon">◈</div>
              <div className="construct-label">SUPPORT</div>
              <div className="construct-status">READY</div>
            </div>
          </div>
        </div>

        {/* Defense Rating */}
        <div className="defense-rating">
          <div className="rating-header">DEFENSE RATING</div>
          <div className="rating-value">{defenseRating}%</div>
          <div className="rating-bar">
            <div
              className="rating-fill"
              style={{ width: `${defenseRating}%` }}
            />
          </div>
          <div className="rating-bonuses">
            <span className="bonus">+50% Base</span>
            {activeJobs.length > 0 && (
              <span className="bonus active">+50% Fortified</span>
            )}
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="construct-console-content">{children}</div>

      {/* Circuit Research Feed */}
      <div className="construct-console-intel">
        <div className="intel-header">
          <span className="intel-icon">◈</span>
          CIRCUIT RESEARCH
        </div>
        <div className="intel-feed">
          <div className="intel-item">Pulse's Refinery: Consciousness stable</div>
          <div className="intel-item">Echo: Next spike in 4m 32s</div>
          <div className="intel-item">Trace's Hybrids: 5 units available</div>
        </div>
      </div>
    </RigConsoleBase>
  );
}

export default ConstructConsole;
