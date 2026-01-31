// src/app/world/movement/types.ts
// Types for hex-based tile movement system

import type { HexCoord, HexPosition } from "../../combat/types";

// ============================================================================
// Configuration
// ============================================================================

export const MOVEMENT_CONFIG = {
  // Hop animation disabled - standees slide smoothly like board-game tokens
  hopHeight: 0,
  hopDuration: 0.18, // seconds per hop
  hopEasing: "easeOutQuad" as const,

  // Multi-hop path movement
  hopPauseRatio: 0.05, // Brief pause between hops (ratio of hop duration)

  // Movement constraints
  maxPathLength: 50, // Maximum hops in a single path
  hubMovementPoints: 100, // Effectively unlimited in hub

  // Input
  wasdCooldown: 0.12, // seconds between WASD inputs
  clickDebounce: 0.1, // seconds between click inputs

  // Visual feedback
  previewFadeDistance: 8, // Fade out preview beyond this distance
};

// ============================================================================
// Movement State Types
// ============================================================================

/** Current movement mode */
export type MovementMode = "hub-free" | "combat-card";

/** Movement animation state */
export type MovementState =
  | { type: "idle" }
  | { type: "hopping"; startHex: HexCoord; targetHex: HexCoord; progress: number; startTime: number }
  | { type: "path"; path: HexCoord[]; currentIndex: number; hopState: HopState };

/** Single hop animation state */
export type HopState = {
  startHex: HexCoord;
  targetHex: HexCoord;
  startTime: number;
  startPos: HexPosition;
  endPos: HexPosition;
};

/** Movement input source */
export type MovementInput =
  | { type: "click"; worldPosition: HexPosition; hexCoord: HexCoord }
  | { type: "wasd"; direction: WASDDirection }
  | { type: "cancel" };

/** WASD direction mapping */
export type WASDDirection = "forward" | "back" | "left" | "right";

// ============================================================================
// Movement Controller State
// ============================================================================

/** Full movement controller state */
export type MovementControllerState = {
  /** Current hex position */
  currentHex: HexCoord;

  /** World position (interpolated during movement) */
  worldPosition: HexPosition;

  /** Current facing direction (radians) */
  facing: number;

  /** Movement animation state */
  movementState: MovementState;

  /** Queued path (for click-to-move) */
  queuedPath: HexCoord[] | null;

  /** Last input time for debouncing */
  lastInputTime: number;

  /** Current movement mode */
  mode: MovementMode;
};

// ============================================================================
// Movement Events
// ============================================================================

/** Events emitted by movement controller */
export type MovementEvent =
  | { type: "hop-start"; from: HexCoord; to: HexCoord }
  | { type: "hop-end"; at: HexCoord }
  | { type: "path-start"; path: HexCoord[] }
  | { type: "path-end"; at: HexCoord }
  | { type: "path-cancelled"; at: HexCoord }
  | { type: "blocked"; at: HexCoord; reason: string };

/** Event listener type */
export type MovementEventListener = (event: MovementEvent) => void;

// ============================================================================
// Hub Grid Definition (Lightweight for free movement)
// ============================================================================

/** Lightweight hub grid for free movement (no combat grid needed) */
export type HubGridBounds = {
  minQ: number;
  maxQ: number;
  minR: number;
  maxR: number;
  /** Blocked hex coordinates (buildings, obstacles) */
  blocked: Set<string>;
};

/** Create default hub bounds */
export function createHubBounds(
  size = 20,
  blocked: HexCoord[] = []
): HubGridBounds {
  const blockedSet = new Set(blocked.map((h) => `${h.q},${h.r}`));
  return {
    minQ: -size,
    maxQ: size,
    minR: -size,
    maxR: size,
    blocked: blockedSet,
  };
}

/** Check if hex is valid in hub bounds */
export function isHexValid(hex: HexCoord, bounds: HubGridBounds): boolean {
  if (hex.q < bounds.minQ || hex.q > bounds.maxQ) return false;
  if (hex.r < bounds.minR || hex.r > bounds.maxR) return false;
  return !bounds.blocked.has(`${hex.q},${hex.r}`);
}

// ============================================================================
// Camera Direction Helpers
// ============================================================================

/** Map WASD to hex direction based on camera yaw */
export function wasdToHexDirection(
  wasd: WASDDirection,
  cameraYaw: number
): number {
  // Hex directions (pointy-top):
  // 0: East (+q)
  // 1: Northeast (+q, -r)
  // 2: Northwest (-r)
  // 3: West (-q)
  // 4: Southwest (-q, +r)
  // 5: Southeast (+r)

  // Normalize yaw to 0-2π
  const yaw = ((cameraYaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

  // Each hex direction spans 60 degrees (π/3)
  // Camera facing 0 = looking at -Z = direction 0 (East) should be right
  // We need to map WASD relative to camera direction

  // Base directions relative to camera facing north (yaw=0):
  // forward = direction 2 (Northwest) or 1 (Northeast) - actually towards -Z
  // back = direction 5 (Southeast) or 4 (Southwest)
  // right = direction 0 (East)
  // left = direction 3 (West)

  // Get base direction offset from camera yaw
  const cameraHexDir = Math.round((yaw / Math.PI) * 3) % 6;

  let baseDir: number;
  switch (wasd) {
    case "forward":
      baseDir = 2; // Northwest
      break;
    case "back":
      baseDir = 5; // Southeast
      break;
    case "right":
      baseDir = 0; // East
      break;
    case "left":
      baseDir = 3; // West
      break;
  }

  // Rotate by camera direction
  return (baseDir + cameraHexDir) % 6;
}

/** Calculate facing angle from hex direction */
export function hexDirectionToFacing(direction: number): number {
  // Hex directions are 60 degrees apart, starting from East (0)
  // Convert to radians, where 0 = facing +Z (south in our coord system)
  // Direction 0 (East) = facing +X = π/2
  // Direction 1 (Northeast) = π/6
  // Direction 2 (Northwest) = -π/6
  // etc.
  return ((direction * Math.PI) / 3) - Math.PI / 2;
}

// ============================================================================
// Hop Animation Helpers
// ============================================================================

/** Easing functions */
export const EASING = {
  linear: (t: number) => t,
  easeInQuad: (t: number) => t * t,
  easeOutQuad: (t: number) => t * (2 - t),
  easeInOutQuad: (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  easeOutBounce: (t: number) => {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
};

/** Calculate hop arc height at progress t (0-1) */
export function hopArcHeight(t: number, maxHeight: number): number {
  // Parabolic arc: 4 * h * t * (1 - t)
  return 4 * maxHeight * t * (1 - t);
}

/** Calculate hop position at progress t */
export function calculateHopPosition(
  startPos: HexPosition,
  endPos: HexPosition,
  progress: number,
  hopHeight: number
): HexPosition {
  const easedProgress = EASING.easeOutQuad(progress);
  const arcHeight = hopArcHeight(progress, hopHeight);

  return {
    x: startPos.x + (endPos.x - startPos.x) * easedProgress,
    y: startPos.y + arcHeight,
    z: startPos.z + (endPos.z - startPos.z) * easedProgress,
  };
}
