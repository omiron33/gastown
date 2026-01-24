// src/app/world/movement/HopAnimator.ts
// Stateless hop animation calculations

import type { HexCoord, HexPosition } from "../../combat/types";
import { hexToWorld } from "../../combat/grid/hexGrid";
import { MOVEMENT_CONFIG, EASING, hopArcHeight } from "./types";

// ============================================================================
// Types
// ============================================================================

/** Hop animation descriptor */
export type HopDescriptor = {
  fromHex: HexCoord;
  toHex: HexCoord;
  fromPos: HexPosition;
  toPos: HexPosition;
  startTime: number;
  duration: number;
  hopHeight: number;
};

/** Multi-hop path descriptor */
export type PathDescriptor = {
  hops: HopDescriptor[];
  totalDuration: number;
};

/** Animation sample at a point in time */
export type AnimationSample = {
  position: HexPosition;
  facing: number;
  currentHex: HexCoord;
  hopProgress: number;
  pathProgress: number;
  isComplete: boolean;
};

// ============================================================================
// Hop Animation Functions
// ============================================================================

/**
 * Create a hop descriptor from two hexes
 */
export function createHop(
  from: HexCoord,
  to: HexCoord,
  startTime: number,
  options?: Partial<{ duration: number; hopHeight: number }>
): HopDescriptor {
  return {
    fromHex: from,
    toHex: to,
    fromPos: hexToWorld(from),
    toPos: hexToWorld(to),
    startTime,
    duration: options?.duration ?? MOVEMENT_CONFIG.hopDuration,
    hopHeight: options?.hopHeight ?? MOVEMENT_CONFIG.hopHeight,
  };
}

/**
 * Create a path descriptor from a series of hexes
 */
export function createPath(
  hexPath: HexCoord[],
  startTime: number,
  options?: Partial<{ hopDuration: number; hopHeight: number; pauseRatio: number }>
): PathDescriptor {
  if (hexPath.length < 2) {
    return { hops: [], totalDuration: 0 };
  }

  const hopDuration = options?.hopDuration ?? MOVEMENT_CONFIG.hopDuration;
  const pauseRatio = options?.pauseRatio ?? MOVEMENT_CONFIG.hopPauseRatio;
  const hopHeight = options?.hopHeight ?? MOVEMENT_CONFIG.hopHeight;

  const hops: HopDescriptor[] = [];
  let currentTime = startTime;

  for (let i = 0; i < hexPath.length - 1; i++) {
    hops.push(
      createHop(hexPath[i], hexPath[i + 1], currentTime, {
        duration: hopDuration,
        hopHeight,
      })
    );
    currentTime += hopDuration * (1 + pauseRatio);
  }

  const totalDuration = hops.length > 0
    ? hops[hops.length - 1].startTime + hopDuration - startTime
    : 0;

  return { hops, totalDuration };
}

/**
 * Sample hop animation at a given time
 */
export function sampleHop(hop: HopDescriptor, currentTime: number): AnimationSample {
  const elapsed = currentTime - hop.startTime;
  const progress = Math.max(0, Math.min(1, elapsed / hop.duration));
  const isComplete = progress >= 1;

  // Eased horizontal progress
  const easedProgress = EASING.easeOutQuad(progress);

  // Arc height
  const arcHeight = hopArcHeight(progress, hop.hopHeight);

  // Interpolated position
  const position: HexPosition = {
    x: hop.fromPos.x + (hop.toPos.x - hop.fromPos.x) * easedProgress,
    y: hop.fromPos.y + arcHeight,
    z: hop.fromPos.z + (hop.toPos.z - hop.fromPos.z) * easedProgress,
  };

  // Calculate facing toward target
  const dx = hop.toPos.x - hop.fromPos.x;
  const dz = hop.toPos.z - hop.fromPos.z;
  const facing = Math.atan2(dx, dz);

  // Current hex (transition at midpoint)
  const currentHex = progress >= 0.5 ? hop.toHex : hop.fromHex;

  return {
    position,
    facing,
    currentHex,
    hopProgress: progress,
    pathProgress: progress,
    isComplete,
  };
}

/**
 * Sample path animation at a given time
 */
