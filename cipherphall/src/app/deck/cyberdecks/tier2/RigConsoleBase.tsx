/**
 * RigConsoleBase - Base component for Tier 2 cyberdecks
 *
 * Provides common functionality shared by all Rig Console variants:
 * - Breach Console (Decker)
 * - Smuggler Console (Fixer)
 * - Construct Console (Architect)
 *
 * Tier 2 Features:
 * - Multiple concurrent jobs (up to 3, 5 for Deckers)
 * - Team assembly
 * - Formula access
 * - Faction integration
 */

import React, { useCallback, useState, useEffect } from "react";
import {
  CyberdeckClass,
  DeckVariant,
  CommandResult,
} from "../types";
import { getDeckConfig } from "../registry";
import {
  Tier2CommandContext,
  executeTier2Command,
  Tier2Command,
  getTier2HelpText,
} from "./commands";

// =============================================================================
// Types
// =============================================================================

export interface RigConsoleBaseProps {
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
  /** Whether the deck is currently jacked in */
  isJackedIn: boolean;
  /** Faction data */
  faction?: {
    id: string;
    mayorContact: string;
    reputation: number;
  };
  /** Callback when a command should be executed */
  onExecuteCommand?: (command: string, result: CommandResult) => void;
  /** Callback when state changes */
  onStateChange?: (changes: Partial<RigConsoleState>) => void;
  /** Children to render inside the console frame */
  children?: React.ReactNode;
}

export interface RigConsoleState {
  buffs: Map<string, { expiresAt: number; value: number }>;
  cooldowns: Map<string, number>;
  formulas: { name: string; description: string }[];
  checkpoints: { jobId: string; progress: number; timestamp: Date }[];
  constructType: string | null;
  teamSize: number;
}

// =============================================================================
// Hook: useRigConsoleState
// =============================================================================

