// src/app/combat/units/index.ts
// Barrel exports for unit system

export type { EnemyTemplate, AllyTemplate } from "./unitTypes";

export {
  ENEMY_TEMPLATES,
  ALLY_TEMPLATES,
  generateUnitId,
  resetUnitIdCounter,
  createPlayerUnit,
  createEnemyUnit,
  createAllyUnit,
  createSummonUnit,
  isUnitAlive,
  canUnitAct,
  getUnitHealthPercent,
  applyDamageToUnit,
  healUnit,
  addStatusEffect,
  removeStatusEffect,
  tickStatusEffects,
  calculateTurnOrder,
} from "./unitTypes";

export type { AIDecision, ThreatAssessment } from "./enemyAI";

export { getEnemyAIDecision } from "./enemyAI";
