// src/app/world/boards/hubBoardDefinition.ts
// Hub Board Definition - Cyberpunk plaza where player spawns and explores

import type { BoardDefinition, BoardHex } from "./types";
import type { HexCoord } from "../../combat/types";

// ============================================================================
// Hub Board Layout
// ============================================================================

/**
 * Hub Plaza - Central spawn area with NPCs and combat portals
 *
 * Layout (roughly 12x10 hex grid):
 *
 *        [ ][ ][ ][ ][ ][ ]
 *      [ ][N][ ][ ][ ][N][ ]
 *     [ ][ ][ ][ ][ ][ ][ ][ ]
 *   [ ][ ][ ][ ][P][ ][ ][ ][ ]
 *    [ ][ ][C][ ][ ][ ][C][ ]
 *   [ ][ ][ ][ ][ ][ ][ ][ ][ ]
 *     [ ][N][ ][ ][ ][N][ ]
 *        [ ][ ][ ][ ][ ][ ]
 *
 * P = Player Spawn
 * N = NPC Spawn
 * C = Combat Portal
 */

// Helper to create hex coord
const hex = (q: number, r: number): HexCoord => ({ q, r });

// ============================================================================
// Spawn Points
// ============================================================================

/** Player spawn at center of hub */
export const HUB_PLAYER_SPAWN: HexCoord = hex(0, 0);

/** NPC spawn points around the hub */
export const HUB_NPC_SPAWNS: Array<{
  id: string;
  name: string;
  coord: HexCoord;
  role: "fixer" | "merchant" | "quest" | "lore";
}> = [
  { id: "npc-fixer", name: "Ms. Claude", coord: hex(-2, -2), role: "fixer" },
  { id: "npc-merchant", name: "Chrome Dealer", coord: hex(3, -2), role: "merchant" },
  { id: "npc-quest", name: "Mr. Codex", coord: hex(-2, 2), role: "quest" },
  { id: "npc-lore", name: "The Watcher", coord: hex(3, 2), role: "lore" },
];

/** Combat portal locations */
export const HUB_COMBAT_PORTALS: Array<{
  id: string;
  name: string;
  coord: HexCoord;
  targetBoardId: string;
  difficulty: "easy" | "medium" | "hard";
}> = [
  {
    id: "portal-alley",
    name: "Dark Alley",
    coord: hex(-1, 1),
    targetBoardId: "combat_alley",
    difficulty: "easy",
  },
  {
    id: "portal-warehouse",
    name: "Abandoned Warehouse",
    coord: hex(2, 1),
    targetBoardId: "combat_warehouse",
    difficulty: "medium",
  },
];

// ============================================================================
// Hex Overrides
// ============================================================================

/** Create blocked edges and cover positions */
function createHubHexOverrides(): BoardHex[] {
  const overrides: BoardHex[] = [];

  // Blocked edges (walls around plaza perimeter)
  const blockedCoords: HexCoord[] = [
    // Top edge
    hex(-3, -3), hex(-2, -3), hex(-1, -3), hex(0, -3), hex(1, -3), hex(2, -3),
    // Bottom edge
    hex(-3, 3), hex(-2, 3), hex(-1, 3), hex(0, 3), hex(1, 3), hex(2, 3),
    // Left edge
    hex(-4, -2), hex(-4, -1), hex(-4, 0), hex(-4, 1), hex(-4, 2),
    // Right edge
    hex(4, -2), hex(4, -1), hex(4, 0), hex(4, 1), hex(4, 2),
  ];

  blockedCoords.forEach((coord) => {
    overrides.push({
      coord,
      type: "blocked",
      coverType: "none",
      elevation: 0.5,
      isDestructible: false,
    });
  });

  // Cover positions (half cover for tactical interest)
  const coverCoords: HexCoord[] = [
    hex(-1, -1), hex(1, -1),
    hex(-1, 2), hex(1, 2),
  ];

  coverCoords.forEach((coord) => {
    overrides.push({
      coord,
      type: "clear",
      coverType: "half",
      elevation: 0,
      isDestructible: false,
    });
  });

  // Portal hexes (interactable)
  HUB_COMBAT_PORTALS.forEach((portal) => {
    overrides.push({
      coord: portal.coord,
      type: "interactable",
      coverType: "none",
      elevation: 0,
      isDestructible: false,
      customColor: "#ff00ff", // Magenta glow
    });
  });

  // NPC hexes (interactable)
  HUB_NPC_SPAWNS.forEach((npc) => {
    overrides.push({
      coord: npc.coord,
      type: "interactable",
      coverType: "none",
      elevation: 0,
      isDestructible: false,
      customColor: "#00ffff", // Cyan glow
    });
  });

  return overrides;
}

