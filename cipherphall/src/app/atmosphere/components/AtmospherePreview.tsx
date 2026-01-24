// src/app/atmosphere/components/AtmospherePreview.tsx
// Live 3D preview of atmosphere effects for admin testing

import { useRef, useMemo, Suspense } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { useAtmosphereOptional } from "../AtmosphereContext";
import { PARTICLE_CONFIGS } from "../constants";

// ============================================================================
// Preview Rain Effect (always available based on toggle)
// ============================================================================

function PreviewRain({ enabled }: { enabled: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);
  const { camera } = useThree();

  const count = 2000;

  const { positions, velocities } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const spread = 30;
    const height = 15;

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spread;
      pos[i * 3 + 1] = Math.random() * height;
      pos[i * 3 + 2] = (Math.random() - 0.5) * spread;

      vel[i * 3] = (Math.random() - 0.5) * 0.3;
      vel[i * 3 + 1] = -8 * (0.8 + Math.random() * 0.4);
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    }

    return { positions: pos, velocities: vel };
  }, []);

  useFrame((_, delta) => {
    if (!pointsRef.current || !enabled) return;

    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const camPos = camera.position;

    for (let i = 0; i < count; i++) {
      posAttr.array[i * 3] += velocities[i * 3] * delta;
      posAttr.array[i * 3 + 1] += velocities[i * 3 + 1] * delta;
      posAttr.array[i * 3 + 2] += velocities[i * 3 + 2] * delta;

      if (posAttr.array[i * 3 + 1] < -1) {
        posAttr.array[i * 3] = camPos.x + (Math.random() - 0.5) * 30;
        posAttr.array[i * 3 + 1] = 15;
        posAttr.array[i * 3 + 2] = camPos.z + (Math.random() - 0.5) * 30;
      }
    }

    posAttr.needsUpdate = true;
  });

  if (!enabled) return null;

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
        opacity={0.6}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// ============================================================================
// Preview Fog Effect
// ============================================================================

function PreviewFog({ enabled, color }: { enabled: boolean; color: string }) {
  const { scene } = useThree();

  // Apply scene fog only (no Cloud component - causes runtime errors)
  useMemo(() => {
    if (enabled) {
      scene.fog = new THREE.Fog(color, 8, 35);
    } else {
      scene.fog = null;
    }
    return () => {
      scene.fog = null;
    };
  }, [scene, enabled, color]);

  return null;
}

// ============================================================================
// Preview Particles
// ============================================================================