export function useRigConsoleState() {
  const [state, setState] = useState<RigConsoleState>({
    buffs: new Map(),
    cooldowns: new Map(),
    formulas: [
      { name: "quick-fix", description: "Fast bug fix workflow" },
      { name: "feature-add", description: "New feature template" },
      { name: "refactor", description: "Code cleanup flow" },
    ],
    checkpoints: [],
    constructType: null,
    teamSize: 1,
  });

  // Timer to handle buff expirations
  useEffect(() => {
    const interval = setInterval(() => {
      setState((prev) => {
        const now = Date.now();
        let changed = false;
        const newBuffs = new Map(prev.buffs);

        for (const [key, buff] of newBuffs) {
          if (buff.expiresAt && now >= buff.expiresAt) {
            newBuffs.delete(key);
            changed = true;
          }
        }

        return changed ? { ...prev, buffs: newBuffs } : prev;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const applyCommandResult = useCallback((result: CommandResult) => {
    if (!result.success || !result.sideEffects) return;

    result.sideEffects.forEach((effect) => {
      if (effect.type === "buff") {
        const buffName = effect.value as string;
        const durationMatch = (effect.target || "").match(/(\d+)s/);
        const duration = durationMatch
          ? parseInt(durationMatch[1], 10) * 1000
          : 0;

        setState((prev) => {
          const newBuffs = new Map(prev.buffs);
          newBuffs.set(buffName, {
            expiresAt: duration > 0 ? Date.now() + duration : 0,
            value: 1,
          });
          return { ...prev, buffs: newBuffs };
        });
      }

      if (effect.type === "construct") {
        setState((prev) => ({
          ...prev,
          constructType: effect.value as string,
        }));
      }

      if (effect.type === "job_state") {
        const value = effect.value as string;
        if (value.startsWith("team_size_")) {
          const size = parseInt(value.replace("team_size_", ""), 10);
          setState((prev) => ({ ...prev, teamSize: size }));
        }
      }
    });
  }, []);

  const setCooldown = useCallback((programId: string, durationMs: number) => {
    setState((prev) => {
      const newCooldowns = new Map(prev.cooldowns);
      newCooldowns.set(programId, Date.now() + durationMs);
      return { ...prev, cooldowns: newCooldowns };
    });
  }, []);

  const addCheckpoint = useCallback(
    (jobId: string, progress: number) => {
      setState((prev) => ({
        ...prev,
        checkpoints: [
          { jobId, progress, timestamp: new Date() },
          ...prev.checkpoints.slice(0, 9),
        ],
      }));
    },
    []
  );

  return {
    state,
    applyCommandResult,
    setCooldown,
    addCheckpoint,
  };
}

// =============================================================================
// Component: RigConsoleBase
// =============================================================================

export function RigConsoleBase({
  variant,
  playerClass,
  traceLevel,
  creds,
  activeJobs,
  isJackedIn,
  faction,
  onExecuteCommand,
  onStateChange,
  children,
}: RigConsoleBaseProps) {
  const config = getDeckConfig(variant);
  const { state, applyCommandResult } = useRigConsoleState();

  // Expose state changes to parent
  useEffect(() => {
    if (onStateChange) {
      onStateChange(state);
    }
  }, [state, onStateChange]);

  // Max concurrent jobs
  const maxJobs =
    playerClass === CyberdeckClass.Decker
      ? 5
      : 3;

  // Active buffs display
  const activeBuffs = Array.from(state.buffs.entries())
    .filter(([, buff]) => !buff.expiresAt || buff.expiresAt > Date.now())
    .slice(0, 4);

  return (
    <div
      className={`rig-console ${config.theme.className}`}
      style={
        {
          "--deck-primary": config.theme.primary,
          "--deck-accent": config.theme.accent,
          "--deck-background": config.theme.background,
          "--deck-text": config.theme.text,
        } as React.CSSProperties
      }
    >
      {/* Console Header */}
      <div className="rig-console-header">
        <div className="rig-console-name">
          <span className="rig-console-icon">◈◈</span>
          {config.name}
          <span className="rig-console-tier">TIER 2</span>
        </div>
        <div className="rig-console-status">
          {isJackedIn ? (
            <span className="status-online">● LINKED</span>
          ) : (
            <span className="status-offline">○ STANDBY</span>
          )}
        </div>
      </div>

      {/* Faction Integration Bar */}
      {faction && (
        <div className="rig-console-faction">
          <span className="faction-label">FACTION:</span>
          <span className="faction-name">{faction.id.toUpperCase()}</span>
          <span className="faction-contact">
            Contact: {faction.mayorContact}
          </span>
          <span className="faction-rep">REP: {faction.reputation}</span>
        </div>
      )}

      {/* Multi-Job Status */}
      <div className="rig-console-jobs">
        <div className="jobs-header">
          <span className="jobs-label">ACTIVE OPERATIONS</span>
          <span className="jobs-count">
            {activeJobs.length}/{maxJobs}
          </span>
        </div>
        <div className="jobs-grid">
          {Array.from({ length: maxJobs }).map((_, i) => {
            const job = activeJobs[i];
            return (
              <div
                key={i}
                className={`job-slot ${job ? "active" : "empty"}`}
              >
                {job ? (
                  <>
                    <span className="job-id">{job.id.slice(0, 6)}</span>
                    <span className={`job-status status-${job.status}`}>
                      {job.status === "running" ? "▶" : "○"}
                    </span>
                  </>
                ) : (
                  <span className="job-empty">○</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Active Buffs */}
      {activeBuffs.length > 0 && (
        <div className="rig-console-buffs">
          {activeBuffs.map(([name, buff]) => {
            const remaining = buff.expiresAt
              ? Math.ceil((buff.expiresAt - Date.now()) / 1000)
              : "∞";
            return (
              <div key={name} className="buff-tag">
                {name.replace(/_/g, " ").toUpperCase()}
                {remaining !== "∞" && <span className="buff-time">[{remaining}s]</span>}
              </div>
            );
          })}
        </div>
      )}

      {/* Main Content */}
      <div className="rig-console-content">{children}</div>

      {/* Status Footer */}
      <div className="rig-console-footer">
        <div className="footer-stats">
          <span className="stat">
            <span className="stat-label">TRACE:</span>
            <span className={`stat-value trace-${traceLevel >= 50 ? "high" : "low"}`}>
              {traceLevel}%
            </span>
          </span>
          <span className="stat">
            <span className="stat-label">CREDS:</span>
            <span className="stat-value">¥{creds.toLocaleString()}</span>
          </span>
          <span className="stat">
            <span className="stat-label">TEAM:</span>
            <span className="stat-value">{state.teamSize}</span>
          </span>
        </div>
        <div className="footer-flavor">
          <em>{config.flavorText}</em>
        </div>
      </div>
    </div>
  );
}

export default RigConsoleBase;
