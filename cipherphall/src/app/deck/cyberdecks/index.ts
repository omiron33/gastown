/**
 * Cyberdeck Progression System
 *
 * A 9-variant cyberdeck system with 3 tiers and 3 classes:
 *
 * TIER 1 - STREETDECKS (after onboarding capstone):
 *   - Shadow Deck (Decker): Stealth extraction, trace minimization
 *   - Trade Deck (Fixer): Economy optimization, resource management
 *   - Grid Deck (Architect): Defensive operations, construct deployment
 *
 * TIER 2 - RIG CONSOLES (faction Mayor):
 *   - Breach Console (Decker): Multi-vector infiltration, parallel stealth
 *   - Smuggler Console (Fixer): Logistics optimization, route management
 *   - Construct Console (Architect): Grid shaping, defensive orchestration
 *
 * TIER 3 - MAYOR TERMINALS (Overseer):
 *   - Phantom Terminal (Decker): Total information control, TUI access
 *   - Syndicate Terminal (Fixer): Total economic control, TUI access
 *   - Aegis Terminal (Architect): Total grid control, TUI access
 *
 * @example
 * ```tsx
 * import {
 *   CyberdeckTier,
 *   CyberdeckClass,
 *   getDeckVariant,
 *   getDeckConfig,
 *   getAvailableCommands,
 * } from "@/app/deck/cyberdecks";
 *
 * // Get the variant for a Decker at Tier 2
 * const variant = getDeckVariant(CyberdeckTier.RigConsole, CyberdeckClass.Decker);
 * // => DeckVariant.BreachConsole
 *
 * // Get full configuration
 * const config = getDeckConfig(variant);
 * console.log(config.name); // "Breach Console"
 * console.log(config.flavorText); // "You see the Matrix differently now..."
 *
 * // Get available commands for this deck
 * const commands = getAvailableCommands(variant);
 * commands.forEach(cmd => console.log(cmd.name, cmd.help));
 * ```
 */

// =============================================================================
// Type Exports
// =============================================================================

export {
  // Core enums
  CyberdeckTier,
  CyberdeckClass,
  DeckVariant,

  // Program & Module types
  type Program,
  type ProgramEffect,
  type Module,
  type ModuleCapability,
  type ModulePassive,

  // Command types
  type CommandResult,
  type CommandSideEffect,
  type DeckCommand,

  // Configuration types
  type DeckTheme,
  type TierCapabilities,
  type DeckPassives,
  type FactionIntegration,
  type CyberdeckConfig,

  // Player state types
  type JackStatus,
  type PlayerDeckState,

  // Unlock types
  type TierUnlockRequirements,
  TIER_UNLOCK_REQUIREMENTS,

  // Utility functions
  getDeckVariant,
  canUnlockTier,
  getTierDisplayName,
  getClassDisplayName,
} from "./types";

// =============================================================================
// Registry Exports
// =============================================================================

export {
  // Data stores
  PROGRAMS,
  MODULES,
  COMMANDS,
  CYBERDECK_REGISTRY,

  // Access functions
  getDeckConfig,
  getDeckConfigByTierAndClass,
  getAvailableCommands,
  getDecksByTier,
  getDecksByClass,
  getProgram,
  getModule,
  getCommand,
} from "./registry";

// =============================================================================
// Tier 1: Streetdeck Exports
// =============================================================================

export {
  // Components
  ShadowDeck,
  TradeDeck,
  GridDeck,
  StreetdeckBase,

  // Hooks
  useStreetdeckState,
  useStreetdeckCommands,

  // Prompt utilities
  getStealthPromptSuggestions,
  addStealthContext,
  getBarterPromptSuggestions,
  addBarterContext,
  calculateFixerBonus,
  getDefensivePromptSuggestions,
  addDefensiveContext,
  shouldAbsorbFailure,

  // Commands
  executeTier1Command,
  executeVeil,
  executeTrace,
  executeSmuggle,
  executeCreds,
  executeAegis,
  executeGrid,
  isCommandAvailableForClass,
  getTier1HelpText,
} from "./tier1";

