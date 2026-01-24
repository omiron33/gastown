// src/app/atmosphere/components/WeatherSystem.tsx
// Dynamic weather effects for cyberpunk atmosphere

import { useRef, useMemo, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Cloud } from "@react-three/drei";
import * as THREE from "three";
import { useAtmosphereOptional } from "../AtmosphereContext";
import { RAIN_CONFIG, FOG_CONFIG, WEATHER_CONFIGS } from "../constants";
import type { WeatherConfig } from "../types";

// ============================================================================
// Weather System Container
// ============================================================================

export function WeatherSystem() {
  const atmosphere = useAtmosphereOptional();

  if (!atmosphere) return null;

  const { weather, effectSettings, isTransitioning, transitionProgress } =
    atmosphere.state;
  const config = WEATHER_CONFIGS[weather];

  return (
    <>
      {effectSettings.rain && config.rain !== "none" && (
        <RainEffect
          intensity={config.rain}
          transitionProgress={isTransitioning ? transitionProgress : 1}
        />
      )}
      {effectSettings.fog && config.fog !== "none" && (
        <FogEffect
          intensity={config.fog}
          transitionProgress={isTransitioning ? transitionProgress : 1}
        />
      )}
      {config.lightning !== "none" && (
        <LightningEffect frequency={config.lightning} />
      )}
    </>
  );
}

// ============================================================================
// Rain Effect
// ============================================================================

type RainEffectProps = {
  intensity: WeatherConfig["rain"];
  transitionProgress?: number;
};

function RainEffect({ intensity, transitionProgress = 1 }: RainEffectProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const { camera } = useThree();

  if (intensity === "none") return null;

  const rainConfig = RAIN_CONFIG[intensity];
  const count = Math.round(rainConfig.count * transitionProgress);

  // Generate rain particles
  const { positions, velocities } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const spread = 40;
    const height = 20;

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spread;
      pos[i * 3 + 1] = Math.random() * height;
      pos[i * 3 + 2] = (Math.random() - 0.5) * spread;

      vel[i * 3] = (Math.random() - 0.5) * 0.5; // Slight horizontal drift
      vel[i * 3 + 1] = -rainConfig.speed * (0.8 + Math.random() * 0.4);
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    }

    return { positions: pos, velocities: vel };
  }, [count, rainConfig.speed]);

  // Update rain positions
  useFrame((_, delta) => {
    if (!pointsRef.current) return;

    const posAttr = pointsRef.current.geometry.attributes
      .position as THREE.BufferAttribute;

    // Center rain around camera
    const camPos = camera.position;

    for (let i = 0; i < count; i++) {
      posAttr.array[i * 3] += velocities[i * 3] * delta;
      posAttr.array[i * 3 + 1] += velocities[i * 3 + 1] * delta;
      posAttr.array[i * 3 + 2] += velocities[i * 3 + 2] * delta;

      // Reset rain that falls below ground
      if (posAttr.array[i * 3 + 1] < -1) {
        posAttr.array[i * 3] = camPos.x + (Math.random() - 0.5) * 40;
        posAttr.array[i * 3 + 1] = 20;
        posAttr.array[i * 3 + 2] = camPos.z + (Math.random() - 0.5) * 40;
      }
    }

    posAttr.needsUpdate = true;

    // Keep rain centered on camera
    pointsRef.current.position.x = camPos.x;
    pointsRef.current.position.z = camPos.z;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.05}
        color="#88ccff"
        transparent
        opacity={rainConfig.opacity * transitionProgress}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// ============================================================================
// Fog Effect
// ============================================================================

type FogEffectProps = {
  intensity: WeatherConfig["fog"];
  transitionProgress?: number;
};

function FogEffect({ intensity, transitionProgress = 1 }: FogEffectProps) {
  const atmosphere = useAtmosphereOptional();
  const { scene } = useThree();

  if (intensity === "none") return null;

  const fogConfig = FOG_CONFIG[intensity];
  const fogColor = atmosphere?.moodConfig.fogColor ?? "#1a1a2e";

  // Apply scene fog
  useEffect(() => {
    const near = fogConfig.near + (1 - transitionProgress) * 50;
    const far = fogConfig.far + (1 - transitionProgress) * 100;
    scene.fog = new THREE.Fog(fogColor, near, far);

    return () => {
      scene.fog = null;
    };
  }, [scene, fogConfig, fogColor, transitionProgress]);

  // Volumetric fog using clouds
  // Note: Cloud uses bounds prop for sizing in newer drei versions
  return (
    <group position={[0, 1, 0]}>
      <Cloud
        opacity={0.3 * transitionProgress}
        speed={0.1}
        bounds={[30, 1, 30]}
        segments={20}
        color={fogColor}
      />
      <Cloud
        opacity={0.2 * transitionProgress}
        speed={0.05}
        bounds={[40, 2, 40]}
        segments={15}
        position={[10, 0.5, -5]}
        color={fogColor}
      />
      <Cloud
        opacity={0.25 * transitionProgress}
        speed={0.08}
        bounds={[35, 1.5, 35]}
        segments={18}
        position={[-15, 0.3, 8]}
        color={fogColor}
      />
    </group>
  );
}

// ============================================================================
// Lightning Effect
// ============================================================================

type LightningEffectProps = {
  frequency: WeatherConfig["lightning"];
};

function LightningEffect({ frequency }: LightningEffectProps) {
  const lightRef = useRef<THREE.PointLight>(null);
  const atmosphere = useAtmosphereOptional();
  const lastFlashRef = useRef(0);

  // Calculate interval based on frequency
  const interval = useMemo(() => {
    switch (frequency) {
      case "frequent":
        return 3000 + Math.random() * 5000;
      case "rare":
        return 10000 + Math.random() * 15000;
      default:
        return Infinity;
    }
  }, [frequency]);

  useFrame(() => {
    if (!lightRef.current) return;

    const now = Date.now();
    const timeSinceFlash = now - lastFlashRef.current;

    // Check if it's time for a new flash
    if (timeSinceFlash > interval) {
      lastFlashRef.current = now;
      lightRef.current.intensity = 2 + Math.random() * 3;

      // Trigger atmosphere event
      atmosphere?.triggerLightningFlash();
    }

    // Fade out lightning
    if (lightRef.current.intensity > 0) {
      lightRef.current.intensity *= 0.85;
      if (lightRef.current.intensity < 0.01) {
        lightRef.current.intensity = 0;
      }
    }
  });

  if (frequency === "none") return null;

  return (
    <pointLight
      ref={lightRef}
      position={[0, 50, 0]}
      intensity={0}
      color="#ffffff"
      distance={200}
    />
  );
}

// ============================================================================
// Rain Splash Effect
// ============================================================================

type RainSplashProps = {
  position: [number, number, number];
};

export function RainSplash({ position }: RainSplashProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);
  const scaleRef = useRef(0);

  useFrame((_, delta) => {
    if (!meshRef.current || !materialRef.current) return;

    scaleRef.current += delta * 5;
    meshRef.current.scale.setScalar(scaleRef.current);
    materialRef.current.opacity = Math.max(0, 1 - scaleRef.current / 2);

    if (scaleRef.current > 2) {
      scaleRef.current = 0;
    }
  });

  return (
    <mesh ref={meshRef} position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.08, 0.1, 16]} />
      <meshBasicMaterial
        ref={materialRef}
        color="#88ccff"
        transparent
        opacity={0.5}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
