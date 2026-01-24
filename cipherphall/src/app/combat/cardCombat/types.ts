// src/app/combat/cardCombat/types.ts
// Card-based combat state types for Card Hunter-style combat

import type { HexCoord, CombatUnit, HexTile, Encounter } from "../types";
import type { Card, CardInstance, DeckState } from "../../cards/types";

// ============================================================================
// Turn System Types
// ============================================================================

/** Who has the current turn */
export type CardTurn = "player" | "enemy";

/** Round phase states */
export type RoundPhase =
  | "round_start"     // Drawing cards at round start
  | "playing"         // Active play phase
  | "round_end";      // Discard phase

/** Pass state tracking */
export type PassState = {
  playerPassed: boolean;
  enemyPassed: boolean;
};

// ============================================================================
// Card Play Types
// ============================================================================

/** A card play action */
export type CardPlay = {
  /** The card instance being played */
  cardInstanceId: string;

  /** The card definition */
  card: Card;

  /** Who played the card */
  playedBy: CardTurn;

  /** Target hex (for movement, AOE) */
  targetHex?: HexCoord;

  /** Target unit ID (for attacks, debuffs) */
  targetUnitId?: string;

  /** Timestamp of play */
  timestamp: number;
};

/** Result of a card play */
export type CardPlayResult = {
  success: boolean;
  cardPlay: CardPlay;

  // Effects applied
  damageDealt?: number;
  damageBlocked?: number;
  hexesMoved?: HexCoord[];
  statusApplied?: string;
  summonCreated?: string;

  // Outcome
  targetKilled?: boolean;
  wasBlocked?: boolean;
  blockCardUsed?: string;

  // Message for log
  message: string;
};

// ============================================================================
// Reactive/Block Types
// ============================================================================

/** A pending attack that can be blocked */
export type PendingAttack = {
  attackerUnitId: string;
  defenderUnitId: string;
  card: Card;
  baseDamage: number;
  attackTimestamp: number;
};

/** Block attempt result */
export type BlockResult = {
  attempted: boolean;
  blockCardId?: string;
  blockValue?: number;
  damageBlocked: number;
  damageRemaining: number;
  fullBlock: boolean;
};

// ============================================================================
// Combat State Types
// ============================================================================

/** Card combat state extends basic combat state */
export type CardCombatState = {
  // Identity
  encounterId: string;

  // Turn state
  currentTurn: CardTurn;
  roundNumber: number;
  roundPhase: RoundPhase;
  passState: PassState;

  // Grid
  hexGrid: Map<string, HexTile>;
  gridBounds: { minQ: number; maxQ: number; minR: number; maxR: number };

  // Units
  playerUnit: CombatUnit;
  enemyUnits: CombatUnit[];
  activeEnemyIndex: number; // Which enemy's turn it is

  // Player deck state
  playerDeck: DeckState;

  // Enemy deck states (one per enemy)
  enemyDecks: Map<string, DeckState>;

  // Pending reactive state
  pendingAttack: PendingAttack | null;
  awaitingBlockResponse: boolean;

  // History
  cardPlayHistory: CardPlay[];
  roundHistory: CardPlay[][];

  // Objective
  objectiveType: Encounter["objectiveType"];
  objectiveProgress: number;
  objectiveTarget: number;

  // Results
  isComplete: boolean;
  isVictory: boolean;
};

// ============================================================================
// Combat Events
// ============================================================================

export type CardCombatEvent =
  | { type: "COMBAT_START"; encounter: Encounter }
  | { type: "ROUND_START"; roundNumber: number }
  | { type: "DRAW_CARDS"; playerId: string; count: number }
  | { type: "TURN_START"; turn: CardTurn; unitId: string }
  | { type: "CARD_SELECTED"; cardInstanceId: string }
  | { type: "TARGET_SELECTED"; targetHex?: HexCoord; targetUnitId?: string }
  | { type: "CARD_PLAYED"; cardPlay: CardPlay }
  | { type: "CARD_RESOLVED"; result: CardPlayResult }
  | { type: "ATTACK_PENDING"; attack: PendingAttack }
  | { type: "BLOCK_PROMPT"; defenderUnitId: string }
  | { type: "BLOCK_RESPONSE"; blockCardId: string | null }
  | { type: "BLOCK_RESOLVED"; result: BlockResult }
  | { type: "PASS"; turn: CardTurn }
  | { type: "TURN_END"; turn: CardTurn }
  | { type: "ROUND_END"; roundNumber: number }
  | { type: "UNIT_KILLED"; unitId: string }
  | { type: "COMBAT_END"; victory: boolean };

// ============================================================================
// UI State Types
// ============================================================================

export type CardCombatUIState = {
  // Selection
  selectedCardId: string | null;
  hoveredCardId: string | null;
  hoveredHex: HexCoord | null;

  // Targeting
  isSelectingTarget: boolean;
  validTargetHexes: HexCoord[];
  validTargetUnits: string[];
  targetingCard: Card | null;

  // Preview
  attackPreview: CardAttackPreview | null;
  movementPreview: HexCoord[] | null;

  // Block prompt
  showBlockPrompt: boolean;
  blockableCards: CardInstance[];

  // Display
  showCardLog: boolean;
  showDeckInfo: boolean;
};

export type CardAttackPreview = {
  targetId: string;
  baseDamage: number;
  estimatedDamage: number;
  targetCurrentHP: number;
  wouldKill: boolean;
  blockPossible: boolean;
};

// ============================================================================
// Configuration
// ============================================================================

import { DEFAULT_DECK_CONFIG, type DeckConfig } from "../../cards/types";

/** Deck config for combat (uses default values) */
export const COMBAT_DECK_CONFIG: DeckConfig = {
  ...DEFAULT_DECK_CONFIG,
};

/** Combat timing and rules config */
export const CARD_COMBAT_TIMING = {
  cardPlayAnimationMs: 500,
  turnTransitionMs: 300,
  roundTransitionMs: 800,
  blockPromptTimeoutMs: 5000,
  maxCardsPerTurn: 1,
  canPassOnFirstTurn: true,
};

// ============================================================================
// Helpers
// ============================================================================

/** Create initial pass state */
export function createPassState(): PassState {
  return {
    playerPassed: false,
    enemyPassed: false,
  };
}

/** Check if round should end (both passed) */
export function shouldRoundEnd(passState: PassState): boolean {
  return passState.playerPassed && passState.enemyPassed;
}

/** Get next turn */
export function getNextTurn(currentTurn: CardTurn): CardTurn {
  return currentTurn === "player" ? "enemy" : "player";
}

/** Create empty combat UI state */
export function createCardCombatUIState(): CardCombatUIState {
  return {
    selectedCardId: null,
    hoveredCardId: null,
    hoveredHex: null,
    isSelectingTarget: false,
    validTargetHexes: [],
    validTargetUnits: [],
    targetingCard: null,
    attackPreview: null,
    movementPreview: null,
    showBlockPrompt: false,
    blockableCards: [],
    showCardLog: true,
    showDeckInfo: false,
  };
}