export type {
  ShadowDeckProps,
  TradeDeckProps,
  GridDeckProps,
  StreetdeckBaseProps,
  StreetdeckState,
  Tier1CommandContext,
  Tier1Command,
} from "./tier1";

// =============================================================================
// Tier 2: Rig Console Exports
// =============================================================================

export {
  // Components
  BreachConsole,
  SmugglerConsole,
  ConstructConsole,
  RigConsoleBase,

  // Hooks
  useRigConsoleState,

  // Commands
  executeTier2Command,
  executeTeam,
  executeFormula,
  executeCache,
  executeRetry,
  executePhantom,
  executeBreach,
  executeGhost,
  executeMask,
  executeRoute,
  executeFence,
  executeContract,
  executeBribe,
  executeConstruct,
  executeFortify,
  executeStabilize,
  executeGridShape,
  getTier2HelpText,
} from "./tier2";

export type {
  BreachConsoleProps,
  SmugglerConsoleProps,
  ConstructConsoleProps,
  RigConsoleBaseProps,
  RigConsoleState,
  Tier2CommandContext,
  Tier2Command,
} from "./tier2";

// =============================================================================
// Tier 3: Mayor Terminal Exports
// =============================================================================

export {
  // Components
  PhantomTerminal,
  SyndicateTerminal,
  AegisTerminal,
  MayorTerminalBase,

  // Hooks
  useMayorTerminalState,

  // TUI Bridge
  TUIBridge,
  createTUIBridge,

  // Commands
  executeTier3Command,
  executeConvoy,
  executeRoster,
  executeMolecule,
  executeGate,
  executeMail,
  executeOverseerPhantom,
  executeDataDive,
  executeShadowNet,
  executeOverseerMarket,
  executeSupplyChain,
  executeContractEmpire,
  executeOverseerGrid,
  executeConstructLegion,
  executeTranscendLink,
  getTier3HelpText,
} from "./tier3";

export type {
  PhantomTerminalProps,
  SyndicateTerminalProps,
  AegisTerminalProps,
  MayorTerminalBaseProps,
  MayorTerminalState,
  TUIBridgeConfig,
  TUIState,
  ConvoyStatus,
  TUICommandResult,
  UseTUIBridgeReturn,
  Tier3CommandContext,
  Tier3Command,
} from "./tier3";

// =============================================================================
// Progression System Exports
// =============================================================================

export {
  // Store
  useDeckProgressionStore,

  // Selectors
  selectActiveDeckVariant,
  selectUnlockedTier,
  selectSelectedClass,
  selectIsDeckUnlocked,
  selectJackStatus,
  selectActiveJobs,
  selectConvoys,
  selectRoster,
  selectIsMayor,
  selectIsOverseer,
  selectFactionInfo,
} from "./progressionStore";

export type {
  DeckProgressionState,
  DeckProgressionActions,
  DeckProgressionStore,
} from "./progressionStore";

export {
  useCyberdeckProgression,
} from "./useCyberdeckProgression";

export type {
  CyberdeckProgressionState,
  CyberdeckProgressionActions,
  UseCyberdeckProgression,
} from "./useCyberdeckProgression";

export {
  CyberdeckRenderer,
} from "./CyberdeckRenderer";

export type {
  CyberdeckRendererProps,
} from "./CyberdeckRenderer";

// =============================================================================
// Deck Image Generation Exports
// =============================================================================

export {
  DECK_IMAGE_STYLE_PREFIX,
  DECK_IMAGE_PROMPTS,
  buildDeckImagePrompt,
  getDeckPromptsByTier,
  getDeckPromptsByClass,
  getDefaultDeckImageSettings,
} from "./deckImagePrompts";

export type {
  DeckImagePrompt,
  DeckImageSettings,
} from "./deckImagePrompts";
