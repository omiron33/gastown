// src/app/cards/handManager.ts
// Hand and deck management logic

import type {
  Card,
  CardInstance,
  DeckState,
  DeckConfig,
} from "./types";
import {
  DEFAULT_DECK_CONFIG,
  createCardInstance,
} from "./types";
import { getCard } from "./cardRegistry";

// ============================================================================
// Deck State Management
// ============================================================================

/** Create initial deck state from card IDs */
export function createDeckState(cardIds: string[]): DeckState {
  const drawPile = cardIds.map((id) => createCardInstance(id));
  shuffleArray(drawPile);

  return {
    drawPile,
    hand: [],
    discardPile: [],
    exhaustPile: [],
  };
}

/** Shuffle an array in place (Fisher-Yates) */
function shuffleArray<T>(array: T[]): void {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}

// ============================================================================
// Draw Operations
// ============================================================================

/** Draw cards from deck to hand */
export function drawCards(
  state: DeckState,
  count: number,
  config: DeckConfig = DEFAULT_DECK_CONFIG
): { newState: DeckState; drawnCards: CardInstance[] } {
  const newState = { ...state };
  const drawnCards: CardInstance[] = [];

  for (let i = 0; i < count; i++) {
    // Reshuffle if draw pile is empty
    if (newState.drawPile.length === 0) {
      if (newState.discardPile.length === 0) {
        // No cards left to draw
        break;
      }
      // Shuffle discard into draw pile
      newState.drawPile = [...newState.discardPile];
      newState.discardPile = [];
      shuffleArray(newState.drawPile);
    }

    // Draw top card
    const card = newState.drawPile.shift();
    if (card) {
      drawnCards.push(card);
      newState.hand = [...newState.hand, card];
    }
  }

  return { newState, drawnCards };
}

/** Draw cards up to a target hand size */
export function drawToHandSize(
  state: DeckState,
  targetSize: number,
  config: DeckConfig = DEFAULT_DECK_CONFIG
): { newState: DeckState; drawnCards: CardInstance[] } {
  const cardsToDraw = Math.max(0, targetSize - state.hand.length);
  return drawCards(state, cardsToDraw, config);
}

/** Draw starting hand */
export function drawStartingHand(
  state: DeckState,
  config: DeckConfig = DEFAULT_DECK_CONFIG
): { newState: DeckState; drawnCards: CardInstance[] } {
  return drawCards(state, config.startingHandSize, config);
}

// ============================================================================
// Discard Operations
// ============================================================================

/** Discard a specific card from hand */
export function discardCard(
  state: DeckState,
  instanceId: string
): DeckState {
  const cardIndex = state.hand.findIndex((c) => c.instanceId === instanceId);
  if (cardIndex === -1) return state;

  const card = state.hand[cardIndex];
  const newHand = [...state.hand];
  newHand.splice(cardIndex, 1);

  return {
    ...state,
    hand: newHand,
    discardPile: [...state.discardPile, card],
  };
}

/** Discard cards from hand to reach target size */
export function discardToHandSize(
  state: DeckState,
  targetSize: number,
  cardsToDiscard?: string[] // instanceIds to discard, or random if not specified
): DeckState {
  if (state.hand.length <= targetSize) return state;

  const cardsToRemove = state.hand.length - targetSize;
  let discardedCards: CardInstance[];
  let remainingHand: CardInstance[];

  if (cardsToDiscard && cardsToDiscard.length >= cardsToRemove) {
    // Discard specified cards
    const discardSet = new Set(cardsToDiscard.slice(0, cardsToRemove));
    discardedCards = state.hand.filter((c) => discardSet.has(c.instanceId));
    remainingHand = state.hand.filter((c) => !discardSet.has(c.instanceId));
  } else {
    // Random discard
    const shuffledHand = [...state.hand];
    shuffleArray(shuffledHand);
    discardedCards = shuffledHand.slice(0, cardsToRemove);
    remainingHand = shuffledHand.slice(cardsToRemove);
  }

  return {
    ...state,
    hand: remainingHand,
    discardPile: [...state.discardPile, ...discardedCards],
  };
}

/** Discard entire hand */
export function discardHand(state: DeckState): DeckState {
  return {
    ...state,
    hand: [],
    discardPile: [...state.discardPile, ...state.hand],
  };
}

