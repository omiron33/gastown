// src/app/world/StandeeEntity.tsx
// World-space standee entity for Card Hunter-style rendering
// Uses placeholder token GLB models with tint colors

import { useRef, useMemo, forwardRef, useImperativeHandle, Suspense } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, Clone, useGLTF } from "@react-three/drei";
import * as THREE from "three";

import {
  STANDEE_CONFIG,
  UNIT_TYPE_COLORS,
  type StandeeSprite,
  createPlaceholderSprite,
} from "../combat/standees/types";
import { HEX_SIZE } from "../combat/grid/hexGrid";
import { computeTokenScale } from './worldScale';

// Placeholder token GLB path
const PLACEHOLDER_TOKEN_PATH = "/assets/exported/glb/placeholders/standee_token_placeholder.glb";

// Neon medic standee GLB path (player mesh)
const NEON_MEDIC_PATH = "/assets/exported/glb/standees/standee_neon-medic.glb";

// Token sizing - GLB model is ~0.45 units wide, hex tile is sqrt(3)*HEX_SIZE ≈ 1.73 units wide.
// Scale so standee base fills ~85% of hex tile width: (1.73 * 0.85) / 0.45 ≈ 3.3
// Default scale for legacy medium character GLBs
const TOKEN_SCALE = computeTokenScale("character", "medium");
// Floor hex corners use angle = (PI/3)*i - PI/6 (pointy-top, first corner at -30°).
// GLB token base is exported with no rotation from Blender.
// Rotation needed to align GLB hex edges with floor hex edges.
const TOKEN_ROTATION_Y = 0; // No rotation — GLB already matches floor hex orientation

// ============================================================================
// Configuration
// ============================================================================

export const ENTITY_STANDEE_CONFIG = {
  // Bob animation disabled - tokens grounded on board surface like D&D miniatures
  // Kept at 0 so external code referencing these fields still compiles
  idleBobAmplitude: 0,
  idleBobFrequency: 1.2,

  walkBobAmplitude: 0,
  walkBobFrequency: 4.0,

  runBobAmplitude: 0,
  runBobFrequency: 6.0,

  interactBobAmplitude: 0,
  interactBobFrequency: 8.0,

  // Hop animation disabled - standees stay grounded like board-game tokens
  hopHeight: 0,
  hopDuration: 0.2, // seconds per hop

  // Ground shadow
  shadowOpacity: 0.35,
  shadowScale: 0.7,

  // Hover/selection
  hoverScale: 1.06,
  selectionRingColor: "#00ffff",

  // Label positioning
  labelOffset: 0.15,
};

// ============================================================================
// Types
// ============================================================================

/** Animation state for world entities */
export type EntityAnimationState = "idle" | "walk" | "run" | "interact";

/** Entity type for color coding */
export type EntityType = "player" | "npc" | "ally" | "enemy";

/** Hop animation state */
type HopState = {
  active: boolean;
  startTime: number;
  startY: number;
  targetY: number;
};

/** Props for StandeeEntity component */
export type StandeeEntityProps = {
  /** Sprite data (or null for placeholder) */
  sprite?: StandeeSprite | null;

  /** Entity type for color coding */
  entityType: EntityType;

  /** Display name */
  name?: string;

  /** World position (will be synced externally) */
  position: THREE.Vector3 | { x: number; y: number; z: number };

  /** Facing direction in radians */
  facing?: number;

  /** Current animation state */
  animationState?: EntityAnimationState;

  /** Whether entity is selected */
  isSelected?: boolean;

  /** Whether entity is hovered */
  isHovered?: boolean;

  /** Whether to show name label */
  showLabel?: boolean;

  /** Whether entity is visible */
  visible?: boolean;

  /** Custom tint color (overrides entity type color) */
  tintColor?: string;

  /** Custom GLB mesh path (overrides placeholder token) */
  meshPath?: string;

  /** Click handler */
  onClick?: () => void;

  /** Pointer handlers */
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
};

/** Ref handle for StandeeEntity */
export type StandeeEntityRef = {
  /** Trigger a hop animation */
  triggerHop: () => void;
  /** Get the underlying group */
  getObject: () => THREE.Group | null;
};

// ============================================================================
// Entity Type Colors
// ============================================================================

const ENTITY_COLORS: Record<EntityType, string> = {
  player: "#00ff88",
  npc: "#aaaaaa",
  ally: "#00aaff",
  enemy: "#ff3333",
};

// ============================================================================
// Placeholder Token Component
// ============================================================================

