// src/app/cyberspace/hud/ActionPanel.tsx
// Action panel for cyberspace - shows turn actions and status

import type { TurnPhase, CyberPlayer, SelectedEntity, CyberNode, ICEInstance } from "../types";

type ActionPanelProps = {
  currentTurn: number;
  currentPhase: TurnPhase;
  player: CyberPlayer;
  selectedEntity: SelectedEntity;
  nodes: Map<string, CyberNode>;
  ice: Map<string, ICEInstance>;
  onEndTurn: () => void;
  onJackOut: () => void;
  onMove: (nodeId: string) => void;
  onInteract: () => void;
  targetingMode: boolean;
  onCancelTargeting: () => void;
};

export function ActionPanel({
  currentTurn,
  currentPhase,
  player,
  selectedEntity,
  nodes,
  ice,
  onEndTurn,
  onJackOut,
  onMove,
  onInteract,
  targetingMode,
  onCancelTargeting,
}: ActionPanelProps) {
  const isPlayerTurn = currentPhase === "player";

  // Get current node info
  const currentNode = nodes.get(player.currentNodeId);

  // Get selected entity info
  const selectedNode = selectedEntity?.type === "node"
    ? nodes.get(selectedEntity.id)
    : null;
  const selectedIce = selectedEntity?.type === "ice"
    ? ice.get(selectedEntity.id)
    : null;

  return (
    <div className="action-panel">
      {/* Turn indicator */}
      <div className="action-panel__turn">
        <span className="action-panel__turn-label">TURN</span>
        <span className="action-panel__turn-value">{currentTurn}</span>
        <span className={`action-panel__phase action-panel__phase--${currentPhase}`}>
          {currentPhase.toUpperCase()}
        </span>
      </div>

      {/* AP display */}
      <div className="action-panel__ap">
        <div className="action-panel__ap-label">ACTION POINTS</div>
        <div className="action-panel__ap-dots">
          {Array.from({ length: player.maxActionPoints }).map((_, i) => (
            <div
              key={i}
              className={`action-panel__ap-dot ${
                i < player.actionPoints ? "action-panel__ap-dot--active" : ""
              }`}
            />
          ))}
          {player.bonusAP > 0 && (
            <>
              {Array.from({ length: player.bonusAP }).map((_, i) => (
                <div
                  key={`bonus-${i}`}
                  className="action-panel__ap-dot action-panel__ap-dot--bonus"
                />
              ))}
            </>
          )}
        </div>
        <div className="action-panel__ap-value">
          {player.actionPoints + player.bonusAP}/{player.maxActionPoints}
          {player.bonusAP > 0 && <span className="action-panel__ap-bonus"> (+{player.bonusAP})</span>}
        </div>
      </div>

      {/* Integrity display */}
      <div className="action-panel__integrity">
        <div className="action-panel__integrity-label">INTEGRITY</div>
        <div className="action-panel__integrity-bar">
          <div
            className="action-panel__integrity-fill"
            style={{
              width: `${(player.integrity / player.maxIntegrity) * 100}%`,
              backgroundColor:
                player.integrity / player.maxIntegrity > 0.5 ? "#00ff00" :
                player.integrity / player.maxIntegrity > 0.25 ? "#ffff00" : "#ff3333",
            }}
          />
        </div>
        <div className="action-panel__integrity-value">
          {player.integrity}/{player.maxIntegrity}
          {player.shieldAmount > 0 && (
            <span className="action-panel__shield"> +{player.shieldAmount} shield</span>
          )}
        </div>
      </div>

      {/* Current location */}
      {currentNode && (
        <div className="action-panel__location">
          <span className="action-panel__location-label">LOCATION:</span>
          <span className="action-panel__location-value">
            {currentNode.label || currentNode.type.toUpperCase()}
          </span>
        </div>
      )}

      {/* Targeting mode indicator */}
      {targetingMode && (
        <div className="action-panel__targeting">
          <span className="action-panel__targeting-text">SELECT TARGET</span>
          <button
            className="action-panel__button action-panel__button--cancel"
            onClick={onCancelTargeting}
          >
            CANCEL [ESC]
          </button>
        </div>
      )}

      {/* Selection info */}
      {selectedNode && !targetingMode && (
        <div className="action-panel__selection">
          <div className="action-panel__selection-header">
            SELECTED: {selectedNode.type.toUpperCase()}
          </div>
          {selectedNode.dataValue && (
            <div className="action-panel__selection-info">
              Data: {selectedNode.dataValue}c
            </div>
          )}
          {selectedNode.state === "locked" && (
            <div className="action-panel__selection-info action-panel__selection-info--warning">
              LOCKED - Use Decrypt
            </div>
          )}
        </div>
      )}

      {selectedIce && !targetingMode && (
        <div className="action-panel__selection">
          <div className="action-panel__selection-header">
            TARGET: {selectedIce.type.toUpperCase()}
          </div>
          <div className="action-panel__selection-info">
            HP: {selectedIce.currentHP}/{selectedIce.maxHP}
          </div>
          <div className="action-panel__selection-info">
            Damage: {selectedIce.damage}
          </div>
        </div>
      )}

      {/* Action buttons */}
      {isPlayerTurn && !targetingMode && (
        <div className="action-panel__actions">
          {/* Move button - if node selected and adjacent */}
          {selectedNode && selectedNode.id !== player.currentNodeId && (
            <button
              className="action-panel__button action-panel__button--primary"
              onClick={() => onMove(selectedNode.id)}
              disabled={player.actionPoints < 1}
            >
              MOVE (1 AP)
            </button>
          )}

          {/* Interact button - if on interactable node */}
          {currentNode && (currentNode.type === "data" || currentNode.type === "cache") && (
            <button
              className="action-panel__button action-panel__button--secondary"
              onClick={onInteract}
              disabled={player.actionPoints < 1}
            >
              INTERACT (1 AP)
            </button>
          )}

          <button
            className="action-panel__button action-panel__button--end"
            onClick={onEndTurn}
          >
            END TURN
          </button>

          <button
            className="action-panel__button action-panel__button--jackout"
            onClick={onJackOut}
          >
            JACK OUT
          </button>
        </div>
      )}

      {/* Phase indicator for non-player turns */}
      {!isPlayerTurn && (
        <div className="action-panel__waiting">
          {currentPhase === "ice" ? "ICE ACTING..." : "SYSTEM PROCESSING..."}
        </div>
      )}

      <style>{`
        .action-panel {
          background: rgba(0, 0, 0, 0.85);
          border: 1px solid #333;
          border-radius: 4px;
          padding: 12px;
          width: 280px;
          font-family: 'Courier New', monospace;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .action-panel__turn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding-bottom: 8px;
          border-bottom: 1px solid #333;
        }

        .action-panel__turn-label {
          color: #666;
          font-size: 11px;
        }

        .action-panel__turn-value {
          color: #fff;
          font-size: 18px;
          font-weight: bold;
        }

        .action-panel__phase {
          margin-left: auto;
          padding: 2px 8px;
          border-radius: 2px;
          font-size: 10px;
          font-weight: bold;
        }

        .action-panel__phase--player {
          background: #003300;
          color: #00ff00;
        }

        .action-panel__phase--ice {
          background: #330000;
          color: #ff3333;
        }

        .action-panel__phase--system {
          background: #333300;
          color: #ffff00;
        }

        .action-panel__ap-label,
        .action-panel__integrity-label {
          color: #666;
          font-size: 10px;
          margin-bottom: 4px;
          letter-spacing: 1px;
        }

        .action-panel__ap-dots {
          display: flex;
          gap: 4px;
          margin-bottom: 4px;
        }

        .action-panel__ap-dot {
          width: 20px;
          height: 20px;
          background: #222;
          border: 1px solid #444;
          border-radius: 2px;
        }

        .action-panel__ap-dot--active {
          background: #00ffff;
          border-color: #00ffff;
          box-shadow: 0 0 5px #00ffff;
        }

        .action-panel__ap-dot--bonus {
          background: #ffff00;
          border-color: #ffff00;
          box-shadow: 0 0 5px #ffff00;
        }

        .action-panel__ap-value {
          color: #888;
          font-size: 12px;
        }

        .action-panel__ap-bonus {
          color: #ffff00;
        }

        .action-panel__integrity-bar {
          height: 8px;
          background: #222;
          border: 1px solid #333;
          border-radius: 2px;
          overflow: hidden;
          margin-bottom: 4px;
        }

        .action-panel__integrity-fill {
          height: 100%;
          transition: width 0.3s ease;
        }

        .action-panel__integrity-value {
          color: #888;
          font-size: 12px;
        }

        .action-panel__shield {
          color: #00aaff;
        }

        .action-panel__location {
          font-size: 11px;
        }

        .action-panel__location-label {
          color: #666;
        }

        .action-panel__location-value {
          color: #00ffff;
          margin-left: 4px;
        }

        .action-panel__targeting {
          background: rgba(255, 255, 0, 0.1);
          border: 1px solid #ffff00;
          padding: 8px;
          border-radius: 2px;
          text-align: center;
        }

        .action-panel__targeting-text {
          color: #ffff00;
          font-size: 12px;
          font-weight: bold;
          display: block;
          margin-bottom: 8px;
        }

        .action-panel__selection {
          background: #111;
          padding: 8px;
          border-radius: 2px;
        }

        .action-panel__selection-header {
          color: #00ffff;
          font-size: 12px;
          font-weight: bold;
          margin-bottom: 4px;
        }

        .action-panel__selection-info {
          color: #888;
          font-size: 11px;
        }

        .action-panel__selection-info--warning {
          color: #ff6600;
        }

        .action-panel__actions {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .action-panel__button {
          padding: 10px 12px;
          border: 1px solid;
          border-radius: 2px;
          background: transparent;
          font-family: 'Courier New', monospace;
          font-size: 12px;
          font-weight: bold;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .action-panel__button:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .action-panel__button--primary {
          border-color: #00ffff;
          color: #00ffff;
        }

        .action-panel__button--primary:hover:not(:disabled) {
          background: rgba(0, 255, 255, 0.2);
        }

        .action-panel__button--secondary {
          border-color: #00ff00;
          color: #00ff00;
        }

        .action-panel__button--secondary:hover:not(:disabled) {
          background: rgba(0, 255, 0, 0.2);
        }

        .action-panel__button--end {
          border-color: #666;
          color: #666;
        }

        .action-panel__button--end:hover {
          background: rgba(255, 255, 255, 0.1);
          color: #888;
        }

        .action-panel__button--jackout {
          border-color: #ff6600;
          color: #ff6600;
        }

        .action-panel__button--jackout:hover {
          background: rgba(255, 102, 0, 0.2);
        }

        .action-panel__button--cancel {
          border-color: #ff3333;
          color: #ff3333;
          padding: 6px 10px;
          font-size: 11px;
        }

        .action-panel__button--cancel:hover {
          background: rgba(255, 51, 51, 0.2);
        }

        .action-panel__waiting {
          text-align: center;
          color: #666;
          font-size: 12px;
          padding: 12px;
          animation: blink 1s infinite;
        }

        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}
