// src/app/combat/grid/index.ts
// Barrel exports for hex grid system

export {
  // Constants
  HEX_SIZE,
  HEX_WIDTH,
  HEX_HEIGHT,
  HEX_DIRECTIONS,
  // Coordinate conversions
  axialToCube,
  cubeToAxial,
  hexToWorld,
  worldToHex,
  hexRound,
  // Distance & neighbors
  hexDistance,
  hexNeighbors,
  hexInDirection,
  hexesInRange,
  hexRing,
  // Line drawing
  hexLine,
  // Grid management
  hexKey,
  parseHexKey,
  createHexGrid,
  getTile,
  isInBounds,
  // Movement
  getMovementCost,
  isPassable,
  getPassableNeighbors,
} from "./hexGrid";

export type { PathResult } from "./pathfinding";

export {
  findPath,
  getReachableHexes,
  getReachableAtCost,
  getAttackRange,
} from "./pathfinding";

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
} from "./lineOfSight";
