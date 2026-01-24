// src/app/state/cardCombatStore.ts
// Zustand store for card-based combat state

// @ts-nocheck
import create from "zustand";
import type { HexCoord, CombatUnit, HexTile, Encounter } from "../combat/types";
import type { Card, CardInstance, DeckState } from "../cards/types";
import type {
  CardCombatState,
  CardTurn,
  RoundPhase,
  CardPlay,
  PendingAttack,
  BlockResult,
  CardCombatUIState,
  CardAttackPreview,
} from "../combat/cardCombat/types";
import {
  initializeCardCombat,
  startCombatRound,
  advanceTurn,
  handlePass,
  recordCardPlay,
  checkCombatEnd,
  isPlayerTurn,
  canPlayerPlay,
  canPlayerPass,
  getActiveEnemy,
  getPlayerHand,
} from "../combat/cardCombat/turnManager";
import {
  validateCardPlay,
  resolveCardPlay,
  createPendingAttack,
  resolveBlock,
} from "../combat/cardCombat/cardResolver";
import {
  getValidTargets,
  getMovementPath,
  getAttackRangeHexes,
  getMovementRangeHexes,
  type TargetingContext,
} from "../combat/cardCombat/targeting";
import {
  getEnemyCardDecision,
  shouldBlock,
} from "../combat/cardCombat/enemyCardAI";
import { createCardCombatUIState } from "../combat/cardCombat/types";
import { getCard, getAllCards } from "../cards/cardRegistry";

// ============================================================================
// Store State Types
// ============================================================================

type CardCombatStoreState = {
  /** Core combat state */
  combatState: CardCombatState | null;

  /** UI state */
  uiState: CardCombatUIState;

  /** Whether combat is active */
  isActive: boolean;

  /** Whether we're waiting for animations */
  isAnimating: boolean;

  /** Current targeting card */
  targetingCard: Card | null;

  /** Computed valid targets */
  validTargetHexes: HexCoord[];
  validTargetUnitIds: string[];

  /** Movement path preview */
  movementPath: HexCoord[] | null;

  /** Attack preview */
  attackPreview: CardAttackPreview | null;

  /** Combat log messages */
  combatLog: Array<{ message: string; timestamp: number; type: "info" | "action" | "damage" | "block" }>;
};

type CardCombatStoreActions = {
  /** Initialize combat with encounter data */
  initializeCombat: (
    encounterId: string,
    playerDeck: DeckState,
    playerUnit: CombatUnit,
    enemyUnits: CombatUnit[],
    enemyDecks: Map<string, DeckState>,
    hexGrid: Map<string, HexTile>,
    gridBounds: CardCombatState["gridBounds"],
    objective: { type: Encounter["objectiveType"]; target: number }
  ) => void;

  /** End combat (victory or defeat) */
  endCombat: () => void;

  /** Select a card from hand */
  selectCard: (cardInstanceId: string | null) => void;

  /** Start targeting with selected card */
  startTargeting: (card: Card) => void;

  /** Cancel targeting */
  cancelTargeting: () => void;

  /** Hover over a hex */
  hoverHex: (coord: HexCoord | null) => void;

  /** Confirm target and play card */
  confirmTarget: (targetHex?: HexCoord, targetUnitId?: string) => void;

  /** Pass the turn */
  pass: () => void;

  /** Respond to block prompt */
  respondToBlock: (blockCardInstanceId: string | null) => void;

  /** Execute enemy turn (AI) */
  executeEnemyTurn: () => Promise<void>;

  /** Add message to combat log */
  addLogMessage: (message: string, type?: "info" | "action" | "damage" | "block") => void;

  /** Get block options for current pending attack */
  getBlockOptions: () => Array<{ instance: CardInstance; card: Card }>;
};

// ============================================================================
// Default State
// ============================================================================

const DEFAULT_STATE: CardCombatStoreState = {
  combatState: null,
  uiState: createCardCombatUIState(),
  isActive: false,
  isAnimating: false,
  targetingCard: null,
  validTargetHexes: [],
  validTargetUnitIds: [],
  movementPath: null,
  attackPreview: null,
  combatLog: [],
};

// ============================================================================
// Store
// ============================================================================

