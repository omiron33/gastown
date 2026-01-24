// src/app/combat/cardCombat/index.ts
// Barrel exports for card-based combat system

// Types
export * from "./types";

// Turn management
export {
  startCombatRound,
  endCombatRound,
  advanceTurn,
  handlePass,
  recordCardPlay,
  initializeCardCombat,
  checkCombatEnd,
  isPlayerTurn,
  canPlayerPlay,
  canPlayerPass,
  getActiveEnemy,
  getEnemyDeck,
  getPlayerHand,
  getCardsPlayedThisRound,
  getCardsPlayedBy,
  type TurnManagerCallbacks,
} from "./turnManager";

// Card resolution
export {
  validateCardPlay,
  resolveCardPlay,
  createPendingAttack,
  resolveBlock,
  type ValidationResult,
} from "./cardResolver";

// Targeting
export {
  getValidTargets,
  isValidTarget,
  getMovementPath,
  getAttackRangeHexes,
  getMovementRangeHexes,
  canSeeTarget,
  type TargetingContext,
  type TargetingResult,
} from "./targeting";

// Enemy AI
export {
  getEnemyCardDecision,
  shouldBlock,
  type AIDecision,
  type CardEvaluation,
} from "./enemyCardAI";

// Enemy decks
export {
  getEnemyDeckTemplate,
  getAllEnemyDeckTemplates,
  getEnemyDecksByTier,
  getEnemyDecksByBehavior,
  createEnemyDeck,
  createEnemyDeckFromCards,
  type EnemyDeckTemplate,
} from "./enemyDecks";

// UI Components
export { CardCombatHUD, type CardCombatHUDProps } from "./CardCombatHUD";
export { TargetSelector, type TargetSelectorProps } from "./TargetSelector";
