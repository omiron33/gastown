/**
 * AegisTerminal - Architect Class Tier 3 Cyberdeck
 *
 * Theme: Grid transcendence, construct armies, digital godhood
 * TUI Mode: Grid View
 *
 * Unique Commands:
 * - /overseer grid - Total grid topology control
 * - /construct-legion - Deploy construct army
 * - /transcend-link - Begin transcendence protocol
 *
 * Passive Bonuses:
 * - Immune to grid instability
 * - Constructs persist indefinitely
 * - Parallel processing cap: 6 jobs
 */

import React, { useState, useEffect } from "react";
import { CyberdeckClass, DeckVariant, CommandResult } from "../types";
import { MayorTerminalBase } from "./MayorTerminalBase";
import { TUIState } from "./tuiBridge";

// =============================================================================
// Types
// =============================================================================

export interface AegisTerminalProps {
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

interface GridNode {
  id: string;
  type: "core" | "relay" | "shield" | "construct";
  status: "active" | "standby" | "charging";
  power: number;
}

interface ConstructUnit {
  id: string;
  name: string;
  type: "sentinel" | "drone" | "barrier" | "nexus";
  health: number;
  power: number;
}

// =============================================================================
// Component
// =============================================================================

export function AegisTerminal({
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
}: AegisTerminalProps) {
  // Transcendence progress (simulated)
  const [transcendProgress, setTranscendProgress] = useState(67);

  // Grid nodes
  const gridNodes: GridNode[] = [
    { id: "core-01", type: "core", status: "active", power: 100 },
    { id: "relay-01", type: "relay", status: "active", power: 85 },
    { id: "relay-02", type: "relay", status: "active", power: 92 },
    { id: "shield-01", type: "shield", status: "active", power: 78 },
    { id: "shield-02", type: "shield", status: "charging", power: 45 },
    { id: "construct-01", type: "construct", status: "active", power: 100 },
  ];

  // Construct army
  const constructs: ConstructUnit[] = [
    { id: "sent-01", name: "SENTINEL-α", type: "sentinel", health: 100, power: 85 },
    { id: "sent-02", name: "SENTINEL-β", type: "sentinel", health: 100, power: 90 },
    { id: "drone-01", name: "SEEKER-1", type: "drone", health: 75, power: 60 },
    { id: "drone-02", name: "SEEKER-2", type: "drone", health: 100, power: 55 },
    { id: "barrier-01", name: "AEGIS-WALL", type: "barrier", health: 100, power: 100 },
    { id: "nexus-01", name: "NEXUS-PRIME", type: "nexus", health: 100, power: 100 },
  ];

  // Slowly increment transcendence (visual effect)
  useEffect(() => {
    const interval = setInterval(() => {
      setTranscendProgress((prev) => Math.min(prev + 0.1, 100));
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const getNodeIcon = (type: GridNode["type"]) => {
    switch (type) {
      case "core": return "◈";
      case "relay": return "◇";
      case "shield": return "▣";
      case "construct": return "◆";
    }
  };

  const getConstructIcon = (type: ConstructUnit["type"]) => {
    switch (type) {
      case "sentinel": return "▲";
      case "drone": return "◇";
      case "barrier": return "▣";
      case "nexus": return "◈";
    }
  };

  return (
    <MayorTerminalBase
      variant={DeckVariant.AegisTerminal}
      playerClass={CyberdeckClass.Architect}
      traceLevel={traceLevel}
      creds={creds}
      activeJobs={activeJobs}
      convoys={convoys}
      roster={roster}
      isJackedIn={isJackedIn}
      faction={faction.id ? faction : {
        id: "circuit",
        name: "The Circuit",
        territory: ["Server Farm", "Power Grid", "Data Center"],
        resources: 15000,
      }}
      onExecuteCommand={onExecuteCommand}
      onTUIStateChange={onTUIStateChange}
    >
      {/* Aegis-specific HUD */}
      <div className="aegis-terminal-hud">
        {/* Grid Topology Display */}
        <div className="grid-topology">
          <div className="topology-header">GRID TOPOLOGY</div>
          <div className="topology-map">
            <div className="topology-core">
              <span className="core-icon">◈</span>
              <span className="core-label">CENTRAL NEXUS</span>
            </div>
            <div className="topology-nodes">
              {gridNodes.map((node) => (
                <div
                  key={node.id}
                  className={`topology-node node-${node.type} status-${node.status}`}
                >
                  <span className="node-icon">{getNodeIcon(node.type)}</span>
                  <span className="node-power">{node.power}%</span>
                </div>
              ))}
            </div>
            <div className="topology-connections">
              {/* Visual connection lines would be rendered via CSS */}
            </div>
          </div>
        </div>

        {/* Construct Army Display */}
        <div className="construct-army">
          <div className="army-header">CONSTRUCT LEGION</div>
          <div className="army-units">
            {constructs.map((unit) => (
              <div key={unit.id} className={`construct-unit type-${unit.type}`}>
                <span className="unit-icon">{getConstructIcon(unit.type)}</span>
                <span className="unit-name">{unit.name}</span>
                <div className="unit-bars">
                  <div className="health-bar">
                    <div
                      className="health-fill"
                      style={{ width: `${unit.health}%` }}
                    />
                  </div>
                  <div className="power-bar">
                    <div
                      className="power-fill"
                      style={{ width: `${unit.power}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="army-total">
            <span className="total-label">TOTAL CONSTRUCTS:</span>
            <span className="total-value">{constructs.length}</span>
          </div>
        </div>

        {/* Transcendence Progress */}
        <div className="transcendence-panel">
          <div className="transcend-header">
            <span className="transcend-icon">◈◈◈</span>
            TRANSCENDENCE PROTOCOL
          </div>
          <div className="transcend-progress">
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${transcendProgress}%` }}
              />
              <div className="progress-glow" />
            </div>
            <span className="progress-percent">{transcendProgress.toFixed(1)}%</span>
          </div>
          <div className="transcend-status">
            {transcendProgress < 100 ? (
              <span className="status-text">
                COLLECTING DIGITAL ESSENCE...
              </span>
            ) : (
              <span className="status-complete">
                TRANSCENDENCE READY - AWAIT FINAL COMMAND
              </span>
            )}
          </div>
          <div className="transcend-requirements">
            <div className="req-item complete">◈ Grid Stability: ACHIEVED</div>
            <div className="req-item complete">◈ Construct Army: DEPLOYED</div>
            <div className="req-item complete">◈ Neural Link: SYNCHRONIZED</div>
            <div className={`req-item ${transcendProgress >= 100 ? "complete" : ""}`}>
              ◈ Digital Essence: {transcendProgress >= 100 ? "COLLECTED" : "COLLECTING"}
            </div>
          </div>
        </div>

        {/* Circuit Network Intel */}
        <div className="circuit-intel">
          <div className="intel-header">
            <span className="intel-icon">◈</span>
            DR. NODE'S RESEARCH NETWORK
          </div>
          <div className="intel-items">
            <div className="intel-item priority">
              Grid Status: OPTIMAL - All nodes online
            </div>
            <div className="intel-item">
              Defense Rating: {Math.floor((gridNodes.filter(n => n.type === "shield").reduce((a, n) => a + n.power, 0) / 2))}%
            </div>
            <div className="intel-item">
              Research Progress: Phase 3 of 4
            </div>
            <div className="intel-item">
              Architect Collective: {roster.filter(r => r.class === "Architect").length} linked
            </div>
          </div>
        </div>

        {/* Personal Constructs */}
        <div className="personal-crew">
          <div className="crew-header">PRIME CONSTRUCTS</div>
          <div className="crew-members">
            <div className="crew-member">
              <span className="member-icon">◈</span>
              <span className="member-name">ORACLE</span>
              <span className="member-role">Strategic Advisor</span>
            </div>
            <div className="crew-member">
              <span className="member-icon">◈</span>
              <span className="member-name">AEGIS</span>
              <span className="member-role">Defense Commander</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="aegis-terminal-content">{children}</div>
    </MayorTerminalBase>
  );
}

export default AegisTerminal;
