// src/app/world/HubBoardScene.tsx
// Hub Board Scene - Card Hunter-style diorama board for hub exploration

import { useRef, useMemo, useCallback, forwardRef, useImperativeHandle } from "react";
import * as THREE from "three";

import { DioramaBoard, type DioramaBoardProps } from "./boards";
import {
  HUB_PLAZA_BOARD,
  HUB_PLAYER_SPAWN,
  HUB_NPC_SPAWNS,
  HUB_COMBAT_PORTALS,
  isCombatPortal,
  isNPCPosition,
} from "./boards/hubBoardDefinition";
import { PlayerStandee, NPCStandee, type StandeeEntityRef } from "./StandeeEntity";
import { hexToWorld } from "../combat/grid/hexGrid";
import type { HexCoord } from "../combat/types";

// ============================================================================
// Types
// ============================================================================

export type HubBoardSceneProps = {
  /** Player hex position */
  playerHex: HexCoord;

  /** Player world position (for animation) */
  playerPosition: { x: number; y: number; z: number };

  /** Player facing direction */
  playerFacing: number;

  /** Player animation state */
  playerAnimState?: "idle" | "walk" | "run" | "interact";

  /** Whether player is visible */
  playerVisible?: boolean;

  /** Hex click handler */
  onHexClick?: (coord: HexCoord) => void;

  /** Hex hover handler */
  onHexHover?: (coord: HexCoord | null) => void;

  /** NPC click handler */
  onNPCClick?: (npcId: string) => void;

  /** Combat portal click handler */
  onPortalClick?: (portalId: string, targetBoardId: string) => void;

  /** Whether to show hex grid lines */
  showGrid?: boolean;

  /** Whether NPCs are interactive */
  npcsInteractive?: boolean;
};

export type HubBoardSceneRef = {
  /** Get player standee ref */
  getPlayerStandee: () => StandeeEntityRef | null;
  /** Trigger player hop animation */
  triggerPlayerHop: () => void;
};

// ============================================================================
// NPC Standees Component
// ============================================================================

type NPCStandeesProps = {
  interactive: boolean;
  onNPCClick?: (npcId: string) => void;
};

function NPCStandees({ interactive, onNPCClick }: NPCStandeesProps) {
  // NPC color based on role
  const getRoleColor = (role: typeof HUB_NPC_SPAWNS[number]["role"]): string => {
    switch (role) {
      case "fixer":
        return "#ff6b00"; // Orange - jobs and missions
      case "merchant":
        return "#00ff88"; // Green - commerce
      case "quest":
        return "#00aaff"; // Blue - story/quests
      case "lore":
        return "#aa88ff"; // Purple - information
      default:
        return "#888888";
    }
  };

  return (
    <>
      {HUB_NPC_SPAWNS.map((npc) => {
        const worldPos = hexToWorld(npc.coord);
        return (
          <NPCStandee
            key={npc.id}
            name={npc.name}
            position={{ x: worldPos.x, y: worldPos.y, z: worldPos.z }}
            facing={0}
            animationState="idle"
            tintColor={getRoleColor(npc.role)}
            onClick={
              interactive
                ? () => onNPCClick?.(npc.id)
                : undefined
            }
          />
        );
      })}
    </>
  );
}

// ============================================================================
// Combat Portal Markers
// ============================================================================

type PortalMarkersProps = {
  onPortalClick?: (portalId: string, targetBoardId: string) => void;
};

function PortalMarkers({ onPortalClick }: PortalMarkersProps) {
  return (
    <>
      {HUB_COMBAT_PORTALS.map((portal) => {
        const worldPos = hexToWorld(portal.coord);
        const difficultyColor =
          portal.difficulty === "easy"
            ? "#00ff00"
            : portal.difficulty === "medium"
              ? "#ffaa00"
              : "#ff0000";

        return (
          <group key={portal.id} position={[worldPos.x, 0.1, worldPos.z]}>
            {/* Portal glow ring */}
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onPortalClick?.(portal.id, portal.targetBoardId);
              }}
            >
              <ringGeometry args={[0.3, 0.5, 6]} />
              <meshBasicMaterial
                color="#ff00ff"
                transparent
                opacity={0.7}
                side={THREE.DoubleSide}
              />
            </mesh>

            {/* Inner portal */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
              <circleGeometry args={[0.28, 6]} />
              <meshBasicMaterial
                color="#220022"
                transparent
                opacity={0.9}
              />
            </mesh>

            {/* Difficulty indicator */}
            <mesh position={[0, 0.6, 0]}>
              <sphereGeometry args={[0.08, 8, 8]} />
              <meshBasicMaterial color={difficultyColor} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export const HubBoardScene = forwardRef<HubBoardSceneRef, HubBoardSceneProps>(
  function HubBoardScene(
    {
      playerHex,
      playerPosition,
      playerFacing,
      playerAnimState = "idle",
      playerVisible = true,
      onHexClick,
      onHexHover,
      onNPCClick,
      onPortalClick,
      showGrid = true,
      npcsInteractive = true,
    },
    ref
  ) {
    const playerStandeeRef = useRef<StandeeEntityRef>(null);

    // Expose ref methods
    useImperativeHandle(ref, () => ({
      getPlayerStandee: () => playerStandeeRef.current,
      triggerPlayerHop: () => playerStandeeRef.current?.triggerHop(),
    }));

    // Handle hex click with special handling for NPCs and portals
    const handleHexClick = useCallback(
      (coord: HexCoord) => {
        // Check if clicking on NPC hex
        const npc = isNPCPosition(coord);
        if (npc) {
          onNPCClick?.(npc.id);
          return;
        }

        // Check if clicking on combat portal
        const portal = isCombatPortal(coord);
        if (portal) {
          onPortalClick?.(portal.id, portal.targetBoardId);
          return;
        }

        // Regular movement click
        onHexClick?.(coord);
      },
      [onHexClick, onNPCClick, onPortalClick]
    );

    return (
      <DioramaBoard
        board={HUB_PLAZA_BOARD}
        showGrid={showGrid}
        onHexClick={handleHexClick}
        onHexHover={onHexHover}
      >
        {/* Player standee */}
        {playerVisible && (
          <PlayerStandee
            ref={playerStandeeRef}
            position={playerPosition}
            facing={playerFacing}
            animationState={playerAnimState}
            tintColor="#7dd6d1"
          />
        )}

        {/* NPC standees */}
        <NPCStandees
          interactive={npcsInteractive}
          onNPCClick={onNPCClick}
        />

        {/* Combat portal markers */}
        <PortalMarkers onPortalClick={onPortalClick} />
      </DioramaBoard>
    );
  }
);

// ============================================================================
// Exports
// ============================================================================

export default HubBoardScene;

// Re-export hub board data for convenience
export {
  HUB_PLAZA_BOARD,
  HUB_PLAYER_SPAWN,
  HUB_NPC_SPAWNS,
  HUB_COMBAT_PORTALS,
} from "./boards/hubBoardDefinition";