function PreviewParticles({
  enabled,
  preset,
  density
}: {
  enabled: boolean;
  preset: string;
  density: number;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const config = PARTICLE_CONFIGS[preset as keyof typeof PARTICLE_CONFIGS] || PARTICLE_CONFIGS.neonDust;

  const count = Math.round(config.count * density * 0.5); // Scale down for preview
  const bounds: [number, number, number] = [20, 10, 20];

  const { positions, velocities, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const colorObj = new THREE.Color();
    const colorArray = Array.isArray(config.color) ? config.color : [config.color];

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * bounds[0];
      pos[i * 3 + 1] = Math.random() * bounds[1];
      pos[i * 3 + 2] = (Math.random() - 0.5) * bounds[2];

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
        default:
          vel[i * 3] = (Math.random() - 0.5) * speed * 0.5;
          vel[i * 3 + 1] = (Math.random() - 0.5) * speed * 0.2;
          vel[i * 3 + 2] = (Math.random() - 0.5) * speed * 0.5;
      }

      colorObj.set(colorArray[Math.floor(Math.random() * colorArray.length)]);
      col[i * 3] = colorObj.r;
      col[i * 3 + 1] = colorObj.g;
      col[i * 3 + 2] = colorObj.b;
    }

    return { positions: pos, velocities: vel, colors: col };
  }, [count, config, bounds]);

  useFrame((_, delta) => {
    if (!pointsRef.current || !enabled) return;

    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < count; i++) {
      posAttr.array[i * 3] += velocities[i * 3] * delta;
      posAttr.array[i * 3 + 1] += velocities[i * 3 + 1] * delta;
      posAttr.array[i * 3 + 2] += velocities[i * 3 + 2] * delta;

      // Wrap around
      if (posAttr.array[i * 3] > bounds[0] / 2) posAttr.array[i * 3] = -bounds[0] / 2;
      if (posAttr.array[i * 3] < -bounds[0] / 2) posAttr.array[i * 3] = bounds[0] / 2;
      if (posAttr.array[i * 3 + 1] > bounds[1]) posAttr.array[i * 3 + 1] = 0;
      if (posAttr.array[i * 3 + 1] < 0) posAttr.array[i * 3 + 1] = bounds[1];
      if (posAttr.array[i * 3 + 2] > bounds[2] / 2) posAttr.array[i * 3 + 2] = -bounds[2] / 2;
      if (posAttr.array[i * 3 + 2] < -bounds[2] / 2) posAttr.array[i * 3 + 2] = bounds[2] / 2;
    }

    posAttr.needsUpdate = true;
  });

  if (!enabled || count === 0) return null;

  return (
    <points ref={pointsRef} position={[0, 5, 0]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        size={config.size * 2}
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
// Preview Post-Processing (static, simple)
// ============================================================================

function PreviewEffects() {
  return (
    <EffectComposer>
      <Bloom
        intensity={0.5}
        luminanceThreshold={0.7}
        luminanceSmoothing={0.9}
      />
      <Vignette offset={0.3} darkness={0.4} />
    </EffectComposer>
  );
}

// ============================================================================
// Preview Scene Content
// ============================================================================

function PreviewSceneContent() {
  const atmosphere = useAtmosphereOptional();

  const effectSettings = atmosphere?.state.effectSettings ?? {
    rain: false,
    fog: false,
    particles: true,
    bloom: true,
    glitch: false,
    scanlines: false,
    dataStreams: false,
    gearAuras: false,
  };

  const particlePreset = atmosphere?.moodConfig.particleType ?? "neonDust";
  const particleDensity = atmosphere?.state.particleDensity ?? 1;
  const fogColor = atmosphere?.moodConfig.fogColor ?? "#1a1a2e";

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.3} />
      <directionalLight position={[10, 20, 10]} intensity={0.5} castShadow />
      <pointLight position={[-5, 5, 0]} intensity={0.5} color="#ff00ff" />
      <pointLight position={[5, 5, 0]} intensity={0.5} color="#00ffff" />

      {/* Ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#1a1a2e" metalness={0.3} roughness={0.8} />
      </mesh>

      {/* Grid overlay */}
      <gridHelper args={[30, 30, "#333355", "#222244"]} position={[0, 0.01, 0]} />

      {/* Sample buildings */}
      <SampleBuilding position={[-4, 0, -3]} height={4} color="#2a2a4e" />
      <SampleBuilding position={[3, 0, -4]} height={6} color="#3a2a4e" />
      <SampleBuilding position={[5, 0, 2]} height={3} color="#2a3a4e" />
      <SampleBuilding position={[-5, 0, 3]} height={5} color="#2a2a5e" />

      {/* Neon signs */}
      <NeonSign position={[-4, 3, -2.9]} color="#ff00ff" />
      <NeonSign position={[3, 4, -3.9]} color="#00ffff" />
      <NeonSign position={[5, 2, 2.1]} color="#ffff00" />

      {/* Street lamps */}
      <StreetLamp position={[-2, 0, 0]} color="#ff6600" />
      <StreetLamp position={[2, 0, 0]} color="#00ff66" />
      <StreetLamp position={[0, 0, -5]} color="#6600ff" />

      {/* Weather effects - directly controlled by toggles */}
      <PreviewRain enabled={effectSettings.rain} />
      <PreviewFog enabled={effectSettings.fog} color={fogColor} />

      {/* Particles - key forces remount when preset changes */}
      <PreviewParticles
        key={`particles-${particlePreset}-${particleDensity}`}
        enabled={effectSettings.particles}
        preset={particlePreset}
        density={particleDensity}
      />

      {/* Post-processing */}
      <PreviewEffects />

      {/* Camera controls */}
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={8}
        maxDistance={25}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.2}
        autoRotate
        autoRotateSpeed={0.3}
      />
    </>
  );
}

// ============================================================================
// Sample Building
// ============================================================================

function SampleBuilding({
  position,
  height,
  color,
}: {
  position: [number, number, number];
  height: number;
  color: string;
}) {
  const windowsRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (windowsRef.current) {
      const material = windowsRef.current.material as THREE.MeshStandardMaterial;
      material.emissiveIntensity = 0.5 + Math.sin(state.clock.elapsedTime * 0.5 + position[0]) * 0.2;
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <boxGeometry args={[2, height, 2]} />
        <meshStandardMaterial color={color} metalness={0.4} roughness={0.6} />
      </mesh>

      <mesh ref={windowsRef} position={[0, height / 2, 1.01]}>
        <planeGeometry args={[1.6, height * 0.8]} />
        <meshStandardMaterial
          color="#000000"
          emissive="#00ffff"
          emissiveIntensity={0.5}
          transparent
          opacity={0.8}
        />
      </mesh>

      <mesh position={[0, height + 0.15, 0]}>
        <boxGeometry args={[2.2, 0.3, 2.2]} />
        <meshStandardMaterial color="#333355" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}

// ============================================================================
// Neon Sign
// ============================================================================

function NeonSign({
  position,
  color,
}: {
  position: [number, number, number];
  color: string;
}) {
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    if (lightRef.current) {
      const flicker = Math.sin(state.clock.elapsedTime * 10 + Math.random()) > 0.95 ? 0.3 : 1;
      lightRef.current.intensity = 0.8 * flicker;
    }
  });

  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[2, 0.5, 0.1]} />
        <meshStandardMaterial color="#111122" metalness={0.5} roughness={0.5} />
      </mesh>

      <mesh position={[0, 0, 0.06]}>
        <planeGeometry args={[1.8, 0.4]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.5}
          transparent
          opacity={0.9}
        />
      </mesh>

      <pointLight
        ref={lightRef}
        position={[0, 0, 0.5]}
        color={color}
        intensity={0.8}
        distance={4}
      />
    </group>
  );
}

