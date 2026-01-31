// src/app/world/hex/hexBoardState.ts
// Pure state management for hex board (no React dependencies)

import type { HexCoord } from "../../combat/types";
import { hexKey, hexEquals } from "./hexMath";
import { HUB_HEX_BOUNDS, HUB_BLOCKED_HEXES, type HexBounds } from "./hexPoi";

// ============================================================================
// Types
// ============================================================================

/** Terrain type for a hex tile */
export type TerrainType = "clear" | "difficult" | "blocked" | "hazard" | "interactable";

/** Fog of war state */
export type FogState = "hidden" | "revealed" | "visible";

/** Entity type on the board */
export type EntityType = "player" | "npc" | "enemy" | "object" | "portal";

/** Hex tile state */
export interface HexTileState {
  coord: HexCoord;
  terrain: TerrainType;
  fog: FogState;
  elevation: number;
  customColor?: string;
}

/** Entity on the board */
export interface BoardEntity {
  id: string;
  type: EntityType;
  hex: HexCoord;
  facing: number; // radians
  visible: boolean;
  props?: Record<string, unknown>;
}

/** Full board state */
export interface HexBoardState {
  /** Unique board ID */
  id: string;

  /** Board bounds */
  bounds: HexBounds;

  /** Tile states (key = hexKey) */
  tiles: Map<string, HexTileState>;

  /** Entities by ID */
  entities: Map<string, BoardEntity>;

  /** Entity lookup by hex (key = hexKey, value = entity IDs) */
  hexToEntities: Map<string, Set<string>>;

  /** Turn counter for state tracking */
  turn: number;

  /** Snapshot history for undo */
  history: BoardStateSnapshot[];

  /** Max history length */
  maxHistory: number;
}

/** Lightweight snapshot for undo/replay */
export interface BoardStateSnapshot {
  turn: number;
  timestamp: number;
  entities: Array<{ id: string; hex: HexCoord; facing: number }>;
}

// ============================================================================
// State Creation
// ============================================================================

/**
 * Create initial board state.
 */
export function createBoardState(
  id: string,
  bounds: HexBounds = HUB_HEX_BOUNDS,
  maxHistory = 50
): HexBoardState {
  const tiles = new Map<string, HexTileState>();

  // Initialize tiles within bounds
  for (let q = bounds.minQ; q <= bounds.maxQ; q++) {
    for (let r = bounds.minR; r <= bounds.maxR; r++) {
      const coord = { q, r };
      const key = hexKey(coord);
      const isBlocked = HUB_BLOCKED_HEXES.some(b => hexEquals(b, coord));

      tiles.set(key, {
        coord,
        terrain: isBlocked ? "blocked" : "clear",
        fog: "visible",
        elevation: 0,
      });
    }
  }

  return {
    id,
    bounds,
    tiles,
    entities: new Map(),
    hexToEntities: new Map(),
    turn: 0,
    history: [],
    maxHistory,
  };
}

/**
 * Clone board state (deep copy for immutable updates).
 */
export function cloneBoardState(state: HexBoardState): HexBoardState {
  const tiles = new Map<string, HexTileState>();
  state.tiles.forEach((tile, key) => {
    tiles.set(key, { ...tile });
  });

  const entities = new Map<string, BoardEntity>();
  state.entities.forEach((entity, key) => {
    entities.set(key, { ...entity, props: entity.props ? { ...entity.props } : undefined });
  });

  const hexToEntities = new Map<string, Set<string>>();
  state.hexToEntities.forEach((ids, key) => {
    hexToEntities.set(key, new Set(ids));
  });

  return {
    ...state,
    tiles,
    entities,
    hexToEntities,
    history: [...state.history],
  };
}

// ============================================================================
// Entity Operations
// ============================================================================

/**
 * Place an entity on the board.
 * Returns new state (immutable).
 */
export function placeEntity(
  state: HexBoardState,
  entity: BoardEntity
): HexBoardState {
  const newState = cloneBoardState(state);

  // Add entity
  newState.entities.set(entity.id, entity);

  // Update hex lookup
  const key = hexKey(entity.hex);
  if (!newState.hexToEntities.has(key)) {
    newState.hexToEntities.set(key, new Set());
  }
  newState.hexToEntities.get(key)!.add(entity.id);

  return newState;
}

/**
 * Remove an entity from the board.
 * Returns new state (immutable).
 */
export function removeEntity(
  state: HexBoardState,
  entityId: string
): HexBoardState {
  const entity = state.entities.get(entityId);
  if (!entity) return state;

  const newState = cloneBoardState(state);

  // Remove from entities
  newState.entities.delete(entityId);

  // Remove from hex lookup
  const key = hexKey(entity.hex);
  const hexEntities = newState.hexToEntities.get(key);
  if (hexEntities) {
    hexEntities.delete(entityId);
    if (hexEntities.size === 0) {
      newState.hexToEntities.delete(key);
    }
  }

  return newState;
}

/**
 * Move an entity along a path.
 * Returns new state (immutable).
 */
