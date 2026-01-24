/**
 * SyndicateTerminal - Fixer Class Tier 3 Cyberdeck
 *
 * Theme: Trade empire control, supply chain mastery
 * TUI Mode: Trade View
 *
 * Unique Commands:
 * - /overseer market - Manipulate market prices
 * - /supply-chain <resource> - Control supply chains
 * - /contract-empire - Mass contract deployment
 *
 * Passive Bonuses:
 * - 50% reduced smuggling costs
 * - Territory-wide trade bonuses
 * - Parallel processing cap: 8 jobs
 */

import React from "react";
import { CyberdeckClass, DeckVariant, CommandResult } from "../types";
import { MayorTerminalBase } from "./MayorTerminalBase";
import { TUIState } from "./tuiBridge";

// =============================================================================
// Types
// =============================================================================

export interface SyndicateTerminalProps {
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

interface MarketData {
  commodity: string;
  price: number;
  trend: "up" | "down" | "stable";
  control: number; // 0-100 percentage
}

// =============================================================================
// Component
// =============================================================================

export function SyndicateTerminal({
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
}: SyndicateTerminalProps) {
  // Sample market data for visualization
  const marketData: MarketData[] = [
    { commodity: "DATA CHIPS", price: 1250, trend: "up", control: 85 },
    { commodity: "SYNTH STIMS", price: 890, trend: "stable", control: 62 },
    { commodity: "CHROME PARTS", price: 2100, trend: "down", control: 45 },
    { commodity: "ICE BREAKERS", price: 4500, trend: "up", control: 78 },
  ];

  const getTrendIcon = (trend: "up" | "down" | "stable") => {
    switch (trend) {
      case "up": return "▲";
      case "down": return "▼";
      case "stable": return "◆";
    }
  };

  return (
    <MayorTerminalBase
      variant={DeckVariant.SyndicateTerminal}
      playerClass={CyberdeckClass.Fixer}
      traceLevel={traceLevel}
      creds={creds}
      activeJobs={activeJobs}
      convoys={convoys}
      roster={roster}
      isJackedIn={isJackedIn}
      faction={faction.id ? faction : {
        id: "iron-hand",
        name: "The Iron Hand",
        territory: ["Docks", "Warehouse District", "Black Market"],
        resources: 25000,
      }}
      onExecuteCommand={onExecuteCommand}
      onTUIStateChange={onTUIStateChange}
    >
      {/* Syndicate-specific HUD */}
      <div className="syndicate-terminal-hud">
        {/* Market Control Dashboard */}
        <div className="market-dashboard">
          <div className="dashboard-header">MARKET CONTROL</div>
          <div className="market-grid">
            {marketData.map((item) => (
              <div key={item.commodity} className="market-item">
                <div className="item-header">
                  <span className="item-name">{item.commodity}</span>
                  <span className={`item-trend trend-${item.trend}`}>
                    {getTrendIcon(item.trend)}
                  </span>
                </div>
                <div className="item-price">¥{item.price.toLocaleString()}</div>
                <div className="item-control">
                  <div className="control-bar">
                    <div
                      className="control-fill"
                      style={{ width: `${item.control}%` }}
                    />
                  </div>
                  <span className="control-percent">{item.control}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Territory Map */}
        <div className="territory-map">
          <div className="map-header">TERRITORY CONTROL</div>
          <div className="map-grid">
            {faction.territory.map((zone, idx) => (
              <div key={zone} className={`territory-zone zone-${idx % 3}`}>
                <span className="zone-icon">◈</span>
                <span className="zone-name">{zone}</span>
                <span className="zone-status">CONTROLLED</span>
              </div>
            ))}
            <div className="territory-zone contested">
              <span className="zone-icon">◇</span>
              <span className="zone-name">Corp Plaza</span>
              <span className="zone-status">CONTESTED</span>
            </div>
          </div>
        </div>

        {/* Supply Chain Visualization */}
        <div className="supply-chain">
          <div className="chain-header">SUPPLY CHAINS</div>
          <div className="chain-lines">
            <div className="chain-line active">
              <span className="chain-start">◈ Docks</span>
              <span className="chain-flow">─────▶</span>
              <span className="chain-mid">Warehouse</span>
              <span className="chain-flow">─────▶</span>
              <span className="chain-end">Market ◈</span>
            </div>
            <div className="chain-line active">
              <span className="chain-start">◈ Industrial</span>
              <span className="chain-flow">─────▶</span>
              <span className="chain-mid">Refinery</span>
              <span className="chain-flow">─────▶</span>
              <span className="chain-end">Clients ◈</span>
            </div>
            <div className="chain-line disrupted">
              <span className="chain-start">◇ Downtown</span>
              <span className="chain-flow">──╳──▶</span>
              <span className="chain-mid">BLOCKED</span>
              <span className="chain-flow">──╳──▶</span>
              <span className="chain-end">Corp HQ ◇</span>
            </div>
          </div>
        </div>

        {/* Iron Hand Network */}
        <div className="iron-hand-intel">
          <div className="intel-header">
            <span className="intel-icon">◈</span>
            VEX LUMEN'S TRADE NETWORK
          </div>
          <div className="intel-items">
            <div className="intel-item profit">
              Daily Revenue: ¥{Math.floor(faction.resources * 0.1).toLocaleString()}
            </div>
            <div className="intel-item">
              Active Contracts: {convoys.length + activeJobs.length}
            </div>
            <div className="intel-item">
              Smuggler Fleet: {roster.filter(r => r.class === "Fixer").length} operatives
            </div>
            <div className="intel-item priority">
              Priority Route: Docks → Black Market (CLEAR)
            </div>
          </div>
        </div>

        {/* Personal Crew */}
        <div className="personal-crew">
          <div className="crew-header">INNER CIRCLE</div>
          <div className="crew-members">
            <div className="crew-member">
              <span className="member-icon">◇</span>
              <span className="member-name">Broker</span>
              <span className="member-role">Trade Advisor</span>
            </div>
            <div className="crew-member">
              <span className="member-icon">◇</span>
              <span className="member-name">Switch</span>
              <span className="member-role">Route Master</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="syndicate-terminal-content">{children}</div>
    </MayorTerminalBase>
  );
}

export default SyndicateTerminal;