// ============================================================================
// Street Lamp
// ============================================================================

function StreetLamp({
  position,
  color,
}: {
  position: [number, number, number];
  color: string;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.05, 0.08, 3, 8]} />
        <meshStandardMaterial color="#333344" metalness={0.7} roughness={0.3} />
      </mesh>

      <mesh position={[0, 3.2, 0]}>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={2}
        />
      </mesh>

      <pointLight
        position={[0, 3.2, 0]}
        color={color}
        intensity={1}
        distance={8}
        decay={2}
      />
    </group>
  );
}

// ============================================================================
// Main Preview Component
// ============================================================================

type AtmospherePreviewProps = {
  width?: number | string;
  height?: number | string;
  className?: string;
};

export function AtmospherePreview({
  width = "100%",
  height = "100%",
  className = "",
}: AtmospherePreviewProps) {
  const atmosphere = useAtmosphereOptional();

  const weather = atmosphere?.state.weather ?? "clear";
  const mood = atmosphere?.state.districtMood ?? "neutral";
  const timeOfDay = atmosphere?.state.timeOfDay ?? 22;
  const effectSettings = atmosphere?.state.effectSettings;

  return (
    <div
      className={`atmosphere-preview ${className}`}
      style={{
        width,
        height,
        borderRadius: "8px",
        overflow: "hidden",
        border: "1px solid #333",
        background: "#0a0a1e",
        position: "relative",
      }}
    >
      <Canvas
        shadows
        camera={{
          position: [12, 8, 12],
          fov: 50,
          near: 0.1,
          far: 100,
        }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.2,
        }}
      >
        <color attach="background" args={["#0a0a1e"]} />

        <Suspense fallback={null}>
          <PreviewSceneContent />
        </Suspense>
      </Canvas>

      {/* Scanlines overlay */}
      {effectSettings?.scanlines && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background: `repeating-linear-gradient(
              0deg,
              transparent,
              transparent 2px,
              rgba(0, 0, 0, 0.1) 2px,
              rgba(0, 0, 0, 0.1) 4px
            )`,
          }}
        />
      )}

      {/* Glitch overlay */}
      {effectSettings?.glitch && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            mixBlendMode: "difference",
            opacity: 0.15,
            animation: "glitch 150ms infinite",
            background: `repeating-linear-gradient(
              0deg,
              transparent,
              transparent 2px,
              rgba(0, 255, 255, 0.1) 2px,
              rgba(0, 255, 255, 0.1) 4px
            )`,
          }}
        />
      )}

      {/* Status overlay */}
      <div
        style={{
          position: "absolute",
          bottom: 8,
          left: 8,
          background: "rgba(0,0,0,0.8)",
          padding: "6px 10px",
          borderRadius: "4px",
          fontSize: "11px",
          color: "#888",
          fontFamily: "'Courier New', monospace",
          display: "flex",
          gap: "12px",
        }}
      >
        <span style={{ color: effectSettings?.rain ? "#88ccff" : "#444" }}>RAIN</span>
        <span style={{ color: effectSettings?.fog ? "#aaaaff" : "#444" }}>FOG</span>
        <span style={{ color: effectSettings?.particles ? "#ff88ff" : "#444" }}>PARTICLES</span>
        <span style={{ color: effectSettings?.scanlines ? "#88ff88" : "#444" }}>SCAN</span>
        <span style={{ color: effectSettings?.glitch ? "#ff8888" : "#444" }}>GLITCH</span>
      </div>
    </div>
  );
}

// ============================================================================
// Standalone Preview (includes its own provider)
// ============================================================================

import { AtmosphereProvider } from "../AtmosphereContext";

export function AtmospherePreviewStandalone(props: AtmospherePreviewProps) {
  return (
    <AtmosphereProvider>
      <AtmospherePreview {...props} />
    </AtmosphereProvider>
  );
}
