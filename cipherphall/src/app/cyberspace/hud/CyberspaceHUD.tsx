// src/app/cyberspace/hud/CyberspaceHUD.tsx
// Main HUD container for cyberspace minigame

import type { CyberRunState, SelectedEntity, CyberNode, ICEInstance, ProgramInstance } from "../types";
import { TraceMeter } from "./TraceMeter";
import { ProgramHotbar } from "./ProgramHotbar";
import { ActionPanel } from "./ActionPanel";

type CyberspaceHUDProps = {
  runState: CyberRunState;
  selectedEntity: SelectedEntity;
  selectedProgramId: string | null;
  targetingMode: boolean;
  onSelectProgram: (programId: string) => void;
  onEndTurn: () => void;
  onJackOut: () => void;
  onMove: (nodeId: string) => void;
  onInteract: () => void;
  onCancelTargeting: () => void;
};

export function CyberspaceHUD({
  runState,
  selectedEntity,
  selectedProgramId,
  targetingMode,
  onSelectProgram,
  onEndTurn,
  onJackOut,
  onMove,
  onInteract,
  onCancelTargeting,
}: CyberspaceHUDProps) {
  const { player, nodes, ice, currentTurn, currentPhase, forcedJackoutTurns } = runState;

  return (
    <div className="cyberspace-hud">
      {/* Top row - trace meter and objective */}
      <div className="cyberspace-hud__top">
        <TraceMeter
          trace={player.trace}
          traceResistance={player.traceResistance}
          forcedJackoutTurns={forcedJackoutTurns}
        />

        <ObjectiveDisplay
          objective={runState.objective}
          progress={runState.objectiveProgress}
          target={runState.objectiveTarget}
        />
      </div>

      {/* Left side - action panel */}
      <div className="cyberspace-hud__left">
        <ActionPanel
          currentTurn={currentTurn}
          currentPhase={currentPhase}
          player={player}
          selectedEntity={selectedEntity}
          nodes={nodes}
          ice={ice}
          onEndTurn={onEndTurn}
          onJackOut={onJackOut}
          onMove={onMove}
          onInteract={onInteract}
          targetingMode={targetingMode}
          onCancelTargeting={onCancelTargeting}
        />
      </div>

      {/* Bottom - program hotbar */}
      <div className="cyberspace-hud__bottom">
        <ProgramHotbar
          programs={player.programs}
          selectedProgramId={selectedProgramId}
          currentAP={player.actionPoints + player.bonusAP}
          onSelectProgram={onSelectProgram}
        />
      </div>

      {/* Turn log */}
      <div className="cyberspace-hud__log">
        <TurnLog actions={runState.actionHistory.slice(-5)} />
      </div>

      {/* Minimap placeholder */}
      <div className="cyberspace-hud__minimap">
        <CyberspaceMinimap
          nodes={Array.from(nodes.values())}
          playerNodeId={player.currentNodeId}
          connections={runState.connections}
        />
      </div>

      <style>{`
        .cyberspace-hud {
          position: absolute;
          inset: 0;
          pointer-events: none;
          padding: 16px;
        }

        .cyberspace-hud > * {
          pointer-events: auto;
        }

        .cyberspace-hud__top {
          position: absolute;
          top: 16px;
          left: 16px;
          right: 16px;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }

        .cyberspace-hud__left {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
        }

        .cyberspace-hud__bottom {
          position: absolute;
          bottom: 16px;
          left: 50%;
          transform: translateX(-50%);
        }

        .cyberspace-hud__log {
          position: absolute;
          right: 16px;
          top: 50%;
          transform: translateY(-50%);
        }

        .cyberspace-hud__minimap {
          position: absolute;
          right: 16px;
          bottom: 16px;
        }
      `}</style>
    </div>
  );
}

// Objective display component
function ObjectiveDisplay({
  objective,
  progress,
  target,
}: {
  objective: string;
  progress: number;
  target: number;
}) {
  const objectiveLabels: Record<string, string> = {
    dataHeist: "EXTRACT DATA",
    sabotage: "SABOTAGE SYSTEMS",
    extraction: "REACH EXTRACTION",
    survival: "SURVIVE",
    assassination: "DESTROY TARGET",
  };

  const label = objectiveLabels[objective] || objective.toUpperCase();
  const percent = Math.min((progress / target) * 100, 100);

  return (
    <div className="objective-display">
      <div className="objective-display__header">
        <span className="objective-display__label">OBJECTIVE</span>
        <span className="objective-display__name">{label}</span>
      </div>
      <div className="objective-display__progress">
        <div className="objective-display__progress-bar">
          <div
            className="objective-display__progress-fill"
            style={{ width: `${percent}%` }}
          />
        </div>
        <span className="objective-display__progress-value">
          {progress}/{target}
        </span>
      </div>

      <style>{`
        .objective-display {
          background: rgba(0, 0, 0, 0.85);
          border: 1px solid #333;
          border-radius: 4px;
          padding: 12px;
          min-width: 200px;
          font-family: 'Courier New', monospace;
        }

        .objective-display__header {
          display: flex;
          flex-direction: column;
          margin-bottom: 8px;
        }

        .objective-display__label {
          color: #666;
          font-size: 10px;
          letter-spacing: 1px;
        }

        .objective-display__name {
          color: #ffd700;
          font-size: 14px;
          font-weight: bold;
        }

        .objective-display__progress {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .objective-display__progress-bar {
          flex: 1;
          height: 8px;
          background: #222;
          border: 1px solid #333;
          border-radius: 2px;
          overflow: hidden;
        }

        .objective-display__progress-fill {
          height: 100%;
          background: #ffd700;
          transition: width 0.3s ease;
        }

        .objective-display__progress-value {
          color: #888;
          font-size: 12px;
          white-space: nowrap;
        }
      `}</style>
    </div>
  );
}

