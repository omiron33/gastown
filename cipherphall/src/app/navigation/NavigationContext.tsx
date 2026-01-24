// src/app/navigation/NavigationContext.tsx
// React context for navigation and minimap state management

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useRef,
  useEffect,
  type ReactNode,
} from "react";
import type {
  NavigationState,
  Waypoint,
  MapPOI,
  MapMode,
  MapSettings,
  NavigationEvent,
  NavigationEventListener,
} from "./types";
import {
  DEFAULT_NAVIGATION_STATE,
  FOG_CELL_SIZE,
  REVEAL_RADIUS,
  WAYPOINT_REACH_DISTANCE,
  MINIMAP_ZOOM_LEVELS,
} from "./constants";

// ============================================================================
// Actions
// ============================================================================

type NavigationAction =
  | { type: "UPDATE_PLAYER_POSITION"; x: number; z: number; yaw: number }
  | { type: "SET_WAYPOINT"; waypoint: Waypoint }
  | { type: "CLEAR_WAYPOINT" }
  | { type: "ADD_QUEST_OBJECTIVE"; waypoint: Waypoint }
  | { type: "REMOVE_QUEST_OBJECTIVE"; waypointId: string }
  | { type: "SET_MAP_MODE"; mode: MapMode }
  | { type: "SET_ZOOM"; zoom: number }
  | { type: "SET_PAN_OFFSET"; x: number; z: number }
  | { type: "REVEAL_CELLS"; cellIds: string[] }
  | { type: "DISCOVER_POI"; poiId: string }
  | { type: "SET_POIS"; pois: MapPOI[] }
  | { type: "UPDATE_SETTINGS"; settings: Partial<MapSettings> }
  | { type: "RESET_EXPLORATION" };

// ============================================================================
// Reducer
// ============================================================================

