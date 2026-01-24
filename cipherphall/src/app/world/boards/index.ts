// src/app/world/boards/index.ts
// Barrel exports for Card Hunter-style diorama board system

// Main board renderer
export { DioramaBoard, type DioramaBoardProps, type BoardState } from "./DioramaBoard";

// Hex grid overlay components
export {
  HexGridOverlay,
  MovementHighlight,
  AttackHighlight,
  SelectedHexIndicator,
} from "./HexGridOverlay";

// Hub board definition
export {
  HUB_PLAZA_BOARD,
  HUB_PLAYER_SPAWN,
  HUB_NPC_SPAWNS,
  HUB_COMBAT_PORTALS,
  COMBAT_ALLEY_BOARD,
  COMBAT_WAREHOUSE_BOARD,
  BOARD_REGISTRY,
  getBoard,
  isCombatPortal,
  isNPCPosition,
} from "./hubBoardDefinition";

// Types and utilities
export {
  // Config
  BOARD_CONFIG,
  BOARD_THEME_COLORS,

  // Types
  type BoardHex,
  type BoardTheme,
  type BoardDefinition,
  type HexHighlightMode,
  type HexGridOverlayProps,
  type BuiltinBoardId,

  // Helper functions
  boardHexKey,
  parseBoardHexKey,
  createDefaultBoardHex,
  getBoardThemeColors,
} from "./types";
