// src/app/atmosphere/index.ts
// Barrel exports for atmosphere system

export { AtmosphereProvider, useAtmosphere, useAtmosphereOptional } from "./AtmosphereContext";
// Export types with explicit names to avoid ambiguity with components
export type {
  WeatherType,
  WeatherConfig,
  DistrictMood,
  MoodConfig,
  ParticlePreset,
  ParticleConfig,
  PostProcessingPreset,
  PostProcessingConfig,
  DataStreamType,
  DataStream,
  GearAuraType,
  GearAuraConfig,
  PerformanceTier,
  EffectSettings,
  AtmosphereState,
  ParticleBurst as ParticleBurstType,
  AtmosphereEvent,
  AtmosphereEventListener,
} from "./types";
export * from "./constants";
export * from "./components";
