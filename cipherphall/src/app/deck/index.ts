// src/app/deck/index.ts
// The Deck - Cyberdeck Console UI exports

export { DeckProvider, useDeck } from "./DeckContext";
export type {
  MatrixLine,
  MatrixLineType,
  JackStatus,
  FixerType,
  DeckState,
} from "./DeckContext";

export { TheDeck } from "./TheDeck";
export { MatrixStream } from "./MatrixStream";
export { CommandLine } from "./CommandLine";
export { DeckPopup } from "./DeckPopup";
export type { DeckPopupProps } from "./DeckPopup";
export { PersonaIcon, generatePersona } from "./PersonaIcon";
export type { RunnerMetatype, RunnerClass, RunnerStatus, PersonaIconProps } from "./PersonaIcon";
export { useDeckSounds } from "./useDeckSounds";
export type { DeckSoundType } from "./useDeckSounds";

// Cyberdeck Progression System (9 variants across 3 tiers and 3 classes)
export {
  // Core enums
  CyberdeckTier,
  CyberdeckClass,
  DeckVariant,
  // Registry access
  CYBERDECK_REGISTRY,
  getDeckConfig,
  getDeckConfigByTierAndClass,
  getAvailableCommands,
  getDecksByTier,
  getDecksByClass,
  getDeckVariant,
  // Unlock utilities
  TIER_UNLOCK_REQUIREMENTS,
  canUnlockTier,
  getTierDisplayName,
  getClassDisplayName,
} from "./cyberdecks";
export type {
  CyberdeckConfig,
  DeckCommand,
  DeckTheme,
  DeckPassives,
  TierCapabilities,
  PlayerDeckState,
  TierUnlockRequirements,
  Program,
  Module,
} from "./cyberdecks";
