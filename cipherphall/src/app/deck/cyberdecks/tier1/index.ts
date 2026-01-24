/**
 * Tier 1 Streetdeck Exports
 *
 * Three variants for the three player classes:
 * - ShadowDeck (Decker): Stealth extraction, trace minimization
 * - TradeDeck (Fixer): Economy optimization, resource management
 * - GridDeck (Architect): Defensive operations, construct deployment
 */

// Components
export { ShadowDeck, getStealthPromptSuggestions, addStealthContext } from "./ShadowDeck";
export type { ShadowDeckProps } from "./ShadowDeck";

export { TradeDeck, getBarterPromptSuggestions, addBarterContext, calculateFixerBonus } from "./TradeDeck";
export type { TradeDeckProps } from "./TradeDeck";

export { GridDeck, getDefensivePromptSuggestions, addDefensiveContext, shouldAbsorbFailure } from "./GridDeck";
export type { GridDeckProps } from "./GridDeck";

// Base component
export {
  StreetdeckBase,
  useStreetdeckState,
  useStreetdeckCommands,
} from "./StreetdeckBase";
export type { StreetdeckBaseProps, StreetdeckState } from "./StreetdeckBase";

// Commands
export {
  executeTier1Command,
  executeVeil,
  executeTrace,
  executeSmuggle,
  executeCreds,
  executeAegis,
  executeGrid,
  isCommandAvailableForClass,
  getTier1HelpText,
} from "./commands";
export type { Tier1CommandContext, Tier1Command } from "./commands";
