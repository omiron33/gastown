// src/app/world/PropSprite.tsx
// 2D sprite component for world props in Card Hunter style

import { useRef, useMemo, useState } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";

// ============================================================================
// Configuration
// ============================================================================

export const PROP_SPRITE_CONFIG = {
  // Default sprite dimensions
  defaultWidth: 1.0,
  defaultHeight: 1.0,

  // Ground offset (prevent z-fighting)
  groundOffset: 0.01,

  // Interaction
  hoverScale: 1.05,
  interactionRadius: 1.5,

  // Shadows (projected sprite shadow)
  shadowOpacity: 0.3,
  shadowScale: 0.8,

  // Animation
  bobAmplitude: 0.01,
  bobFrequency: 1.0,
} as const;

// ============================================================================
// Types
// ============================================================================

/** Prop sprite facing mode */
export type PropFacingMode =
  | "fixed"      // Fixed rotation, shows front/back depending on camera
  | "billboard"  // Always faces camera
  | "upright";   // Billboard but only rotates on Y axis

/** Prop sprite definition */
export type PropSpriteData = {
  /** Unique prop ID */
  id: string;

  /** Display name (for tooltips) */
  name: string;

  /** Path to PNG texture */
  texturePath: string;

  /** Optional back texture (for fixed facing) */
  backTexturePath?: string;

  /** Sprite dimensions in world units */
  width?: number;
  height?: number;

  /** Facing mode */
  facingMode?: PropFacingMode;

  /** Fixed rotation (for fixed facing mode, radians) */
  fixedRotation?: number;

  /** Whether prop is interactable */
  interactable?: boolean;

  /** Interaction type (for cursor/highlight) */
  interactionType?: "terminal" | "loot" | "door" | "npc" | "generic";

  /** Whether to cast ground shadow */
  castShadow?: boolean;

  /** Tint color multiplier */
  tintColor?: string;

  /** Animation type */
  animation?: "none" | "bob" | "spin";
};

/** Props for the PropSprite component */
export type PropSpriteProps = {
  /** Sprite data */
  sprite: PropSpriteData;

  /** World position */
  position: { x: number; y: number; z: number };

  /** Whether currently hovered */
  isHovered?: boolean;

  /** Whether currently selected/active */
  isActive?: boolean;

  /** Click handler */
  onClick?: () => void;

  /** Hover handlers */
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;

  /** Z-index for sorting (higher = rendered later/on top) */
  renderOrder?: number;
};

// ============================================================================
// Main PropSprite Component
// ============================================================================

export function PropSprite({
  sprite,
  position,
  isHovered = false,
  isActive = false,
  onClick,
  onPointerEnter,
  onPointerLeave,
  renderOrder = 0,
}: PropSpriteProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const [localHovered, setLocalHovered] = useState(false);
  const { camera } = useThree();

  const {
    defaultWidth,
    defaultHeight,
    groundOffset,
    hoverScale,
    shadowOpacity,
    shadowScale,
    bobAmplitude,
    bobFrequency,
  } = PROP_SPRITE_CONFIG;

  const spriteWidth = sprite.width ?? defaultWidth;
  const spriteHeight = sprite.height ?? defaultHeight;
  const facingMode = sprite.facingMode ?? "upright";
  const animation = sprite.animation ?? "none";

  // Load texture
  const hasTexture = sprite.texturePath && sprite.texturePath.length > 0;
  const texture = useLoader(
    THREE.TextureLoader,
    hasTexture ? sprite.texturePath : "/placeholder.png",
    undefined,
    () => {}
  );

  // Configure texture
  useMemo(() => {
    if (texture && hasTexture) {
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.premultiplyAlpha = false;
    }
  }, [texture, hasTexture]);

  // Placeholder color
  const placeholderColor = sprite.tintColor ?? "#666666";

  // Calculate effective hover state
  const effectiveHovered = isHovered || localHovered;

  // Animation frame
  useFrame((state) => {
    if (!groupRef.current) return;

    const group = groupRef.current;

    // Facing behavior
    switch (facingMode) {
      case "billboard":
        // Full billboard - face camera completely
        group.quaternion.copy(camera.quaternion);
        break;

      case "upright":
        // Upright billboard - only rotate on Y axis
        const cameraDirection = new THREE.Vector3();
        camera.getWorldDirection(cameraDirection);
        const yaw = Math.atan2(cameraDirection.x, cameraDirection.z);
        group.rotation.y = yaw + Math.PI;
        break;

      case "fixed":
      default:
        // Fixed rotation
        group.rotation.y = sprite.fixedRotation ?? 0;
        break;
    }

    // Animation
    let yOffset = 0;
    if (animation === "bob") {
      yOffset = Math.sin(state.clock.elapsedTime * bobFrequency * Math.PI * 2) * bobAmplitude;
    } else if (animation === "spin") {
      group.rotation.y = state.clock.elapsedTime;
    }

    // Position with animation offset
    group.position.set(
      position.x,
      position.y + groundOffset + spriteHeight / 2 + yOffset,
      position.z
    );

    // Hover scale
    const targetScale = effectiveHovered ? hoverScale : 1;
    group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.2);
  });

  return (
    <group ref={groupRef} position={[position.x, position.y + groundOffset + spriteHeight / 2, position.z]}>
      {/* Main sprite plane */}
      <mesh
        ref={meshRef}
        renderOrder={renderOrder}
        onClick={(e) => {
          e.stopPropagation();
          onClick?.();
        }}
        onPointerEnter={(e) => {
          e.stopPropagation();
          setLocalHovered(true);
          onPointerEnter?.();
        }}
        onPointerLeave={(e) => {
          e.stopPropagation();
          setLocalHovered(false);
          onPointerLeave?.();
        }}
      >
        <planeGeometry args={[spriteWidth, spriteHeight]} />
        {hasTexture ? (
          <meshBasicMaterial
            map={texture}
            transparent
            alphaTest={0.5}
            side={THREE.DoubleSide}
            color={sprite.tintColor ? sprite.tintColor : "#ffffff"}
          />
        ) : (
          <meshBasicMaterial
            color={placeholderColor}
            side={THREE.DoubleSide}
          />
        )}
      </mesh>

      {/* Ground shadow */}
      {sprite.castShadow !== false && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -spriteHeight / 2, 0]}
          scale={[1, 0.6, 1]}
          renderOrder={renderOrder - 1}
        >
          <circleGeometry args={[spriteWidth * shadowScale * 0.5, 16]} />
          <meshBasicMaterial
            color="#000000"
            transparent
            opacity={shadowOpacity}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Interaction highlight */}
      {sprite.interactable && effectiveHovered && (
        <mesh position={[0, 0, 0.01]} renderOrder={renderOrder + 1}>
          <planeGeometry args={[spriteWidth + 0.1, spriteHeight + 0.1]} />
          <meshBasicMaterial
            color={getInteractionColor(sprite.interactionType)}
            transparent
            opacity={0.3}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Active indicator */}
      {isActive && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -spriteHeight / 2 + 0.02, 0]}
          renderOrder={renderOrder + 2}
        >
          <ringGeometry args={[spriteWidth * 0.4, spriteWidth * 0.45, 32]} />
          <meshBasicMaterial
            color="#00ffff"
            transparent
            opacity={0.8}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
}

