// src/app/combat/standees/StandeeRenderer.tsx
// 2D cardboard standee renderer for Card Hunter-style combat

import { useRef, useMemo, useState } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";

import {
  STANDEE_CONFIG,
  UNIT_TYPE_COLORS,
  type StandeeRenderProps,
  type StandeeSprite,
} from "./types";

// ============================================================================
// Shader for selection glow outline
// ============================================================================

const outlineVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const outlineFragmentShader = `
  uniform sampler2D uTexture;
  uniform vec3 uGlowColor;
  uniform float uGlowIntensity;
  uniform float uTime;
  uniform bool uHasTexture;
  uniform vec3 uPlaceholderColor;
  varying vec2 vUv;

  void main() {
    if (uHasTexture) {
      vec4 texColor = texture2D(uTexture, vUv);

      // Edge detection for glow
      float edgeWidth = 0.05;
      vec4 left = texture2D(uTexture, vUv + vec2(-edgeWidth, 0.0));
      vec4 right = texture2D(uTexture, vUv + vec2(edgeWidth, 0.0));
      vec4 up = texture2D(uTexture, vUv + vec2(0.0, edgeWidth));
      vec4 down = texture2D(uTexture, vUv + vec2(0.0, -edgeWidth));

      float edgeAlpha = abs(left.a - texColor.a) + abs(right.a - texColor.a) +
                        abs(up.a - texColor.a) + abs(down.a - texColor.a);

      // Pulse effect
      float pulse = sin(uTime * 3.0) * 0.3 + 0.7;

      // Apply glow to edges
      vec3 glow = uGlowColor * edgeAlpha * uGlowIntensity * pulse;
      gl_FragColor = vec4(texColor.rgb + glow, texColor.a);
    } else {
      // Placeholder solid color with outline
      float border = 0.05;
      bool isEdge = vUv.x < border || vUv.x > 1.0 - border ||
                    vUv.y < border || vUv.y > 1.0 - border;

      float pulse = sin(uTime * 3.0) * 0.3 + 0.7;

      if (isEdge) {
        gl_FragColor = vec4(uGlowColor * pulse, 1.0);
      } else {
        gl_FragColor = vec4(uPlaceholderColor, 1.0);
      }
    }
  }
`;

// ============================================================================
// Health Bar Component
// ============================================================================

type HealthBarProps = {
  current: number;
  max: number;
  width: number;
  height: number;
  yOffset: number;
};

function HealthBar({ current, max, width, height, yOffset }: HealthBarProps) {
  const percent = Math.max(0, Math.min(1, current / max));
  const fillWidth = width * percent;

  // Color based on health percentage
  const color =
    percent > 0.5 ? "#00ff00" : percent > 0.25 ? "#ffff00" : "#ff0000";

  return (
    <group position={[0, yOffset, 0.01]}>
      {/* Background */}
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial color="#222222" transparent opacity={0.9} />
      </mesh>
      {/* Fill */}
      <mesh position={[(fillWidth - width) / 2, 0, 0.001]}>
        <planeGeometry args={[fillWidth, height * 0.8]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {/* Border */}
      <lineSegments>
        <edgesGeometry
          args={[new THREE.PlaneGeometry(width, height)]}
        />
        <lineBasicMaterial color="#444444" />
      </lineSegments>
    </group>
  );
}

// ============================================================================
// AP Indicators Component
// ============================================================================

type APIndicatorsProps = {
  current: number;
  max: number;
  yOffset: number;
};

function APIndicators({ current, max, yOffset }: APIndicatorsProps) {
  const spacing = 0.1;
  const totalWidth = (max - 1) * spacing;

  return (
    <group position={[0, yOffset, 0.01]}>
      {Array.from({ length: max }).map((_, i) => (
        <mesh key={i} position={[(i - (max - 1) / 2) * spacing, 0, 0]}>
          <circleGeometry args={[0.035, 12]} />
          <meshBasicMaterial color={i < current ? "#00ffff" : "#333333"} />
        </mesh>
      ))}
    </group>
  );
}

// ============================================================================
// Status Effect Icons Component
// ============================================================================

const STATUS_COLORS: Record<string, string> = {
  stunned: "#ffff00",
  burning: "#ff6600",
  empDisabled: "#00ffff",
  poisoned: "#00ff00",
  slowed: "#8888ff",
  buffed: "#ff00ff",
};

type StatusIconsProps = {
  effects: Array<{ effect: string; duration: number }>;
  xOffset: number;
};

function StatusIcons({ effects, xOffset }: StatusIconsProps) {
  const { statusIconSize, statusIconSpacing } = STANDEE_CONFIG;

  return (
    <group position={[xOffset, 0, 0.01]}>
      {effects.map((effect, i) => (
        <mesh key={effect.effect} position={[0, i * statusIconSpacing, 0]}>
          <circleGeometry args={[statusIconSize / 2, 8]} />
          <meshBasicMaterial color={STATUS_COLORS[effect.effect] || "#ffffff"} />
        </mesh>
      ))}
    </group>
  );
}

// ============================================================================
// Overwatch Indicator
// ============================================================================

function OverwatchIndicator({ yOffset }: { yOffset: number }) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 2;
    }
  });

  return (
    <mesh ref={ref} position={[0, yOffset, 0]}>
      <octahedronGeometry args={[0.08]} />
      <meshBasicMaterial color="#ffff00" transparent opacity={0.9} />
    </mesh>
  );
}

