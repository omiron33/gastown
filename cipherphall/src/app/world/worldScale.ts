// World Scale System for Cipherphall
// Canonical mapping: 1 hex = 4 feet diameter (flat-to-flat)
// All asset dimensions and game mechanics derive from this.

import { HEX_SIZE, HEX_WIDTH } from "../combat/grid/hexGrid";

// ─── Canonical Scale ──────────────────────────────────────────

/** 1 hex = 4 feet across (flat-to-flat diameter) */
export const HEX_DIAMETER_FEET = 4;

/** World units per foot: HEX_WIDTH / 4 ≈ 0.433 */
export const WORLD_UNITS_PER_FOOT = HEX_WIDTH / HEX_DIAMETER_FEET;

/** Feet per world unit: 4 / HEX_WIDTH ≈ 2.309 */
export const FEET_PER_WORLD_UNIT = HEX_DIAMETER_FEET / HEX_WIDTH;

/** Convert real-world feet to world units */
export function feetToWorld(feet: number): number {
  return feet * WORLD_UNITS_PER_FOOT;
}

/** Convert world units to real-world feet */
export function worldToFeet(wu: number): number {
  return wu * FEET_PER_WORLD_UNIT;
}

// ─── Asset Type Dimensions ────────────────────────────────────

export const ASSET_SCALE = {
  character: {
    small: {
      heightFt: 3.5,
      heightWU: feetToWorld(3.5),
      widthWU: HEX_WIDTH * 0.6,
    },
    medium: {
      heightFt: 5.5,
      heightWU: feetToWorld(5.5),
      widthWU: HEX_WIDTH * 0.85,
    },
    large: {
      heightFt: 8,
      heightWU: feetToWorld(8),
      widthWU: HEX_WIDTH,
    },
  },
  building: {
    small: {
      heightFt: 10,
      heightWU: feetToWorld(10),
      widthWU: HEX_WIDTH,
      footprintHexes: 1,
    },
    medium: {
      heightFt: 20,
      heightWU: feetToWorld(20),
      widthWU: HEX_WIDTH * 2,
      footprintHexes: 3,
    },
    large: {
      heightFt: 30,
      heightWU: feetToWorld(30),
      widthWU: HEX_WIDTH * 3,
      footprintHexes: 7,
    },
  },
  scenery: {
    barrel: {
      heightFt: 3,
      heightWU: feetToWorld(3),
      widthWU: HEX_WIDTH * 0.3,
    },
    crate: {
      heightFt: 3,
      heightWU: feetToWorld(3),
      widthWU: HEX_WIDTH * 0.4,
    },
    terminal: {
      heightFt: 4,
      heightWU: feetToWorld(4),
      widthWU: HEX_WIDTH * 0.5,
    },
  },
} as const;

// ─── Token Scale Helpers ──────────────────────────────────────

/** Native width of current legacy standee GLBs (in Blender units) */
const LEGACY_GLB_NATIVE_WIDTH = 0.45;

/**
 * Compute runtime scale for a standee GLB on the hex board.
 * For legacy GLBs (~0.45 units wide), this scales up to fill the hex.
 * For new pipeline GLBs (exported at correct world dimensions), returns ~1.0.
 */
export function computeTokenScale(
  assetType: keyof typeof ASSET_SCALE = "character",
  sizeClass: string = "medium",
  glbNativeWidth: number = LEGACY_GLB_NATIVE_WIDTH
): number {
  const typeScales = ASSET_SCALE[assetType];
  const dims = typeScales?.[sizeClass as keyof typeof typeScales];
  if (!dims || !("widthWU" in dims)) {
    return HEX_SIZE * 3.3; // fallback
  }
  return (dims as { widthWU: number }).widthWU / glbNativeWidth;
}