// ============================================================================
// Sprite Sheet Component
// ============================================================================

export type SpriteSheetData = {
  /** Path to sprite sheet image */
  texturePath: string;

  /** Number of frames horizontally */
  framesX: number;

  /** Number of frames vertically */
  framesY: number;

  /** Frame width in pixels */
  frameWidth: number;

  /** Frame height in pixels */
  frameHeight: number;

  /** Animation frame rate (fps) */
  frameRate?: number;

  /** Whether animation loops */
  loop?: boolean;
};

export type AnimatedSpriteProps = {
  /** Sprite sheet data */
  sheet: SpriteSheetData;

  /** Current frame (for manual control) */
  frame?: number;

  /** Whether to auto-animate */
  autoAnimate?: boolean;

  /** World position */
  position: { x: number; y: number; z: number };

  /** Sprite dimensions in world units */
  width?: number;
  height?: number;

  /** Facing mode */
  facingMode?: PropFacingMode;
};

export function AnimatedSprite({
  sheet,
  frame: manualFrame,
  autoAnimate = true,
  position,
  width = 1,
  height = 1,
  facingMode = "upright",
}: AnimatedSpriteProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const frameRef = useRef(0);
  const { camera } = useThree();

  const totalFrames = sheet.framesX * sheet.framesY;
  const frameRate = sheet.frameRate ?? 12;

  // Load texture
  const texture = useLoader(THREE.TextureLoader, sheet.texturePath);

  // Configure texture for sprite sheet
  useMemo(() => {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1 / sheet.framesX, 1 / sheet.framesY);
  }, [texture, sheet.framesX, sheet.framesY]);

  useFrame((state) => {
    if (!meshRef.current) return;

    // Update frame
    let currentFrame = manualFrame ?? 0;

    if (autoAnimate) {
      const elapsed = state.clock.elapsedTime * frameRate;
      currentFrame = sheet.loop !== false
        ? Math.floor(elapsed) % totalFrames
        : Math.min(Math.floor(elapsed), totalFrames - 1);
      frameRef.current = currentFrame;
    }

    // Calculate UV offset for current frame
    const frameX = currentFrame % sheet.framesX;
    const frameY = Math.floor(currentFrame / sheet.framesX);

    texture.offset.set(
      frameX / sheet.framesX,
      1 - (frameY + 1) / sheet.framesY
    );

    // Facing
    if (facingMode === "billboard") {
      meshRef.current.quaternion.copy(camera.quaternion);
    } else if (facingMode === "upright") {
      const cameraDirection = new THREE.Vector3();
      camera.getWorldDirection(cameraDirection);
      meshRef.current.rotation.y = Math.atan2(cameraDirection.x, cameraDirection.z) + Math.PI;
    }
  });

  return (
    <mesh ref={meshRef} position={[position.x, position.y + height / 2, position.z]}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} transparent alphaTest={0.5} side={THREE.DoubleSide} />
    </mesh>
  );
}

// ============================================================================
// Utility Functions
// ============================================================================

/** Get interaction highlight color by type */
function getInteractionColor(type?: string): string {
  switch (type) {
    case "terminal":
      return "#00ffff";
    case "loot":
      return "#ffff00";
    case "door":
      return "#00ff00";
    case "npc":
      return "#ff8800";
    default:
      return "#ffffff";
  }
}

/** Create a placeholder prop sprite */
export function createPlaceholderProp(
  id: string,
  name: string,
  color: string,
  options?: Partial<PropSpriteData>
): PropSpriteData {
  return {
    id,
    name,
    texturePath: "",
    tintColor: color,
    ...options,
  };
}

