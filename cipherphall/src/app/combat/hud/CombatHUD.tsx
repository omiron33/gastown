// src/app/combat/hud/CombatHUD.tsx
// Main combat HUD container

import type { CombatState, CombatUnit, ActionType, AttackPreview } from "../types";
import { TurnOrderBar } from "./TurnOrderBar";
import { ActionBar } from "./ActionBar";

type CombatHUDProps = {
  combatState: CombatState;
  activeUnit: CombatUnit | null;
  selectedAction: ActionType | null;
  attackPreview: AttackPreview | null;
  canMove: boolean;
  canAttack: boolean;
  onSelectAction: (action: ActionType, gadgetId?: string) => void;
  onEndTurn: () => void;
  onUnitClick: (unitId: string) => void;
};

export function CombatHUD({
  combatState,
  activeUnit,
  selectedAction,
  attackPreview,
  canMove,
  canAttack,
  onSelectAction,
  onEndTurn,
  onUnitClick,
}: CombatHUDProps) {
  const isPlayerTurn = combatState.currentPhase === "player";

  return (
    <div className="combat-hud">
      {/* Top - Turn order and status */}
      <div className="combat-hud__top">
        <TurnOrderBar
          turnOrder={combatState.turnOrder}
          currentIndex={combatState.turnOrderIndex}
          units={combatState.units}
          onUnitClick={onUnitClick}
        />

        <div className="combat-hud__turn-info">
          <div className="combat-hud__turn-label">TURN</div>
          <div className="combat-hud__turn-value">{combatState.currentTurn}</div>
          <div className={`combat-hud__phase combat-hud__phase--${combatState.currentPhase}`}>
            {combatState.currentPhase.toUpperCase()}
          </div>
        </div>

        <ObjectiveDisplay
          objectiveType={combatState.objectiveType}
          progress={combatState.objectiveProgress}
          target={combatState.objectiveTarget}
        />
      </div>

      {/* Left - Unit info panel */}
      {activeUnit && (
        <div className="combat-hud__left">
          <UnitInfoPanel unit={activeUnit} />
        </div>
      )}

      {/* Right - Target info with attack preview */}
      {attackPreview && (
        <div className="combat-hud__right">
          <AttackPreviewPanel preview={attackPreview} units={combatState.units} />
        </div>
      )}

      {/* Bottom - Action bar */}
      <div className="combat-hud__bottom">
        <ActionBar
          activeUnit={activeUnit}
          selectedAction={selectedAction}
          canMove={canMove}
          canAttack={canAttack}
          onSelectAction={onSelectAction}
          onEndTurn={onEndTurn}
        />
      </div>

      {/* Phase indicator for non-player turns */}
      {!isPlayerTurn && (
        <div className="combat-hud__waiting">
          {combatState.currentPhase === "enemy"
            ? "ENEMY TURN..."
            : "ENVIRONMENT PHASE..."}
        </div>
      )}

      <style>{`
        .combat-hud {
          position: absolute;
          inset: 0;
          pointer-events: none;
          padding: 16px;
        }

        .combat-hud > * {
          pointer-events: auto;
        }

        .combat-hud__top {
          position: absolute;
          top: 16px;
          left: 16px;
          right: 16px;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }

        .combat-hud__turn-info {
          display: flex;
          align-items: center;
          gap: 12px;
          background: rgba(0, 0, 0, 0.85);
          border: 1px solid #333;
          border-radius: 4px;
          padding: 8px 16px;
          font-family: 'Courier New', monospace;
        }

        .combat-hud__turn-label {
          color: #666;
          font-size: 10px;
        }

        .combat-hud__turn-value {
          color: #fff;
          font-size: 20px;
          font-weight: bold;
        }

        .combat-hud__phase {
          padding: 4px 8px;
          border-radius: 2px;
          font-size: 10px;
          font-weight: bold;
        }

        .combat-hud__phase--player {
          background: #003300;
          color: #00ff00;
        }

        .combat-hud__phase--enemy {
          background: #330000;
          color: #ff3333;
        }

        .combat-hud__phase--environment {
          background: #333300;
          color: #ffff00;
        }

        .combat-hud__left {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
        }

        .combat-hud__right {
          position: absolute;
          right: 16px;
          top: 50%;
          transform: translateY(-50%);
        }

        .combat-hud__bottom {
          position: absolute;
          bottom: 16px;
          left: 50%;
          transform: translateX(-50%);
        }

        .combat-hud__waiting {
          position: absolute;
          bottom: 100px;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(0, 0, 0, 0.9);
          border: 1px solid #666;
          padding: 16px 32px;
          font-family: 'Courier New', monospace;
          font-size: 18px;
          color: #888;
          animation: pulse 1s infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}

// Unit info panel component
function UnitInfoPanel({ unit }: { unit: CombatUnit }) {
  const color =
    unit.unitType === "player" ? "#00ff88" :
    unit.unitType === "ally" ? "#00aaff" :
    unit.unitType === "enemy" ? "#ff3333" : "#ffaa00";

  const hpPercent = (unit.currentHP / unit.maxHP) * 100;

  return (
    <div className="unit-info" style={{ borderColor: color }}>
      <div className="unit-info__header" style={{ color }}>
        {unit.name}
      </div>

      <div className="unit-info__hp">
        <div className="unit-info__hp-label">HP</div>
        <div className="unit-info__hp-bar">
          <div
            className="unit-info__hp-fill"
            style={{
              width: `${hpPercent}%`,
              backgroundColor: hpPercent > 50 ? "#00ff00" : hpPercent > 25 ? "#ffff00" : "#ff0000",
            }}
          />
        </div>
        <div className="unit-info__hp-value">
          {unit.currentHP}/{unit.maxHP}
        </div>
      </div>

      <div className="unit-info__stats">
        <div className="unit-info__stat">
          <span>DMG:</span>
          <span>{unit.damage}</span>
        </div>
        <div className="unit-info__stat">
          <span>HIT:</span>
          <span>{unit.hitChance}%</span>
        </div>
        <div className="unit-info__stat">
          <span>DODGE:</span>
          <span>{unit.dodgeChance}%</span>
        </div>
        <div className="unit-info__stat">
          <span>RANGE:</span>
          <span>{unit.attackRange}</span>
        </div>
      </div>

      {unit.statusEffects.length > 0 && (
        <div className="unit-info__effects">
          {unit.statusEffects.map((effect) => (
            <div key={effect.effect} className="unit-info__effect">
              {effect.effect} ({effect.duration})
            </div>
          ))}
        </div>
      )}

      <style>{`
        .unit-info {
          background: rgba(0, 0, 0, 0.9);
          border: 1px solid;
          border-radius: 4px;
          padding: 12px;
          width: 180px;
          font-family: 'Courier New', monospace;
        }

        .unit-info__header {
          font-size: 14px;
          font-weight: bold;
          margin-bottom: 8px;
        }

        .unit-info__hp {
          margin-bottom: 8px;
        }

        .unit-info__hp-label {
          color: #666;
          font-size: 10px;
          margin-bottom: 2px;
        }

        .unit-info__hp-bar {
          height: 10px;
          background: #222;
          border: 1px solid #333;
          border-radius: 2px;
          overflow: hidden;
          margin-bottom: 2px;
        }

        .unit-info__hp-fill {
          height: 100%;
          transition: width 0.3s ease;
        }

        .unit-info__hp-value {
          font-size: 11px;
          color: #888;
          text-align: right;
        }

        .unit-info__stats {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 4px;
        }

        .unit-info__stat {
          display: flex;
          justify-content: space-between;
          font-size: 10px;
          color: #666;
        }

        .unit-info__stat span:last-child {
          color: #888;
        }

        .unit-info__effects {
          margin-top: 8px;
          padding-top: 8px;
          border-top: 1px solid #333;
        }

        .unit-info__effect {
          font-size: 10px;
          color: #ff6600;
        }
      `}</style>
    </div>
  );
}

// Attack preview panel
function AttackPreviewPanel({
  preview,
  units,
}: {
  preview: AttackPreview;
  units: Map<string, CombatUnit>;
}) {
  const target = units.get(preview.targetId);
  if (!target) return null;

  return (
    <div className="attack-preview">
      <div className="attack-preview__header">ATTACK</div>

      <div className="attack-preview__target">{target.name}</div>

      <div className="attack-preview__hit">
        <div className="attack-preview__hit-label">HIT CHANCE</div>
        <div className="attack-preview__hit-value">{Math.round(preview.hitChance)}%</div>
      </div>

      <div className="attack-preview__damage">
        <div className="attack-preview__damage-label">DAMAGE</div>
        <div className="attack-preview__damage-value">{preview.damage}</div>
      </div>

      {preview.coverPenalty > 0 && (
        <div className="attack-preview__modifier attack-preview__modifier--negative">
          Cover: -{preview.coverPenalty}%
        </div>
      )}

      {preview.elevationBonus !== 0 && (
        <div className={`attack-preview__modifier ${preview.elevationBonus > 0 ? 'attack-preview__modifier--positive' : 'attack-preview__modifier--negative'}`}>
          Elevation: {preview.elevationBonus > 0 ? '+' : ''}{preview.elevationBonus}%
        </div>
      )}

      <style>{`
        .attack-preview {
          background: rgba(0, 0, 0, 0.9);
          border: 1px solid #ff3333;
          border-radius: 4px;
          padding: 12px;
          width: 160px;
          font-family: 'Courier New', monospace;
        }

        .attack-preview__header {
          color: #ff3333;
          font-size: 12px;
          font-weight: bold;
          margin-bottom: 8px;
        }

        .attack-preview__target {
          color: #fff;
          font-size: 14px;
          margin-bottom: 12px;
          padding-bottom: 8px;
          border-bottom: 1px solid #333;
        }

        .attack-preview__hit,
        .attack-preview__damage {
          margin-bottom: 8px;
        }

        .attack-preview__hit-label,
        .attack-preview__damage-label {
          color: #666;
          font-size: 9px;
        }

        .attack-preview__hit-value {
          font-size: 24px;
          font-weight: bold;
          color: #00ff00;
        }

        .attack-preview__damage-value {
          font-size: 20px;
          font-weight: bold;
          color: #ff6600;
        }

        .attack-preview__modifier {
          font-size: 10px;
          margin-top: 4px;
        }

        .attack-preview__modifier--positive {
          color: #00ff00;
        }

        .attack-preview__modifier--negative {
          color: #ff3333;
        }
      `}</style>
    </div>
  );
}

// Objective display component
function ObjectiveDisplay({
  objectiveType,
  progress,
  target,
}: {
  objectiveType: string;
  progress: number;
  target: number;
}) {
  const labels: Record<string, string> = {
    defeat: "DEFEAT ALL ENEMIES",
    survive: "SURVIVE",
    escape: "REACH EXTRACTION",
    protect: "PROTECT TARGET",
    capture: "CAPTURE OBJECTIVE",
  };

  const label = labels[objectiveType] || objectiveType.toUpperCase();
  const percent = Math.min((progress / target) * 100, 100);

  return (
    <div className="objective-display">
      <div className="objective-display__label">OBJECTIVE</div>
      <div className="objective-display__name">{label}</div>
      <div className="objective-display__progress">
        <div className="objective-display__bar">
          <div
            className="objective-display__fill"
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className="objective-display__value">{progress}/{target}</div>
      </div>

      <style>{`
        .objective-display {
          background: rgba(0, 0, 0, 0.85);
          border: 1px solid #333;
          border-radius: 4px;
          padding: 8px 12px;
          min-width: 180px;
          font-family: 'Courier New', monospace;
        }

        .objective-display__label {
          color: #666;
          font-size: 9px;
        }

        .objective-display__name {
          color: #ffd700;
          font-size: 12px;
          font-weight: bold;
          margin-bottom: 4px;
        }

        .objective-display__progress {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .objective-display__bar {
          flex: 1;
          height: 6px;
          background: #222;
          border-radius: 2px;
          overflow: hidden;
        }

        .objective-display__fill {
          height: 100%;
          background: #ffd700;
          transition: width 0.3s ease;
        }

        .objective-display__value {
          color: #888;
          font-size: 11px;
        }
      `}</style>
    </div>
  );
}
