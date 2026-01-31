// src/app/world/stores/hexBoardStore.ts
// Zustand store wrapping pure hex board state functions

import create from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type { HexCoord } from "../../combat/types";
import {
  type HexBoardState,
  type BoardEntity,
  type TerrainType,
  createBoardState,
  placeEntity,
  removeEntity,
  moveEntity,
  updateEntity,
  getEntitiesAt,
  getEntity,
  getEntityHex,
  getEntitiesByType,
  isHexOccupied,
  getTile,
  setTerrain,
  advanceTurn,
  undoTurn,
  revealFog,
  setVisibility,
  serializeBoardState,
  deserializeBoardState,
} from "../hex";

// ============================================================================
// Store State
// ============================================================================

interface HexBoardStoreState {
  /** Current board state */
  board: HexBoardState | null;

  /** Currently selected entity ID */
  selectedEntityId: string | null;

  /** Highlighted hexes (for path preview, range, etc.) */
  highlightedHexes: HexCoord[];

  /** Movement mode active */
  movementMode: "idle" | "selecting" | "pathfinding";
}

interface HexBoardStoreActions {
  // Board lifecycle
  initBoard: (id: string) => void;
  resetBoard: () => void;
  loadBoard: (data: object) => void;
  saveBoard: () => object | null;

  // Entity operations
  addEntity: (entity: BoardEntity) => void;
  deleteEntity: (entityId: string) => void;
  moveEntityTo: (entityId: string, path: HexCoord[]) => void;
  setEntityProp: (entityId: string, updates: Partial<BoardEntity>) => void;

  // Selection
  selectEntity: (entityId: string | null) => void;
  setHighlight: (hexes: HexCoord[]) => void;
  clearHighlight: () => void;

  // Terrain
  setHexTerrain: (coord: HexCoord, terrain: TerrainType) => void;

  // Turn management
  nextTurn: () => void;
  undo: () => void;

  // Visibility
  revealArea: (coords: HexCoord[]) => void;
  updateVisibility: (visibleCoords: HexCoord[]) => void;

  // Movement mode
  setMovementMode: (mode: "idle" | "selecting" | "pathfinding") => void;

  // Queries (convenience wrappers)
  getEntityAt: (coord: HexCoord) => BoardEntity[];
  getEntityById: (id: string) => BoardEntity | undefined;
  getEntityPosition: (id: string) => HexCoord | undefined;
  getPlayerEntity: () => BoardEntity | undefined;
  isOccupied: (coord: HexCoord) => boolean;
}

type HexBoardStore = HexBoardStoreState & HexBoardStoreActions;

// ============================================================================
// Store Implementation
// ============================================================================

export const useHexBoardStore = create(
  subscribeWithSelector<HexBoardStore>((set, get) => ({
    // Initial state
    board: null,
    selectedEntityId: null,
    highlightedHexes: [],
    movementMode: "idle",

    // Board lifecycle
    initBoard: (id: string) => {
      set({ board: createBoardState(id), selectedEntityId: null, highlightedHexes: [] });
    },

    resetBoard: () => {
      set({ board: null, selectedEntityId: null, highlightedHexes: [], movementMode: "idle" });
    },

    loadBoard: (data: object) => {
      try {
        const board = deserializeBoardState(data as any);
        set({ board, selectedEntityId: null, highlightedHexes: [] });
      } catch (e) {
        console.error("Failed to load board:", e);
      }
    },

    saveBoard: () => {
      const { board } = get();
      return board ? serializeBoardState(board) : null;
    },

    // Entity operations
    addEntity: (entity: BoardEntity) => {
      const { board } = get();
      if (!board) return;
      set({ board: placeEntity(board, entity) });
    },

    deleteEntity: (entityId: string) => {
      const { board, selectedEntityId } = get();
      if (!board) return;
      set({
        board: removeEntity(board, entityId),
        selectedEntityId: selectedEntityId === entityId ? null : selectedEntityId,
      });
    },

    moveEntityTo: (entityId: string, path: HexCoord[]) => {
      const { board } = get();
      if (!board) return;
      set({ board: moveEntity(board, entityId, path) });
    },

    setEntityProp: (entityId: string, updates: Partial<BoardEntity>) => {
      const { board } = get();
      if (!board) return;
      set({ board: updateEntity(board, entityId, updates) });
    },

    // Selection
    selectEntity: (entityId: string | null) => {
      set({ selectedEntityId: entityId });
    },

    setHighlight: (hexes: HexCoord[]) => {
      set({ highlightedHexes: hexes });
    },

    clearHighlight: () => {
      set({ highlightedHexes: [] });
    },

    // Terrain
    setHexTerrain: (coord: HexCoord, terrain: TerrainType) => {
      const { board } = get();
      if (!board) return;
      set({ board: setTerrain(board, coord, terrain) });
    },

    // Turn management
    nextTurn: () => {
      const { board } = get();
      if (!board) return;
      set({ board: advanceTurn(board) });
    },

    undo: () => {
      const { board } = get();
      if (!board) return;
      set({ board: undoTurn(board) });
    },

    // Visibility
    revealArea: (coords: HexCoord[]) => {
      const { board } = get();
      if (!board) return;
      set({ board: revealFog(board, coords) });
    },

    updateVisibility: (visibleCoords: HexCoord[]) => {
      const { board } = get();
      if (!board) return;
      set({ board: setVisibility(board, visibleCoords) });
    },

    // Movement mode
    setMovementMode: (mode: "idle" | "selecting" | "pathfinding") => {
      set({ movementMode: mode });
    },

    // Query helpers
    getEntityAt: (coord: HexCoord) => {
      const { board } = get();
      return board ? getEntitiesAt(board, coord) : [];
    },

    getEntityById: (id: string) => {
      const { board } = get();
      return board ? getEntity(board, id) : undefined;
    },

    getEntityPosition: (id: string) => {
      const { board } = get();
      return board ? getEntityHex(board, id) : undefined;
    },

    getPlayerEntity: () => {
      const { board } = get();
      if (!board) return undefined;
      const players = getEntitiesByType(board, "player");
      return players[0];
    },

    isOccupied: (coord: HexCoord) => {
      const { board } = get();
      return board ? isHexOccupied(board, coord) : false;
    },
  }))
);

// ============================================================================
// Selectors
// ============================================================================

/** Select the current board state */
export const selectBoard = (state: HexBoardStore) => state.board;

/** Select the selected entity */
export const selectSelectedEntity = (state: HexBoardStore) => {
  if (!state.board || !state.selectedEntityId) return null;
  return getEntity(state.board, state.selectedEntityId) ?? null;
};

/** Select highlighted hexes */
export const selectHighlightedHexes = (state: HexBoardStore) => state.highlightedHexes;

/** Select current turn */
export const selectTurn = (state: HexBoardStore) => state.board?.turn ?? 0;

/** Select movement mode */
export const selectMovementMode = (state: HexBoardStore) => state.movementMode;
