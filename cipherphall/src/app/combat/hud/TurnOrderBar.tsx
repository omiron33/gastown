// src/app/combat/hud/TurnOrderBar.tsx
// Turn order display for combat HUD

import type { CombatUnit } from "../types";

type TurnOrderBarProps = {
  turnOrder: string[];
  currentIndex: number;
  units: Map<string, CombatUnit>;
  onUnitClick?: (unitId: string) => void;
};

export function TurnOrderBar({
  turnOrder,
  currentIndex,
  units,
  onUnitClick,
}: TurnOrderBarProps) {
  return (
    <div className="turn-order-bar">
      <div className="turn-order-bar__label">TURN ORDER</div>
      <div className="turn-order-bar__units">
        {turnOrder.map((unitId, index) => {
          const unit = units.get(unitId);
          if (!unit) return null;

          const isCurrent = index === currentIndex;
          const isPast = index < currentIndex;

          return (
            <TurnOrderUnit
              key={unitId}
              unit={unit}
              isCurrent={isCurrent}
              isPast={isPast}
              onClick={() => onUnitClick?.(unitId)}
            />
          );
        })}
      </div>

      <style>{`
        .turn-order-bar {
          background: rgba(0, 0, 0, 0.85);
          border: 1px solid #333;
          border-radius: 4px;
          padding: 8px 12px;
          font-family: 'Courier New', monospace;
        }

        .turn-order-bar__label {
          color: #666;
          font-size: 10px;
          letter-spacing: 1px;
          margin-bottom: 8px;
        }

        .turn-order-bar__units {
          display: flex;
          gap: 4px;
        }
      `}</style>
    </div>
  );
}

function TurnOrderUnit({
  unit,
  isCurrent,
  isPast,
  onClick,
}: {
  unit: CombatUnit;
  isCurrent: boolean;
  isPast: boolean;
  onClick: () => void;
}) {
  const color =
    unit.unitType === "player" ? "#00ff88" :
    unit.unitType === "ally" ? "#00aaff" :
    unit.unitType === "enemy" ? "#ff3333" : "#ffaa00";

  const hpPercent = (unit.currentHP / unit.maxHP) * 100;

  return (
    <div
      className={`
        turn-order-unit
        ${isCurrent ? "turn-order-unit--current" : ""}
        ${isPast ? "turn-order-unit--past" : ""}
      `}
      style={{
        borderColor: isCurrent ? color : undefined,
        boxShadow: isCurrent ? `0 0 10px ${color}` : undefined,
      }}
      onClick={onClick}
    >
      {/* Unit icon */}
      <div
        className="turn-order-unit__icon"
        style={{ backgroundColor: color }}
      >
        {unit.name.charAt(0)}
      </div>

      {/* HP bar */}
      <div className="turn-order-unit__hp">
        <div
          className="turn-order-unit__hp-fill"
          style={{
            width: `${hpPercent}%`,
            backgroundColor: hpPercent > 50 ? "#00ff00" : hpPercent > 25 ? "#ffff00" : "#ff0000",
          }}
        />
      </div>

      <style>{`
        .turn-order-unit {
          width: 40px;
          height: 50px;
          background: #111;
          border: 2px solid #333;
          border-radius: 4px;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 4px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .turn-order-unit:hover {
          border-color: #666;
        }

        .turn-order-unit--current {
          transform: scale(1.1);
          border-width: 2px;
        }

        .turn-order-unit--past {
          opacity: 0.4;
        }

        .turn-order-unit__icon {
          width: 24px;
          height: 24px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: bold;
          color: #000;
        }

        .turn-order-unit__hp {
          width: 100%;
          height: 4px;
          background: #222;
          border-radius: 2px;
          margin-top: 4px;
          overflow: hidden;
        }

        .turn-order-unit__hp-fill {
          height: 100%;
          transition: width 0.3s ease;
        }
      `}</style>
    </div>
  );
}
