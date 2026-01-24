// src/app/atmosphere/constants.ts
// Constants and presets for the atmosphere system

import type {
  WeatherType,
  WeatherConfig,
  DistrictMood,
  MoodConfig,
  ParticlePreset,
  ParticleConfig,
  PostProcessingPreset,
  PostProcessingConfig,
  PerformanceTier,
  EffectSettings,
  GearAuraType,
  GearAuraConfig,
} from "./types";

// ============================================================================
// Weather Configurations
// ============================================================================

export const WEATHER_CONFIGS: Record<WeatherType, WeatherConfig> = {
  clear: {
    rain: "none",
    fog: "none",
    lightning: "none",
    wind: "calm",
    ambientLight: "normal",
  },
  drizzle: {
    rain: "light",
    fog: "light",
    lightning: "none",
    wind: "light",
    ambientLight: "dim",
  },
  rain: {
    rain: "medium",
    fog: "medium",
    lightning: "rare",
    wind: "medium",
    ambientLight: "dark",
  },
  storm: {
    rain: "heavy",
    fog: "medium",
    lightning: "frequent",
    wind: "strong",
    ambientLight: "very_dark",
  },
  fog: {
    rain: "none",
    fog: "dense",
    lightning: "none",
    wind: "calm",
    ambientLight: "dim",
  },
};

// ============================================================================
// Mood Configurations
// ============================================================================

export const MOOD_CONFIGS: Record<DistrictMood, MoodConfig> = {
  neutral: {
    particleType: "neonDust",
    colorTint: "#ffffff",
    fogColor: "#1a1a2e",
    glitchIntensity: 0,
    weatherTendency: "clear",
  },
  safe: {
    particleType: "dataSparkles",
    colorTint: "#4ade80",
    fogColor: "#1a2e1a",
    glitchIntensity: 0,
    weatherTendency: "clear",
  },
  danger: {
    particleType: "embers",
    colorTint: "#ef4444",
    fogColor: "#2e1a1a",
    glitchIntensity: 0.2,
    weatherTendency: "storm",
  },
  corrupted: {
    particleType: "corruption",
    colorTint: "#a855f7",
    fogColor: "#2e1a2e",
    glitchIntensity: 0.5,
    weatherTendency: "fog",
  },
  tech: {
    particleType: "codeFragments",
    colorTint: "#22d3ee",
    fogColor: "#1a2e2e",
    glitchIntensity: 0.1,
    weatherTendency: "clear",
  },
  corporate: {
    particleType: "dataSparkles",
    colorTint: "#fbbf24",
    fogColor: "#2e2e1a",
    glitchIntensity: 0,
    weatherTendency: "fog",
  },
  underground: {
    particleType: "embers",
    colorTint: "#f97316",
    fogColor: "#2e1a0a",
    glitchIntensity: 0.15,
    weatherTendency: "fog",
  },
};

// ============================================================================
// Particle Configurations
// ============================================================================

export const PARTICLE_CONFIGS: Record<ParticlePreset, ParticleConfig> = {
  neonDust: {
    name: "Neon Dust",
    color: ["#22d3ee", "#ec4899"],
    size: 0.02,
    sizeVariance: 0.01,
    count: 200,
    speed: 0.1,
    direction: "drift",
    opacity: 0.6,
    opacityVariance: 0.2,
  },
  codeFragments: {
    name: "Code Fragments",
    color: "#22c55e",
    size: 0.05,
    sizeVariance: 0.02,
    count: 100,
    speed: 0.3,
    direction: "fall",
    opacity: 0.8,
    opacityVariance: 0.1,
  },
  embers: {
    name: "Embers",
    color: ["#f97316", "#ef4444"],
    size: 0.08,
    sizeVariance: 0.03,
    count: 80,
    speed: 0.2,
    direction: "rise",
    opacity: 0.7,
    opacityVariance: 0.2,
  },
  dataSparkles: {
    name: "Data Sparkles",
    color: ["#ffffff", "#60a5fa"],
    size: 0.01,
    sizeVariance: 0.005,
    count: 300,
    speed: 0.5,
    direction: "erratic",
    opacity: 0.9,
    opacityVariance: 0.1,
  },
  corruption: {
    name: "Corruption",
    color: ["#a855f7", "#1f1f1f"],
    size: 0.1,
    sizeVariance: 0.05,
    count: 60,
    speed: 0.4,
    direction: "erratic",
    opacity: 0.5,
    opacityVariance: 0.3,
  },
  none: {
    name: "None",
    color: "#000000",
    size: 0,
    sizeVariance: 0,
    count: 0,
    speed: 0,
    direction: "drift",
    opacity: 0,
    opacityVariance: 0,
  },
};

// ============================================================================
// Post-Processing Presets
// ============================================================================

export const POST_PROCESSING_PRESETS: Record<
  PostProcessingPreset,
  PostProcessingConfig
