// src/app/combat/components/CombatOverlay.tsx
// Main combat grid overlay component

import { useMemo, useCallback } from "react";
import * as THREE from "three";
import type { CombatState, HexCoord, CombatUnit } from "../types";
import { hexKey, hexToWorld } from "../grid/hexGrid";
import { HexTile } from "./HexTile";
import { UnitMesh } from "./UnitMesh";
import { MovementPreview, RangeIndicator } from "./MovementPreview";

type CombatOverlayProps = {
  combatState: CombatState;
  selectedUnitId: string | null;
  hoveredHex: HexCoord | null;
  validMoveHexes: HexCoord[];
  validTargets: string[];
  movePath: HexCoord[] | null;
  attackRange: HexCoord[];
  onHexClick: (coord: HexCoord) => void;
  onHexHover: (coord: HexCoord | null) => void;
  onUnitClick: (unitId: string) => void;
  isVisible: boolean;
};

export function CombatOverlay({
  combatState,
  selectedUnitId,
  hoveredHex,
  validMoveHexes,
  validTargets,
  movePath,
  attackRange,
  onHexClick,
  onHexHover,
  onUnitClick,
  isVisible,
}: CombatOverlayProps) {
  // Convert hex grid to array for rendering
  const hexTiles = useMemo(() => {
    return Array.from(combatState.hexGrid.values());
  }, [combatState.hexGrid]);

  // Convert units to array
  const units = useMemo(() => {
    return Array.from(combatState.units.values());
  }, [combatState.units]);

  // Create sets for quick lookup
  const validMoveSet = useMemo(() => {
    return new Set(validMoveHexes.map(hexKey));
  }, [validMoveHexes]);

  const validTargetSet = useMemo(() => {
    return new Set(validTargets);
  }, [validTargets]);

  const attackRangeSet = useMemo(() => {
    return new Set(attackRange.map(hexKey));
  }, [attackRange]);

  // Check if hex has hazard
  const hazardHexes = useMemo(() => {
    const set = new Set<string>();
    for (const hazard of combatState.hazardZones) {
      for (const hex of hazard.hexes) {
        set.add(hexKey(hex));
      }
    }
    return set;
  }, [combatState.hazardZones]);

  const handleHexClick = useCallback(
    (coord: HexCoord) => () => onHexClick(coord),
    [onHexClick]
  );

  const handleHexHover = useCallback(
    (coord: HexCoord) => (hovering: boolean) => {
      onHexHover(hovering ? coord : null);
    },
    [onHexHover]
  );

  if (!isVisible) return null;

  return (
    <group>
      {/* Grid tiles */}
      {hexTiles.map((tile) => {
        const key = hexKey(tile.coord);
        const isHighlighted = hoveredHex && hexKey(hoveredHex) === key;
        const isInRange = validMoveSet.has(key);
        const isInAttackRange = attackRangeSet.has(key);
        const isHazard = hazardHexes.has(key);

        return (
          <HexTile
            key={key}
            coord={tile.coord}
            type={tile.type}
            coverType={tile.coverType}
            elevation={tile.elevation}
            isHighlighted={isHighlighted || false}
            isInRange={isInRange}
            isTargetable={isInAttackRange}
            isHazard={isHazard}
            onClick={handleHexClick(tile.coord)}
            onHover={handleHexHover(tile.coord)}
          />
        );
      })}

      {/* Movement path preview */}
      {movePath && movePath.length > 1 && (
        <MovementPreview path={movePath} />
      )}

      {/* Attack range indicator */}
      {selectedUnitId && attackRange.length > 0 && (
        <RangeIndicator hexes={attackRange} color="#ff3333" />
      )}

      {/* Units */}
      {units.map((unit) => (
        <UnitMesh
          key={unit.id}
          unit={unit}
          isSelected={selectedUnitId === unit.id}
          isTargetable={validTargetSet.has(unit.id)}
          onClick={() => onUnitClick(unit.id)}
        />
      ))}

      {/* Deployables */}
      {combatState.deployables.map((dep) => (
        <DeployableMesh
          key={dep.id}
          deployable={dep}
        />
      ))}
    </group>
  );
}

// Simple deployable mesh
function DeployableMesh({
  deployable,
}: {
  deployable: CombatState["deployables"][number];
}) {
  const position = useMemo(
    () => hexToWorld(deployable.position),
    [deployable.position]
  );

  const color = deployable.type.includes("turret") ? "#00ffff" :
               deployable.type.includes("mine") ? "#ff6600" :
               deployable.type.includes("shield") ? "#00ff00" : "#888888";

  return (
    <group position={[position.x, position.y + 0.3, position.z]}>
      <mesh>
        <cylinderGeometry args={[0.15, 0.2, 0.3, 8]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
}