export function moveEntity(
  state: HexBoardState,
  entityId: string,
  path: HexCoord[]
): HexBoardState {
  const entity = state.entities.get(entityId);
  if (!entity || path.length === 0) return state;

  const newState = cloneBoardState(state);
  const targetHex = path[path.length - 1];

  // Remove from old hex
  const oldKey = hexKey(entity.hex);
  const oldHexEntities = newState.hexToEntities.get(oldKey);
  if (oldHexEntities) {
    oldHexEntities.delete(entityId);
    if (oldHexEntities.size === 0) {
      newState.hexToEntities.delete(oldKey);
    }
  }

  // Calculate new facing from path
  let facing = entity.facing;
  if (path.length >= 2) {
    const from = path[path.length - 2];
    const to = path[path.length - 1];
    // Calculate angle between hexes
    const dx = to.q - from.q;
    const dr = to.r - from.r;
    // Approximate facing based on direction
    facing = Math.atan2(dx * 0.866 + dr * 0.5, dr * 0.75);
  }

  // Update entity
  const updatedEntity: BoardEntity = {
    ...entity,
    hex: targetHex,
    facing,
  };
  newState.entities.set(entityId, updatedEntity);

  // Add to new hex
  const newKey = hexKey(targetHex);
  if (!newState.hexToEntities.has(newKey)) {
    newState.hexToEntities.set(newKey, new Set());
  }
  newState.hexToEntities.get(newKey)!.add(entityId);

  return newState;
}

/**
 * Update entity properties.
 * Returns new state (immutable).
 */
export function updateEntity(
  state: HexBoardState,
  entityId: string,
  updates: Partial<Omit<BoardEntity, "id">>
): HexBoardState {
  const entity = state.entities.get(entityId);
  if (!entity) return state;

  const newState = cloneBoardState(state);

  // Handle hex change specially
  if (updates.hex && !hexEquals(updates.hex, entity.hex)) {
    // Remove from old hex
    const oldKey = hexKey(entity.hex);
    const oldHexEntities = newState.hexToEntities.get(oldKey);
    if (oldHexEntities) {
      oldHexEntities.delete(entityId);
      if (oldHexEntities.size === 0) {
        newState.hexToEntities.delete(oldKey);
      }
    }

    // Add to new hex
    const newKey = hexKey(updates.hex);
    if (!newState.hexToEntities.has(newKey)) {
      newState.hexToEntities.set(newKey, new Set());
    }
    newState.hexToEntities.get(newKey)!.add(entityId);
  }

  // Update entity
  const updatedEntity: BoardEntity = {
    ...entity,
    ...updates,
    props: updates.props ? { ...entity.props, ...updates.props } : entity.props,
  };
  newState.entities.set(entityId, updatedEntity);

  return newState;
}

// ============================================================================
// Entity Queries
// ============================================================================

/**
 * Get all entities at a hex.
 */
export function getEntitiesAt(state: HexBoardState, coord: HexCoord): BoardEntity[] {
  const key = hexKey(coord);
  const entityIds = state.hexToEntities.get(key);
  if (!entityIds) return [];

  return Array.from(entityIds)
    .map(id => state.entities.get(id))
    .filter((e): e is BoardEntity => e !== undefined);
}

/**
 * Get entity by ID.
 */
export function getEntity(state: HexBoardState, entityId: string): BoardEntity | undefined {
  return state.entities.get(entityId);
}

/**
 * Get hex for an entity.
 */
export function getEntityHex(state: HexBoardState, entityId: string): HexCoord | undefined {
  return state.entities.get(entityId)?.hex;
}

/**
 * Get all entities of a type.
 */
export function getEntitiesByType(state: HexBoardState, type: EntityType): BoardEntity[] {
  return Array.from(state.entities.values()).filter(e => e.type === type);
}

/**
 * Check if a hex is occupied by any entity.
 */
export function isHexOccupied(state: HexBoardState, coord: HexCoord): boolean {
  const key = hexKey(coord);
  const entities = state.hexToEntities.get(key);
  return entities !== undefined && entities.size > 0;
}

// ============================================================================
// Tile Operations
// ============================================================================

/**
 * Get tile at coordinate.
 */
export function getTile(state: HexBoardState, coord: HexCoord): HexTileState | undefined {
  return state.tiles.get(hexKey(coord));
}

/**
 * Update tile properties.
 * Returns new state (immutable).
 */
export function updateTile(
  state: HexBoardState,
  coord: HexCoord,
  updates: Partial<Omit<HexTileState, "coord">>
): HexBoardState {
  const key = hexKey(coord);
  const tile = state.tiles.get(key);
  if (!tile) return state;

  const newState = cloneBoardState(state);
  newState.tiles.set(key, { ...tile, ...updates });
  return newState;
}

/**
 * Set terrain type for a hex.
 */
export function setTerrain(
  state: HexBoardState,
  coord: HexCoord,
  terrain: TerrainType
): HexBoardState {
  return updateTile(state, coord, { terrain });
}

// ============================================================================
// Fog of War
// ============================================================================

