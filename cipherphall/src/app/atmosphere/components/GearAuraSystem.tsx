// src/app/atmosphere/components/GearAuraSystem.tsx
// 3D particle effects for equipped legendary/epic gear

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { useAtmosphereOptional } from "../AtmosphereContext";
import { GEAR_AURA_CONFIGS } from "../constants";
import type { GearAuraType, GearAuraConfig } from "../types";

// ============================================================================
// Gear Aura System
// ============================================================================

type GearAuraSystemProps = {
  playerPosition: [number, number, number];
  equippedAuraType: GearAuraType;
  hasSetBonus?: boolean;
};

export function GearAuraSystem({
  playerPosition,
  equippedAuraType,
  hasSetBonus = false,
}: GearAuraSystemProps) {
  const atmosphere = useAtmosphereOptional();

  // Check if auras are enabled
  if (!atmosphere?.state.effectSettings.gearAuras) {
    return null;
  }

  // Determine which aura to show
  const auraType = hasSetBonus ? "setBonus" : equippedAuraType;

  if (auraType === "none") {
    return null;
  }

  return (
    <GearAura
      position={playerPosition}
      type={auraType}
      density={atmosphere.state.particleDensity}
    />
  );
}

// ============================================================================
// Individual Gear Aura
// ============================================================================

type GearAuraProps = {
  position: [number, number, number];
  type: GearAuraType;
  density?: number;
};

export function GearAura({ position, type, density = 1 }: GearAuraProps) {
  const config = GEAR_AURA_CONFIGS[type];

  if (type === "none" || config.particleCount === 0) {
    return null;
  }

  const primaryColor = Array.isArray(config.color)
    ? config.color[0]
    : config.color;

  // Use Sparkles for simple aura
  return (
    <group position={position}>
      <Sparkles
        count={Math.round(config.particleCount * density)}
        scale={config.size}
        size={2}
        speed={0.3}
        opacity={config.intensity}
        color={primaryColor}
      />
    </group>
  );
}

// ============================================================================
// Custom Swirl Aura (Epic)
// ============================================================================

type SwirlAuraProps = {
  position: [number, number, number];
  config: GearAuraConfig;
  density?: number;
};

export function SwirlAura({ position, config, density = 1 }: SwirlAuraProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const count = Math.round(config.particleCount * density);

  const { positions, colors, angles, radii, heights } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const ang = new Float32Array(count);
    const rad = new Float32Array(count);
    const hei = new Float32Array(count);

    const colorObj = new THREE.Color();
    const colorArray = Array.isArray(config.color) ? config.color : [config.color];

    for (let i = 0; i < count; i++) {
      ang[i] = Math.random() * Math.PI * 2;
      rad[i] = 0.3 + Math.random() * 0.5;
      hei[i] = Math.random() * 2;

      pos[i * 3] = Math.cos(ang[i]) * rad[i];
      pos[i * 3 + 1] = hei[i];
      pos[i * 3 + 2] = Math.sin(ang[i]) * rad[i];

      colorObj.set(colorArray[Math.floor(Math.random() * colorArray.length)]);
      col[i * 3] = colorObj.r;
      col[i * 3 + 1] = colorObj.g;
      col[i * 3 + 2] = colorObj.b;
    }

    return { positions: pos, colors: col, angles: ang, radii: rad, heights: hei };
  }, [count, config.color]);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;

    const posAttr = pointsRef.current.geometry.attributes
      .position as THREE.BufferAttribute;
    const time = clock.elapsedTime;

    for (let i = 0; i < count; i++) {
      const angle = angles[i] + time * 0.5;
      const radius = radii[i] + Math.sin(time * 2 + i) * 0.1;
      const height = (heights[i] + time * 0.3) % 2;

      posAttr.array[i * 3] = Math.cos(angle) * radius;
      posAttr.array[i * 3 + 1] = height;
      posAttr.array[i * 3 + 2] = Math.sin(angle) * radius;
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} position={position}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={count}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.05}
        vertexColors
        transparent
        opacity={config.intensity}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// ============================================================================
// Flame Aura (Legendary)
// ============================================================================

type FlameAuraProps = {
  position: [number, number, number];
  config: GearAuraConfig;
  density?: number;
};

export function FlameAura({ position, config, density = 1 }: FlameAuraProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const count = Math.round(config.particleCount * density);

  const { positions, velocities, colors, lives } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const lif = new Float32Array(count);

    const colorObj = new THREE.Color();
    const colorArray = Array.isArray(config.color) ? config.color : [config.color];

    for (let i = 0; i < count; i++) {
      // Random position around feet
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.2 + Math.random() * 0.3;
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = Math.random() * 0.5;
      pos[i * 3 + 2] = Math.sin(angle) * radius;

      // Upward velocity with slight outward spread
      vel[i * 3] = (Math.random() - 0.5) * 0.3;
      vel[i * 3 + 1] = 1 + Math.random() * 0.5;
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.3;

      // Color
      colorObj.set(colorArray[Math.floor(Math.random() * colorArray.length)]);
      col[i * 3] = colorObj.r;
      col[i * 3 + 1] = colorObj.g;
      col[i * 3 + 2] = colorObj.b;

      // Life
      lif[i] = Math.random();
    }

    return { positions: pos, velocities: vel, colors: col, lives: lif };
  }, [count, config.color]);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;

    const posAttr = pointsRef.current.geometry.attributes
      .position as THREE.BufferAttribute;

    for (let i = 0; i < count; i++) {
      lives[i] += delta;

      if (lives[i] > 1) {
        // Reset particle
        const angle = Math.random() * Math.PI * 2;
        const radius = 0.2 + Math.random() * 0.3;
        posAttr.array[i * 3] = Math.cos(angle) * radius;
        posAttr.array[i * 3 + 1] = 0;
        posAttr.array[i * 3 + 2] = Math.sin(angle) * radius;
        lives[i] = 0;
      } else {
        posAttr.array[i * 3] += velocities[i * 3] * delta;
        posAttr.array[i * 3 + 1] += velocities[i * 3 + 1] * delta;
        posAttr.array[i * 3 + 2] += velocities[i * 3 + 2] * delta;
      }
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} position={position}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={count}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.08}
        vertexColors
        transparent
        opacity={config.intensity}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// ============================================================================
// Ring Aura (Set Bonus)
// ============================================================================

type RingAuraProps = {
  position: [number, number, number];
  config: GearAuraConfig;
  density?: number;
};

export function RingAura({ position, config, density = 1 }: RingAuraProps) {
  const ringsRef = useRef<THREE.Group>(null);
  const count = Math.round(config.particleCount * density);

  const colors = useMemo(() => {
    return Array.isArray(config.color) ? config.color : [config.color];
  }, [config.color]);

  useFrame(({ clock }) => {
    if (!ringsRef.current) return;

    const time = clock.elapsedTime;

    ringsRef.current.children.forEach((ring, i) => {
      ring.rotation.y = time * (0.3 + i * 0.1);
      ring.rotation.x = Math.sin(time + i) * 0.2;
    });
  });

  return (
    <group ref={ringsRef} position={position}>
      {colors.slice(0, 3).map((color, i) => (
        <mesh key={i} position={[0, 0.5 + i * 0.4, 0]}>
          <torusGeometry args={[0.4 + i * 0.15, 0.02, 8, 32]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={config.intensity * (1 - i * 0.2)}
          />
        </mesh>
      ))}
    </group>
  );
}
