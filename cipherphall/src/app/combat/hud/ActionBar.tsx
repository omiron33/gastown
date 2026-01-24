// src/app/combat/hud/ActionBar.tsx
// Combat action bar HUD component

import type { CombatUnit, GadgetInstance, ActionType } from "../types";
import { GADGET_CATALOG, canUseGadget } from "../gadgets";

type ActionBarProps = {
  activeUnit: CombatUnit | null;
  selectedAction: ActionType | null;
  canMove: boolean;
  canAttack: boolean;
  onSelectAction: (action: ActionType, gadgetId?: string) => void;
  onEndTurn: () => void;
};

export function ActionBar({
  activeUnit,
  selectedAction,
  canMove,
  canAttack,
  onSelectAction,
  onEndTurn,
}: ActionBarProps) {
  if (!activeUnit || activeUnit.unitType !== "player") {
    return null;
  }

  const gadgets = "gadgets" in activeUnit ? (activeUnit as any).gadgets as GadgetInstance[] : [];

  return (
    <div className="action-bar">
      {/* AP display */}
      <div className="action-bar__ap">
        <div className="action-bar__ap-label">AP</div>
        <div className="action-bar__ap-dots">
          {Array.from({ length: activeUnit.maxActionPoints }).map((_, i) => (
            <div
              key={i}
              className={`action-bar__ap-dot ${i < activeUnit.actionPoints ? "action-bar__ap-dot--active" : ""}`}
            />
          ))}
        </div>
      </div>

      {/* Main actions */}
      <div className="action-bar__actions">
        <ActionButton
          label="MOVE"
          hotkey="1"
          icon="M"
          apCost={1}
          isSelected={selectedAction === "move"}
          isDisabled={!canMove || activeUnit.actionPoints < 1}
          onClick={() => onSelectAction("move")}
        />

        <ActionButton
          label="ATTACK"
          hotkey="2"
          icon="A"
          apCost={1}
          isSelected={selectedAction === "attack"}
          isDisabled={!canAttack || activeUnit.actionPoints < 1}
          onClick={() => onSelectAction("attack")}
        />

        <ActionButton
          label="OVERWATCH"
          hotkey="3"
          icon="O"
          apCost={2}
          isSelected={selectedAction === "overwatch"}
          isDisabled={activeUnit.actionPoints < 2}
          onClick={() => onSelectAction("overwatch")}
        />

        <div className="action-bar__divider" />

        {/* Gadgets */}
        {gadgets.slice(0, 4).map((gadget, i) => {
          const template = GADGET_CATALOG[gadget.templateId];
          if (!template) return null;

          const isUsable = canUseGadget(gadget, activeUnit.actionPoints);

          return (
            <ActionButton
              key={gadget.templateId}
              label={template.name.substring(0, 8)}
              hotkey={String(i + 4)}
              icon={template.name.charAt(0)}
              apCost={template.apCost}
              charges={gadget.currentCharges}
              cooldown={gadget.cooldownRemaining}
              isSelected={selectedAction === "gadget"}
              isDisabled={!isUsable}
              onClick={() => onSelectAction("gadget", gadget.templateId)}
            />
          );
        })}
      </div>

      {/* End turn button */}
      <button className="action-bar__end-turn" onClick={onEndTurn}>
        END TURN
        <span className="action-bar__end-turn-hotkey">SPACE</span>
      </button>

      <style>{`
        .action-bar {
          display: flex;
          align-items: center;
          gap: 16px;
          background: rgba(0, 0, 0, 0.9);
          border: 1px solid #333;
          border-radius: 4px;
          padding: 12px 16px;
          font-family: 'Courier New', monospace;
        }

        .action-bar__ap {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding-right: 16px;
          border-right: 1px solid #333;
        }

        .action-bar__ap-label {
          color: #666;
          font-size: 10px;
          margin-bottom: 4px;
        }

        .action-bar__ap-dots {
          display: flex;
          gap: 4px;
        }

        .action-bar__ap-dot {
          width: 16px;
          height: 16px;
          background: #222;
          border: 1px solid #444;
          border-radius: 2px;
        }

        .action-bar__ap-dot--active {
          background: #00ffff;
          border-color: #00ffff;
          box-shadow: 0 0 5px #00ffff;
        }

        .action-bar__actions {
          display: flex;
          gap: 8px;
        }

        .action-bar__divider {
          width: 1px;
          height: 40px;
          background: #333;
          margin: 0 8px;
        }

        .action-bar__end-turn {
          background: transparent;
          border: 1px solid #666;
          border-radius: 4px;
          padding: 10px 16px;
          color: #888;
          font-family: 'Courier New', monospace;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .action-bar__end-turn:hover {
          background: rgba(255, 255, 255, 0.1);
          color: #fff;
        }

        .action-bar__end-turn-hotkey {
          font-size: 9px;
          color: #555;
          margin-top: 2px;
        }
      `}</style>
    </div>
  );
}

