// src/app/atmosphere/components/AmbientParticles.tsx
// Ambient floating particles for cyberpunk atmosphere

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { useAtmosphereOptional } from "../AtmosphereContext";
import { PARTICLE_CONFIGS } from "../constants";
import type { ParticlePreset } from "../types";

type AmbientParticlesProps = {
  preset?: ParticlePreset;
  position?: [number, number, number];
  scale?: number;
  countOverride?: number;
};

export function AmbientParticles({
  preset,
  position = [0, 5, 0],
  scale = 20,
  countOverride,
}: AmbientParticlesProps) {
  const atmosphere = useAtmosphereOptional();

  // Use preset from props or from atmosphere mood
  const activePreset = preset ?? atmosphere?.moodConfig.particleType ?? "neonDust";
  const config = PARTICLE_CONFIGS[activePreset];

  // Calculate effective count based on atmosphere settings
  const effectiveCount = useMemo(() => {
    if (countOverride !== undefined) return countOverride;
    if (!atmosphere) return config.count;
    if (!atmosphere.state.effectSettings.particles) return 0;
    return Math.round(config.count * atmosphere.state.particleDensity);
  }, [countOverride, atmosphere, config.count]);

  // Get primary color from config
  const primaryColor = useMemo(() => {
    if (Array.isArray(config.color)) {
      return config.color[0];
    }
    return config.color;
  }, [config.color]);

  if (effectiveCount === 0 || activePreset === "none") {
    return null;
  }

  return (
    <Sparkles
      count={effectiveCount}
      scale={scale}
      size={config.size * 10} // Sparkles uses different scale
      speed={config.speed}
      opacity={config.opacity}
      color={primaryColor}
      position={position}
    />
  );
}

// ============================================================================
// Custom Particle System for more control
// ============================================================================

type CustomParticlesProps = {
  preset: ParticlePreset;
  position?: [number, number, number];
  bounds?: [number, number, number];
  countOverride?: number;
};

export function CustomParticles({
  preset,
  position = [0, 5, 0],
  bounds = [20, 10, 20],
  countOverride,
}: CustomParticlesProps) {
  const atmosphere = useAtmosphereOptional();
  const pointsRef = useRef<THREE.Points>(null);
  const config = PARTICLE_CONFIGS[preset];

  // Calculate effective count
  const count = useMemo(() => {
    if (countOverride !== undefined) return countOverride;
    if (!atmosphere) return config.count;
    if (!atmosphere.state.effectSettings.particles) return 0;
    return Math.round(config.count * atmosphere.state.particleDensity);
  }, [countOverride, atmosphere, config.count]);

  // Generate particle positions and velocities
  const { positions, velocities, colors, sizes } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const siz = new Float32Array(count);

    const colorObj = new THREE.Color();
    const colorArray = Array.isArray(config.color) ? config.color : [config.color];

    for (let i = 0; i < count; i++) {
      // Random position within bounds
      pos[i * 3] = (Math.random() - 0.5) * bounds[0];
      pos[i * 3 + 1] = Math.random() * bounds[1];
      pos[i * 3 + 2] = (Math.random() - 0.5) * bounds[2];

      // Velocity based on direction
      const speed = config.speed * (0.5 + Math.random() * 0.5);
      switch (config.direction) {
        case "fall":
          vel[i * 3] = (Math.random() - 0.5) * 0.1;
          vel[i * 3 + 1] = -speed;
          vel[i * 3 + 2] = (Math.random() - 0.5) * 0.1;
          break;
        case "rise":
          vel[i * 3] = (Math.random() - 0.5) * 0.1;
          vel[i * 3 + 1] = speed;
          vel[i * 3 + 2] = (Math.random() - 0.5) * 0.1;
          break;
        case "erratic":
          vel[i * 3] = (Math.random() - 0.5) * speed;
          vel[i * 3 + 1] = (Math.random() - 0.5) * speed;
          vel[i * 3 + 2] = (Math.random() - 0.5) * speed;
          break;
        case "drift":
        default:
          vel[i * 3] = (Math.random() - 0.5) * speed * 0.5;
          vel[i * 3 + 1] = (Math.random() - 0.5) * speed * 0.2;
          vel[i * 3 + 2] = (Math.random() - 0.5) * speed * 0.5;
          break;
      }

      // Random color from palette
      colorObj.set(colorArray[Math.floor(Math.random() * colorArray.length)]);
      col[i * 3] = colorObj.r;
      col[i * 3 + 1] = colorObj.g;
      col[i * 3 + 2] = colorObj.b;

      // Random size with variance
      siz[i] = config.size + (Math.random() - 0.5) * config.sizeVariance * 2;
    }

    return { positions: pos, velocities: vel, colors: col, sizes: siz };
  }, [count, bounds, config]);

  // Animate particles
  useFrame((_, delta) => {
    if (!pointsRef.current) return;

    const posAttr = pointsRef.current.geometry.attributes
      .position as THREE.BufferAttribute;

    for (let i = 0; i < count; i++) {
      // Update position
      posAttr.array[i * 3] += velocities[i * 3] * delta;
      posAttr.array[i * 3 + 1] += velocities[i * 3 + 1] * delta;
      posAttr.array[i * 3 + 2] += velocities[i * 3 + 2] * delta;

      // Wrap around bounds
      if (posAttr.array[i * 3] > bounds[0] / 2)
        posAttr.array[i * 3] = -bounds[0] / 2;
      if (posAttr.array[i * 3] < -bounds[0] / 2)
        posAttr.array[i * 3] = bounds[0] / 2;
      if (posAttr.array[i * 3 + 1] > bounds[1])
        posAttr.array[i * 3 + 1] = 0;
      if (posAttr.array[i * 3 + 1] < 0)
        posAttr.array[i * 3 + 1] = bounds[1];
      if (posAttr.array[i * 3 + 2] > bounds[2] / 2)
        posAttr.array[i * 3 + 2] = -bounds[2] / 2;
      if (posAttr.array[i * 3 + 2] < -bounds[2] / 2)
        posAttr.array[i * 3 + 2] = bounds[2] / 2;

      // Add erratic motion for corruption preset
      if (config.direction === "erratic") {
        velocities[i * 3] += (Math.random() - 0.5) * 0.01;
        velocities[i * 3 + 1] += (Math.random() - 0.5) * 0.01;
        velocities[i * 3 + 2] += (Math.random() - 0.5) * 0.01;
      }
    }

    posAttr.needsUpdate = true;
  });

  if (count === 0 || preset === "none") {
    return null;
  }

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
        <bufferAttribute
          attach="attributes-size"
          count={count}
          array={sizes}
          itemSize={1}
        />
      </bufferGeometry>
      <pointsMaterial
        size={config.size}
        vertexColors
        transparent
        opacity={config.opacity}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// ============================================================================