// Turn log component
function TurnLog({ actions }: { actions: CyberRunState["actionHistory"] }) {
  if (actions.length === 0) return null;

  const formatAction = (action: CyberRunState["actionHistory"][number]): string => {
    switch (action.type) {
      case "move":
        return `Moved to ${action.toNodeId}`;
      case "useProgram":
        return `Used ${action.programId}`;
      case "interact":
        return `Interacted with ${action.nodeId}`;
      case "attack":
        return `Attacked ${action.targetIceId}`;
      case "endTurn":
        return "Turn ended";
      case "jackOut":
        return "Jacked out";
      case "iceMove":
        return `ICE ${action.iceId} moved`;
      case "iceAttack":
        return `ICE attacked (${action.damage} dmg)`;
      case "traceGain":
        return `Trace +${action.amount}`;
      case "spawnIce":
        return `${action.iceType} spawned`;
      default:
        return "Unknown action";
    }
  };

  return (
    <div className="turn-log">
      <div className="turn-log__header">ACTION LOG</div>
      <div className="turn-log__entries">
        {actions.map((action, i) => (
          <div key={i} className="turn-log__entry">
            {formatAction(action)}
          </div>
        ))}
      </div>

      <style>{`
        .turn-log {
          background: rgba(0, 0, 0, 0.7);
          border: 1px solid #333;
          border-radius: 4px;
          padding: 8px;
          width: 180px;
          font-family: 'Courier New', monospace;
        }

        .turn-log__header {
          color: #666;
          font-size: 10px;
          letter-spacing: 1px;
          margin-bottom: 8px;
        }

        .turn-log__entries {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .turn-log__entry {
          color: #888;
          font-size: 10px;
          padding-left: 8px;
          border-left: 2px solid #333;
        }
      `}</style>
    </div>
  );
}

// Simple cyberspace minimap
function CyberspaceMinimap({
  nodes,
  playerNodeId,
  connections,
}: {
  nodes: CyberNode[];
  playerNodeId: string;
  connections: CyberRunState["connections"];
}) {
  // Calculate bounds for scaling
  const bounds = {
    minX: Math.min(...nodes.map((n) => n.position.x)),
    maxX: Math.max(...nodes.map((n) => n.position.x)),
    minZ: Math.min(...nodes.map((n) => n.position.z)),
    maxZ: Math.max(...nodes.map((n) => n.position.z)),
  };

  const width = bounds.maxX - bounds.minX || 1;
  const height = bounds.maxZ - bounds.minZ || 1;
  const mapSize = 120;
  const padding = 10;
  const scale = (mapSize - padding * 2) / Math.max(width, height);

  const toMapCoords = (x: number, z: number) => ({
    x: (x - bounds.minX) * scale + padding,
    y: (z - bounds.minZ) * scale + padding,
  });

  return (
    <div className="cyberspace-minimap">
      <svg width={mapSize} height={mapSize} viewBox={`0 0 ${mapSize} ${mapSize}`}>
        {/* Connections */}
        {connections.map((conn) => {
          const fromNode = nodes.find((n) => n.id === conn.fromNodeId);
          const toNode = nodes.find((n) => n.id === conn.toNodeId);
          if (!fromNode || !toNode) return null;

          const from = toMapCoords(fromNode.position.x, fromNode.position.z);
          const to = toMapCoords(toNode.position.x, toNode.position.z);

          return (
            <line
              key={`${conn.fromNodeId}-${conn.toNodeId}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={conn.isLocked ? "#ff3333" : "#333"}
              strokeWidth={1}
              strokeDasharray={conn.isLocked ? "2,2" : undefined}
            />
          );
        })}

        {/* Nodes */}
        {nodes.map((node) => {
          const pos = toMapCoords(node.position.x, node.position.z);
          const isPlayer = node.id === playerNodeId;
          const color = isPlayer ? "#00ff88" :
            node.isObjective ? "#ffd700" :
            node.state === "hidden" ? "#222" : "#00ffff";

          return (
            <circle
              key={node.id}
              cx={pos.x}
              cy={pos.y}
              r={isPlayer ? 5 : node.isObjective ? 4 : 3}
              fill={color}
              opacity={node.state === "hidden" ? 0.3 : 1}
            />
          );
        })}
      </svg>

      <style>{`
        .cyberspace-minimap {
          background: rgba(0, 0, 0, 0.8);
          border: 1px solid #333;
          border-radius: 4px;
          padding: 4px;
        }
      `}</style>
    </div>
  );
}
