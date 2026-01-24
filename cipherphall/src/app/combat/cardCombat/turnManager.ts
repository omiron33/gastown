// src/app/combat/cardCombat/turnManager.ts
// Alternating turn system for Card Hunter-style combat

import type {
  CardCombatState,
  CardTurn,
  RoundPhase,
  PassState,
  CardPlay,
  CardPlayResult,
  CardCombatEvent,
} from "./types";
import {
  COMBAT_DECK_CONFIG,
  createPassState,
  shouldRoundEnd,
  getNextTurn,
} from "./types";
import type { DeckState, CardInstance } from "../../cards/types";
import { drawCards, startRound, endRound } from "../../cards/handManager";

// ============================================================================
// Turn Manager Interface
// ============================================================================

export type TurnManagerCallbacks = {
  onTurnStart?: (turn: CardTurn, unitId: string) => void;
  onTurnEnd?: (turn: CardTurn) => void;
  onRoundStart?: (roundNumber: number) => void;
  onRoundEnd?: (roundNumber: number) => void;
  onCardsDrawn?: (playerId: string, cards: CardInstance[]) => void;
  onEvent?: (event: CardCombatEvent) => void;
};

// ============================================================================
// State Transitions
// ============================================================================

/** Start a new round of combat */
export function startCombatRound(
  state: CardCombatState,
  callbacks?: TurnManagerCallbacks
): CardCombatState {
  const newRoundNumber = state.roundNumber + 1;

  // Emit round start event
  callbacks?.onRoundStart?.(newRoundNumber);
  callbacks?.onEvent?.({ type: "ROUND_START", roundNumber: newRoundNumber });

  // Draw cards for player
  const playerDrawResult = startRound(state.playerDeck, COMBAT_DECK_CONFIG);
  callbacks?.onCardsDrawn?.("player", playerDrawResult.drawnCards);
  callbacks?.onEvent?.({
    type: "DRAW_CARDS",
    playerId: "player",
    count: playerDrawResult.drawnCards.length,
  });

  // Draw cards for each enemy
  const newEnemyDecks = new Map(state.enemyDecks);
  for (const [enemyId, deck] of state.enemyDecks) {
    const enemyDrawResult = startRound(deck, COMBAT_DECK_CONFIG);
    newEnemyDecks.set(enemyId, enemyDrawResult.newState);
    callbacks?.onCardsDrawn?.(enemyId, enemyDrawResult.drawnCards);
    callbacks?.onEvent?.({
      type: "DRAW_CARDS",
      playerId: enemyId,
      count: enemyDrawResult.drawnCards.length,
    });
  }

  // Reset pass state
  const passState = createPassState();

  // Player goes first
  const currentTurn: CardTurn = "player";

  callbacks?.onTurnStart?.(currentTurn, state.playerUnit.id);
  callbacks?.onEvent?.({
    type: "TURN_START",
    turn: currentTurn,
    unitId: state.playerUnit.id,
  });

  return {
    ...state,
    roundNumber: newRoundNumber,
    roundPhase: "playing",
    passState,
    currentTurn,
    playerDeck: playerDrawResult.newState,
    enemyDecks: newEnemyDecks,
    activeEnemyIndex: 0,
  };
}

/** End the current round */
export function endCombatRound(
  state: CardCombatState,
  callbacks?: TurnManagerCallbacks
): CardCombatState {
  callbacks?.onRoundEnd?.(state.roundNumber);
  callbacks?.onEvent?.({ type: "ROUND_END", roundNumber: state.roundNumber });

  // Discard to hand size for player
  const playerDeckAfterDiscard = endRound(state.playerDeck, COMBAT_DECK_CONFIG);

  // Discard for enemies
  const newEnemyDecks = new Map(state.enemyDecks);
  for (const [enemyId, deck] of state.enemyDecks) {
    newEnemyDecks.set(enemyId, endRound(deck, COMBAT_DECK_CONFIG));
  }

  // Archive this round's plays
  const newRoundHistory = [...state.roundHistory, [...state.cardPlayHistory]];

  return {
    ...state,
    roundPhase: "round_end",
    playerDeck: playerDeckAfterDiscard,
    enemyDecks: newEnemyDecks,
    cardPlayHistory: [],
    roundHistory: newRoundHistory,
  };
}

/** Advance to the next turn */
export function advanceTurn(
  state: CardCombatState,
  callbacks?: TurnManagerCallbacks
): CardCombatState {
  // Check if round should end
  if (shouldRoundEnd(state.passState)) {
    const roundEndedState = endCombatRound(state, callbacks);
    // Start next round
    return startCombatRound(roundEndedState, callbacks);
  }

  // Get next turn
  const nextTurn = getNextTurn(state.currentTurn);

  // Emit turn end event
  callbacks?.onTurnEnd?.(state.currentTurn);
  callbacks?.onEvent?.({ type: "TURN_END", turn: state.currentTurn });

  // Determine active unit for next turn
  let activeUnitId: string;
  let newEnemyIndex = state.activeEnemyIndex;

  if (nextTurn === "player") {
    activeUnitId = state.playerUnit.id;
  } else {
    // Cycle through enemies
    const aliveEnemies = state.enemyUnits.filter((e) => e.isAlive);
    if (aliveEnemies.length === 0) {
      // No enemies - player wins? This should be caught elsewhere
      activeUnitId = state.enemyUnits[0]?.id ?? "";
    } else {
      newEnemyIndex = (state.activeEnemyIndex + 1) % aliveEnemies.length;
      activeUnitId = aliveEnemies[newEnemyIndex].id;
    }
  }

  // Emit turn start event
  callbacks?.onTurnStart?.(nextTurn, activeUnitId);
  callbacks?.onEvent?.({ type: "TURN_START", turn: nextTurn, unitId: activeUnitId });

  return {
    ...state,
    currentTurn: nextTurn,
    activeEnemyIndex: newEnemyIndex,
  };
}

