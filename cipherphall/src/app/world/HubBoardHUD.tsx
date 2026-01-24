// src/app/world/HubBoardHUD.tsx
// Minimal HUD overlay for the Hub Board diorama view

import { HUB_PLAZA_BOARD, HUB_NPC_SPAWNS, HUB_COMBAT_PORTALS } from "./boards/hubBoardDefinition";
import "./HubBoardHUD.css";

type HubBoardHUDProps = {
  /** Current player position in the hub (for contextual info) */
  playerPosition?: { x: number; z: number };
  /** Whether the player can interact with elements */
  interactionsEnabled?: boolean;
  /** Whether camera-relative movement is enabled */
  cameraRelativeMovement?: boolean;
};

/**
 * Minimal HUD overlay for the Card Hunter-style hub board view.
 * Shows location name and stats in top-right corner.
 */
export function HubBoardHUD({
  playerPosition,
  interactionsEnabled = true,
  cameraRelativeMovement = true,
}: HubBoardHUDProps) {
  const board = HUB_PLAZA_BOARD;
  const npcCount = HUB_NPC_SPAWNS.length;
  const portalCount = HUB_COMBAT_PORTALS.length;

  return (
    <div className="hub-board-hud">
      <div className="hub-board-hud__info">
        <div className="hub-board-hud__location">
          <span className="hub-board-hud__location-icon">◆</span>
          <span className="hub-board-hud__location-name">{board.name}</span>
          <span className="hub-board-hud__location-type">Hub</span>
        </div>
        <div className="hub-board-hud__district">Latchpoint Yard</div>
        <div className="hub-board-hud__stats">
          <span className="hub-board-hud__stat">
            <span className="hub-board-hud__stat-icon">☺</span>
            <span className="hub-board-hud__stat-value">{npcCount}</span>
            <span className="hub-board-hud__stat-label">NPCs</span>
          </span>
          <span className="hub-board-hud__stat">
            <span className="hub-board-hud__stat-icon">⚔</span>
            <span className="hub-board-hud__stat-value">{portalCount}</span>
            <span className="hub-board-hud__stat-label">Zones</span>
          </span>
        </div>
        <div className="hub-board-hud__mode">
          <span className="hub-board-hud__stat-label">
            Arrows: {cameraRelativeMovement ? "Camera" : "World"} [R]
          </span>
        </div>
      </div>
    </div>
  );
}

export default HubBoardHUD;
