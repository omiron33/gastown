// src/app/combat/standees/UnitStandee.tsx
// Combat unit wrapper for StandeeRenderer

import { useMemo } from "react";
import { StandeeRenderer } from "./StandeeRenderer";
import { createUnitPlaceholderSprite, type UnitStandeeProps } from "./types";
import { hexToWorld } from "../grid/hexGrid";
import type { StatusEffect } from "../types";

/**
 * UnitStandee - Renders a combat unit as a 2D cardboard standee
 *
 * This component bridges the combat unit data model with the StandeeRenderer.
 * It handles hex-to-world coordinate conversion and creates placeholder sprites
 * until real sprite assets are available.
 */
export function UnitStandee({
  unitId,
  name,
  unitType,
  hexPosition,
  sprite,
  isSelected = false,
  isTargetable = false,
  currentHP,
  maxHP,
  actionPoints,
  maxActionPoints,
  isAlive,
  isInOverwatch,
  statusEffects,
  facing,
  onClick,
}: UnitStandeeProps) {
  // Convert hex position to world coordinates
  const worldPosition = useMemo(
    () => hexToWorld(hexPosition),
    [hexPosition.q, hexPosition.r]
  );

  // Use provided sprite or create placeholder
  const effectiveSprite = useMemo(() => {
    if (sprite.texturePath) {
      return sprite;
    }
    // Create placeholder with unit name
    const placeholder = createUnitPlaceholderSprite(unitId, unitType);
    placeholder.name = name;
    return placeholder;
  }, [sprite, unitId, unitType, name]);

  return (
    <StandeeRenderer
      sprite={effectiveSprite}
      position={worldPosition}
      facing={facing}
      isSelected={isSelected}
      isTargetable={isTargetable}
      onClick={onClick}
      currentHP={currentHP}
      maxHP={maxHP}
      showHealthBar={true}
      statusEffects={statusEffects}
      actionPoints={actionPoints}
      maxActionPoints={maxActionPoints}
      isAlive={isAlive}
      isInOverwatch={isInOverwatch}
      unitType={unitType}
    />
  );
}

/**
 * Create a UnitStandee from a CombatUnit object
 * Utility function for easy integration with existing combat system
 */
export function createUnitStandeeProps(
  unit: {
    id: string;
    name: string;
    unitType: "player" | "ally" | "enemy" | "summon";
    position: { q: number; r: number };
    currentHP: number;
    maxHP: number;
    actionPoints: number;
    maxActionPoints: number;
    isAlive: boolean;
    isInOverwatch: boolean;
    statusEffects: Array<{ effect: StatusEffect; duration: number }>;
    facing: number;
    meshId?: string;
  },
  options: {
    isSelected?: boolean;
    isTargetable?: boolean;
    onClick?: () => void;
  } = {}
): UnitStandeeProps {
  return {
    unitId: unit.id,
    name: unit.name,
    unitType: unit.unitType,
    hexPosition: unit.position,
    sprite: createUnitPlaceholderSprite(unit.id, unit.unitType),
    isSelected: options.isSelected,
    isTargetable: options.isTargetable,
    currentHP: unit.currentHP,
    maxHP: unit.maxHP,
    actionPoints: unit.actionPoints,
    maxActionPoints: unit.maxActionPoints,
    isAlive: unit.isAlive,
    isInOverwatch: unit.isInOverwatch,
    statusEffects: unit.statusEffects,
    facing: unit.facing,
    onClick: options.onClick,
  };
}