// Individual action button
type ActionButtonProps = {
  label: string;
  hotkey: string;
  icon: string;
  apCost: number;
  charges?: number;
  cooldown?: number;
  isSelected: boolean;
  isDisabled: boolean;
  onClick: () => void;
};

function ActionButton({
  label,
  hotkey,
  icon,
  apCost,
  charges,
  cooldown,
  isSelected,
  isDisabled,
  onClick,
}: ActionButtonProps) {
  const color = isSelected ? "#00ffff" : isDisabled ? "#333" : "#888";

  return (
    <button
      className={`
        action-button
        ${isSelected ? "action-button--selected" : ""}
        ${isDisabled ? "action-button--disabled" : ""}
      `}
      style={{
        borderColor: color,
        boxShadow: isSelected ? `0 0 10px ${color}` : undefined,
      }}
      onClick={onClick}
      disabled={isDisabled}
    >
      {/* Hotkey badge */}
      <div className="action-button__hotkey">{hotkey}</div>

      {/* Icon */}
      <div className="action-button__icon" style={{ color }}>
        {icon}
      </div>

      {/* Label */}
      <div className="action-button__label">{label}</div>

      {/* AP cost */}
      <div className="action-button__cost">{apCost} AP</div>

      {/* Charges indicator */}
      {charges !== undefined && (
        <div className="action-button__charges">x{charges}</div>
      )}

      {/* Cooldown overlay */}
      {cooldown !== undefined && cooldown > 0 && (
        <div className="action-button__cooldown">
          <span>{cooldown}</span>
        </div>
      )}

      <style>{`
        .action-button {
          width: 60px;
          height: 70px;
          background: #111;
          border: 2px solid #333;
          border-radius: 4px;
          padding: 4px;
          display: flex;
          flex-direction: column;
          align-items: center;
          cursor: pointer;
          position: relative;
          transition: all 0.2s ease;
        }

        .action-button:hover:not(.action-button--disabled) {
          border-color: #666;
          transform: translateY(-2px);
        }

        .action-button--selected {
          border-width: 2px;
        }

        .action-button--disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .action-button__hotkey {
          position: absolute;
          top: -6px;
          left: -6px;
          width: 16px;
          height: 16px;
          background: #222;
          border: 1px solid #444;
          border-radius: 3px;
          font-size: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #666;
        }

        .action-button__icon {
          font-size: 20px;
          font-weight: bold;
          margin-bottom: 2px;
        }

        .action-button__label {
          font-size: 8px;
          color: #888;
          text-align: center;
        }

        .action-button__cost {
          font-size: 9px;
          color: #00ffff;
          margin-top: auto;
        }

        .action-button__charges {
          position: absolute;
          bottom: 2px;
          right: 2px;
          font-size: 8px;
          color: #888;
        }

        .action-button__cooldown {
          position: absolute;
          inset: 0;
          background: rgba(0, 0, 0, 0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 2px;
        }

        .action-button__cooldown span {
          font-size: 18px;
          color: #ff6600;
          font-weight: bold;
        }
      `}</style>
    </button>
  );
}
