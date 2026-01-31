// src/app/world/hex/useHexWorld.ts
// Integration hook combining hex movement, board state, POI interactions, and events.
// Phase 5 of hex world rebuild.

import { useCallback, useEffect, useRef, useMemo } from "react";
import type { MutableRefObject } from "react";

import type { HexCoord, HexPosition } from "../../combat/types";
import type { InteractableDefinition, SceneId } from "../poi";
import type { MovementEvent, WASDDirection } from "../movement/types";
import type { HexMovementControllerRef } from "../movement/HexMovementController";

import { hexToWorld, hexKey } from "./hexMath";
import { getInteractablePoi, getPoiAtHex, type HexPOI } from "./hexPoi";
import { useHexBoardStore } from "../stores/hexBoardStore";
import { hexWorldEvents, type HexWorldEvent } from "./hexEvents";

// ============================================================================
// Types
// ============================================================================

export interface UseHexWorldOptions {
  /** Whether hex world is active */
  enabled: boolean;

  /** Current scene */
  scene: SceneId;

  /** Ref to the HexMovementController */
  movementRef: MutableRefObject<HexMovementControllerRef | null>;

  /** Camera yaw ref for WASD mapping */
  cameraYawRef?: MutableRefObject<number>;

  /** Called when a POI should be activated (terminal, NPC, portal) */
  onActivatePoi?: (poi: InteractableDefinition) => void;

  /** Called when a scene transition is requested */
  onSceneTransition?: (targetScene: SceneId, spawnHex?: HexCoord) => void;
}

export interface UseHexWorldResult {
  /** Handle WASD input */
  handleWASD: (direction: WASDDirection) => void;

  /** Handle hex click (pathfind to hex) */
  handleHexClick: (coord: HexCoord) => void;

  /** Handle movement event from HexMovementController */
  handleMovementEvent: (event: MovementEvent) => void;

  /** Handle hex arrival (called when player lands on a new hex) */
  handleHexChange: (hex: HexCoord) => void;

  /** Subscribe to hex world events */
  subscribe: (listener: (event: HexWorldEvent) => void) => () => void;

  /** Get nearby interactable POI (at or adjacent to player hex) */
  getNearbyPoi: () => HexPOI | undefined;

  /** Current player hex (read from movement controller) */
  getPlayerHex: () => HexCoord;
}

// ============================================================================
// Hook
// ============================================================================

export function useHexWorld(options: UseHexWorldOptions): UseHexWorldResult {
  const {
    enabled,
    scene,
    movementRef,
    onActivatePoi,
    onSceneTransition,
  } = options;

  const previousHex = useRef<HexCoord>({ q: 0, r: 0 });
  const moveEntityTo = useHexBoardStore((s: { moveEntityTo: (entityId: string, path: HexCoord[]) => void }) => s.moveEntityTo);
  const getPlayerEntity = useHexBoardStore((s: { getPlayerEntity: () => { id: string; hex: HexCoord } | undefined }) => s.getPlayerEntity);

  // ---- WASD Input ----
  const handleWASD = useCallback(
    (direction: WASDDirection) => {
      if (!enabled) return;
      movementRef.current?.moveInDirection(direction);
    },
    [enabled, movementRef]
  );

  // ---- Hex Click (pathfind) ----
  const handleHexClick = useCallback(
    (coord: HexCoord) => {
      if (!enabled) return;

      hexWorldEvents.emit({ type: "hex:select", hex: coord });

      movementRef.current?.moveToHex(coord);
    },
    [enabled, movementRef]
  );

  // ---- Movement Events (forwarded from HexMovementController) ----
  const handleMovementEvent = useCallback(
    (event: MovementEvent) => {
      if (!enabled) return;

      // Forward to hex event system
      hexWorldEvents.emit({ type: "hex:movement", inner: event });
    },
    [enabled]
  );

  // ---- Hex Change (player arrived at new hex) ----
  const handleHexChange = useCallback(
    (hex: HexCoord) => {
      if (!enabled) return;

      const prev = previousHex.current;
      previousHex.current = hex;

      // Emit move event
      hexWorldEvents.emit({
        type: "hex:move",
        from: prev,
        to: hex,
      });

      // Sync board state: move player entity to new hex
      const player = getPlayerEntity();
      if (player) {
        moveEntityTo(player.id, [hex]);
      }

      // Emit entity update
      if (player) {
        hexWorldEvents.emit({
          type: "hex:entity-update",
          entityId: player.id,
          hex,
        });
      }

      // Check POI proximity
      const poi = getInteractablePoi(hex);
      if (poi) {
        hexWorldEvents.emit({
          type: "hex:interact",
          poi,
          playerHex: hex,
        });

        // Auto-activate portals when stepped on directly
        const directPoi = getPoiAtHex(hex);
        if (directPoi?.kind === "portal" && directPoi.portalTarget) {
          const targetScene = directPoi.portalTarget as SceneId;
          hexWorldEvents.emit({
            type: "hex:scene-transition",
            from: scene,
            to: targetScene,
            portalId: directPoi.id,
          });
          onSceneTransition?.(targetScene);
        }

        // Notify for other POI types (terminal, NPC, gate) - proximity only
        if (directPoi && directPoi.kind !== "portal") {
          onActivatePoi?.(directPoi);
        }
      }
    },
    [enabled, scene, getPlayerEntity, moveEntityTo, onActivatePoi, onSceneTransition]
  );

  // ---- Event Subscription ----
  const subscribe = useCallback(
    (listener: (event: HexWorldEvent) => void) => {
      return hexWorldEvents.on(listener);
    },
    []
  );

  // ---- Nearby POI Query ----
  const getNearbyPoi = useCallback((): HexPOI | undefined => {
    const hex = movementRef.current?.getCurrentHex() ?? { q: 0, r: 0 };
    return getInteractablePoi(hex);
  }, [movementRef]);

  // ---- Player Hex Query ----
  const getPlayerHex = useCallback((): HexCoord => {
    return movementRef.current?.getCurrentHex() ?? { q: 0, r: 0 };
  }, [movementRef]);

  // Cleanup event listeners on unmount
  useEffect(() => {
    return () => {
      hexWorldEvents.clear();
    };
  }, []);

  return {
    handleWASD,
    handleHexClick,
    handleMovementEvent,
    handleHexChange,
    subscribe,
    getNearbyPoi,
    getPlayerHex,
  };
}
