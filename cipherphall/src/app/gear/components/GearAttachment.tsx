// src/app/gear/components/GearAttachment.tsx
// 3D gear mesh attachment for standee-based character rendering
// Loads gear GLB meshes and positions them relative to the parent standee

import { useRef, useMemo, Suspense } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

import type { GearItem, GearSlot, GearRarity } from "../types";
import { RARITY_COLORS } from "../types";

// ============================================================================
// Attachment Point Offsets
// ============================================================================

/**
 * Default 3D position offsets for each gear slot relative to the standee center.
 * Since standees are token-based (no skeleton), gear meshes are positioned
 * at fixed offsets. Y=0 is the standee base, positive Y goes up.
 *
 * The standee is roughly 1 unit tall with center at (0, 0.5, 0).
 */
export const SLOT_ATTACHMENT_OFFSETS: Record<GearSlot, THREE.Vector3> = {
  head: new THREE.Vector3(0, 0.85, 0.05),
  shoulders: new THREE.Vector3(0, 0.65, 0),
  chest: new THREE.Vector3(0, 0.45, 0.02),
  hands: new THREE.Vector3(0.25, 0.3, 0.05),
  waist: new THREE.Vector3(0, 0.25, 0.03),
  legs: new THREE.Vector3(0, 0.1, 0.02),
  feet: new THREE.Vector3(0, -0.05, 0.03),
  back: new THREE.Vector3(0, 0.55, -0.1),
  mainHand: new THREE.Vector3(0.3, 0.25, 0.1),
  offHand: new THREE.Vector3(-0.3, 0.25, 0.1),
};

/** Default scale per slot (some slots need smaller/larger meshes) */
export const SLOT_DEFAULT_SCALES: Record<GearSlot, number> = {
  head: 0.4,
  shoulders: 0.35,
  chest: 0.5,
  hands: 0.25,
  waist: 0.3,
  legs: 0.4,
  feet: 0.3,
  back: 0.45,
  mainHand: 0.35,
  offHand: 0.3,
};

// ============================================================================
// Rarity Glow Material
// ============================================================================

/** Emissive intensity by rarity for 3D glow effect */
const RARITY_EMISSIVE_INTENSITY: Record<GearRarity, number> = {
  common: 0,
  uncommon: 0.1,
  rare: 0.2,
  epic: 0.35,
  legendary: 0.5,
};

// ============================================================================
// GearMesh - Inner component that loads and renders a gear GLB
// ============================================================================

type GearMeshProps = {
  meshPath: string;
  rarity: GearRarity;
  scale: number;
};

function GearMesh({ meshPath, rarity, scale }: GearMeshProps) {
  const gltf = useGLTF(meshPath);

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const rarityColor = new THREE.Color(RARITY_COLORS[rarity]);
    const emissiveIntensity = RARITY_EMISSIVE_INTENSITY[rarity];

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mesh.material) {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          if (emissiveIntensity > 0) {
            mat.emissive = rarityColor;
            mat.emissiveIntensity = emissiveIntensity;
          }
          mesh.material = mat;
        }
      }
    });
    return clone;
  }, [gltf.scene, rarity]);

  return (
    <primitive
      object={clonedScene}
      scale={[scale, scale, scale]}
    />
  );
}

// ============================================================================
// GearAttachment Component
// ============================================================================

export type GearAttachmentProps = {
  /** The gear item to render */
  item: GearItem;
  /** Parent standee group ref for bone lookup (future) */
  parentRef?: React.RefObject<THREE.Group | null>;
  /** Whether to try bone-based attachment (vs fixed offset) */
  useBoneAttachment?: boolean;
};

/**
 * Renders a gear item mesh at the correct attachment position.
 *
 * Supports two modes:
 * 1. Fixed offset (default): Positions mesh at a fixed offset from standee center
 * 2. Bone attachment (future): Finds named bone/empty in parent and follows it
 *
 * Falls back to fixed offset if bone is not found.
 */
export function GearAttachment({
  item,
  parentRef,
  useBoneAttachment = false,
}: GearAttachmentProps) {
  const attachRef = useRef<THREE.Group>(null);

  // Resolve mesh path from item
  const meshPath = item.meshId
    ? `/assets/exported/glb/gear/${item.meshId}.glb`
    : null;

  // If no mesh, don't render
  if (!meshPath) return null;

  // Resolve attachment position
  const attachPointName = item.attachPoint ?? undefined;
  const defaultOffset = SLOT_ATTACHMENT_OFFSETS[item.slot];
  const itemOffset = item.attachOffset
    ? new THREE.Vector3(item.attachOffset.x, item.attachOffset.y, item.attachOffset.z)
    : null;
  const finalOffset = itemOffset ?? defaultOffset;
  const scale = item.attachScale ?? SLOT_DEFAULT_SCALES[item.slot];

  // Bone-based attachment: follow parent bone each frame
  useFrame(() => {
    if (!useBoneAttachment || !parentRef?.current || !attachRef.current) return;

    if (attachPointName) {
      const bone = parentRef.current.getObjectByName(attachPointName);
      if (bone) {
        // Copy world transform from bone
        bone.getWorldPosition(attachRef.current.position);
        bone.getWorldQuaternion(attachRef.current.quaternion);
        // Apply item-specific offset in local space
        if (itemOffset) {
          attachRef.current.position.add(itemOffset);
        }
        return;
      }
    }
    // Fallback: use fixed offset (already set by position prop)
  });

  return (
    <group
      ref={attachRef}
      position={[finalOffset.x, finalOffset.y, finalOffset.z]}
    >
      <Suspense fallback={null}>
        <GearMesh
          meshPath={meshPath}
          rarity={item.rarity}
          scale={scale}
        />
      </Suspense>
    </group>
  );
}

export default GearAttachment;
