/**
 * Cyberdeck Progression System Types
 *
 * 9 variants across 3 tiers and 3 classes:
 * - Tier 1 (Streetdeck): Basic vibe-coding, single job, simple prompts
 * - Tier 2 (Rig Console): Multi-session, faction leadership, deeper integration
 * - Tier 3 (Mayor Terminal): Full TUI access, Overseer powers, parallel orchestration
 */

// =============================================================================
// Core Enums
// =============================================================================

/** Tier represents progression level */
export enum CyberdeckTier {
  /** Tier 1: Basic vibe-coding after onboarding capstone completion */
  Streetdeck = "streetdeck",
  /** Tier 2: Faction Mayor level, multi-job support */
  RigConsole = "rig_console",
  /** Tier 3: Overseer level, full TUI access */
  MayorTerminal = "mayor_terminal",
}

/** Class specialization chosen after onboarding capstone */
export enum CyberdeckClass {
  /** Stealth extraction, trace minimization */
  Decker = "decker",
  /** Economy optimization, resource management */
  Fixer = "fixer",
  /** Defensive operations, construct deployment */
  Architect = "architect",
}

/** Deck variant - combination of tier and class */
export enum DeckVariant {
  // Tier 1
  ShadowDeck = "shadow_deck", // Decker T1
  TradeDeck = "trade_deck", // Fixer T1
  GridDeck = "grid_deck", // Architect T1
  // Tier 2
  BreachConsole = "breach_console", // Decker T2
  SmugglerConsole = "smuggler_console", // Fixer T2
  ConstructConsole = "construct_console", // Architect T2
  // Tier 3
  PhantomTerminal = "phantom_terminal", // Decker T3
  SyndicateTerminal = "syndicate_terminal", // Fixer T3
  AegisTerminal = "aegis_terminal", // Architect T3
}

/** Player's current deck status */
export type JackStatus = "offline" | "online" | "combat";

// =============================================================================
// Program & Module Types
// =============================================================================

/** A program that can be installed on a cyberdeck */
export interface Program {
  id: string;
  name: string;
  description: string;
  tier: CyberdeckTier;
  class?: CyberdeckClass; // undefined = universal
  effect: ProgramEffect;
  cooldown?: number; // seconds, if applicable
  uses?: number; // limited uses per run, if applicable
}

/** Effect types for programs */
export interface ProgramEffect {
  type:
    | "trace_reduction"
    | "cred_bonus"
    | "failure_protection"
    | "extra_slot"
    | "job_modifier"
    | "grid_modifier"
    | "stealth"
    | "economy"
    | "defense";
  value: number; // percentage or flat value depending on type
  duration?: number; // seconds, if temporary
}

/** A module that extends deck capabilities (Tier 2+) */
export interface Module {
  id: string;
  name: string;
  description: string;
  tier: CyberdeckTier;
  class?: CyberdeckClass;
  capabilities: ModuleCapability[];
  passive?: ModulePassive;
}

/** What a module enables */
export interface ModuleCapability {
  command: string;
  description: string;
}

/** Passive bonus from a module */
export interface ModulePassive {
  type: string;
  value: number;
  description: string;
}

// =============================================================================
// Command Types
// =============================================================================

/** Command result from execution */
export interface CommandResult {
  success: boolean;
  output?: string;
  error?: string;
  sideEffects?: CommandSideEffect[];
}

/** Side effects from command execution */
export interface CommandSideEffect {
  type: "trace" | "creds" | "reputation" | "job_state" | "construct" | "buff" | "defense";
  value: number | string;
  target?: string;
}

/** A deck command definition */
export interface DeckCommand {
  /** Command name (e.g., "/veil") */
  name: string;
  /** Alternative command names */
  aliases: string[];
  /** Minimum tier required */
  tier: CyberdeckTier;
  /** Class restriction (undefined = universal) */
  class?: CyberdeckClass;
  /** Help text shown in /help */
  help: string;
  /** Full usage description */
  usage: string;
  /** Whether this command requires TUI (Tier 3 only) */
  requiresTUI?: boolean;
}

// =============================================================================
// Deck Configuration Types
// =============================================================================

/** UI theme for a deck variant */
export interface DeckTheme {
  /** Primary color (hex) */
  primary: string;
  /** Accent color (hex) */
  accent: string;
  /** Background tint */
  background: string;
  /** Text color */
  text: string;
  /** Theme name for CSS class */
  className: string;
}

/** Capabilities available at each tier */
export interface TierCapabilities {
  maxConcurrentJobs: number;
  canCreateTeams: boolean;
  canUseFormulas: boolean;
  hasUnrestrictedPrompts: boolean;
  hasTUIAccess: boolean;
  maxFixerContacts: number;
  canManageConvoys: boolean;
  hasOverseerPowers: boolean;
}

/** Passive bonuses for a deck variant */
export interface DeckPassives {
  traceModifier: number; // percentage, negative = reduction
  credModifier: number; // percentage, positive = bonus
  failureProtection: number; // extra retries
  extraSlots: number; // additional loadout slots
  special?: string; // description of unique passive
}

/** Faction integration for Tier 2+ */
export interface FactionIntegration {
  factionId: string;
  mayorContact: string;
  refineryAccess: string;
  witnessReports: string;
  dogsNetwork: string;
  personalCrew?: string[]; // Tier 3 only
}