/** Handle a pass action */
export function handlePass(
  state: CardCombatState,
  callbacks?: TurnManagerCallbacks
): CardCombatState {
  // Update pass state
  const newPassState: PassState = {
    playerPassed:
      state.currentTurn === "player" ? true : state.passState.playerPassed,
    enemyPassed:
      state.currentTurn === "enemy" ? true : state.passState.enemyPassed,
  };

  callbacks?.onEvent?.({ type: "PASS", turn: state.currentTurn });

  const stateWithPass = {
    ...state,
    passState: newPassState,
  };

  // Advance to next turn (may trigger round end)
  return advanceTurn(stateWithPass, callbacks);
}

/** Record a card play and advance turn */
export function recordCardPlay(
  state: CardCombatState,
  cardPlay: CardPlay,
  callbacks?: TurnManagerCallbacks
): CardCombatState {
  // Reset pass state for the player who played (they're not passing)
  const newPassState: PassState = {
    playerPassed:
      cardPlay.playedBy === "player" ? false : state.passState.playerPassed,
    enemyPassed:
      cardPlay.playedBy === "enemy" ? false : state.passState.enemyPassed,
  };

  // Add to history
  const newHistory = [...state.cardPlayHistory, cardPlay];

  callbacks?.onEvent?.({ type: "CARD_PLAYED", cardPlay });

  return {
    ...state,
    passState: newPassState,
    cardPlayHistory: newHistory,
  };
}

// ============================================================================
// Combat Start/End
// ============================================================================

/** Initialize a new card combat encounter */
export function initializeCardCombat(
  encounterId: string,
  playerDeck: DeckState,
  enemyDecks: Map<string, DeckState>,
  playerUnit: CardCombatState["playerUnit"],
  enemyUnits: CardCombatState["enemyUnits"],
  hexGrid: CardCombatState["hexGrid"],
  gridBounds: CardCombatState["gridBounds"],
  objective: { type: CardCombatState["objectiveType"]; target: number },
  callbacks?: TurnManagerCallbacks
): CardCombatState {
  const initialState: CardCombatState = {
    encounterId,
    currentTurn: "player",
    roundNumber: 0,
    roundPhase: "round_start",
    passState: createPassState(),
    hexGrid,
    gridBounds,
    playerUnit,
    enemyUnits,
    activeEnemyIndex: 0,
    playerDeck,
    enemyDecks,
    pendingAttack: null,
    awaitingBlockResponse: false,
    cardPlayHistory: [],
    roundHistory: [],
    objectiveType: objective.type,
    objectiveProgress: 0,
    objectiveTarget: objective.target,
    isComplete: false,
    isVictory: false,
  };

  // Start first round
  return startCombatRound(initialState, callbacks);
}

/** Check if combat should end */
export function checkCombatEnd(
  state: CardCombatState,
  callbacks?: TurnManagerCallbacks
): CardCombatState {
  // Check victory condition
  const allEnemiesDead = state.enemyUnits.every((e) => !e.isAlive);
  if (allEnemiesDead) {
    callbacks?.onEvent?.({ type: "COMBAT_END", victory: true });
    return {
      ...state,
      isComplete: true,
      isVictory: true,
    };
  }

  // Check defeat condition
  if (!state.playerUnit.isAlive) {
    callbacks?.onEvent?.({ type: "COMBAT_END", victory: false });
    return {
      ...state,
      isComplete: true,
      isVictory: false,
    };
  }

  return state;
}

// ============================================================================
// Query Functions
// ============================================================================

/** Check if it's the player's turn */
export function isPlayerTurn(state: CardCombatState): boolean {
  return state.currentTurn === "player";
}

/** Check if player can play a card */
export function canPlayerPlay(state: CardCombatState): boolean {
  return (
    state.currentTurn === "player" &&
    state.roundPhase === "playing" &&
    !state.awaitingBlockResponse &&
    state.playerDeck.hand.length > 0
  );
}

/** Check if player can pass */
export function canPlayerPass(state: CardCombatState): boolean {
  return (
    state.currentTurn === "player" &&
    state.roundPhase === "playing" &&
    !state.awaitingBlockResponse
  );
}

/** Get the current active enemy */
export function getActiveEnemy(
  state: CardCombatState
): CardCombatState["enemyUnits"][number] | null {
  const aliveEnemies = state.enemyUnits.filter((e) => e.isAlive);
  if (aliveEnemies.length === 0) return null;
  return aliveEnemies[state.activeEnemyIndex % aliveEnemies.length];
}

/** Get enemy deck by ID */
export function getEnemyDeck(
  state: CardCombatState,
  enemyId: string
): DeckState | null {
  return state.enemyDecks.get(enemyId) ?? null;
}

/** Get cards in player's hand */
export function getPlayerHand(state: CardCombatState): CardInstance[] {
  return state.playerDeck.hand;
}

/** Get total cards played this round */
export function getCardsPlayedThisRound(state: CardCombatState): number {
  return state.cardPlayHistory.length;
}

/** Get cards played by specific side this round */
export function getCardsPlayedBy(
  state: CardCombatState,
  turn: CardTurn
): CardPlay[] {
  return state.cardPlayHistory.filter((p) => p.playedBy === turn);
}
