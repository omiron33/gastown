/**
 * SmugglerConsole - Fixer Class Tier 2 Cyberdeck
 *
 * Theme: Logistics optimization, route management, economy mastery
 * Colors: Orange/amber on warm brown
 *
 * Unique Commands:
 * - /route - Optimize job routing
 * - /fence - Access underground economy
 * - /contract <terms> - Negotiate custom job terms
 * - /bribe <target> <amount> - Reduce job difficulty
 *
 * Passive Bonuses:
 * - +30% cred rewards
 * - 2 extra loadout slots
 * - Access to black market vendors
 */

import React from "react";
import { CyberdeckClass, DeckVariant, CommandResult } from "../types";
import { RigConsoleBase, RigConsoleState } from "./RigConsoleBase";

// =============================================================================
// Types
// =============================================================================

export interface SmugglerConsoleProps {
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

export function SmugglerConsole({
  traceLevel,
  creds,
  activeJobs,
  isJackedIn,
  faction,
  onExecuteCommand,
  onStateChange,
  children,
}: SmugglerConsoleProps) {
  // Market status calculation
  const marketStatus =
    creds > 15000 ? "BOOM" :
    creds > 10000 ? "BULL" :
    creds > 5000 ? "STABLE" :
    "BEAR";

  // Estimated session earnings
  const sessionEarnings = Math.floor(creds * 0.3);
  const fixerBonus = Math.floor(sessionEarnings * 0.3);

  return (
    <RigConsoleBase
      variant={DeckVariant.SmugglerConsole}
      playerClass={CyberdeckClass.Fixer}
      traceLevel={traceLevel}
      creds={creds}
      activeJobs={activeJobs}
      isJackedIn={isJackedIn}
      faction={faction || {
        id: "iron_hand",
        mayorContact: "Kade 'Ironjaw' Morrow",
        reputation: 50,
      }}
      onExecuteCommand={onExecuteCommand}
      onStateChange={onStateChange}
    >
      {/* Fixer-specific HUD */}
      <div className="smuggler-console-hud">
        {/* Market Dashboard */}
        <div className="market-dashboard">
          <div className="market-header">MARKET STATUS</div>
          <div className={`market-status market-${marketStatus.toLowerCase()}`}>
            {marketStatus}
          </div>
          <div className="market-trends">
            <div className="trend positive">DATA +12%</div>
            <div className="trend negative">ICE -5%</div>
            <div className="trend positive">SOFT +8%</div>
          </div>
        </div>

        {/* Profit Calculator */}
        <div className="profit-calc">
          <div className="profit-header">SESSION PROFIT</div>
          <div className="profit-breakdown">
            <div className="profit-line">
              <span>Base:</span>
              <span>¥{sessionEarnings.toLocaleString()}</span>
            </div>
            <div className="profit-line bonus">
              <span>Fixer +30%:</span>
              <span>¥{fixerBonus.toLocaleString()}</span>
            </div>
            <div className="profit-line total">
              <span>Total:</span>
              <span>¥{(sessionEarnings + fixerBonus).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Route Optimizer */}
        <div className="route-optimizer">
          <div className="route-header">ACTIVE ROUTES</div>
          <div className="route-map">
            {activeJobs.slice(0, 3).map((job, i) => (
              <div key={job.id} className="route-line">
                <span className="route-node">◈</span>
                <span className="route-path">────</span>
                <span className="route-dest">[{job.id.slice(0, 4)}]</span>
              </div>
            ))}
            {activeJobs.length === 0 && (
              <div className="route-empty">No active routes</div>
            )}
          </div>
        </div>
      </div>

      {/* Main content area */}
      <div className="smuggler-console-content">{children}</div>

      {/* Iron Hand Supply Feed */}
      <div className="smuggler-console-intel">
        <div className="intel-header">
          <span className="intel-icon">◈</span>
          IRON HAND LOGISTICS
        </div>
        <div className="intel-feed">
          <div className="intel-item">Senna's Refinery: +15% weapon yield</div>
          <div className="intel-item">Ledger: 3 economic opportunities</div>
          <div className="intel-item">Supply Lines: All routes clear</div>
        </div>
      </div>
    </RigConsoleBase>
  );
}

export default SmugglerConsole;