/** Full configuration for a deck variant */
export interface CyberdeckConfig {
  variant: DeckVariant;
  tier: CyberdeckTier;
  class: CyberdeckClass;
  name: string;
  flavorText: string;
  theme: DeckTheme;
  capabilities: TierCapabilities;
  passives: DeckPassives;
  startingPrograms: string[]; // Program IDs
  uniqueModules: string[]; // Module IDs (Tier 2+)
  uniqueCommands: string[]; // Command names
  factionIntegration?: FactionIntegration; // Tier 2+
  tuiMode?: string; // Tier 3 only - TUI display mode name
  tuiPanels?: string[]; // Tier 3 only - available TUI panels
}

// =============================================================================
// Player State Types
// =============================================================================

/** Current player deck state */
export interface PlayerDeckState {
  /** Highest unlocked tier */
  unlockedTier: CyberdeckTier;
  /** Selected class (chosen at Q003) */
  selectedClass: CyberdeckClass;
  /** Currently active programs */
  activePrograms: Program[];
  /** Installed modules */
  installedModules: Module[];
  /** Current jack status */
  jackStatus: JackStatus;
  /** Number of currently running jobs */
  concurrentJobs: number;
  /** Maximum concurrent jobs for current deck */
  maxConcurrentJobs: number;
  /** Current deck variant in use */
  activeDeckVariant: DeckVariant;
  /** Accumulated trace level */
  traceLevel: number;
  /** Available creds */
  creds: number;
  /** Faction reputation (for unlock checks) */
  factionReputation: number;
  /** Whether player is Mayor (Tier 2 unlock) */
  isMayor: boolean;
  /** Whether player is Overseer (Tier 3 unlock) */
  isOverseer: boolean;
}

// =============================================================================
// Unlock Requirements
// =============================================================================

/** Requirements to unlock a tier */
export interface TierUnlockRequirements {
  tier: CyberdeckTier;
  questCompleted?: string; // Quest ID
  factionReputation?: number;
  creds?: number;
  isMayor?: boolean;
  isOverseer?: boolean;
  allNPCsRecruited?: boolean;
  description: string;
}

/** Tier unlock requirements */
export const TIER_UNLOCK_REQUIREMENTS: TierUnlockRequirements[] = [
  {
    tier: CyberdeckTier.Streetdeck,
    questCompleted: "onboard-retrieve-token",
    description: "Complete onboarding capstone (Class Selection) and purchase from vendor",
  },
  {
    tier: CyberdeckTier.RigConsole,
    isMayor: true,
    factionReputation: 50,
    creds: 5000,
    description:
      "Become faction Mayor (Chapter 4), 50+ reputation, 5,000 creds",
  },
  {
    tier: CyberdeckTier.MayorTerminal,
    isOverseer: true,
    factionReputation: 100,
    creds: 25000,
    allNPCsRecruited: true,
    description:
      "Complete main questline (become Overseer), 100 reputation, 25,000 creds, all NPCs recruited",
  },
];

// =============================================================================
// Utility Types
// =============================================================================

/** Get deck variant from tier and class */
export function getDeckVariant(
  tier: CyberdeckTier,
  deckClass: CyberdeckClass
): DeckVariant {
  const variantMap: Record<CyberdeckTier, Record<CyberdeckClass, DeckVariant>> =
    {
      [CyberdeckTier.Streetdeck]: {
        [CyberdeckClass.Decker]: DeckVariant.ShadowDeck,
        [CyberdeckClass.Fixer]: DeckVariant.TradeDeck,
        [CyberdeckClass.Architect]: DeckVariant.GridDeck,
      },
      [CyberdeckTier.RigConsole]: {
        [CyberdeckClass.Decker]: DeckVariant.BreachConsole,
        [CyberdeckClass.Fixer]: DeckVariant.SmugglerConsole,
        [CyberdeckClass.Architect]: DeckVariant.ConstructConsole,
      },
      [CyberdeckTier.MayorTerminal]: {
        [CyberdeckClass.Decker]: DeckVariant.PhantomTerminal,
        [CyberdeckClass.Fixer]: DeckVariant.SyndicateTerminal,
        [CyberdeckClass.Architect]: DeckVariant.AegisTerminal,
      },
    };

  return variantMap[tier][deckClass];
}

/** Check if a player meets unlock requirements for a tier */
export function canUnlockTier(
  requirements: TierUnlockRequirements,
  playerState: Partial<PlayerDeckState> & {
    questsCompleted?: string[];
    allNPCsRecruited?: boolean;
  }
): boolean {
  if (
    requirements.questCompleted &&
    !playerState.questsCompleted?.includes(requirements.questCompleted)
  ) {
    return false;
  }
  if (
    requirements.factionReputation &&
    (playerState.factionReputation ?? 0) < requirements.factionReputation
  ) {
    return false;
  }
  if (requirements.creds && (playerState.creds ?? 0) < requirements.creds) {
    return false;
  }
  if (requirements.isMayor && !playerState.isMayor) {
    return false;
  }
  if (requirements.isOverseer && !playerState.isOverseer) {
    return false;
  }
  if (requirements.allNPCsRecruited && !playerState.allNPCsRecruited) {
    return false;
  }
  return true;
}

/** Get tier display name */
export function getTierDisplayName(tier: CyberdeckTier): string {
  const names: Record<CyberdeckTier, string> = {
    [CyberdeckTier.Streetdeck]: "Streetdeck",
    [CyberdeckTier.RigConsole]: "Rig Console",
    [CyberdeckTier.MayorTerminal]: "Mayor Terminal",
  };
  return names[tier];
}

/** Get class display name */
export function getClassDisplayName(deckClass: CyberdeckClass): string {
  const names: Record<CyberdeckClass, string> = {
    [CyberdeckClass.Decker]: "Decker",
    [CyberdeckClass.Fixer]: "Fixer",
    [CyberdeckClass.Architect]: "Architect",
  };
  return names[deckClass];
}