type PlaceholderTokenProps = {
  tintColor: string;
  meshPath?: string;
  onClick?: (e: { stopPropagation: () => void }) => void;
  onPointerEnter?: (e: { stopPropagation: () => void }) => void;
  onPointerLeave?: (e: { stopPropagation: () => void }) => void;
};

/** Loads and renders a token GLB - only tints placeholder tokens, preserves real standee materials */
function PlaceholderToken({ tintColor, meshPath, onClick, onPointerEnter, onPointerLeave }: PlaceholderTokenProps) {
  const isRealMesh = !!meshPath;
  const gltf = useGLTF(meshPath ?? PLACEHOLDER_TOKEN_PATH);
  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    // Only tint placeholder tokens - real standee GLBs keep their original materials
    if (!isRealMesh) {
      clone.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (mesh.material) {
            const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
            mat.color = new THREE.Color(tintColor);
            mat.emissive = new THREE.Color(tintColor).multiplyScalar(0.2);
            mesh.material = mat;
          }
        }
      });
    }
    return clone;
  }, [gltf.scene, tintColor, isRealMesh]);

  return (
    <primitive
      object={clonedScene}
      scale={[TOKEN_SCALE, TOKEN_SCALE, TOKEN_SCALE]}
      rotation={[0, TOKEN_ROTATION_Y, 0]}
      onClick={onClick}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    />
  );
}

// Preload token GLBs
useGLTF.preload(PLACEHOLDER_TOKEN_PATH);
useGLTF.preload(NEON_MEDIC_PATH);

// ============================================================================
// Main Component
// ============================================================================

export const StandeeEntity = forwardRef<StandeeEntityRef, StandeeEntityProps>(
  function StandeeEntity(
    {
      sprite,
      entityType,
      name,
      position,
      facing = 0,
      animationState = "idle",
      isSelected = false,
      isHovered = false,
      showLabel = false,
      visible = true,
      tintColor,
      meshPath,
      onClick,
      onPointerEnter,
      onPointerLeave,
    },
    ref
  ) {
    const groupRef = useRef<THREE.Group>(null);
    const frontMeshRef = useRef<THREE.Mesh>(null);
    const hopState = useRef<HopState>({
      active: false,
      startTime: 0,
      startY: 0,
      targetY: 0,
    });

    const {
      width: baseWidth,
      height: baseHeight,
      thickness,
      baseHeight: groundOffset,
    } = STANDEE_CONFIG;

    const config = ENTITY_STANDEE_CONFIG;

    // Sprite dimensions
    const standeeWidth = sprite?.width ?? baseWidth;
    const standeeHeight = sprite?.height ?? baseHeight;

    // Entity color
    const entityColor = tintColor ?? sprite?.tintColor ?? ENTITY_COLORS[entityType];

    // Create placeholder sprite if none provided
    const effectiveSprite = useMemo(() => {
      if (sprite) return sprite;
      return createPlaceholderSprite(
        `placeholder-${entityType}`,
        name ?? entityType,
        entityColor
      );
    }, [sprite, entityType, name, entityColor]);

    // Convert position to Vector3 if needed
    const posVec = useMemo(() => {
      if (position instanceof THREE.Vector3) return position;
      return new THREE.Vector3(position.x, position.y, position.z);
    }, [position]);

    // Expose ref methods
    useImperativeHandle(ref, () => ({
      triggerHop: () => {
        hopState.current = {
          active: true,
          startTime: performance.now() / 1000,
          startY: posVec.y,
          targetY: posVec.y,
        };
      },
      getObject: () => groupRef.current,
    }));

    // Animation frame
    useFrame((state) => {
      if (!groupRef.current || !visible) return;

      const group = groupRef.current;
      const t = state.clock.elapsedTime;

      // Get animation parameters based on state
      let bobAmplitude = config.idleBobAmplitude;
      let bobFrequency = config.idleBobFrequency;

      switch (animationState) {
        case "walk":
          bobAmplitude = config.walkBobAmplitude;
          bobFrequency = config.walkBobFrequency;
          break;
        case "run":
          bobAmplitude = config.runBobAmplitude;
          bobFrequency = config.runBobFrequency;
          break;
        case "interact":
          bobAmplitude = config.interactBobAmplitude;
          bobFrequency = config.interactBobFrequency;
          break;
      }

      // Calculate bob offset
      const bob = Math.sin(t * bobFrequency * Math.PI * 2) * bobAmplitude;

      // Calculate hop offset
      let hopOffset = 0;
      if (hopState.current.active) {
        const hopElapsed = t - hopState.current.startTime;
        const hopProgress = Math.min(hopElapsed / config.hopDuration, 1);

        if (hopProgress >= 1) {
          hopState.current.active = false;
        } else {
          // Parabolic hop curve
          hopOffset = Math.sin(hopProgress * Math.PI) * config.hopHeight;
        }
      }

      // Apply position - grounded on board surface (D&D miniature style)
      // Y = tile elevation + minimal base offset + hop arc (no bob)
      // Hex floor tiles are extruded 0.1 units above their elevation.
      // Place standee on TOP of the hex surface, not at the elevation origin.
      const FLOOR_THICKNESS = 0.1;
      const baseY = posVec.y + FLOOR_THICKNESS + 0.005; // floor surface + epsilon
      group.position.set(posVec.x, baseY + hopOffset, posVec.z);

      // Apply facing
      group.rotation.y = facing;

      // Hover scale
      const targetScale = isHovered ? config.hoverScale : 1;
      group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.15);
    });

    if (!visible) return null;

    return (
      <group ref={groupRef} position={[posVec.x, posVec.y, posVec.z]}>
        {/* Placeholder token GLB model */}
        <Suspense fallback={null}>
          <PlaceholderToken
            tintColor={entityColor}
            meshPath={meshPath}
            onClick={(e) => {
              e.stopPropagation();
              onClick?.();
            }}
            onPointerEnter={(e) => {
              e.stopPropagation();
              onPointerEnter?.();
            }}
            onPointerLeave={(e) => {
              e.stopPropagation();
              onPointerLeave?.();
            }}
          />
        </Suspense>

        {/* Selection ring */}
        {isSelected && (
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.02, 0]}
          >
            <ringGeometry args={[0.4, 0.45, 32]} />
            <meshBasicMaterial
              color={config.selectionRingColor}
              transparent
              opacity={0.8}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}

        {/* Hover ring */}
        {isHovered && !isSelected && (
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.02, 0]}
          >
            <ringGeometry args={[0.35, 0.4, 32]} />
            <meshBasicMaterial
              color="#ffffff"
              transparent
              opacity={0.4}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}

        {/* Name label */}
        {(showLabel || isSelected || isHovered) && name && (
          <Html
            position={[0, 1.4, 0]}
            center
            style={{ pointerEvents: "none", whiteSpace: "nowrap" }}
          >
            <div
              style={{
                background: "rgba(0, 0, 0, 0.85)",
                color: entityColor,
                padding: "3px 8px",
                borderRadius: "3px",
                fontSize: "11px",
                fontFamily: "'JetBrains Mono', monospace",
                border: `1px solid ${entityColor}`,
                textShadow: "0 0 4px currentColor",
              }}
            >
              {name}
            </div>
          </Html>
        )}
      </group>
    );
  }
);

