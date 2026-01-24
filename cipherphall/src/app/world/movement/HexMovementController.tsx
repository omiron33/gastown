// src/app/world/movement/HexMovementController.tsx
// Hex-based tile movement controller for Card Hunter-style movement

import { useRef, useCallback, useEffect, forwardRef, useImperativeHandle, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

import type { HexCoord, HexPosition } from "../../combat/types";
import {
  hexToWorld,
  worldToHex,
  hexNeighbors,
  hexKey,
  HEX_DIRECTIONS,
} from "../../combat/grid/hexGrid";
import { findPath } from "../../combat/grid/pathfinding";

import {
  MOVEMENT_CONFIG,
  type MovementState,
  type MovementEvent,
  type MovementEventListener,
  type HubGridBounds,
  type WASDDirection,
  type HopState,
  isHexValid,
  wasdToHexDirection,
  hexDirectionToFacing,
  calculateHopPosition,
  EASING,
} from "./types";

// ============================================================================
// Types
// ============================================================================

export type HexMovementControllerProps = {
  /** Initial hex position */
  initialHex?: HexCoord;

  /** Hub grid bounds */
  bounds: HubGridBounds;

  /** Whether movement is enabled */
  enabled?: boolean;

  /** Camera yaw ref for WASD direction mapping (read directly for instant updates) */
  cameraYawRef?: MutableRefObject<number>;

  /** Camera mode */
  cameraMode?: "isometric" | "thirdperson";

  /** Event callback */
  onEvent?: MovementEventListener;

  /** Position update callback (called every frame during movement) */
  onPositionUpdate?: (position: HexPosition, facing: number) => void;

  /** Hex change callback (called when player arrives at new hex) */
  onHexChange?: (hex: HexCoord) => void;
};

export type HexMovementControllerRef = {
  /** Get current hex position */
  getCurrentHex: () => HexCoord;
  /** Get current world position */
  getWorldPosition: () => HexPosition;
  /** Get current facing */
  getFacing: () => number;
  /** Move to hex via pathfinding */
  moveToHex: (target: HexCoord) => boolean;
  /** Move in WASD direction */
  moveInDirection: (direction: WASDDirection) => boolean;
  /** Cancel current movement */
  cancelMovement: () => void;
  /** Check if currently moving */
  isMoving: () => boolean;
  /** Teleport to hex (instant, no animation) */
  teleportToHex: (hex: HexCoord) => void;
};

// ============================================================================
// Component
// ============================================================================

export const HexMovementController = forwardRef<
  HexMovementControllerRef,
  HexMovementControllerProps
>(function HexMovementController(
  {
    initialHex = { q: 0, r: 0 },
    bounds,
    enabled = true,
    cameraYawRef,
    cameraMode = "isometric",
    onEvent,
    onPositionUpdate,
    onHexChange,
  },
  ref
) {
  // State refs (using refs for frame-accurate updates)
  const currentHex = useRef<HexCoord>(initialHex);
  const worldPosition = useRef<HexPosition>(hexToWorld(initialHex));
  const facing = useRef<number>(0);
  const movementState = useRef<MovementState>({ type: "idle" });
  const pathQueue = useRef<HexCoord[]>([]);
  const lastInputTime = useRef<number>(0);

  const { clock } = useThree();

  // Emit event
  const emitEvent = useCallback(
    (event: MovementEvent) => {
      onEvent?.(event);
    },
    [onEvent]
  );

  // Start a hop to adjacent hex
  const startHop = useCallback(
    (from: HexCoord, to: HexCoord) => {
      const startPos = hexToWorld(from);
      const endPos = hexToWorld(to);
      const now = clock.elapsedTime;

      const hopState: HopState = {
        startHex: from,
        targetHex: to,
        startTime: now,
        startPos,
        endPos,
      };

      movementState.current = {
        type: "hopping",
        startHex: from,
        targetHex: to,
        progress: 0,
        startTime: now,
      };

      // Calculate facing toward target
      const dx = endPos.x - startPos.x;
      const dz = endPos.z - startPos.z;
      facing.current = Math.atan2(dx, dz);

      emitEvent({ type: "hop-start", from, to });
    },
    [clock, emitEvent]
  );

  // Complete a hop
  const completeHop = useCallback(
    (arrivedAt: HexCoord) => {
      currentHex.current = arrivedAt;
      worldPosition.current = hexToWorld(arrivedAt);

      emitEvent({ type: "hop-end", at: arrivedAt });
      onHexChange?.(arrivedAt);

      // Check for more path to follow
      if (pathQueue.current.length > 0) {
        const nextHex = pathQueue.current.shift()!;
        startHop(arrivedAt, nextHex);
      } else {
        movementState.current = { type: "idle" };
        emitEvent({ type: "path-end", at: arrivedAt });
      }
    },
    [emitEvent, onHexChange, startHop]
  );

  // Move to target hex via pathfinding
  const moveToHex = useCallback(
    (target: HexCoord): boolean => {
      if (!enabled) return false;

      const now = clock.elapsedTime;
      if (now - lastInputTime.current < MOVEMENT_CONFIG.clickDebounce) {
        return false;
      }
      lastInputTime.current = now;

      // Validate target
      if (!isHexValid(target, bounds)) {
        emitEvent({ type: "blocked", at: target, reason: "out-of-bounds" });
        return false;
      }

      // Cancel current movement
      if (movementState.current.type !== "idle") {
        pathQueue.current = [];
      }

      const from = currentHex.current;

      // Same hex - no movement needed
      if (hexKey(from) === hexKey(target)) {
        return true;
      }

      // For hub movement, we create a lightweight grid on the fly
      // since we don't have a full combat grid
      const path = findPathInHub(from, target, bounds);

      if (!path || path.length < 2) {
        emitEvent({ type: "blocked", at: target, reason: "no-path" });
        return false;
      }

      // Queue the path (skip first element which is current position)
      pathQueue.current = path.slice(2);

      emitEvent({ type: "path-start", path });

      // Start first hop
      startHop(from, path[1]);

      return true;
    },
    [enabled, bounds, clock, emitEvent, startHop]
  );

  // Move in WASD direction
  const moveInDirection = useCallback(
    (direction: WASDDirection): boolean => {
      if (!enabled) return false;

      // Don't allow WASD during path movement
      if (movementState.current.type !== "idle") {
        return false;
      }

      const now = clock.elapsedTime;
      if (now - lastInputTime.current < MOVEMENT_CONFIG.wasdCooldown) {
        return false;
      }
      lastInputTime.current = now;

      // Map direction to hex direction based on camera (read directly from ref for instant updates)
      const hexDir = wasdToHexDirection(direction, cameraYawRef?.current ?? 0);
      const dirVec = HEX_DIRECTIONS[hexDir];

      const from = currentHex.current;
      const to: HexCoord = {
        q: from.q + dirVec.q,
        r: from.r + dirVec.r,
      };

      // Validate target
      if (!isHexValid(to, bounds)) {
        emitEvent({ type: "blocked", at: to, reason: "out-of-bounds" });
        return false;
      }

      // Start single hop
      startHop(from, to);

      return true;
    },
    [enabled, bounds, clock, emitEvent, startHop]
  );

  // Cancel movement
  const cancelMovement = useCallback(() => {
    if (movementState.current.type !== "idle") {
      const at = currentHex.current;
      pathQueue.current = [];
      movementState.current = { type: "idle" };
      worldPosition.current = hexToWorld(at);
      emitEvent({ type: "path-cancelled", at });
    }
  }, [emitEvent]);

  // Teleport (instant move)
  const teleportToHex = useCallback(
    (hex: HexCoord) => {
      cancelMovement();
      currentHex.current = hex;
      worldPosition.current = hexToWorld(hex);
      onHexChange?.(hex);
    },
    [cancelMovement, onHexChange]
  );

  // Expose ref methods
  useImperativeHandle(
    ref,
    () => ({
      getCurrentHex: () => currentHex.current,
      getWorldPosition: () => worldPosition.current,
      getFacing: () => facing.current,
      moveToHex,
      moveInDirection,
      cancelMovement,
      isMoving: () => movementState.current.type !== "idle",
      teleportToHex,
    }),
    [moveToHex, moveInDirection, cancelMovement, teleportToHex]
  );

  // Animation frame
  useFrame(() => {
    const state = movementState.current;

    if (state.type === "hopping") {
      const elapsed = clock.elapsedTime - state.startTime;
      const progress = Math.min(elapsed / MOVEMENT_CONFIG.hopDuration, 1);

      const startPos = hexToWorld(state.startHex);
      const endPos = hexToWorld(state.targetHex);

      worldPosition.current = calculateHopPosition(
        startPos,
        endPos,
        progress,
        MOVEMENT_CONFIG.hopHeight
      );

      // Call position update
      onPositionUpdate?.(worldPosition.current, facing.current);

      // Check for hop completion
      if (progress >= 1) {
        completeHop(state.targetHex);
      }
    }
  });

  // This component is invisible - just handles movement logic
  return null;
});

// ============================================================================
// Hub Pathfinding (Lightweight)
// ============================================================================

/**
 * Simple A* pathfinding for hub movement.
 * Uses lightweight bounds instead of full combat grid.
 */
function findPathInHub(
  start: HexCoord,
  goal: HexCoord,
  bounds: HubGridBounds
): HexCoord[] | null {
  type Node = {
    coord: HexCoord;
    g: number;
    h: number;
    f: number;
    parent: Node | null;
  };

  const heuristic = (a: HexCoord, b: HexCoord) => {
    // Hex distance (Manhattan on cube coords)
    const ax = a.q, az = a.r, ay = -a.q - a.r;
    const bx = b.q, bz = b.r, by = -b.q - b.r;
    return Math.max(Math.abs(ax - bx), Math.abs(ay - by), Math.abs(az - bz));
  };

  const openSet = new Map<string, Node>();
  const closedSet = new Set<string>();

  const startNode: Node = {
    coord: start,
    g: 0,
    h: heuristic(start, goal),
    f: heuristic(start, goal),
    parent: null,
  };
  openSet.set(hexKey(start), startNode);

  while (openSet.size > 0) {
    // Get node with lowest f
    let current: Node | null = null;
    let lowestF = Infinity;
    for (const node of openSet.values()) {
      if (node.f < lowestF) {
        lowestF = node.f;
        current = node;
      }
    }

    if (!current) break;

    const currentKey = hexKey(current.coord);

    // Reached goal
    if (currentKey === hexKey(goal)) {
      const path: HexCoord[] = [];
      let node: Node | null = current;
      while (node) {
        path.unshift(node.coord);
        node = node.parent;
      }
      return path;
    }

    openSet.delete(currentKey);
    closedSet.add(currentKey);

    // Check neighbors
    for (const neighbor of hexNeighbors(current.coord)) {
      const neighborKey = hexKey(neighbor);

      if (closedSet.has(neighborKey)) continue;
      if (!isHexValid(neighbor, bounds)) continue;

      const g = current.g + 1;
      const existing = openSet.get(neighborKey);

      if (!existing || g < existing.g) {
        const h = heuristic(neighbor, goal);
        const node: Node = {
          coord: neighbor,
          g,
          h,
          f: g + h,
          parent: current,
        };
        openSet.set(neighborKey, node);
      }
    }
  }

  return null;
}

// ============================================================================
// Exports
// ============================================================================

export default HexMovementController;