// ============================================================================
// Hub Board Definition
// ============================================================================

export const HUB_PLAZA_BOARD: BoardDefinition = {
  id: "hub_plaza",
  name: "Neon Plaza",
  description: "The central hub where runners gather. NPCs offer jobs and gear.",
  theme: "urban",
  gridWidth: 9,
  gridHeight: 7,
  hexOverrides: createHubHexOverrides(),
  playerSpawns: [HUB_PLAYER_SPAWN],
  enemySpawns: [], // No enemies in hub
  objectives: [
    // Combat portals as objectives
    ...HUB_COMBAT_PORTALS.map((portal) => ({
      id: portal.id,
      label: portal.name,
      coord: portal.coord,
      type: "interact" as const,
    })),
  ],
  ambientParticles: "dust",
  fogColor: "#1a0a2a",
  fogDensity: 0.01,
};

// ============================================================================
// Combat Board Definitions (stubs for Phase 8)
// ============================================================================

export const COMBAT_ALLEY_BOARD: BoardDefinition = {
  id: "combat_alley",
  name: "Dark Alley",
  description: "A narrow passage perfect for ambushes.",
  theme: "slums",
  gridWidth: 6,
  gridHeight: 10,
  hexOverrides: [],
  playerSpawns: [hex(0, 4)],
  enemySpawns: [hex(0, -3), hex(1, -3), hex(-1, -2)],
  objectives: [
    { id: "exit", label: "Exit", coord: hex(0, -4), type: "escape" },
  ],
  ambientParticles: "dust",
};

export const COMBAT_WAREHOUSE_BOARD: BoardDefinition = {
  id: "combat_warehouse",
  name: "Abandoned Warehouse",
  description: "An old storage facility, now a gang hideout.",
  theme: "industrial",
  gridWidth: 10,
  gridHeight: 8,
  hexOverrides: [],
  playerSpawns: [hex(0, 3)],
  enemySpawns: [hex(-2, -2), hex(2, -2), hex(0, -3), hex(-1, -1), hex(1, -1)],
  objectives: [
    { id: "clear", label: "Clear Area", coord: hex(0, -2), type: "capture" },
  ],
  ambientParticles: "sparks",
};

// ============================================================================
// Board Registry
// ============================================================================

export const BOARD_REGISTRY: Record<string, BoardDefinition> = {
  hub_plaza: HUB_PLAZA_BOARD,
  combat_alley: COMBAT_ALLEY_BOARD,
  combat_warehouse: COMBAT_WAREHOUSE_BOARD,
};

/** Get board by ID */
export function getBoard(id: string): BoardDefinition | undefined {
  return BOARD_REGISTRY[id];
}

/** Check if coord is a combat portal */
export function isCombatPortal(coord: HexCoord): typeof HUB_COMBAT_PORTALS[number] | undefined {
  return HUB_COMBAT_PORTALS.find(
    (p) => p.coord.q === coord.q && p.coord.r === coord.r
  );
}

/** Check if coord is an NPC position */
export function isNPCPosition(coord: HexCoord): typeof HUB_NPC_SPAWNS[number] | undefined {
  return HUB_NPC_SPAWNS.find(
    (n) => n.coord.q === coord.q && n.coord.r === coord.r
  );
}