> = {
  clean: {
    bloom: { enabled: false, intensity: 0, threshold: 1 },
    glitch: { enabled: false, intensity: 0, wild: false },
    scanlines: { enabled: false, intensity: 0 },
    vignette: { enabled: true, intensity: 0.2 },
    chromaticAberration: { enabled: false, offset: 0 },
    noise: { enabled: false, intensity: 0 },
  },
  cinematic: {
    bloom: { enabled: true, intensity: 0.5, threshold: 0.8 },
    glitch: { enabled: false, intensity: 0, wild: false },
    scanlines: { enabled: false, intensity: 0 },
    vignette: { enabled: true, intensity: 0.4 },
    chromaticAberration: { enabled: true, offset: 0.001 },
    noise: { enabled: true, intensity: 0.02 },
  },
  retro: {
    bloom: { enabled: true, intensity: 0.3, threshold: 0.9 },
    glitch: { enabled: true, intensity: 0.1, wild: false },
    scanlines: { enabled: true, intensity: 0.4 },
    vignette: { enabled: true, intensity: 0.6 },
    chromaticAberration: { enabled: true, offset: 0.003 },
    noise: { enabled: true, intensity: 0.08 },
  },
  corrupted: {
    bloom: { enabled: true, intensity: 0.8, threshold: 0.6 },
    glitch: { enabled: true, intensity: 0.5, wild: true },
    scanlines: { enabled: true, intensity: 0.3 },
    vignette: { enabled: false, intensity: 0 },
    chromaticAberration: { enabled: true, offset: 0.01 },
    noise: { enabled: true, intensity: 0.15 },
  },
  terminal: {
    bloom: { enabled: false, intensity: 0, threshold: 1 },
    glitch: { enabled: false, intensity: 0, wild: false },
    scanlines: { enabled: true, intensity: 0.5 },
    vignette: { enabled: false, intensity: 0 },
    chromaticAberration: { enabled: false, offset: 0 },
    noise: { enabled: true, intensity: 0.03 },
  },
};

// ============================================================================
// Gear Aura Configurations
// ============================================================================

export const GEAR_AURA_CONFIGS: Record<GearAuraType, GearAuraConfig> = {
  epic: {
    color: ["#a855f7", "#7c3aed"],
    intensity: 0.6,
    particleCount: 30,
    pattern: "swirl",
    size: 1.2,
  },
  legendary: {
    color: ["#f97316", "#fbbf24"],
    intensity: 1.0,
    particleCount: 50,
    pattern: "flame",
    size: 1.5,
  },
  setBonus: {
    color: ["#22d3ee", "#3b82f6", "#a855f7"],
    intensity: 0.8,
    particleCount: 60,
    pattern: "ring",
    size: 1.8,
  },
  none: {
    color: "#000000",
    intensity: 0,
    particleCount: 0,
    pattern: "pulse",
    size: 0,
  },
};

// ============================================================================
// Performance Tier Settings
// ============================================================================

export const PERFORMANCE_TIER_SETTINGS: Record<PerformanceTier, EffectSettings> =
  {
    low: {
      rain: false,
      fog: false,
      particles: false,
      bloom: false,
      glitch: false,
      scanlines: false,
      dataStreams: false,
      gearAuras: false,
    },
    medium: {
      rain: true,
      fog: true,
      particles: true,
      bloom: true,
      glitch: false,
      scanlines: false,
      dataStreams: false,
      gearAuras: true,
    },
    high: {
      rain: true,
      fog: true,
      particles: true,
      bloom: true,
      glitch: true,
      scanlines: true,
      dataStreams: true,
      gearAuras: true,
    },
    ultra: {
      rain: true,
      fog: true,
      particles: true,
      bloom: true,
      glitch: true,
      scanlines: true,
      dataStreams: true,
      gearAuras: true,
    },
  };

// ============================================================================
// Performance Multipliers
// ============================================================================

export const PARTICLE_DENSITY_MULTIPLIERS: Record<PerformanceTier, number> = {
  low: 0,
  medium: 0.5,
  high: 0.8,
  ultra: 1.0,
};

// ============================================================================
// Data Stream Colors
// ============================================================================

export const DATA_STREAM_COLORS = {
  normal: "#3b82f6",
  player: "#22c55e",
  hostile: "#ef4444",
  highValue: "#fbbf24",
} as const;

// ============================================================================
// Animation Timing
// ============================================================================

export const ANIMATION_TIMING = {
  weatherTransitionMs: 3000,
  moodTransitionMs: 2000,
  glitchMinDurationMs: 100,
  glitchMaxDurationMs: 2000,
  lightningFlashMs: 150,
  rainSplashMs: 200,
} as const;

// ============================================================================
// Rain Configuration
// ============================================================================

export const RAIN_CONFIG = {
  light: { count: 500, speed: 8, opacity: 0.3 },
  medium: { count: 1500, speed: 12, opacity: 0.5 },
  heavy: { count: 3000, speed: 18, opacity: 0.7 },
} as const;

// ============================================================================
// Fog Configuration
// ============================================================================

export const FOG_CONFIG = {
  light: { near: 50, far: 150, density: 0.01 },
  medium: { near: 30, far: 100, density: 0.02 },
  dense: { near: 10, far: 60, density: 0.04 },
} as const;

// ============================================================================
// Default State
// ============================================================================

export const DEFAULT_ATMOSPHERE_STATE = {
  weather: "clear" as WeatherType,
  districtMood: "neutral" as DistrictMood,
  timeOfDay: 22, // Night time for cyberpunk aesthetic
  activeGlitch: null,
  particleBursts: [],
  performanceTier: "high" as PerformanceTier,
  effectSettings: PERFORMANCE_TIER_SETTINGS.high,
  particleDensity: 0.8,
  postProcessingPreset: "cinematic" as PostProcessingPreset,
  dataStreams: [],
  isTransitioning: false,
  previousWeather: null,
  transitionProgress: 0,
};