// ============================================================================
// Main Standee Renderer Component
// ============================================================================

export function StandeeRenderer({
  sprite,
  position,
  facing,
  isSelected = false,
  isTargetable = false,
  isHovered = false,
  onClick,
  onPointerEnter,
  onPointerLeave,
  currentHP,
  maxHP,
  showHealthBar = true,
  statusEffects = [],
  actionPoints,
  maxActionPoints,
  isAlive = true,
  isInOverwatch = false,
  unitType,
}: StandeeRenderProps) {
  const groupRef = useRef<THREE.Group>(null);
  const frontMeshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const {
    width: baseWidth,
    height: baseHeight,
    thickness,
    baseHeight: groundOffset,
    bobAmplitude,
    bobFrequency,
    healthBarOffset,
    healthBarWidth,
    healthBarHeight,
  } = STANDEE_CONFIG;

  // Use sprite dimensions or defaults
  const standeeWidth = sprite.width ?? baseWidth;
  const standeeHeight = sprite.height ?? baseHeight;

  // Get placeholder color
  const placeholderColor = useMemo(() => {
    if (sprite.tintColor) return sprite.tintColor;
    if (unitType) return UNIT_TYPE_COLORS[unitType];
    return "#888888";
  }, [sprite.tintColor, unitType]);

  // Load texture if available
  const hasTexture = sprite.texturePath && sprite.texturePath.length > 0;
  const texture = useLoader(
    THREE.TextureLoader,
    hasTexture ? sprite.texturePath : "/placeholder.png",
    undefined,
    // On error, we'll fall back to placeholder
    () => {}
  );

  // Configure texture
  useMemo(() => {
    if (texture && hasTexture) {
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      // Enable alpha for PNG transparency
      texture.premultiplyAlpha = false;
    }
  }, [texture, hasTexture]);

  // Shader uniforms for glow effect
  const shaderUniforms = useMemo(
    () => ({
      uTexture: { value: hasTexture ? texture : null },
      uGlowColor: { value: new THREE.Color(STANDEE_CONFIG.glowColor) },
      uGlowIntensity: { value: isSelected ? STANDEE_CONFIG.glowIntensity : 0 },
      uTime: { value: 0 },
      uHasTexture: { value: hasTexture },
      uPlaceholderColor: { value: new THREE.Color(placeholderColor) },
    }),
    [texture, hasTexture, isSelected, placeholderColor]
  );

  // Animation frame
  useFrame((state) => {
    if (!groupRef.current) return;

    // Idle bob animation
    const bob = Math.sin(state.clock.elapsedTime * bobFrequency * Math.PI * 2) * bobAmplitude;
    groupRef.current.position.y = position.y + groundOffset + standeeHeight / 2 + bob;

    // Update shader time
    if (frontMeshRef.current) {
      const material = frontMeshRef.current.material as THREE.ShaderMaterial;
      if (material.uniforms?.uTime) {
        material.uniforms.uTime.value = state.clock.elapsedTime;
      }
    }

    // Hover scale
    const targetScale = (hovered || isHovered) ? STANDEE_CONFIG.hoverScale : 1;
    groupRef.current.scale.lerp(
      new THREE.Vector3(targetScale, targetScale, targetScale),
      0.2
    );
  });

  // Don't render if dead
  if (!isAlive) return null;

  // Calculate effective hover state
  const effectiveHovered = hovered || isHovered;

  return (
    <group
      ref={groupRef}
      position={[position.x, position.y + groundOffset + standeeHeight / 2, position.z]}
      rotation={[0, facing, 0]}
    >
      {/* Front face (sprite) */}
      <mesh
        ref={frontMeshRef}
        onClick={onClick}
        onPointerEnter={(e) => {
          e.stopPropagation();
          setHovered(true);
          onPointerEnter?.();
        }}
        onPointerLeave={(e) => {
          e.stopPropagation();
          setHovered(false);
          onPointerLeave?.();
        }}
      >
        <planeGeometry args={[standeeWidth, standeeHeight]} />
        {isSelected ? (
          <shaderMaterial
            vertexShader={outlineVertexShader}
            fragmentShader={outlineFragmentShader}
            uniforms={shaderUniforms}
            transparent
            side={THREE.FrontSide}
          />
        ) : hasTexture ? (
          <meshBasicMaterial
            map={texture}
            transparent
            alphaTest={0.5}
            side={THREE.FrontSide}
          />
        ) : (
          <meshBasicMaterial color={placeholderColor} side={THREE.FrontSide} />
        )}
      </mesh>

      {/* Back face (slightly darker, no texture detail) */}
      <mesh position={[0, 0, -thickness]}>
        <planeGeometry args={[standeeWidth, standeeHeight]} />
        <meshBasicMaterial
          color={new THREE.Color(placeholderColor).multiplyScalar(0.6)}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Cardboard thickness sides */}
      <mesh position={[0, 0, -thickness / 2]}>
        <boxGeometry args={[standeeWidth, standeeHeight, thickness]} />
        <meshBasicMaterial
          color={new THREE.Color(placeholderColor).multiplyScalar(0.4)}
          transparent
          opacity={0.8}
        />
      </mesh>

      {/* Selection ring on ground */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -standeeHeight / 2 + 0.01, 0]}>
          <ringGeometry args={[standeeWidth * 0.5, standeeWidth * 0.55, 32]} />
          <meshBasicMaterial
            color={unitType ? UNIT_TYPE_COLORS[unitType] : STANDEE_CONFIG.glowColor}
            transparent
            opacity={0.8}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Targetable indicator ring */}
      {isTargetable && !isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -standeeHeight / 2 + 0.01, 0]}>
          <ringGeometry args={[standeeWidth * 0.45, standeeWidth * 0.5, 32]} />
          <meshBasicMaterial
            color="#ffff00"
            transparent
            opacity={0.6}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Health bar */}
      {showHealthBar && currentHP !== undefined && maxHP !== undefined && maxHP > 0 && (
        <HealthBar
          current={currentHP}
          max={maxHP}
          width={healthBarWidth}
          height={healthBarHeight}
          yOffset={standeeHeight / 2 + healthBarOffset}
        />
      )}

      {/* AP indicators */}
      {actionPoints !== undefined && maxActionPoints !== undefined && maxActionPoints > 0 && (
        <APIndicators
          current={actionPoints}
          max={maxActionPoints}
          yOffset={standeeHeight / 2 + healthBarOffset + 0.1}
        />
      )}

      {/* Overwatch indicator */}
      {isInOverwatch && (
        <OverwatchIndicator yOffset={standeeHeight / 2 + healthBarOffset + 0.2} />
      )}

      {/* Status effects */}
      {statusEffects.length > 0 && (
        <StatusIcons effects={statusEffects} xOffset={standeeWidth / 2 + 0.1} />
      )}

      {/* Hover shadow on ground */}
      {effectiveHovered && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -standeeHeight / 2, 0]}>
          <circleGeometry args={[standeeWidth * 0.4, 16]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.3} />
        </mesh>
      )}

      {/* Name tooltip on selection */}
      {isSelected && sprite.name && (
        <Html
          position={[0, standeeHeight / 2 + healthBarOffset + 0.25, 0]}
          center
          style={{ pointerEvents: "none", whiteSpace: "nowrap" }}
        >
          <div
            style={{
              background: "rgba(0, 0, 0, 0.85)",
              color: unitType ? UNIT_TYPE_COLORS[unitType] : "#ffffff",
              padding: "4px 10px",
              borderRadius: "4px",
              fontSize: "11px",
              fontFamily: "'JetBrains Mono', monospace",
              border: `1px solid ${unitType ? UNIT_TYPE_COLORS[unitType] : "#444"}`,
              textShadow: "0 0 4px currentColor",
            }}
          >
            <div style={{ fontWeight: "bold" }}>{sprite.name}</div>
            {currentHP !== undefined && maxHP !== undefined && (
              <div style={{ fontSize: "10px", opacity: 0.8 }}>
                HP: {currentHP}/{maxHP}
              </div>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}

// ============================================================================
// Convenience wrapper for combat units
// ============================================================================

export { UnitStandee } from "./UnitStandee";
