// src/app/state/cardStore.ts
// Zustand store for card and deck state

// @ts-nocheck
import create from "zustand";
import type {
  Card,
  CardInstance,
  DeckState,
  DeckConfig,
} from "../cards/types";
import { DEFAULT_DECK_CONFIG } from "../cards/types";
import {
  createDeckState,
  drawCards,
  drawStartingHand,
  discardCard,
  discardToHandSize,
  playCard,
  exhaustCard,
  startRound,
  endRound,
  getHandWithDefinitions,
  getPlayableCards,
} from "../cards/handManager";
import {
  buildStarterDeck,
  type EquippedItems,
  buildDeckFromEquipped,
} from "../cards/deckBuilder";

// ============================================================================
// Store State Types
// ============================================================================

type CardStoreState = {
  /** Current deck state (draw/hand/discard/exhaust piles) */
  deckState: DeckState | null;

  /** Deck configuration */
  deckConfig: DeckConfig;

  /** Currently selected card in hand (for playing) */
  selectedCardId: string | null;

  /** Card being previewed (hover) */
  previewCardId: string | null;

  /** Whether deck has been initialized for current combat */
  isInitialized: boolean;

  /** Last played card (for animation) */
  lastPlayedCard: CardInstance | null;

  /** Equipped items (determines deck composition) */
  equippedItems: EquippedItems;
};

type CardStoreActions = {
  /** Initialize deck for combat */
  initializeDeck: (cardIds?: string[]) => void;

  /** Reset deck state */
  resetDeck: () => void;

  /** Draw cards from deck */
  drawCards: (count: number) => CardInstance[];

  /** Draw starting hand */
  drawStartingHand: () => CardInstance[];

  /** Discard a card from hand */
  discardCard: (instanceId: string) => void;

  /** Play a card from hand */
  playCard: (instanceId: string) => CardInstance | null;

  /** Exhaust a card */
  exhaustCard: (instanceId: string) => void;

  /** Start of round (draw phase) */
  startRound: () => CardInstance[];

  /** End of round (discard to hand size) */
  endRound: (cardsToKeep?: string[]) => void;

  /** Select a card in hand */
  selectCard: (instanceId: string | null) => void;

  /** Preview a card (hover) */
  previewCard: (instanceId: string | null) => void;

  /** Update equipped items */
  setEquippedItems: (items: EquippedItems) => void;

  /** Get hand with card definitions */
  getHand: () => Array<{ instance: CardInstance; card: Card }>;

  /** Get playable cards */
  getPlayableCards: () => CardInstance[];
};

// ============================================================================
// Default State
// ============================================================================

const DEFAULT_STATE: CardStoreState = {
  deckState: null,
  deckConfig: DEFAULT_DECK_CONFIG,
  selectedCardId: null,
  previewCardId: null,
  isInitialized: false,
  lastPlayedCard: null,
  equippedItems: {},
};

// ============================================================================
// Store
// ============================================================================

export const useCardStore = create((set, get) => ({
  // State
  ...DEFAULT_STATE,

  // Actions
  initializeDeck: (cardIds) => {
    const ids = cardIds ?? buildStarterDeck();
    const deckState = createDeckState(ids);
    set({
      deckState,
      isInitialized: true,
      selectedCardId: null,
      previewCardId: null,
      lastPlayedCard: null,
    });
  },

  resetDeck: () => {
    set({
      deckState: null,
      isInitialized: false,
      selectedCardId: null,
      previewCardId: null,
      lastPlayedCard: null,
    });
  },

  drawCards: (count) => {
    const { deckState, deckConfig } = get();
    if (!deckState) return [];

    const { newState, drawnCards } = drawCards(deckState, count, deckConfig);
    set({ deckState: newState });
    return drawnCards;
  },

  drawStartingHand: () => {
    const { deckState, deckConfig } = get();
    if (!deckState) return [];

    const { newState, drawnCards } = drawStartingHand(deckState, deckConfig);
    set({ deckState: newState });
    return drawnCards;
  },

  discardCard: (instanceId) => {
    const { deckState } = get();
    if (!deckState) return;

    const newState = discardCard(deckState, instanceId);
    set({
      deckState: newState,
      selectedCardId:
        get().selectedCardId === instanceId ? null : get().selectedCardId,
    });
  },

  playCard: (instanceId) => {
    const { deckState } = get();
    if (!deckState) return null;

    const { newState, playedCard } = playCard(deckState, instanceId);
    set({
      deckState: newState,
      selectedCardId: null,
      lastPlayedCard: playedCard,
    });
    return playedCard;
  },

  exhaustCard: (instanceId) => {
    const { deckState } = get();
    if (!deckState) return;

    const newState = exhaustCard(deckState, instanceId);
    set({ deckState: newState });
  },

  startRound: () => {
    const { deckState, deckConfig } = get();
    if (!deckState) return [];

    const { newState, drawnCards } = startRound(deckState, deckConfig);
    set({ deckState: newState });
    return drawnCards;
  },

  endRound: (cardsToKeep) => {
    const { deckState, deckConfig } = get();
    if (!deckState) return;

    const newState = endRound(deckState, deckConfig, cardsToKeep);
    set({ deckState: newState, selectedCardId: null });
  },

  selectCard: (instanceId) => {
    set({ selectedCardId: instanceId });
  },

  previewCard: (instanceId) => {
    set({ previewCardId: instanceId });
  },

  setEquippedItems: (items) => {
    set({ equippedItems: items });
  },

  getHand: () => {
    const { deckState } = get();
    if (!deckState) return [];
    return getHandWithDefinitions(deckState);
  },

  getPlayableCards: () => {
    const { deckState } = get();
    if (!deckState) return [];
    return getPlayableCards(deckState);
  },
}));

// ============================================================================
// Selectors
// ============================================================================

/** Get current hand size */
export const getHandSize = (state) =>
  state.deckState?.hand.length ?? 0;

/** Get draw pile size */
export const getDrawPileSize = (state) =>
  state.deckState?.drawPile.length ?? 0;

/** Get discard pile size */
export const getDiscardPileSize = (state) =>
  state.deckState?.discardPile.length ?? 0;

/** Check if a card is selected */
export const isCardSelected = (state, instanceId) =>
  state.selectedCardId === instanceId;

/** Check if a card is being previewed */
export const isCardPreviewed = (state, instanceId) =>
  state.previewCardId === instanceId;

// ============================================================================
// Exports
// ============================================================================

export default useCardStore;