function navigationReducer(
  state: NavigationState,
  action: NavigationAction
): NavigationState {
  switch (action.type) {
    case "UPDATE_PLAYER_POSITION":
      return {
        ...state,
        playerPosition: { x: action.x, z: action.z },
        playerYaw: action.yaw,
      };

    case "SET_WAYPOINT":
      return {
        ...state,
        activeWaypoint: action.waypoint,
      };

    case "CLEAR_WAYPOINT":
      return {
        ...state,
        activeWaypoint: null,
      };

    case "ADD_QUEST_OBJECTIVE": {
      const existing = state.questObjectives.find(
        (w) => w.id === action.waypoint.id
      );
      if (existing) return state;
      return {
        ...state,
        questObjectives: [...state.questObjectives, action.waypoint],
      };
    }

    case "REMOVE_QUEST_OBJECTIVE":
      return {
        ...state,
        questObjectives: state.questObjectives.filter(
          (w) => w.id !== action.waypointId
        ),
      };

    case "SET_MAP_MODE":
      return {
        ...state,
        mapMode: action.mode,
      };

    case "SET_ZOOM": {
      const clampedZoom = Math.max(
        MINIMAP_ZOOM_LEVELS[0],
        Math.min(MINIMAP_ZOOM_LEVELS[MINIMAP_ZOOM_LEVELS.length - 1], action.zoom)
      );
      return {
        ...state,
        zoom: clampedZoom,
      };
    }

    case "SET_PAN_OFFSET":
      return {
        ...state,
        panOffset: { x: action.x, z: action.z },
      };

    case "REVEAL_CELLS": {
      const newCells = new Set(state.exploredCells);
      action.cellIds.forEach((id) => newCells.add(id));
      const totalCells = calculateTotalCells();
      const explorationPercent = (newCells.size / totalCells) * 100;
      return {
        ...state,
        exploredCells: newCells,
        explorationPercent,
      };
    }

    case "DISCOVER_POI": {
      const newDiscovered = new Set(state.discoveredPOIs);
      newDiscovered.add(action.poiId);
      return {
        ...state,
        discoveredPOIs: newDiscovered,
        pois: state.pois.map((poi) =>
          poi.id === action.poiId ? { ...poi, discovered: true } : poi
        ),
      };
    }

    case "SET_POIS":
      return {
        ...state,
        pois: action.pois,
      };

    case "UPDATE_SETTINGS":
      return {
        ...state,
        settings: { ...state.settings, ...action.settings },
      };

    case "RESET_EXPLORATION":
      return {
        ...state,
        exploredCells: new Set<string>(),
        discoveredPOIs: new Set<string>(),
        explorationPercent: 0,
        pois: state.pois.map((poi) => ({ ...poi, discovered: false })),
      };

    default:
      return state;
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

function calculateTotalCells(): number {
  // Approximate total cells based on world bounds
  const worldSize = 400; // -200 to 200
  const cellsPerSide = Math.ceil(worldSize / FOG_CELL_SIZE);
  return cellsPerSide * cellsPerSide;
}

function positionToCell(x: number, z: number): string {
  const cellX = Math.floor(x / FOG_CELL_SIZE);
  const cellZ = Math.floor(z / FOG_CELL_SIZE);
  return `${cellX},${cellZ}`;
}

function getCellsInRadius(x: number, z: number, radius: number): string[] {
  const cells: string[] = [];
  const cellRadius = Math.ceil(radius / FOG_CELL_SIZE);
  const centerCellX = Math.floor(x / FOG_CELL_SIZE);
  const centerCellZ = Math.floor(z / FOG_CELL_SIZE);

  for (let dx = -cellRadius; dx <= cellRadius; dx++) {
    for (let dz = -cellRadius; dz <= cellRadius; dz++) {
      const dist = Math.sqrt(dx * dx + dz * dz) * FOG_CELL_SIZE;
      if (dist <= radius) {
        cells.push(`${centerCellX + dx},${centerCellZ + dz}`);
      }
    }
  }

  return cells;
}

function getDistance(
  x1: number,
  z1: number,
  x2: number,
  z2: number
): number {
  return Math.sqrt((x2 - x1) ** 2 + (z2 - z1) ** 2);
}

// ============================================================================
// Context Value Type
// ============================================================================

type NavigationContextValue = {
  state: NavigationState;

  // Player tracking
  updatePlayerPosition: (x: number, z: number, yaw: number) => void;

  // Waypoints
  setWaypoint: (
    x: number,
    z: number,
    label: string,
    type?: "custom" | "quest" | "poi"
  ) => void;
  clearWaypoint: () => void;
  addQuestObjective: (waypoint: Waypoint) => void;
  removeQuestObjective: (waypointId: string) => void;

  // Map controls
  toggleMap: () => void;
  setMapMode: (mode: MapMode) => void;
  setZoom: (zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  setPanOffset: (x: number, z: number) => void;
  centerOnPlayer: () => void;

  // Exploration
  revealArea: (x: number, z: number, radius?: number) => void;
  discoverPOI: (poiId: string) => void;
  resetExploration: () => void;

  // POI management
  setPOIs: (pois: MapPOI[]) => void;

  // Settings
  updateSettings: (settings: Partial<MapSettings>) => void;

  // Events
  subscribe: (listener: NavigationEventListener) => () => void;

  // Computed
  getDistanceToWaypoint: () => number | null;
  getAngleToWaypoint: () => number | null;
  isAreaExplored: (x: number, z: number) => boolean;
};

const NavigationContext = createContext<NavigationContextValue | null>(null);

// ============================================================================
// Provider
// ============================================================================

type NavigationProviderProps = {
  children: ReactNode;
};

export function NavigationProvider({ children }: NavigationProviderProps) {
  const [state, dispatch] = useReducer(
    navigationReducer,
    {
      ...DEFAULT_NAVIGATION_STATE,
      exploredCells: new Set<string>(),
      discoveredPOIs: new Set<string>(),
    } as NavigationState
  );

  const listenersRef = useRef<Set<NavigationEventListener>>(new Set());

  // Emit event
  const emit = useCallback((event: NavigationEvent) => {
    listenersRef.current.forEach((listener) => {
      try {
        listener(event);
      } catch (e) {
        console.error("Navigation event listener error:", e);
      }
    });
  }, []);

  // ========================================
  // Player Tracking
  // ========================================

  const updatePlayerPosition = useCallback(
    (x: number, z: number, yaw: number) => {
      dispatch({ type: "UPDATE_PLAYER_POSITION", x, z, yaw });

      // Auto-reveal fog of war
      if (state.settings.fogOfWarEnabled) {
        const cells = getCellsInRadius(x, z, REVEAL_RADIUS);
        const newCells = cells.filter((c) => !state.exploredCells.has(c));
        if (newCells.length > 0) {
          dispatch({ type: "REVEAL_CELLS", cellIds: newCells });
          newCells.forEach((cellId) => {
            emit({ type: "area_discovered", cellId });
          });
        }
      }

      // Check waypoint reached
      if (state.activeWaypoint) {
        const dist = getDistance(
          x,
          z,
          state.activeWaypoint.position.x,
          state.activeWaypoint.position.z
        );
        if (dist < WAYPOINT_REACH_DISTANCE) {
          emit({ type: "waypoint_reached", waypointId: state.activeWaypoint.id });
          dispatch({ type: "CLEAR_WAYPOINT" });
        }
      }

      // Check POI discovery
      state.pois.forEach((poi) => {
        if (!poi.discovered) {
          const dist = getDistance(x, z, poi.position.x, poi.position.z);
          if (dist < REVEAL_RADIUS * 0.5) {
            dispatch({ type: "DISCOVER_POI", poiId: poi.id });
            emit({ type: "poi_discovered", poiId: poi.id, poiName: poi.name });
          }
        }
      });
    },
    [state.settings.fogOfWarEnabled, state.exploredCells, state.activeWaypoint, state.pois, emit]
  );

  // ========================================
  // Waypoints
  // ========================================

  const setWaypoint = useCallback(
    (
      x: number,
      z: number,
      label: string,
      type: "custom" | "quest" | "poi" = "custom"
    ) => {
      const waypoint: Waypoint = {
        id: `waypoint-${Date.now()}`,
        position: { x, z },
        label,
        type,
      };
      dispatch({ type: "SET_WAYPOINT", waypoint });
      emit({ type: "waypoint_set", waypoint });
    },
    [emit]
  );

  const clearWaypoint = useCallback(() => {
    dispatch({ type: "CLEAR_WAYPOINT" });
    emit({ type: "waypoint_cleared" });
  }, [emit]);

  const addQuestObjective = useCallback((waypoint: Waypoint) => {
    dispatch({ type: "ADD_QUEST_OBJECTIVE", waypoint });
  }, []);

  const removeQuestObjective = useCallback((waypointId: string) => {
    dispatch({ type: "REMOVE_QUEST_OBJECTIVE", waypointId });
  }, []);

  // ========================================
  // Map Controls
  // ========================================

  const toggleMap = useCallback(() => {
    const newMode: MapMode =
      state.mapMode === "hidden"
        ? "minimap"
        : state.mapMode === "minimap"
        ? "fullscreen"
        : "minimap";
    dispatch({ type: "SET_MAP_MODE", mode: newMode });
    emit({ type: "map_toggled", mode: newMode });
  }, [state.mapMode, emit]);

  const setMapMode = useCallback(
    (mode: MapMode) => {
      dispatch({ type: "SET_MAP_MODE", mode });
      emit({ type: "map_toggled", mode });
    },
    [emit]
  );

  const setZoom = useCallback((zoom: number) => {
    dispatch({ type: "SET_ZOOM", zoom });
  }, []);

  const zoomIn = useCallback(() => {
    const currentIndex = MINIMAP_ZOOM_LEVELS.indexOf(state.zoom);
    if (currentIndex < MINIMAP_ZOOM_LEVELS.length - 1) {
      dispatch({ type: "SET_ZOOM", zoom: MINIMAP_ZOOM_LEVELS[currentIndex + 1] });
    }
  }, [state.zoom]);

  const zoomOut = useCallback(() => {
    const currentIndex = MINIMAP_ZOOM_LEVELS.indexOf(state.zoom);
    if (currentIndex > 0) {
      dispatch({ type: "SET_ZOOM", zoom: MINIMAP_ZOOM_LEVELS[currentIndex - 1] });
    }
  }, [state.zoom]);

  const setPanOffset = useCallback((x: number, z: number) => {
    dispatch({ type: "SET_PAN_OFFSET", x, z });
  }, []);

  const centerOnPlayer = useCallback(() => {
    dispatch({ type: "SET_PAN_OFFSET", x: 0, z: 0 });
  }, []);

  // ========================================
  // Exploration
  // ========================================

  const revealArea = useCallback(
    (x: number, z: number, radius: number = REVEAL_RADIUS) => {
      const cells = getCellsInRadius(x, z, radius);
      dispatch({ type: "REVEAL_CELLS", cellIds: cells });
    },
    []
  );

  const discoverPOI = useCallback(
    (poiId: string) => {
      const poi = state.pois.find((p) => p.id === poiId);
      if (poi && !poi.discovered) {
        dispatch({ type: "DISCOVER_POI", poiId });
        emit({ type: "poi_discovered", poiId, poiName: poi.name });
      }
    },
    [state.pois, emit]
  );

  const resetExploration = useCallback(() => {
    dispatch({ type: "RESET_EXPLORATION" });
  }, []);

  // ========================================
  // POI Management
  // ========================================

  const setPOIs = useCallback((pois: MapPOI[]) => {
    dispatch({ type: "SET_POIS", pois });
  }, []);

  // ========================================
  // Settings
  // ========================================

  const updateSettings = useCallback((settings: Partial<MapSettings>) => {
    dispatch({ type: "UPDATE_SETTINGS", settings });
  }, []);

  // ========================================
  // Events
  // ========================================

  const subscribe = useCallback((listener: NavigationEventListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  // ========================================
  // Computed Values
  // ========================================

  const getDistanceToWaypoint = useCallback((): number | null => {
    if (!state.activeWaypoint) return null;
    return getDistance(
      state.playerPosition.x,
      state.playerPosition.z,
      state.activeWaypoint.position.x,
      state.activeWaypoint.position.z
    );
  }, [state.activeWaypoint, state.playerPosition]);

  const getAngleToWaypoint = useCallback((): number | null => {
    if (!state.activeWaypoint) return null;
    const dx = state.activeWaypoint.position.x - state.playerPosition.x;
    const dz = state.activeWaypoint.position.z - state.playerPosition.z;
    return Math.atan2(dx, dz) * (180 / Math.PI);
  }, [state.activeWaypoint, state.playerPosition]);

  const isAreaExplored = useCallback(
    (x: number, z: number): boolean => {
      const cellId = positionToCell(x, z);
      return state.exploredCells.has(cellId);
    },
    [state.exploredCells]
  );

  // ========================================
  // Keyboard Shortcuts
  // ========================================

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case "m":
          toggleMap();
          break;
        case "n":
          if (state.mapMode === "hidden") {
            setMapMode("minimap");
          } else if (state.mapMode === "minimap") {
            setMapMode("hidden");
          }
          break;
        case "escape":
          if (state.mapMode === "fullscreen") {
            setMapMode("minimap");
          }
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [state.mapMode, toggleMap, setMapMode]);

  // ========================================
  // Context Value
  // ========================================

  const value: NavigationContextValue = {
    state,
    updatePlayerPosition,
    setWaypoint,
    clearWaypoint,
    addQuestObjective,
    removeQuestObjective,
    toggleMap,
    setMapMode,
    setZoom,
    zoomIn,
    zoomOut,
    setPanOffset,
    centerOnPlayer,
    revealArea,
    discoverPOI,
    resetExploration,
    setPOIs,
    updateSettings,
    subscribe,
    getDistanceToWaypoint,
    getAngleToWaypoint,
    isAreaExplored,
  };

  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  );
}

// ============================================================================
// Hooks
// ============================================================================

export function useNavigation(): NavigationContextValue {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error("useNavigation must be used within a NavigationProvider");
  }
  return context;
}

export function useNavigationOptional(): NavigationContextValue | null {
  return useContext(NavigationContext);
}
