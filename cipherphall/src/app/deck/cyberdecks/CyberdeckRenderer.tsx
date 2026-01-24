/**
 * CyberdeckRenderer - Dynamic Cyberdeck Component
 *
 * Renders the appropriate cyberdeck UI based on player progression:
 * - Tier 1: Streetdeck (ShadowDeck, TradeDeck, GridDeck)
 * - Tier 2: Rig Console (BreachConsole, SmugglerConsole, ConstructConsole)
 * - Tier 3: Mayor Terminal (PhantomTerminal, SyndicateTerminal, AegisTerminal)
 */

import React from "react";
import { CyberdeckTier, CyberdeckClass, DeckVariant, CommandResult } from "./types";
import { useCyberdeckProgression } from "./useCyberdeckProgression";
import { useDeckProgressionStore } from "./progressionStore";

// Tier 1 imports
import { ShadowDeck, TradeDeck, GridDeck } from "./tier1";

// Tier 2 imports
import { BreachConsole, SmugglerConsole, ConstructConsole } from "./tier2";

// Tier 3 imports
import { PhantomTerminal, SyndicateTerminal, AegisTerminal } from "./tier3";
import { TUIState } from "./tier3/tuiBridge";

// =============================================================================
// Types
// =============================================================================

export interface CyberdeckRendererProps {
  /** Callback when a command is executed */
  onExecuteCommand?: (command: string, result: CommandResult) => void;
  /** Callback when TUI state changes (Tier 3 only) */
  onTUIStateChange?: (state: TUIState) => void;
  /** Children to render inside the terminal */
  children?: React.ReactNode;
  /** Optional className for the container */
  className?: string;
  /** Show admin panel to switch classes/tiers */
  showAdminPanel?: boolean;
}

// =============================================================================
// Admin Panel Component
// =============================================================================

