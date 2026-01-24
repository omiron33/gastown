// src/app/combat/standees/index.ts
// Barrel exports for standee rendering system

// Core renderer
export { StandeeRenderer } from "./StandeeRenderer";

// Combat unit wrapper
export { UnitStandee, createUnitStandeeProps } from "./UnitStandee";

// Types and utilities
export {
  // Config
  STANDEE_CONFIG,
  FACING_TO_RADIANS,
  UNIT_TYPE_COLORS,
  CATEGORY_COLORS,

  // Types
  type StandeeFacing,
  type StandeeSprite,
  type StandeeRenderProps,
  type UnitStandeeProps,
  type StandeeCategory,
  type StandeeRegistryEntry,

  // Helper functions
  createPlaceholderSprite,
  createUnitPlaceholderSprite,
  hexFacingToRadians,
  radiansToHexFacing,
} from "./types";
