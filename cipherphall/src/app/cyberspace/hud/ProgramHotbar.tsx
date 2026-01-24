// src/app/cyberspace/hud/ProgramHotbar.tsx
// Program selection hotbar for cyberspace

import { useMemo } from "react";
import type { ProgramInstance } from "../types";
import { PROGRAM_CATALOG, RARITY_COLORS, CATEGORY_ICONS } from "../programs";

type ProgramHotbarProps = {
  programs: ProgramInstance[];
  selectedProgramId: string | null;
  currentAP: number;
  onSelectProgram: (programId: string) => void;
};

export function ProgramHotbar({
  programs,
  selectedProgramId,
  currentAP,
  onSelectProgram,
}: ProgramHotbarProps) {
  return (
    <div className="program-hotbar">
      <div className="program-hotbar__header">
        <span className="program-hotbar__label">PROGRAMS</span>
        <span className="program-hotbar__count">
          {programs.length} loaded
        </span>
      </div>

      <div className="program-hotbar__slots">
        {programs.map((instance, index) => {
          const template = PROGRAM_CATALOG[instance.templateId];
          if (!template) return null;

          const isSelected = selectedProgramId === instance.templateId;
          const isOnCooldown = instance.currentCooldown > 0;
          const canAfford = currentAP >= template.apCost;
          const isUsable = !isOnCooldown && canAfford;

          return (
            <ProgramSlot
              key={instance.instanceId}
              template={template}
              instance={instance}
              hotkey={index + 1}
              isSelected={isSelected}
              isOnCooldown={isOnCooldown}
              canAfford={canAfford}
              isUsable={isUsable}
              onClick={() => isUsable && onSelectProgram(instance.templateId)}
            />
          );
        })}

        {/* Empty slots */}
        {Array.from({ length: Math.max(0, 5 - programs.length) }).map((_, i) => (
          <div key={`empty-${i}`} className="program-slot program-slot--empty">
            <span className="program-slot__empty-text">EMPTY</span>
          </div>
        ))}
      </div>

      <style>{`
        .program-hotbar {
          background: rgba(0, 0, 0, 0.85);
          border: 1px solid #333;
          border-radius: 4px;
          padding: 12px;
          font-family: 'Courier New', monospace;
        }

        .program-hotbar__header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .program-hotbar__label {
          color: #888;
          font-size: 12px;
          font-weight: bold;
          letter-spacing: 2px;
        }

        .program-hotbar__count {
          color: #666;
          font-size: 11px;
        }

        .program-hotbar__slots {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
      `}</style>
    </div>
  );
}

// Individual program slot
type ProgramSlotProps = {
  template: (typeof PROGRAM_CATALOG)[string];
  instance: ProgramInstance;
  hotkey: number;
  isSelected: boolean;
  isOnCooldown: boolean;
  canAfford: boolean;
  isUsable: boolean;
  onClick: () => void;
};