export function samplePath(path: PathDescriptor, currentTime: number): AnimationSample {
  if (path.hops.length === 0) {
    return {
      position: { x: 0, y: 0, z: 0 },
      facing: 0,
      currentHex: { q: 0, r: 0 },
      hopProgress: 1,
      pathProgress: 1,
      isComplete: true,
    };
  }

  const firstHop = path.hops[0];
  const lastHop = path.hops[path.hops.length - 1];

  // Before path starts
  if (currentTime < firstHop.startTime) {
    return {
      position: firstHop.fromPos,
      facing: 0,
      currentHex: firstHop.fromHex,
      hopProgress: 0,
      pathProgress: 0,
      isComplete: false,
    };
  }

  // After path ends
  const pathEndTime = lastHop.startTime + lastHop.duration;
  if (currentTime >= pathEndTime) {
    const finalFacing = Math.atan2(
      lastHop.toPos.x - lastHop.fromPos.x,
      lastHop.toPos.z - lastHop.fromPos.z
    );
    return {
      position: lastHop.toPos,
      facing: finalFacing,
      currentHex: lastHop.toHex,
      hopProgress: 1,
      pathProgress: 1,
      isComplete: true,
    };
  }

  // Find current hop
  for (let i = 0; i < path.hops.length; i++) {
    const hop = path.hops[i];
    const hopEndTime = hop.startTime + hop.duration;

    if (currentTime >= hop.startTime && currentTime < hopEndTime) {
      const sample = sampleHop(hop, currentTime);
      const overallProgress = (i + sample.hopProgress) / path.hops.length;
      return {
        ...sample,
        pathProgress: overallProgress,
      };
    }

    // In pause between hops
    if (i < path.hops.length - 1) {
      const nextHop = path.hops[i + 1];
      if (currentTime >= hopEndTime && currentTime < nextHop.startTime) {
        // Standing at hop.toHex
        const facing = Math.atan2(
          hop.toPos.x - hop.fromPos.x,
          hop.toPos.z - hop.fromPos.z
        );
        return {
          position: hop.toPos,
          facing,
          currentHex: hop.toHex,
          hopProgress: 1,
          pathProgress: (i + 1) / path.hops.length,
          isComplete: false,
        };
      }
    }
  }

  // Fallback (shouldn't reach)
  return {
    position: lastHop.toPos,
    facing: 0,
    currentHex: lastHop.toHex,
    hopProgress: 1,
    pathProgress: 1,
    isComplete: true,
  };
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get remaining hops in a path from a given time
 */
export function getRemainingHops(path: PathDescriptor, currentTime: number): HopDescriptor[] {
  return path.hops.filter((hop) => currentTime < hop.startTime + hop.duration);
}

/**
 * Get the current hop index in a path
 */
export function getCurrentHopIndex(path: PathDescriptor, currentTime: number): number {
  for (let i = 0; i < path.hops.length; i++) {
    const hop = path.hops[i];
    if (currentTime < hop.startTime + hop.duration) {
      return i;
    }
  }
  return path.hops.length - 1;
}

/**
 * Check if an animation is complete
 */
export function isAnimationComplete(path: PathDescriptor, currentTime: number): boolean {
  if (path.hops.length === 0) return true;
  const lastHop = path.hops[path.hops.length - 1];
  return currentTime >= lastHop.startTime + lastHop.duration;
}

/**
 * Get the final hex of a path
 */
export function getPathDestination(path: PathDescriptor): HexCoord | null {
  if (path.hops.length === 0) return null;
  return path.hops[path.hops.length - 1].toHex;
}

/**
 * Create a dust/landing effect trigger checker
 */
export function createLandingTrigger(
  path: PathDescriptor,
  callback: (hex: HexCoord, hopIndex: number) => void
): (currentTime: number) => void {
  const triggered = new Set<number>();

  return (currentTime: number) => {
    for (let i = 0; i < path.hops.length; i++) {
      if (triggered.has(i)) continue;

      const hop = path.hops[i];
      const hopEndTime = hop.startTime + hop.duration;

      if (currentTime >= hopEndTime) {
        triggered.add(i);
        callback(hop.toHex, i);
      }
    }
  };
}
