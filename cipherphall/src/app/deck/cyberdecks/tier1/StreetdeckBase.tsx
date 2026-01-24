/**
 * StreetdeckBase - Base component for Tier 1 cyberdecks
 *
 * Provides common functionality shared by all Streetdeck variants:
 * - Shadow Deck (Decker)
 * - Trade Deck (Fixer)
 * - Grid Deck (Architect)
 */

import React, { useCallback, useState, useEffect } from "react";
import {
  CyberdeckClass,
  DeckVariant,
  CyberdeckConfig,
  CommandResult,
} from "../types";
import { getDeckConfig } from "../registry";
import {
  Tier1CommandContext,
  executeTier1Command,
  Tier1Command,
  isCommandAvailableForClass,
  getTier1HelpText,
} from "./commands";

// =============================================================================
// Types
// =============================================================================

export interface StreetdeckBaseProps {
  /** The deck variant to render */
  variant: DeckVariant;
  /** Current player class */
  playerClass: CyberdeckClass;
  /** Current trace level */
  traceLevel: number;
  /** Current creds */
  creds: number;
  /** Number of active jobs */
  activeJobCount: number;
  /** Callback when a command should be executed */
  onExecuteCommand?: (command: string, result: CommandResult) => void;
  /** Callback when state changes from class abilities */
  onStateChange?: (changes: Partial<StreetdeckState>) => void;
  /** Whether the deck is currently jacked in */
  isJackedIn: boolean;
  /** Children to render inside the deck frame */
  children?: React.ReactNode;
}

export interface StreetdeckState {
  veilActive: boolean;
  veilExpiresAt: number | null;
  smuggleSlotActive: boolean;
  smuggleSlotExpiresAt: number | null;
  smuggleUsesRemaining: number;
  constructActive: boolean;
  cooldowns: Map<string, number>;
}

// =============================================================================
// Hook: useStreetdeckState
// =============================================================================