function ProgramSlot({
  template,
  instance,
  hotkey,
  isSelected,
  isOnCooldown,
  canAfford,
  isUsable,
  onClick,
}: ProgramSlotProps) {
  const rarityColor = RARITY_COLORS[template.rarity];
  const categoryIcon = CATEGORY_ICONS[template.category];

  return (
    <div
      className={`
        program-slot
        ${isSelected ? "program-slot--selected" : ""}
        ${!isUsable ? "program-slot--disabled" : ""}
      `}
      style={{
        borderColor: isSelected ? rarityColor : undefined,
        boxShadow: isSelected ? `0 0 10px ${rarityColor}` : undefined,
      }}
      onClick={onClick}
    >
      {/* Hotkey badge */}
      <div className="program-slot__hotkey">{hotkey}</div>

      {/* Category icon */}
      <div className="program-slot__category">{categoryIcon}</div>

      {/* Program name */}
      <div
        className="program-slot__name"
        style={{ color: rarityColor }}
      >
        {template.name}
      </div>

      {/* AP cost */}
      <div className="program-slot__cost">
        <span className={canAfford ? "program-slot__cost--affordable" : "program-slot__cost--unaffordable"}>
          {template.apCost} AP
        </span>
      </div>

      {/* Cooldown overlay */}
      {isOnCooldown && (
        <div className="program-slot__cooldown-overlay">
          <span className="program-slot__cooldown-value">
            {instance.currentCooldown}
          </span>
        </div>
      )}

      {/* Rarity indicator */}
      <div
        className="program-slot__rarity-bar"
        style={{ backgroundColor: rarityColor }}
      />

      <style>{`
        .program-slot {
          width: 80px;
          height: 90px;
          background: #111;
          border: 2px solid #333;
          border-radius: 4px;
          padding: 6px;
          position: relative;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .program-slot:hover:not(.program-slot--disabled) {
          border-color: #666;
          transform: translateY(-2px);
        }

        .program-slot--selected {
          border-width: 2px;
        }

        .program-slot--disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .program-slot--empty {
          display: flex;
          align-items: center;
          justify-content: center;
          border-style: dashed;
          cursor: default;
        }

        .program-slot__empty-text {
          color: #333;
          font-size: 10px;
        }

        .program-slot__hotkey {
          position: absolute;
          top: -6px;
          left: -6px;
          width: 18px;
          height: 18px;
          background: #222;
          border: 1px solid #444;
          border-radius: 3px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          color: #888;
        }

        .program-slot__category {
          font-size: 20px;
          margin-bottom: 4px;
        }

        .program-slot__name {
          font-size: 10px;
          font-weight: bold;
          text-align: center;
          margin-bottom: 4px;
          letter-spacing: 0.5px;
        }

        .program-slot__cost {
          font-size: 11px;
        }

        .program-slot__cost--affordable {
          color: #00ffff;
        }

        .program-slot__cost--unaffordable {
          color: #ff3333;
        }

        .program-slot__cooldown-overlay {
          position: absolute;
          inset: 0;
          background: rgba(0, 0, 0, 0.7);
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 2px;
        }

        .program-slot__cooldown-value {
          font-size: 24px;
          font-weight: bold;
          color: #ff6600;
        }

        .program-slot__rarity-bar {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 3px;
          border-radius: 0 0 2px 2px;
        }
      `}</style>
    </div>
  );
}

// Detailed program tooltip
export function ProgramTooltip({
  programId,
  position,
}: {
  programId: string;
  position: { x: number; y: number };
}) {
  const template = PROGRAM_CATALOG[programId];
  if (!template) return null;

  const rarityColor = RARITY_COLORS[template.rarity];

  return (
    <div
      className="program-tooltip"
      style={{
        left: position.x,
        top: position.y,
        borderColor: rarityColor,
      }}
    >
      <div className="program-tooltip__header">
        <span className="program-tooltip__name" style={{ color: rarityColor }}>
          {template.name}
        </span>
        <span className="program-tooltip__rarity">
          {template.rarity}
        </span>
      </div>

      <div className="program-tooltip__description">
        {template.description}
      </div>

      <div className="program-tooltip__stats">
        <div className="program-tooltip__stat">
          <span>AP Cost:</span>
          <span className="program-tooltip__stat-value">{template.apCost}</span>
        </div>
        <div className="program-tooltip__stat">
          <span>Cooldown:</span>
          <span className="program-tooltip__stat-value">{template.cooldown} turns</span>
        </div>
        <div className="program-tooltip__stat">
          <span>Range:</span>
          <span className="program-tooltip__stat-value">{template.range}</span>
        </div>
        <div className="program-tooltip__stat">
          <span>Target:</span>
          <span className="program-tooltip__stat-value">{template.targetType}</span>
        </div>
      </div>

      <style>{`
        .program-tooltip {
          position: fixed;
          background: rgba(0, 0, 0, 0.95);
          border: 1px solid;
          border-radius: 4px;
          padding: 12px;
          width: 220px;
          font-family: 'Courier New', monospace;
          z-index: 1000;
          pointer-events: none;
        }

        .program-tooltip__header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }

        .program-tooltip__name {
          font-size: 14px;
          font-weight: bold;
        }

        .program-tooltip__rarity {
          font-size: 10px;
          color: #666;
          text-transform: uppercase;
        }

        .program-tooltip__description {
          font-size: 11px;
          color: #aaa;
          margin-bottom: 12px;
          line-height: 1.4;
        }

        .program-tooltip__stats {
          display: flex;
          flex-direction: column;
          gap: 4px;
          border-top: 1px solid #333;
          padding-top: 8px;
        }

        .program-tooltip__stat {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          color: #666;
        }

        .program-tooltip__stat-value {
          color: #00ffff;
        }
      `}</style>
    </div>
  );
}
