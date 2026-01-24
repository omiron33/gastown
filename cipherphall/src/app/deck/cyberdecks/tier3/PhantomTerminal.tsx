/**
 * PhantomTerminal - Decker Class Tier 3 Cyberdeck
 *
 * Theme: Total information control, invisible omnipresence
 * TUI Mode: Phantom View
 *
 * Unique Commands:
 * - /overseer phantom - Make entire faction invisible
 * - /data-dive <target> - Deep extraction
 * - /shadow-net - Deploy shadow network
 *
 * Passive Bonuses:
 * - Complete trace immunity for faction
 * - +50% intel yield on extractions
 * - Parallel processing cap: 10 jobs
 */

import React from "react";
import { CyberdeckClass, DeckVariant, CommandResult } from "../types";
import { MayorTerminalBase } from "./MayorTerminalBase";
import { TUIState } from "./tuiBridge";

// =============================================================================
// Types
// =============================================================================

export interface PhantomTerminalProps {
  traceLevel: number;
  creds: number;
  activeJobs: { id: string; status: string; prompt?: string }[];
  convoys: { id: string; name: string; jobs: string[]; status: string }[];
  roster: { callsign: string; class: string; status: string }[];
  isJackedIn: boolean;
  faction: {
    id: string;
    name: string;
    territory: string[];
    resources: number;
  };
  onExecuteCommand?: (command: string, result: CommandResult) => void;
  onTUIStateChange?: (state: TUIState) => void;
  children?: React.ReactNode;
}

// =============================================================================
// Component
// =============================================================================

export function PhantomTerminal({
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
}: PhantomTerminalProps) {
  // Decker-specific: trace immunity
  const effectiveTrace = 0; // Overseer Deckers are immune

  return (
    <MayorTerminalBase
      variant={DeckVariant.PhantomTerminal}
      playerClass={CyberdeckClass.Decker}
      traceLevel={effectiveTrace}
      creds={creds}
      activeJobs={activeJobs}
      convoys={convoys}
      roster={roster}
      isJackedIn={isJackedIn}
      faction={faction.id ? faction : {
        id: "syndicate",
        name: "The Syndicate",
        territory: ["Downtown", "Docks", "Industrial"],
        resources: 10000,
      }}
      onExecuteCommand={onExecuteCommand}
      onTUIStateChange={onTUIStateChange}
    >
      {/* Phantom-specific HUD */}
      <div className="phantom-terminal-hud">
        {/* Data Stream Visualization */}
        <div className="data-stream-viz">
          <div className="stream-header">DATA STREAMS</div>
          <div className="stream-matrix">
            {Array.from({ length: 5 }).map((_, row) => (
              <div key={row} className="stream-row">
                {Array.from({ length: 20 }).map((_, col) => (
                  <span
                    key={col}
                    className={`stream-char ${Math.random() > 0.7 ? "active" : ""}`}
                  >
                    {String.fromCharCode(0x30A0 + Math.floor(Math.random() * 96))}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Trace Heat Map */}
        <div className="trace-heat-map">
          <div className="heat-header">TRACE HEAT MAP</div>
          <div className="heat-grid">
            {Array.from({ length: 25 }).map((_, i) => (
              <div
                key={i}
                className={`heat-cell level-${Math.floor(Math.random() * 4)}`}
              />
            ))}
          </div>
          <div className="heat-legend">
            <span className="legend-item level-0">Safe</span>
            <span className="legend-item level-1">Low</span>
            <span className="legend-item level-2">Med</span>
            <span className="legend-item level-3">High</span>
          </div>
        </div>

        {/* Shadow Operations */}
        <div className="shadow-ops">
          <div className="ops-header">SHADOW OPERATIONS</div>
          <div className="ops-list">
            {activeJobs.slice(0, 5).map((job) => (
              <div key={job.id} className="shadow-op">
                <span className="op-status">◈</span>
                <span className="op-id">{job.id.slice(0, 8)}</span>
                <span className="op-mode">PHANTOM</span>
              </div>
            ))}
            {activeJobs.length === 0 && (
              <div className="no-ops">No active shadow operations</div>
            )}
          </div>
        </div>

        {/* Syndicate Intel */}
        <div className="syndicate-intel">
          <div className="intel-header">
            <span className="intel-icon">◈</span>
            SILAS GREY'S WITNESS NETWORK
          </div>
          <div className="intel-items">
            <div className="intel-item priority">
              Corp Activity: MINIMAL - All clear
            </div>
            <div className="intel-item">
              Trace Detection: BLOCKED
            </div>
            <div className="intel-item">
              Vex Lumen: Refinery at 100% capacity
            </div>
            <div className="intel-item">
              Dogs Network: All operatives in position
            </div>
          </div>
        </div>

        {/* Personal Crew */}
        <div className="personal-crew">
          <div className="crew-header">PERSONAL CREW</div>
          <div className="crew-members">
            <div className="crew-member">
              <span className="member-icon">◇</span>
              <span className="member-name">Nyx</span>
              <span className="member-role">Shadow Advisor</span>
            </div>
            <div className="crew-member">
              <span className="member-icon">◇</span>
              <span className="member-name">Coda</span>
              <span className="member-role">Data Analyst</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="phantom-terminal-content">{children}</div>
    </MayorTerminalBase>
  );
}

export default PhantomTerminal;