// ============================================================================
// Convenience Components
// ============================================================================

/** Player standee with default configuration */
export type PlayerStandeeProps = Omit<StandeeEntityProps, "entityType"> & {
  /** Override entity type (defaults to "player") */
  entityType?: EntityType;
};

export const PlayerStandee = forwardRef<StandeeEntityRef, PlayerStandeeProps>(
  function PlayerStandee(props, ref) {
    return (
      <StandeeEntity
        ref={ref}
        entityType="player"
        name="Runner"
        showLabel={false}
        meshPath={NEON_MEDIC_PATH}
        {...props}
      />
    );
  }
);

/** NPC standee with hover label */
export type NPCStandeeProps = Omit<StandeeEntityProps, "entityType"> & {
  /** Override entity type (defaults to "npc") */
  entityType?: EntityType;
};

export const NPCStandee = forwardRef<StandeeEntityRef, NPCStandeeProps>(
  function NPCStandee(props, ref) {
    return (
      <StandeeEntity
        ref={ref}
        entityType="npc"
        showLabel={false}
        {...props}
      />
    );
  }
);

// ============================================================================
// Animation State Helpers
// ============================================================================

/** Convert CharacterAnimState string to EntityAnimationState */
export function toEntityAnimState(
  state: string | undefined
): EntityAnimationState {
  switch (state) {
    case "walk":
      return "walk";
    case "run":
      return "run";
    case "interact":
      return "interact";
    default:
      return "idle";
  }
}

/** Calculate facing direction from movement vector */
export function facingFromDirection(dir: { x: number; z: number }): number {
  if (Math.abs(dir.x) < 0.001 && Math.abs(dir.z) < 0.001) {
    return 0; // No movement, keep current
  }
  return Math.atan2(dir.x, dir.z);
}

// ============================================================================
// Exports
// ============================================================================

export default StandeeEntity;
