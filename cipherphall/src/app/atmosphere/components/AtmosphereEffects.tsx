// src/app/atmosphere/components/AtmosphereEffects.tsx
// Post-processing effects wrapper for cyberpunk atmosphere

import { useMemo, Fragment } from "react";
import { EffectComposer, Bloom, Vignette, Noise, ChromaticAberration } from "@react-three/postprocessing";
import * as THREE from "three";
import { useAtmosphereOptional } from "../AtmosphereContext";

export function AtmosphereEffects() {
  const atmosphere = useAtmosphereOptional();

  // Use default config if no atmosphere provider
  const config = atmosphere?.postProcessingConfig ?? {
    bloom: { enabled: true, intensity: 0.5, threshold: 0.8 },
    glitch: { enabled: false, intensity: 0, wild: false },
    scanlines: { enabled: false, intensity: 0 },
    vignette: { enabled: true, intensity: 0.4 },
    chromaticAberration: { enabled: true, offset: 0.001 },
    noise: { enabled: true, intensity: 0.02 },
  };

  const effectSettings = atmosphere?.state.effectSettings ?? {
    bloom: true,
    glitch: true,
    scanlines: true,
  };

  // Calculate chromatic aberration offset
  const chromaticOffset = useMemo(() => {
    return new THREE.Vector2(config.chromaticAberration.offset, config.chromaticAberration.offset);
  }, [config.chromaticAberration.offset]);

  // Build effects array to avoid conditional rendering issues with EffectComposer
  const effects: React.ReactElement[] = [];

  if (config.bloom.enabled && effectSettings.bloom) {
    effects.push(
      <Bloom
        key="bloom"
        intensity={config.bloom.intensity}
        luminanceThreshold={config.bloom.threshold}
        luminanceSmoothing={0.9}
        mipmapBlur
      />
    );
  }

  if (config.chromaticAberration.enabled) {
    effects.push(
      <ChromaticAberration
        key="chromatic"
        offset={chromaticOffset}
        radialModulation={false}
        modulationOffset={0}
      />
    );
  }

  if (config.vignette.enabled) {
    effects.push(
      <Vignette
        key="vignette"
        offset={0.3}
        darkness={config.vignette.intensity}
      />
    );
  }

  if (config.noise.enabled) {
    effects.push(
      <Noise
        key="noise"
        opacity={config.noise.intensity}
      />
    );
  }

  // Only render EffectComposer if we have effects
  if (effects.length === 0) {
    return null;
  }

  return (
    <EffectComposer>
      {effects.map((effect) => (
        <Fragment key={effect.key}>{effect}</Fragment>
      ))}
    </EffectComposer>
  );
}

// ============================================================================
// Glitch Effect Component
// ============================================================================

type GlitchOverlayProps = {
  intensity: number;
  active: boolean;
};

export function GlitchOverlay({ intensity, active }: GlitchOverlayProps) {
  if (!active || intensity <= 0) return null;

  // CSS-based glitch effect for overlay (simpler than shader)
  const style: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    pointerEvents: "none",
    zIndex: 9999,
    mixBlendMode: "difference",
    opacity: intensity * 0.3,
    animation: `glitch ${100 + Math.random() * 200}ms infinite`,
  };

  return (
    <div style={style}>
      <div
        style={{
          width: "100%",
          height: "100%",
          background: `repeating-linear-gradient(
            0deg,
            transparent,
            transparent 2px,
            rgba(0, 255, 255, ${intensity * 0.1}) 2px,
            rgba(0, 255, 255, ${intensity * 0.1}) 4px
          )`,
        }}
      />
    </div>
  );
}

// ============================================================================
// Scanlines Effect Component
// ============================================================================

type ScanlinesOverlayProps = {
  intensity: number;
  active: boolean;
};

export function ScanlinesOverlay({ intensity, active }: ScanlinesOverlayProps) {
  if (!active || intensity <= 0) return null;

  const style: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    pointerEvents: "none",
    zIndex: 9998,
    background: `repeating-linear-gradient(
      0deg,
      transparent,
      transparent 2px,
      rgba(0, 0, 0, ${intensity * 0.15}) 2px,
      rgba(0, 0, 0, ${intensity * 0.15}) 4px
    )`,
  };

  return <div style={style} />;
}
