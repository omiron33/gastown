// src/app/cards/index.ts
// Barrel exports for card system

// Types
export * from "./types";

// Card registry
export {
  getCard,
  getAllCards,
  getCardsByType,
  getCardsByRarity,
  getCardsByKeywords,
  getStarterDeck,
  getRegistrySize,
  STARTER_DECK_CARD_IDS,
} from "./cardRegistry";

// Effects
export * from "./effects";

// Hand management
export {
  createDeckState,
  drawCards,
  drawToHandSize,
  drawStartingHand,
  discardCard,
  discardToHandSize,
  discardHand,
  playCard,
  exhaustCard,
  getCardForInstance,
  getHandWithDefinitions,
  getDrawPileSize,
  getDiscardPileSize,
  getTotalDeckSize,
  handHasCardType,
  getPlayableCards,
  startRound,
  endRound,
  resetDeck,
} from "./handManager";

// Deck building
export {
  EQUIPMENT_SLOTS,
  type EquipmentSlot,
  type EquipmentItem,
  type EquippedItems,
  getEquipment,
  buildDeckFromEquipment,
  getStarterEquipment,
  buildStarterDeck,
  validateDeck,
  getDeckSummary,
  createEmptyEquipment,
  equipItem,
  unequipSlot,
  getEquippedItemIds,
  buildDeckFromEquipped,
} from "./deckBuilder";