/**
 * Reveal fog at hexes.
 */
export function revealFog(
  state: HexBoardState,
  coords: HexCoord[]
): HexBoardState {
  const newState = cloneBoardState(state);

  coords.forEach(coord => {
    const key = hexKey(coord);
    const tile = newState.tiles.get(key);
    if (tile && tile.fog !== "visible") {
      newState.tiles.set(key, { ...tile, fog: "revealed" });
    }
  });

  return newState;
}

/**
 * Set visibility for hexes (for current turn).
 */
export function setVisibility(
  state: HexBoardState,
  visibleCoords: HexCoord[]
): HexBoardState {
  const newState = cloneBoardState(state);
  const visibleSet = new Set(visibleCoords.map(hexKey));

  newState.tiles.forEach((tile, key) => {
    if (visibleSet.has(key)) {
      newState.tiles.set(key, { ...tile, fog: "visible" });
    } else if (tile.fog === "visible") {
      newState.tiles.set(key, { ...tile, fog: "revealed" });
    }
  });

  return newState;
}

// ============================================================================
// Turn Management & History
// ============================================================================

/**
 * Advance turn and save snapshot.
 */
export function advanceTurn(state: HexBoardState): HexBoardState {
  const newState = cloneBoardState(state);

  // Create snapshot
  const snapshot: BoardStateSnapshot = {
    turn: state.turn,
    timestamp: Date.now(),
    entities: Array.from(state.entities.values()).map(e => ({
      id: e.id,
      hex: { ...e.hex },
      facing: e.facing,
    })),
  };

  // Add to history, respecting max length
  newState.history = [...state.history, snapshot];
  if (newState.history.length > newState.maxHistory) {
    newState.history = newState.history.slice(-newState.maxHistory);
  }

  newState.turn = state.turn + 1;

  return newState;
}

/**
 * Restore state from a snapshot.
 */
export function restoreSnapshot(
  state: HexBoardState,
  snapshot: BoardStateSnapshot
): HexBoardState {
  const newState = cloneBoardState(state);

  // Clear current hex lookup
  newState.hexToEntities.clear();

  // Restore entity positions
  snapshot.entities.forEach(({ id, hex, facing }) => {
    const entity = newState.entities.get(id);
    if (entity) {
      newState.entities.set(id, { ...entity, hex, facing });

      // Update hex lookup
      const key = hexKey(hex);
      if (!newState.hexToEntities.has(key)) {
        newState.hexToEntities.set(key, new Set());
      }
      newState.hexToEntities.get(key)!.add(id);
    }
  });

  newState.turn = snapshot.turn;

  return newState;
}

/**
 * Undo to previous turn.
 */
export function undoTurn(state: HexBoardState): HexBoardState {
  if (state.history.length === 0) return state;

  const snapshot = state.history[state.history.length - 1];
  const newState = restoreSnapshot(state, snapshot);

  // Remove the used snapshot
  newState.history = state.history.slice(0, -1);

  return newState;
}

/**
 * Get snapshot at a specific turn.
 */
export function getSnapshot(
  state: HexBoardState,
  turn: number
): BoardStateSnapshot | undefined {
  return state.history.find(s => s.turn === turn);
}

// ============================================================================
// Utility
// ============================================================================

/**
 * Create an obstacle check function from board state.
 */
export function createBoardObstacleCheck(
  state: HexBoardState,
  excludeEntityId?: string
): (coord: HexCoord) => boolean {
  return (coord: HexCoord) => {
    // Check terrain
    const tile = getTile(state, coord);
    if (!tile || tile.terrain === "blocked") return true;

    // Check for entities
    const entities = getEntitiesAt(state, coord);
    return entities.some(e => e.id !== excludeEntityId);
  };
}

/**
 * Serialize board state to JSON-safe format.
 */
export function serializeBoardState(state: HexBoardState): object {
  return {
    id: state.id,
    bounds: state.bounds,
    tiles: Array.from(state.tiles.entries()),
    entities: Array.from(state.entities.entries()),
    turn: state.turn,
    history: state.history,
    maxHistory: state.maxHistory,
  };
}

/**
 * Deserialize board state from JSON.
 */
export function deserializeBoardState(data: {
  id: string;
  bounds: HexBounds;
  tiles: Array<[string, HexTileState]>;
  entities: Array<[string, BoardEntity]>;
  turn: number;
  history: BoardStateSnapshot[];
  maxHistory: number;
}): HexBoardState {
  const tiles = new Map(data.tiles);
  const entities = new Map(data.entities);

  // Rebuild hex lookup
  const hexToEntities = new Map<string, Set<string>>();
  entities.forEach((entity) => {
    const key = hexKey(entity.hex);
    if (!hexToEntities.has(key)) {
      hexToEntities.set(key, new Set());
    }
    hexToEntities.get(key)!.add(entity.id);
  });

  return {
    id: data.id,
    bounds: data.bounds,
    tiles,
    entities,
    hexToEntities,
    turn: data.turn,
    history: data.history,
    maxHistory: data.maxHistory,
  };
}