// Particle Burst Effect
// ============================================================================

type ParticleBurstProps = {
  position: [number, number, number];
  preset: ParticlePreset;
  startTime: number;
  duration: number;
};

export function ParticleBurst({
  position,
  preset,
  startTime,
  duration,
}: ParticleBurstProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const config = PARTICLE_CONFIGS[preset];
  const count = Math.round(config.count * 0.3); // Burst uses fewer particles

  // Generate burst particles
  const { positions, velocities, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const colorObj = new THREE.Color();
    const colorArray = Array.isArray(config.color) ? config.color : [config.color];

    for (let i = 0; i < count; i++) {
      // Start at center
      pos[i * 3] = 0;
      pos[i * 3 + 1] = 0;
      pos[i * 3 + 2] = 0;

      // Explode outward
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = config.speed * 2 * (0.5 + Math.random() * 0.5);
      vel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      vel[i * 3 + 1] = Math.cos(phi) * speed;
      vel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      // Color
      colorObj.set(colorArray[Math.floor(Math.random() * colorArray.length)]);
      col[i * 3] = colorObj.r;
      col[i * 3 + 1] = colorObj.g;
      col[i * 3 + 2] = colorObj.b;
    }

    return { positions: pos, velocities: vel, colors: col };
  }, [count, config]);

  // Animate burst
  useFrame(() => {
    if (!pointsRef.current) return;

    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const fadeOut = 1 - progress;

    const posAttr = pointsRef.current.geometry.attributes
      .position as THREE.BufferAttribute;

    for (let i = 0; i < count; i++) {
      // Move outward with deceleration
      const decel = 1 - progress * 0.5;
      posAttr.array[i * 3] += velocities[i * 3] * 0.016 * decel;
      posAttr.array[i * 3 + 1] += velocities[i * 3 + 1] * 0.016 * decel;
      posAttr.array[i * 3 + 2] += velocities[i * 3 + 2] * 0.016 * decel;
    }

    posAttr.needsUpdate = true;

    // Update opacity
    const material = pointsRef.current.material as THREE.PointsMaterial;
    material.opacity = config.opacity * fadeOut;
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
        size={config.size * 1.5}
        vertexColors
        transparent
        opacity={config.opacity}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
