// src/app/combat/index.ts
// Main barrel exports for combat system

// Types
export * from "./types";

// Grid system
export {
  HEX_SIZE,
  HEX_WIDTH,
  HEX_HEIGHT,
  HEX_DIRECTIONS,
  hexToWorld,
  worldToHex,
  hexDistance,
  hexNeighbors,
  hexInDirection,
  hexesInRange,
  hexRing,
  hexLine,
  hexKey,
  parseHexKey,
  createHexGrid,
  getTile,
  isInBounds,
  getMovementCost,
  isPassable,
  getPassableNeighbors,
} from "./grid/hexGrid";

export {
  findPath,
  getReachableHexes,
  getReachableAtCost,
  getAttackRange,
  type PathResult,
} from "./grid/pathfinding";

export {
  hasLineOfSight,
  getVisibleHexes,
  canSeeUnit,
  getCoverBetween,
  getCoverDodgeBonus,
  getCoverDamageReduction,
  getElevationBonus,
  isFlankingTarget,
  getFlankingBonus,
  getSightCone,
} from "./grid/lineOfSight";

// Units
export {
  ENEMY_TEMPLATES,
  ALLY_TEMPLATES,
  createPlayerUnit,
  createEnemyUnit,
  createAllyUnit,
  createSummonUnit,
  isUnitAlive,
  getUnitHealthPercent,
  applyDamageToUnit,
} from "./units/unitTypes";

export {
  getEnemyAIDecision,
  type AIDecision,
  type ThreatAssessment,
} from "./units/enemyAI";

// Gadgets
export {
  GADGET_CATALOG,
  OFFENSIVE_GADGETS,
  DEFENSIVE_GADGETS,
  UTILITY_GADGETS,
  getGadgetTemplate,
  getGadgetsByType,
  canUseGadget,
  createGadgetInstance,
  calculateGadgetDamage,
  calculateGadgetHeal,
  tickGadgetCooldowns,
  getStarterGadgets,
} from "./gadgets/gadgetCatalog";

export { executeGadget } from "./gadgets/gadgetExecutor";

// Actions
export {
  executeMoveAction,
  executeAttackAction,
  executeOverwatchAction,
  calculateAttackPreview,
  getValidMoveDestinations,
  getValidAttackTargets,
  checkOverwatchTrigger,
} from "./actions/combatActions";

// 3D Components
export { HexTile } from "./components/HexTile";
export { CombatOverlay } from "./components/CombatOverlay";
export { UnitMesh } from "./components/UnitMesh";
export { MovementPreview, RangeIndicator } from "./components/MovementPreview";

// HUD Components
export { TurnOrderBar } from "./hud/TurnOrderBar";
export { ActionBar } from "./hud/ActionBar";
export { CombatHUD } from "./hud/CombatHUD";
