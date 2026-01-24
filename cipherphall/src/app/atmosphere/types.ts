// src/app/atmosphere/types.ts
// Type definitions for the cyberpunk atmosphere system

// ============================================================================
// Weather Types
// ============================================================================

export type WeatherType = "clear" | "drizzle" | "rain" | "storm" | "fog";

export type WeatherConfig = {
  rain: "none" | "light" | "medium" | "heavy";
  fog: "none" | "light" | "medium" | "dense";
  lightning: "none" | "rare" | "frequent";
  wind: "calm" | "light" | "medium" | "strong";
  ambientLight: "normal" | "dim" | "dark" | "very_dark";
};

// ============================================================================
// District Mood Types
// ============================================================================

export type DistrictMood =
  | "neutral"
  | "safe"
  | "danger"
  | "corrupted"
  | "tech"
  | "corporate"
  | "underground";

export type MoodConfig = {
  particleType: ParticlePreset;
  colorTint: string;
  fogColor: string;
  glitchIntensity: number;
  weatherTendency: WeatherType;
};

// ============================================================================
// Particle Types
// ============================================================================

export type ParticlePreset =
  | "neonDust"
  | "codeFragments"
  | "embers"
  | "dataSparkles"
  | "corruption"
  | "none";

export type ParticleConfig = {
  name: string;
  color: string | string[];
  size: number;
  sizeVariance: number;
  count: number;
  speed: number;
  direction: "drift" | "fall" | "rise" | "erratic";
  opacity: number;
  opacityVariance: number;
};

// ============================================================================
// Post-Processing Types
// ============================================================================

export type PostProcessingPreset =
  | "clean"
  | "cinematic"
  | "retro"
  | "corrupted"
  | "terminal";

export type PostProcessingConfig = {
  bloom: { enabled: boolean; intensity: number; threshold: number };
  glitch: { enabled: boolean; intensity: number; wild: boolean };
  scanlines: { enabled: boolean; intensity: number };
  vignette: { enabled: boolean; intensity: number };
  chromaticAberration: { enabled: boolean; offset: number };
  noise: { enabled: boolean; intensity: number };
};

// ============================================================================
// Data Stream Types
// ============================================================================

export type DataStreamType = "normal" | "player" | "hostile" | "highValue";

export type DataStream = {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  type: DataStreamType;
  bandwidth: number; // 0-1, affects particle speed
  active: boolean;
};

// ============================================================================
// Gear Aura Types
// ============================================================================

export type GearAuraType = "epic" | "legendary" | "setBonus" | "none";

export type GearAuraConfig = {
  color: string | string[];
  intensity: number;
  particleCount: number;
  pattern: "swirl" | "flame" | "pulse" | "ring";
  size: number;
};

// ============================================================================
// Performance Types
// ============================================================================

export type PerformanceTier = "low" | "medium" | "high" | "ultra";

export type EffectSettings = {
  rain: boolean;
  fog: boolean;
  particles: boolean;
  bloom: boolean;
  glitch: boolean;
  scanlines: boolean;
  dataStreams: boolean;
  gearAuras: boolean;
};

// ============================================================================
// Atmosphere State
// ============================================================================

export type AtmosphereState = {
  // Current conditions
  weather: WeatherType;
  districtMood: DistrictMood;
  timeOfDay: number; // 0-24 hours

  // Active effects
  activeGlitch: { intensity: number; duration: number } | null;
  particleBursts: ParticleBurst[];

  // Settings
  performanceTier: PerformanceTier;
  effectSettings: EffectSettings;
  particleDensity: number; // 0-1 multiplier
  postProcessingPreset: PostProcessingPreset;

  // Data streams
  dataStreams: DataStream[];

  // Transitions
  isTransitioning: boolean;
  previousWeather: WeatherType | null;
  transitionProgress: number;
};

export type ParticleBurst = {
  id: string;
  position: [number, number, number];
  type: ParticlePreset;
  startTime: number;
  duration: number;
};

// ============================================================================
// Events (for audio integration)
// ============================================================================

export type AtmosphereEvent =
  | { type: "weather_change"; from: WeatherType; to: WeatherType }
  | { type: "rain_start"; intensity: WeatherConfig["rain"] }
  | { type: "rain_stop" }
  | { type: "thunder_strike"; intensity: number }
  | { type: "glitch_trigger"; intensity: number; duration: number }
  | { type: "mood_change"; from: DistrictMood; to: DistrictMood }
  | { type: "lightning_flash"; intensity: number };

export type AtmosphereEventListener = (event: AtmosphereEvent) => void;
