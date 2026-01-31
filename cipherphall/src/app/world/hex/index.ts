// src/app/world/hex/index.ts
// Unified hex API for world rendering

// ============================================================================
// Hex Math
// ============================================================================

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
  // Distance & Neighbors
  hexDistance,
  hexNeighbors,
  hexInDirection,
  hexesInRange,
  hexRing,
  hexSpiral,
  // Line drawing
  hexLine,
  // Key utilities
  hexKey,
  parseHexKey,
  hexEquals,
} from "./hexMath";

// ============================================================================
// Hex POI
// ============================================================================

export {
  // Types
  type HexPOI,
  type HexBounds,
  // Constants
  HUB_HEX_BOUNDS,
  HUB_BLOCKED_HEXES,
  // POI mappings
  HUB_HEX_TERMINALS,
  HUB_HEX_NPCS,
  HUB_HEX_GATES,
  HUB_HEX_PORTALS,
  HUB_HEX_SCENE_PORTALS,
  ALL_HUB_HEX_POIS,
  // Functions
  worldPoiToHexPoi,
  isWalkable,
  getPoiAtHex,
  getPoiById,
  poiToHex,
  getInteractablePoi,
  isPoiHex,
  getPoisInScene,
  validatePoiPlacements,
} from "./hexPoi";

// ============================================================================
// Hex Movement
// ============================================================================

export {
  // Types
  type WASDDirection,
  type ObstacleCheck,
  type MoveResult,
  type ValidMove,
  type HexHazard,
  type HazardType,
  type QueuedMove,
  // Pathfinding
  findPath,
  isInBounds,
  // Valid moves
  getValidMoves,
  isValidMove,
  // WASD direction
  HEX_DIRECTION_NAMES,
  wasdToHexDirection,
  getWasdTarget,
  hexDirectionToFacing,
  // Obstacle helpers
  createOccupiedCheck,
  createEntityOccupiedCheck,
  // Hazards
  getHazardCost,
  checkPathHazards,
  // Path validation
  validatePath,
  // Movement queue
  processMovementQueue,
} from "./hexMovement";

// ============================================================================
// Hex Board State
// ============================================================================

export {
  // Types
  type TerrainType,
  type FogState,
  type EntityType,
  type HexTileState,
  type BoardEntity,
  type HexBoardState,
  type BoardStateSnapshot,
  // State creation
  createBoardState,
  cloneBoardState,
  // Entity operations
  placeEntity,
  removeEntity,
  moveEntity,
  updateEntity,
  // Entity queries
  getEntitiesAt,
  getEntity,
  getEntityHex,
  getEntitiesByType,
  isHexOccupied,
  // Tile operations
  getTile,
  updateTile,
  setTerrain,
  // Fog of war
  revealFog,
  setVisibility,
  // Turn management
  advanceTurn,
  restoreSnapshot,
  undoTurn,
  getSnapshot,
  // Utility
  createBoardObstacleCheck,
  serializeBoardState,
  deserializeBoardState,
} from "./hexBoardState";

// ============================================================================
// Hex World Integration Hook
// ============================================================================

export { useHexWorld, type UseHexWorldOptions, type UseHexWorldResult } from "./useHexWorld";

// ============================================================================
// Hex Events
// ============================================================================

export {
  // Types
  type HexWorldEvent,
  type HexMoveEvent,
  type HexInteractEvent,
  type HexSelectEvent,
  type HexSceneTransitionEvent,
  type HexEntityUpdateEvent,
  type HexMovementForwardEvent,
  type HexEventListener,
  // Class
  HexEventEmitter,
  // Singleton
  hexWorldEvents,
} from "./hexEvents";

// ============================================================================
// Types
// ============================================================================

// Re-export types from combat types (canonical source)
export type { HexCoord, CubeCoord, HexPosition } from "../../combat/types";