export function useStreetdeckState(playerClass: CyberdeckClass) {
  const [state, setState] = useState<StreetdeckState>({
    veilActive: false,
    veilExpiresAt: null,
    smuggleSlotActive: false,
    smuggleSlotExpiresAt: null,
    smuggleUsesRemaining: 3,
    constructActive: false,
    cooldowns: new Map(),
  });

  // Timer to handle buff expirations
  useEffect(() => {
    const interval = setInterval(() => {
      setState((prev) => {
        let changed = false;
        const updates: Partial<StreetdeckState> = {};

        // Check veil expiration
        if (prev.veilActive && prev.veilExpiresAt && Date.now() >= prev.veilExpiresAt) {
          updates.veilActive = false;
          updates.veilExpiresAt = null;
          changed = true;
        }

        // Check smuggle slot expiration
        if (
          prev.smuggleSlotActive &&
          prev.smuggleSlotExpiresAt &&
          Date.now() >= prev.smuggleSlotExpiresAt
        ) {
          updates.smuggleSlotActive = false;
          updates.smuggleSlotExpiresAt = null;
          changed = true;
        }

        return changed ? { ...prev, ...updates } : prev;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const applyCommandResult = useCallback((result: CommandResult) => {
    if (!result.success || !result.sideEffects) return;

    result.sideEffects.forEach((effect) => {
      if (effect.type === "buff") {
        const buffName = effect.value as string;
        const durationMatch = effect.target?.match(/(\d+)s/);
        const duration = durationMatch ? parseInt(durationMatch[1], 10) * 1000 : 60000;

        setState((prev) => {
          if (buffName === "veil_active") {
            return {
              ...prev,
              veilActive: true,
              veilExpiresAt: Date.now() + duration,
            };
          }
          if (buffName === "smuggle_slot") {
            return {
              ...prev,
              smuggleSlotActive: true,
              smuggleSlotExpiresAt: Date.now() + duration,
              smuggleUsesRemaining: prev.smuggleUsesRemaining - 1,
            };
          }
          if (buffName === "aegis_construct") {
            return {
              ...prev,
              constructActive: true,
            };
          }
          return prev;
        });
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

  const consumeConstruct = useCallback(() => {
    setState((prev) => ({
      ...prev,
      constructActive: false,
    }));
  }, []);

  return {
    state,
    applyCommandResult,
    setCooldown,
    consumeConstruct,
  };
}

// =============================================================================
// Hook: useStreetdeckCommands
// =============================================================================

export function useStreetdeckCommands(
  playerClass: CyberdeckClass,
  deckState: StreetdeckState,
  traceLevel: number,
  creds: number,
  activeJobCount: number,
  onExecuteCommand?: (command: string, result: CommandResult) => void,
  applyCommandResult?: (result: CommandResult) => void
) {
  const executeClassCommand = useCallback(
    (commandName: string): CommandResult | null => {
      // Check if this is a class-specific command
      const cleanCommand = commandName.replace("/", "").toLowerCase();

      if (!isCommandAvailableForClass(cleanCommand, playerClass)) {
        return null; // Not a class command, let parent handle
      }

      const context: Tier1CommandContext = {
        playerClass,
        traceLevel,
        creds,
        hasActiveJobs: activeJobCount > 0,
        concurrentJobs: activeJobCount,
        cooldowns: deckState.cooldowns,
        usesRemaining: new Map([["smuggle", deckState.smuggleUsesRemaining]]),
        constructActive: deckState.constructActive,
        smuggleSlotActive: deckState.smuggleSlotActive,
        veilActive: deckState.veilActive,
      };

      const result = executeTier1Command(cleanCommand as Tier1Command, context);

      if (result.success && applyCommandResult) {
        applyCommandResult(result);
      }

      if (onExecuteCommand) {
        onExecuteCommand(commandName, result);
      }

      return result;
    },
    [
      playerClass,
      traceLevel,
      creds,
      activeJobCount,
      deckState,
      onExecuteCommand,
      applyCommandResult,
    ]
  );

  const getClassHelp = useCallback(() => {
    return getTier1HelpText(playerClass);
  }, [playerClass]);

  return {
    executeClassCommand,
    getClassHelp,
  };
}

// =============================================================================
// Component: StreetdeckBase
// =============================================================================

export function StreetdeckBase({
  variant,
  playerClass,
  traceLevel,
  creds,
  activeJobCount,
  onExecuteCommand,
  onStateChange,
  isJackedIn,
  children,
}: StreetdeckBaseProps) {
  const config = getDeckConfig(variant);
  const { state, applyCommandResult, setCooldown, consumeConstruct } =
    useStreetdeckState(playerClass);

  // Expose state changes to parent
  useEffect(() => {
    if (onStateChange) {
      onStateChange(state);
    }
  }, [state, onStateChange]);

  const { executeClassCommand, getClassHelp } = useStreetdeckCommands(
    playerClass,
    state,
    traceLevel,
    creds,
    activeJobCount,
    onExecuteCommand,
    applyCommandResult
  );

  // Calculate max concurrent jobs
  const maxJobs = state.smuggleSlotActive ? 2 : 1;

  return (
    <div
      className={`streetdeck ${config.theme.className}`}
      style={
        {
          "--deck-primary": config.theme.primary,
          "--deck-accent": config.theme.accent,
          "--deck-background": config.theme.background,
          "--deck-text": config.theme.text,
        } as React.CSSProperties
      }
    >
      {/* Deck Header */}
      <div className="streetdeck-header">
        <div className="streetdeck-name">
          <span className="streetdeck-icon">◈</span>
          {config.name}
        </div>
        <div className="streetdeck-status">
          {isJackedIn ? (
            <span className="status-online">● ONLINE</span>
          ) : (
            <span className="status-offline">○ OFFLINE</span>
          )}
        </div>
      </div>

      {/* Class-Specific Status Bar */}
      <div className="streetdeck-class-status">
        {playerClass === CyberdeckClass.Decker && (
          <DeckerStatusBar
            traceLevel={traceLevel}
            veilActive={state.veilActive}
            veilExpiresAt={state.veilExpiresAt}
          />
        )}
        {playerClass === CyberdeckClass.Fixer && (
          <FixerStatusBar
            creds={creds}
            smuggleActive={state.smuggleSlotActive}
            smuggleExpiresAt={state.smuggleSlotExpiresAt}
            smuggleUsesLeft={state.smuggleUsesRemaining}
          />
        )}
        {playerClass === CyberdeckClass.Architect && (
          <ArchitectStatusBar
            constructActive={state.constructActive}
            activeJobs={activeJobCount}
          />
        )}
      </div>

      {/* Job Slots Indicator */}
      <div className="streetdeck-slots">
        <span className="slots-label">Jobs:</span>
        <span className="slots-value">
          {activeJobCount}/{maxJobs}
        </span>
        {state.smuggleSlotActive && (
          <span className="slots-bonus">+1 smuggle</span>
        )}
      </div>

      {/* Main Content */}
      <div className="streetdeck-content">{children}</div>

      {/* Class Flavor */}
      <div className="streetdeck-flavor">
        <em>"{config.flavorText}"</em>
      </div>
    </div>
  );
}

// =============================================================================
// Status Bar Components
// =============================================================================

function DeckerStatusBar({
  traceLevel,
  veilActive,
  veilExpiresAt,
}: {
  traceLevel: number;
  veilActive: boolean;
  veilExpiresAt: number | null;
}) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!veilActive || !veilExpiresAt) {
      setRemaining(0);
      return;
    }

    const update = () => {
      const r = Math.max(0, Math.ceil((veilExpiresAt - Date.now()) / 1000));
      setRemaining(r);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [veilActive, veilExpiresAt]);

  const traceClass =
    traceLevel < 25
      ? "trace-low"
      : traceLevel < 50
        ? "trace-moderate"
        : traceLevel < 75
          ? "trace-high"
          : "trace-critical";

  return (
    <div className="class-status decker-status">
      <div className={`trace-indicator ${traceClass}`}>
        <span className="trace-label">TRACE:</span>
        <span className="trace-value">{traceLevel}%</span>
        <div
          className="trace-bar"
          style={{ width: `${traceLevel}%` }}
        />
      </div>
      {veilActive && (
        <div className="buff-indicator veil-active">
          VEIL [{remaining}s]
        </div>
      )}
    </div>
  );
}

function FixerStatusBar({
  creds,
  smuggleActive,
  smuggleExpiresAt,
  smuggleUsesLeft,
}: {
  creds: number;
  smuggleActive: boolean;
  smuggleExpiresAt: number | null;
  smuggleUsesLeft: number;
}) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!smuggleActive || !smuggleExpiresAt) {
      setRemaining(0);
      return;
    }

    const update = () => {
      const r = Math.max(0, Math.ceil((smuggleExpiresAt - Date.now()) / 1000));
      setRemaining(r);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [smuggleActive, smuggleExpiresAt]);

  return (
    <div className="class-status fixer-status">
      <div className="creds-indicator">
        <span className="creds-label">¥</span>
        <span className="creds-value">{creds.toLocaleString()}</span>
        <span className="creds-bonus">+15%</span>
      </div>
      <div className="smuggle-indicator">
        <span className="smuggle-label">SMUGGLE:</span>
        {smuggleActive ? (
          <span className="smuggle-active">ACTIVE [{remaining}s]</span>
        ) : (
          <span className="smuggle-uses">{smuggleUsesLeft}/3</span>
        )}
      </div>
    </div>
  );
}

function ArchitectStatusBar({
  constructActive,
  activeJobs,
}: {
  constructActive: boolean;
  activeJobs: number;
}) {
  return (
    <div className="class-status architect-status">
      <div className="construct-indicator">
        <span className="construct-label">AEGIS:</span>
        {constructActive ? (
          <span className="construct-active">◈ DEPLOYED</span>
        ) : (
          <span className="construct-inactive">○ READY</span>
        )}
      </div>
      <div className="defense-indicator">
        <span className="defense-label">DEFENSE:</span>
        <span className="defense-value">
          {constructActive ? "FORTIFIED" : "STANDARD"}
        </span>
      </div>
      {activeJobs > 0 && (
        <div className="retry-indicator">
          <span className="retry-label">+1 RETRY</span>
        </div>
      )}
    </div>
  );
}

export default StreetdeckBase;