function DeckAdminPanel() {
  const selectedClass = useDeckProgressionStore((state) => state.selectedClass);
  const unlockedTier = useDeckProgressionStore((state) => state.unlockedTier);
  const selectClass = useDeckProgressionStore((state) => state.selectClass);
  const setTier = useDeckProgressionStore((state) => state.setTier);

  const classes: { key: CyberdeckClass; label: string }[] = [
    { key: CyberdeckClass.Decker, label: "DCK" },
    { key: CyberdeckClass.Fixer, label: "FIX" },
    { key: CyberdeckClass.Architect, label: "ARC" },
  ];

  const tiers: { key: CyberdeckTier; label: string }[] = [
    { key: CyberdeckTier.Streetdeck, label: "T1" },
    { key: CyberdeckTier.RigConsole, label: "T2" },
    { key: CyberdeckTier.MayorTerminal, label: "T3" },
  ];

  return (
    <div className="deck-admin-panel">
      <span>CLASS:</span>
      {classes.map((c) => (
        <button
          key={c.key}
          className={selectedClass === c.key ? "active" : ""}
          onClick={() => selectClass(c.key)}
        >
          {c.label}
        </button>
      ))}
      <div className="tier-select">
        <span>TIER:</span>
        {tiers.map((t) => (
          <button
            key={t.key}
            className={unlockedTier === t.key ? "active" : ""}
            onClick={() => setTier(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// Component
// =============================================================================

export function CyberdeckRenderer({
  onExecuteCommand,
  onTUIStateChange,
  children,
  className,
  showAdminPanel = true, // Default to true for dev mode
}: CyberdeckRendererProps) {
  const {
    activeDeckVariant,
    unlockedTier,
    isJackedIn,
    traceLevel,
    creds,
    activeJobs,
    convoys,
    roster,
    faction,
    isDeckUnlocked,
  } = useCyberdeckProgression();

  // If no deck is unlocked, show placeholder
  if (!isDeckUnlocked || !activeDeckVariant) {
    return (
      <div className={`cyberdeck-locked ${className ?? ""}`}>
        {showAdminPanel && <DeckAdminPanel />}
        <div className="locked-message">
          <div className="locked-icon">◇</div>
          <div className="locked-title">CYBERDECK LOCKED</div>
          <div className="locked-description">
            Complete Q003 (Class Selection) to unlock your cyberdeck.
          </div>
        </div>
      </div>
    );
  }

  // Format faction data for components
  const factionData = {
    id: faction.id ?? "",
    name: getFactionName(faction.id),
    territory: getFactionTerritory(faction.id),
    resources: Math.floor(creds * 0.1),
    mayorContact: getFactionMayor(faction.id),
    reputation: faction.reputation,
  };

  // Render based on tier and variant
  const adminPanel = showAdminPanel ? <DeckAdminPanel /> : null;

  switch (unlockedTier) {
    case CyberdeckTier.Streetdeck:
      return renderTier1(activeDeckVariant, {
        traceLevel,
        creds,
        activeJobs,
        isJackedIn,
        onExecuteCommand,
        children,
        className,
        adminPanel,
      });

    case CyberdeckTier.RigConsole:
      return renderTier2(activeDeckVariant, {
        traceLevel,
        creds,
        activeJobs,
        isJackedIn,
        faction: factionData,
        onExecuteCommand,
        children,
        className,
        adminPanel,
      });

    case CyberdeckTier.MayorTerminal:
      return renderTier3(activeDeckVariant, {
        traceLevel,
        creds,
        activeJobs,
        convoys,
        roster,
        isJackedIn,
        faction: factionData,
        onExecuteCommand,
        onTUIStateChange,
        children,
        className,
        adminPanel,
      });

    default:
      return null;
  }
}

// =============================================================================
// Tier Renderers
// =============================================================================

interface Tier1Props {
  traceLevel: number;
  creds: number;
  activeJobs: { id: string; status: string; prompt?: string }[];
  isJackedIn: boolean;
  onExecuteCommand?: (command: string, result: CommandResult) => void;
  children?: React.ReactNode;
  className?: string;
  adminPanel?: React.ReactNode;
}

function renderTier1(variant: DeckVariant, props: Tier1Props) {
  const {
    traceLevel,
    creds,
    activeJobs,
    isJackedIn,
    onExecuteCommand,
    children,
    className,
    adminPanel,
  } = props;

  const commonProps = {
    traceLevel,
    creds,
    activeJob: activeJobs[0] ?? null,
    activeJobCount: activeJobs.length,
    isJackedIn,
    onExecuteCommand,
    children,
  };

  const containerClass = `cyberdeck-container tier-1 ${className ?? ""}`;

  switch (variant) {
    case DeckVariant.ShadowDeck:
      return (
        <div className={containerClass}>
          {adminPanel}
          <ShadowDeck {...commonProps} />
        </div>
      );

    case DeckVariant.TradeDeck:
      return (
        <div className={containerClass}>
          {adminPanel}
          <TradeDeck {...commonProps} />
        </div>
      );

    case DeckVariant.GridDeck:
      return (
        <div className={containerClass}>
          {adminPanel}
          <GridDeck {...commonProps} />
        </div>
      );

    default:
      return null;
  }
}

interface Tier2Props {
  traceLevel: number;
  creds: number;
  activeJobs: { id: string; status: string; prompt?: string }[];
  isJackedIn: boolean;
  faction: {
    id: string;
    mayorContact: string;
    reputation: number;
  };
  onExecuteCommand?: (command: string, result: CommandResult) => void;
  children?: React.ReactNode;
  className?: string;
  adminPanel?: React.ReactNode;
}

function renderTier2(variant: DeckVariant, props: Tier2Props) {
  const {
    traceLevel,
    creds,
    activeJobs,
    isJackedIn,
    faction,
    onExecuteCommand,
    children,
    className,
    adminPanel,
  } = props;

  const commonProps = {
    traceLevel,
    creds,
    activeJobs,
    isJackedIn,
    faction,
    onExecuteCommand,
    children,
  };

  const containerClass = `cyberdeck-container tier-2 ${className ?? ""}`;

  switch (variant) {
    case DeckVariant.BreachConsole:
      return (
        <div className={containerClass}>
          {adminPanel}
          <BreachConsole {...commonProps} />
        </div>
      );

    case DeckVariant.SmugglerConsole:
      return (
        <div className={containerClass}>
          {adminPanel}
          <SmugglerConsole {...commonProps} />
        </div>
      );

    case DeckVariant.ConstructConsole:
      return (
        <div className={containerClass}>
          {adminPanel}
          <ConstructConsole {...commonProps} />
        </div>
      );

    default:
      return null;
  }
}

interface Tier3Props {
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
  className?: string;
  adminPanel?: React.ReactNode;
}

function renderTier3(variant: DeckVariant, props: Tier3Props) {
  const {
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
    className,
    adminPanel,
  } = props;

  const commonProps = {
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
  };

  const containerClass = `cyberdeck-container tier-3 ${className ?? ""}`;

  switch (variant) {
    case DeckVariant.PhantomTerminal:
      return (
        <div className={containerClass}>
          {adminPanel}
          <PhantomTerminal {...commonProps} />
        </div>
      );

    case DeckVariant.SyndicateTerminal:
      return (
        <div className={containerClass}>
          {adminPanel}
          <SyndicateTerminal {...commonProps} />
        </div>
      );

    case DeckVariant.AegisTerminal:
      return (
        <div className={containerClass}>
          {adminPanel}
          <AegisTerminal {...commonProps} />
        </div>
      );

    default:
      return null;
  }
}

// =============================================================================
// Helper Functions
// =============================================================================

function getFactionName(factionId: string | null): string {
  const names: Record<string, string> = {
    syndicate: "The Syndicate",
    "iron-hand": "The Iron Hand",
    circuit: "The Circuit",
  };
  return names[factionId ?? ""] ?? "Unknown Faction";
}

function getFactionTerritory(factionId: string | null): string[] {
  const territories: Record<string, string[]> = {
    syndicate: ["Downtown", "Docks", "Industrial"],
    "iron-hand": ["Docks", "Warehouse District", "Black Market"],
    circuit: ["Server Farm", "Power Grid", "Data Center"],
  };
  return territories[factionId ?? ""] ?? [];
}

function getFactionMayor(factionId: string | null): string {
  const mayors: Record<string, string> = {
    syndicate: "Silas Grey",
    "iron-hand": "Vex Lumen",
    circuit: "Dr. Node",
  };
  return mayors[factionId ?? ""] ?? "Unknown";
}

export default CyberdeckRenderer;