// ============================================================================
// Play Operations
// ============================================================================

/** Play a card from hand (moves to discard) */
export function playCard(
  state: DeckState,
  instanceId: string
): { newState: DeckState; playedCard: CardInstance | null } {
  const cardIndex = state.hand.findIndex((c) => c.instanceId === instanceId);
  if (cardIndex === -1) {
    return { newState: state, playedCard: null };
  }

  const playedCard = state.hand[cardIndex];
  const newHand = [...state.hand];
  newHand.splice(cardIndex, 1);

  return {
    newState: {
      ...state,
      hand: newHand,
      discardPile: [...state.discardPile, playedCard],
    },
    playedCard,
  };
}

/** Exhaust a card (remove from play for rest of combat) */
export function exhaustCard(
  state: DeckState,
  instanceId: string
): DeckState {
  // Check hand
  let cardIndex = state.hand.findIndex((c) => c.instanceId === instanceId);
  if (cardIndex !== -1) {
    const card = state.hand[cardIndex];
    const newHand = [...state.hand];
    newHand.splice(cardIndex, 1);
    return {
      ...state,
      hand: newHand,
      exhaustPile: [...state.exhaustPile, card],
    };
  }

  // Check discard
  cardIndex = state.discardPile.findIndex((c) => c.instanceId === instanceId);
  if (cardIndex !== -1) {
    const card = state.discardPile[cardIndex];
    const newDiscard = [...state.discardPile];
    newDiscard.splice(cardIndex, 1);
    return {
      ...state,
      discardPile: newDiscard,
      exhaustPile: [...state.exhaustPile, card],
    };
  }

  return state;
}

// ============================================================================
// Query Operations
// ============================================================================

/** Get full card definition for an instance */
export function getCardForInstance(instance: CardInstance): Card | undefined {
  return getCard(instance.cardId);
}

/** Get cards in hand with full definitions */
export function getHandWithDefinitions(
  state: DeckState
): Array<{ instance: CardInstance; card: Card }> {
  return state.hand
    .map((instance) => ({
      instance,
      card: getCard(instance.cardId),
    }))
    .filter((entry): entry is { instance: CardInstance; card: Card } =>
      entry.card !== undefined
    );
}

/** Count cards remaining in draw pile */
export function getDrawPileSize(state: DeckState): number {
  return state.drawPile.length;
}

/** Count cards in discard pile */
export function getDiscardPileSize(state: DeckState): number {
  return state.discardPile.length;
}

/** Count total cards in deck (all piles) */
export function getTotalDeckSize(state: DeckState): number {
  return (
    state.drawPile.length +
    state.hand.length +
    state.discardPile.length +
    state.exhaustPile.length
  );
}

/** Check if hand contains a specific card type */
export function handHasCardType(
  state: DeckState,
  cardType: string
): boolean {
  return state.hand.some((instance) => {
    const card = getCard(instance.cardId);
    return card?.type === cardType;
  });
}

/** Get playable cards in hand (not exhausted) */
export function getPlayableCards(state: DeckState): CardInstance[] {
  return state.hand.filter((c) => !c.exhausted);
}

// ============================================================================
// Round Management
// ============================================================================

/** Start of round: draw cards */
export function startRound(
  state: DeckState,
  config: DeckConfig = DEFAULT_DECK_CONFIG
): { newState: DeckState; drawnCards: CardInstance[] } {
  return drawCards(state, config.drawPerRound, config);
}

/** End of round: discard to hand size */
export function endRound(
  state: DeckState,
  config: DeckConfig = DEFAULT_DECK_CONFIG,
  cardsToKeep?: string[]
): DeckState {
  // If cardsToKeep is specified, keep those and discard the rest
  if (cardsToKeep && cardsToKeep.length <= config.endRoundHandSize) {
    const keepSet = new Set(cardsToKeep);
    const toDiscard = state.hand
      .filter((c) => !keepSet.has(c.instanceId))
      .map((c) => c.instanceId);
    return discardToHandSize(state, config.endRoundHandSize, toDiscard);
  }

  return discardToHandSize(state, config.endRoundHandSize);
}

/** Reset deck for new combat */
export function resetDeck(cardIds: string[]): DeckState {
  return createDeckState(cardIds);
}
