// src/app/state/movementModeStore.ts
// Zustand store for movement mode state (hub-free vs combat-card)

// @ts-nocheck
import create from "zustand";
import type { HexCoord } from "../combat/types";

// ============================================================================
// Types
// ============================================================================

/** Movement mode determines how player input is interpreted */
export type MovementMode = "hub-free" | "combat-card";

/** Camera mode for rendering */
export type CameraMode = "isometric" | "thirdperson";

/** Movement state for the store */
export type MovementModeState = {
  /** Current movement mode */
  mode: MovementMode;

  /** Current camera mode */
  cameraMode: CameraMode;

  /** Whether movement is enabled (false during cutscenes, dialogs, etc.) */
  movementEnabled: boolean;

  /** Current player hex position */
  playerHex: HexCoord;

  /** Player facing direction (radians) */
  playerFacing: number;

  /** Whether player is currently moving */
  isMoving: boolean;

  /** Scene-specific movement bounds */
  currentScene: string;
};

/** Movement store actions */
export type MovementModeActions = {
  /** Set movement mode */
  setMode: (mode: MovementMode) => void;

  /** Toggle camera mode */
  toggleCameraMode: () => void;

  /** Set camera mode directly */
  setCameraMode: (mode: CameraMode) => void;

  /** Enable/disable movement */
  setMovementEnabled: (enabled: boolean) => void;

  /** Update player hex position */
  setPlayerHex: (hex: HexCoord) => void;

  /** Update player facing */
  setPlayerFacing: (facing: number) => void;

  /** Set moving state */
  setIsMoving: (moving: boolean) => void;

  /** Set current scene */
  setCurrentScene: (scene: string) => void;

  /** Enter combat mode (disables free movement) */
  enterCombat: () => void;

  /** Exit combat mode (returns to hub-free) */
  exitCombat: () => void;

  /** Reset to defaults */
  reset: () => void;
};

// ============================================================================
// Default State
// ============================================================================

const DEFAULT_STATE: MovementModeState = {
  mode: "hub-free",
  cameraMode: "isometric",
  movementEnabled: true,
  playerHex: { q: 0, r: 0 },
  playerFacing: 0,
  isMoving: false,
  currentScene: "hub",
};

// ============================================================================
// Store
// ============================================================================

export const useMovementModeStore = create((set) => ({
    // State
    ...DEFAULT_STATE,

    // Actions
    setMode: (mode) => set({ mode }),

    toggleCameraMode: () =>
      set((state) => ({
        cameraMode: state.cameraMode === "isometric" ? "thirdperson" : "isometric",
      })),

    setCameraMode: (cameraMode) => set({ cameraMode }),

    setMovementEnabled: (movementEnabled) => set({ movementEnabled }),

    setPlayerHex: (playerHex) => set({ playerHex }),

    setPlayerFacing: (playerFacing) => set({ playerFacing }),

    setIsMoving: (isMoving) => set({ isMoving }),

    setCurrentScene: (currentScene) => set({ currentScene }),

    enterCombat: () =>
      set({
        mode: "combat-card",
        movementEnabled: false,
      }),

    exitCombat: () =>
      set({
        mode: "hub-free",
        movementEnabled: true,
      }),

    reset: () => set(DEFAULT_STATE),
  })
);

// ============================================================================
// Selectors
// ============================================================================

/** Check if player can move (hub-free mode + movement enabled + not moving) */
export const canPlayerMove = (state: MovementModeState): boolean =>
  state.mode === "hub-free" && state.movementEnabled && !state.isMoving;

/** Check if in combat mode */
export const isInCombat = (state: MovementModeState): boolean =>
  state.mode === "combat-card";

/** Get camera toggle key hint */
export const getCameraToggleHint = (state: MovementModeState): string =>
  state.cameraMode === "isometric"
    ? "Press Tab for third-person"
    : "Press Tab for isometric";

// ============================================================================
// Exports
// ============================================================================

export default useMovementModeStore;