export const useCardCombatStore = create<CardCombatStoreState & CardCombatStoreActions>((set, get) => ({
  // State
  ...DEFAULT_STATE,

  // Actions
  initializeCombat: (
    encounterId,
    playerDeck,
    playerUnit,
    enemyUnits,
    enemyDecks,
    hexGrid,
    gridBounds,
    objective
  ) => {
    const combatState = initializeCardCombat(
      encounterId,
      playerDeck,
      enemyDecks,
      playerUnit,
      enemyUnits,
      hexGrid,
      gridBounds,
      objective
    );

    set({
      combatState,
      uiState: createCardCombatUIState(),
      isActive: true,
      isAnimating: false,
      targetingCard: null,
      validTargetHexes: [],
      validTargetUnitIds: [],
      movementPath: null,
      attackPreview: null,
      combatLog: [{ message: "Combat started!", timestamp: Date.now(), type: "info" }],
    });
  },

  endCombat: () => {
    set(DEFAULT_STATE);
  },

  selectCard: (cardInstanceId) => {
    const { combatState, uiState } = get();
    if (!combatState) return;

    // If already selected, deselect
    if (uiState.selectedCardId === cardInstanceId) {
      set({
        uiState: { ...uiState, selectedCardId: null },
        targetingCard: null,
        validTargetHexes: [],
        validTargetUnitIds: [],
      });
      return;
    }

    // Find card in hand
    const cardInstance = combatState.playerDeck.hand.find(
      (c) => c.instanceId === cardInstanceId
    );
    if (!cardInstance) return;

    const card = getCard(cardInstance.cardId);
    if (!card) return;

    // Update selection
    set({
      uiState: { ...uiState, selectedCardId: cardInstanceId },
    });

    // Auto-start targeting for cards that need it
    if (card.targeting.type !== "self" && card.targeting.type !== "none") {
      get().startTargeting(card);
    }
  },

  startTargeting: (card) => {
    const { combatState, uiState } = get();
    if (!combatState) return;

    // Build targeting context
    const context: TargetingContext = {
      state: combatState,
      card,
      sourceUnit: combatState.playerUnit,
    };

    // Compute valid targets
    const targets = getValidTargets(context);

    set({
      targetingCard: card,
      validTargetHexes: targets.validHexes,
      validTargetUnitIds: targets.validUnits,
      uiState: {
        ...uiState,
        isSelectingTarget: true,
        targetingCard: card,
        validTargetHexes: targets.validHexes,
        validTargetUnits: targets.validUnits,
      },
    });
  },

  cancelTargeting: () => {
    const { uiState } = get();
    set({
      targetingCard: null,
      validTargetHexes: [],
      validTargetUnitIds: [],
      movementPath: null,
      attackPreview: null,
      uiState: {
        ...uiState,
        selectedCardId: null,
        isSelectingTarget: false,
        targetingCard: null,
        validTargetHexes: [],
        validTargetUnits: [],
      },
    });
  },

  hoverHex: (coord) => {
    const { combatState, targetingCard, uiState } = get();
    if (!combatState || !targetingCard || !coord) {
      set({
        uiState: { ...uiState, hoveredHex: null },
        movementPath: null,
        attackPreview: null,
      });
      return;
    }

    // Update hover state
    const newUiState = { ...uiState, hoveredHex: coord };

    // Calculate movement path if movement card
    let movementPathResult: HexCoord[] | null = null;
    if (targetingCard.type === "traverse") {
      const moveEffect = targetingCard.effects.find((e) => e.type === "move");
      const maxDistance = moveEffect && moveEffect.type === "move" ? moveEffect.distance : targetingCard.value;
      movementPathResult = getMovementPath(combatState, combatState.playerUnit, coord, maxDistance);
    }

    // Calculate attack preview if attack card
    let attackPreview: CardAttackPreview | null = null;
    if (targetingCard.type === "strike" || targetingCard.type === "hack") {
      const targetUnit = combatState.enemyUnits.find((e) => {
        const unitHex = e.position;
        return unitHex.q === coord.q && unitHex.r === coord.r;
      });

      if (targetUnit) {
        const damageEffect = targetingCard.effects.find((e) => e.type === "damage");
        const baseDamage = damageEffect && damageEffect.type === "damage" ? damageEffect.amount : targetingCard.value;
        const estimatedDamage = Math.max(0, baseDamage - targetUnit.armor);

        attackPreview = {
          targetId: targetUnit.id,
          baseDamage,
          estimatedDamage,
          targetCurrentHP: targetUnit.currentHP,
          wouldKill: estimatedDamage >= targetUnit.currentHP,
          blockPossible: true,
        };
      }
    }

    set({
      uiState: newUiState,
      movementPath: movementPathResult,
      attackPreview,
    });
  },

  confirmTarget: (targetHex, targetUnitId) => {
    const { combatState, uiState, targetingCard } = get();
    if (!combatState || !uiState.selectedCardId) return;

    const cardInstance = combatState.playerDeck.hand.find(
      (c) => c.instanceId === uiState.selectedCardId
    );
    if (!cardInstance) return;

    const card = targetingCard ?? getCard(cardInstance.cardId);
    if (!card) return;

    // Validate the play
    const validation = validateCardPlay(
      combatState,
      cardInstance,
      card,
      targetHex,
      targetUnitId
    );

    if (!validation.valid) {
      get().addLogMessage(`Cannot play: ${validation.reasons.join(", ")}`, "info");
      return;
    }

    // Create card play
    const cardPlay: CardPlay = {
      cardInstanceId: cardInstance.instanceId,
      card,
      playedBy: "player",
      targetHex,
      targetUnitId,
      timestamp: Date.now(),
    };

    // Resolve the card
    const { newState, result } = resolveCardPlay(combatState, cardPlay);

    // Record the play
    const stateAfterPlay = recordCardPlay(newState, cardPlay);

    // Log the action
    get().addLogMessage(`You played ${card.name}!`, "action");
    if (result.damageDealt) {
      get().addLogMessage(`Dealt ${result.damageDealt} damage`, "damage");
    }
    if (result.hexesMoved) {
      get().addLogMessage(`Moved ${result.hexesMoved.length - 1} hexes`, "action");
    }

    // Check combat end
    const finalState = checkCombatEnd(stateAfterPlay);

    // Reset targeting
    set({
      combatState: finalState,
      targetingCard: null,
      validTargetHexes: [],
      validTargetUnitIds: [],
      movementPath: null,
      attackPreview: null,
      uiState: {
        ...uiState,
        selectedCardId: null,
        isSelectingTarget: false,
        targetingCard: null,
        validTargetHexes: [],
        validTargetUnits: [],
      },
    });

    // Advance turn if combat continues
    if (!finalState.isComplete) {
      const stateAfterAdvance = advanceTurn(finalState);
      set({ combatState: stateAfterAdvance });

      // If now enemy turn, trigger AI
      if (stateAfterAdvance.currentTurn === "enemy") {
        setTimeout(() => get().executeEnemyTurn(), 500);
      }
    }
  },

  pass: () => {
    const { combatState } = get();
    if (!combatState || !canPlayerPass(combatState)) return;

    get().addLogMessage("You passed", "info");

    const newState = handlePass(combatState);
    set({ combatState: newState });

    // If now enemy turn, trigger AI
    if (newState.currentTurn === "enemy") {
      setTimeout(() => get().executeEnemyTurn(), 500);
    }
  },

  respondToBlock: (blockCardInstanceId) => {
    const { combatState, uiState } = get();
    if (!combatState || !combatState.pendingAttack) return;

    let blockCard: Card | null = null;
    let blockInstance: CardInstance | null = null;

    if (blockCardInstanceId) {
      blockInstance = combatState.playerDeck.hand.find(
        (c) => c.instanceId === blockCardInstanceId
      ) ?? null;
      if (blockInstance) {
        blockCard = getCard(blockInstance.cardId) ?? null;
      }
    }

    const { newState, result } = resolveBlock(combatState, blockInstance, blockCard);

    if (result.attempted && result.fullBlock) {
      get().addLogMessage(`Blocked! ${result.damageBlocked} damage prevented`, "block");
    } else if (result.attempted) {
      get().addLogMessage(`Partial block! ${result.damageRemaining} damage taken`, "damage");
    } else {
      get().addLogMessage(`Took ${result.damageRemaining} damage`, "damage");
    }

    // Apply remaining damage to player
    if (result.damageRemaining > 0) {
      const playerUnit = newState.playerUnit;
      const newHP = Math.max(0, playerUnit.currentHP - result.damageRemaining);
      const updatedPlayerUnit = {
        ...playerUnit,
        currentHP: newHP,
        isAlive: newHP > 0,
      };

      set({
        combatState: {
          ...newState,
          playerUnit: updatedPlayerUnit,
        },
        uiState: {
          ...uiState,
          showBlockPrompt: false,
          blockableCards: [],
        },
      });
    } else {
      set({
        combatState: newState,
        uiState: {
          ...uiState,
          showBlockPrompt: false,
          blockableCards: [],
        },
      });
    }

    // Check combat end after damage
    const currentState = get().combatState;
    if (currentState) {
      const finalState = checkCombatEnd(currentState);
      if (finalState.isComplete) {
        set({ combatState: finalState });
      }
    }
  },

  executeEnemyTurn: async () => {
    const { combatState, addLogMessage } = get();
    if (!combatState || combatState.currentTurn !== "enemy") return;

    set({ isAnimating: true });

    const activeEnemy = getActiveEnemy(combatState);
    if (!activeEnemy) {
      // No enemies left, advance turn
      const newState = advanceTurn(combatState);
      set({ combatState: newState, isAnimating: false });
      return;
    }

    const enemyDeck = combatState.enemyDecks.get(activeEnemy.id);
    if (!enemyDeck) {
      const newState = advanceTurn(combatState);
      set({ combatState: newState, isAnimating: false });
      return;
    }

    // Get enemy decision
    const decision = getEnemyCardDecision(
      combatState,
      activeEnemy,
      enemyDeck,
      "aggressive"
    );

    // Simulate thinking delay
    await new Promise((resolve) => setTimeout(resolve, 800));

    if (decision.action === "pass" || !decision.cardPlay) {
      // Enemy passes
      addLogMessage(`${activeEnemy.name} passes`, "info");
      const newState = handlePass(combatState);
      set({ combatState: newState, isAnimating: false });

      // If now player turn, stop
      if (newState.currentTurn === "player") {
        return;
      }

      // Continue enemy turns
      setTimeout(() => get().executeEnemyTurn(), 500);
      return;
    }

    // Play the card
    const cardPlay = decision.cardPlay;

    addLogMessage(`${activeEnemy.name} plays ${cardPlay.card.name}`, "action");

    const { newState, result } = resolveCardPlay(combatState, cardPlay);
    const stateAfterPlay = recordCardPlay(newState, cardPlay);

    if (result.damageDealt) {
      addLogMessage(`${activeEnemy.name} deals ${result.damageDealt} damage`, "damage");
    }

    // Check combat end
    let finalState = checkCombatEnd(stateAfterPlay);

    set({ combatState: finalState, isAnimating: false });

    if (finalState.isComplete) return;

    // Advance turn
    const stateAfterAdvance = advanceTurn(finalState);
    set({ combatState: stateAfterAdvance });

    // If still enemy turn, continue
    if (stateAfterAdvance.currentTurn === "enemy") {
      setTimeout(() => get().executeEnemyTurn(), 500);
    }
  },

  addLogMessage: (message, type = "info") => {
    set((state) => ({
      combatLog: [
        ...state.combatLog.slice(-19), // Keep last 20
        { message, timestamp: Date.now(), type },
      ],
    }));
  },

  getBlockOptions: () => {
    const { combatState } = get();
    if (!combatState) return [];

    return combatState.playerDeck.hand
      .filter((instance) => {
        const card = getCard(instance.cardId);
        return card && card.type === "deflect";
      })
      .map((instance) => ({
        instance,
        card: getCard(instance.cardId)!,
      }));
  },
}));

// ============================================================================
// Selectors
// ============================================================================

export const selectIsPlayerTurn = (state: CardCombatStoreState) =>
  state.combatState ? isPlayerTurn(state.combatState) : false;

export const selectCanPlay = (state: CardCombatStoreState) =>
  state.combatState ? canPlayerPlay(state.combatState) : false;

export const selectCanPass = (state: CardCombatStoreState) =>
  state.combatState ? canPlayerPass(state.combatState) : false;

export const selectPlayerHand = (state: CardCombatStoreState) =>
  state.combatState ? getPlayerHand(state.combatState) : [];

export const selectRoundNumber = (state: CardCombatStoreState) =>
  state.combatState?.roundNumber ?? 0;

export const selectIsComplete = (state: CardCombatStoreState) =>
  state.combatState?.isComplete ?? false;

export const selectIsVictory = (state: CardCombatStoreState) =>
  state.combatState?.isVictory ?? false;

// ============================================================================
// Exports
// ============================================================================

export default useCardCombatStore;
