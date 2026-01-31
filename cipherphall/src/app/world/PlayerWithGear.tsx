// src/app/world/PlayerWithGear.tsx
// Wraps PlayerStandee with equipped gear mesh attachments
// Reads from GearContext to render gear on the 3D character

import { useRef, useMemo } from "react";
import * as THREE from "three";

import {
  PlayerStandee,
  type PlayerStandeeProps,
  type StandeeEntityRef,
} from "./StandeeEntity";
import { GearAttachment } from "../gear/components/GearAttachment";
import { GEAR_SLOTS, type GearSlot, type GearItem } from "../gear/types";

// ============================================================================
// Configuration
// ============================================================================

/** Distance threshold (in world units) beyond which gear attachments are hidden */
const GEAR_LOD_DISTANCE = 25;

/** Maximum number of gear attachments to render (performance cap) */
const MAX_VISIBLE_ATTACHMENTS = 10;

// ============================================================================
// Types
// ============================================================================

export type PlayerWithGearProps = PlayerStandeeProps & {
  /** Equipped gear map (slot → item). If not provided, no gear is rendered. */
  equippedGear?: Map<GearSlot, GearItem | null>;
  /** Camera position for LOD culling */
  cameraPosition?: THREE.Vector3;
  /** Disable gear rendering entirely */
  hideGear?: boolean;
};

// ============================================================================
// Component
// ============================================================================

/**
 * PlayerStandee with equipped gear meshes rendered as children.
 *
 * Gear meshes are positioned at fixed offsets relative to the standee center
 * using GearAttachment. Supports:
 * - LOD: Hides gear when player is far from camera
 * - Performance: Caps visible attachments
 * - Graceful degradation: No gear rendered if no meshId on items
 */
export function PlayerWithGear({
  equippedGear,
  cameraPosition,
  hideGear = false,
  ...standeeProps
}: PlayerWithGearProps) {
  const standeeRef = useRef<StandeeEntityRef>(null);
  const groupRef = useRef<THREE.Group>(null);

  // Collect items that have 3D meshes
  const gearWithMeshes = useMemo(() => {
    if (!equippedGear || hideGear) return [];

    const items: GearItem[] = [];
    for (const slot of GEAR_SLOTS) {
      const item = equippedGear.get(slot);
      if (item?.meshId) {
        items.push(item);
      }
    }
    return items.slice(0, MAX_VISIBLE_ATTACHMENTS);
  }, [equippedGear, hideGear]);

  // LOD check: hide gear when far from camera
  const showGear = useMemo(() => {
    if (hideGear || gearWithMeshes.length === 0) return false;
    if (!cameraPosition) return true;

    const pos = standeeProps.position;
    const playerPos = pos instanceof THREE.Vector3
      ? pos
      : new THREE.Vector3(
          (pos as { x: number; y: number; z: number }).x,
          (pos as { x: number; y: number; z: number }).y,
          (pos as { x: number; y: number; z: number }).z,
        );

    return playerPos.distanceTo(cameraPosition) < GEAR_LOD_DISTANCE;
  }, [cameraPosition, standeeProps.position, hideGear, gearWithMeshes.length]);

  return (
    <group ref={groupRef}>
      <PlayerStandee ref={standeeRef} {...standeeProps} />

      {/* Gear attachments rendered relative to standee position */}
      {showGear && gearWithMeshes.map((item) => (
        <GearAttachment
          key={item.instanceId}
          item={item}
        />
      ))}
    </group>
  );
}

export default PlayerWithGear;
