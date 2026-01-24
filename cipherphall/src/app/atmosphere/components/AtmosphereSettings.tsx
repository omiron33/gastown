// src/app/atmosphere/components/AtmosphereSettings.tsx
// Settings UI panel for atmosphere controls

import React from "react";
import { useAtmosphereOptional } from "../AtmosphereContext";
import type {
  WeatherType,
  DistrictMood,
  PerformanceTier,
  PostProcessingPreset,
} from "../types";

// ============================================================================
// Settings Panel Component
// ============================================================================

export function AtmosphereSettings() {
  const atmosphere = useAtmosphereOptional();

  if (!atmosphere) {
    return (
      <div className="atmosphere-settings atmosphere-settings--disabled">
        <p>Atmosphere system not initialized</p>
      </div>
    );
  }

  const { state, setWeather, setDistrictMood, setPerformanceTier, setEffectSettings, setParticleDensity, setTimeOfDay, triggerGlitch, setPostProcessingPreset } = atmosphere;

  return (
    <div className="atmosphere-settings">
      <h3>Atmosphere Settings</h3>

      {/* Weather Control */}
      <section className="atmosphere-settings__section">
        <h4>Weather</h4>
        <select
          value={state.weather}
          onChange={(e) => setWeather(e.target.value as WeatherType)}
        >
          <option value="clear">Clear</option>
          <option value="drizzle">Drizzle</option>
          <option value="rain">Rain</option>
          <option value="storm">Storm</option>
          <option value="fog">Fog</option>
        </select>
      </section>

      {/* Mood Control */}
      <section className="atmosphere-settings__section">
        <h4>District Mood</h4>
        <select
          value={state.districtMood}
          onChange={(e) => setDistrictMood(e.target.value as DistrictMood)}
        >
          <option value="neutral">Neutral</option>
          <option value="safe">Safe</option>
          <option value="danger">Danger</option>
          <option value="corrupted">Corrupted</option>
          <option value="tech">Tech</option>
          <option value="corporate">Corporate</option>
          <option value="underground">Underground</option>
        </select>
      </section>

      {/* Time of Day */}
      <section className="atmosphere-settings__section">
        <h4>Time of Day: {state.timeOfDay.toFixed(1)}h</h4>
        <input
          type="range"
          min="0"
          max="24"
          step="0.5"
          value={state.timeOfDay}
          onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
        />
      </section>

      {/* Performance Tier */}
      <section className="atmosphere-settings__section">
        <h4>Performance Tier</h4>
        <select
          value={state.performanceTier}
          onChange={(e) => setPerformanceTier(e.target.value as PerformanceTier)}
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="ultra">Ultra</option>
        </select>
      </section>

      {/* Post-Processing Preset */}
      <section className="atmosphere-settings__section">
        <h4>Visual Preset</h4>
        <select
          value={state.postProcessingPreset}
          onChange={(e) => setPostProcessingPreset(e.target.value as PostProcessingPreset)}
        >
          <option value="clean">Clean</option>
          <option value="cinematic">Cinematic</option>
          <option value="retro">Retro</option>
          <option value="corrupted">Corrupted</option>
          <option value="terminal">Terminal</option>
        </select>
      </section>

      {/* Particle Density */}
      <section className="atmosphere-settings__section">
        <h4>Particle Density: {Math.round(state.particleDensity * 100)}%</h4>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={state.particleDensity}
          onChange={(e) => setParticleDensity(parseFloat(e.target.value))}
        />
      </section>

      {/* Effect Toggles */}
      <section className="atmosphere-settings__section">
        <h4>Effects</h4>
        <div className="atmosphere-settings__toggles">
          <label>
            <input
              type="checkbox"
              checked={state.effectSettings.rain}
              onChange={(e) => setEffectSettings({ rain: e.target.checked })}
            />
            Rain
          </label>
          <label>
            <input
              type="checkbox"
              checked={state.effectSettings.fog}
              onChange={(e) => setEffectSettings({ fog: e.target.checked })}
            />
            Fog
          </label>
          <label>
            <input
              type="checkbox"
              checked={state.effectSettings.particles}
              onChange={(e) => setEffectSettings({ particles: e.target.checked })}
            />
            Particles
          </label>
          <label>
            <input
              type="checkbox"
              checked={state.effectSettings.bloom}
              onChange={(e) => setEffectSettings({ bloom: e.target.checked })}
            />
            Bloom
          </label>
          <label>
            <input
              type="checkbox"
              checked={state.effectSettings.glitch}
              onChange={(e) => setEffectSettings({ glitch: e.target.checked })}
            />
            Glitch
          </label>
          <label>
            <input
              type="checkbox"
              checked={state.effectSettings.scanlines}
              onChange={(e) => setEffectSettings({ scanlines: e.target.checked })}
            />
            Scanlines
          </label>
          <label>
            <input
              type="checkbox"
              checked={state.effectSettings.dataStreams}
              onChange={(e) => setEffectSettings({ dataStreams: e.target.checked })}
            />
            Data Streams
          </label>
          <label>
            <input
              type="checkbox"
              checked={state.effectSettings.gearAuras}
              onChange={(e) => setEffectSettings({ gearAuras: e.target.checked })}
            />
            Gear Auras
          </label>
        </div>
      </section>

      {/* Test Actions */}
      <section className="atmosphere-settings__section">
        <h4>Test Actions</h4>
        <div className="atmosphere-settings__actions">
          <button onClick={() => triggerGlitch(0.5, 500)}>
            Trigger Glitch
          </button>
          <button onClick={() => triggerGlitch(1.0, 1000)}>
            Strong Glitch
          </button>
        </div>
      </section>

      {/* Current State Debug */}
      <section className="atmosphere-settings__section atmosphere-settings__debug">
        <h4>Debug Info</h4>
        <pre>
          {JSON.stringify(
            {
              weather: state.weather,
              mood: state.districtMood,
              time: state.timeOfDay,
              tier: state.performanceTier,
              density: state.particleDensity,
              visualPreset: state.postProcessingPreset,
              transitioning: state.isTransitioning,
              glitch: state.activeGlitch,
              bursts: state.particleBursts.length,
              streams: state.dataStreams.length,
            },
            null,
            2
          )}
        </pre>
      </section>
    </div>
  );
}

// ============================================================================
// Compact Settings (for HUD integration)
// ============================================================================

export function AtmosphereSettingsCompact() {
  const atmosphere = useAtmosphereOptional();

  if (!atmosphere) return null;

  const { state, setWeather, setDistrictMood } = atmosphere;

  return (
    <div className="atmosphere-settings-compact">
      <select
        value={state.weather}
        onChange={(e) => setWeather(e.target.value as WeatherType)}
        title="Weather"
      >
        <option value="clear">☀️</option>
        <option value="drizzle">🌧️</option>
        <option value="rain">🌧️</option>
        <option value="storm">⛈️</option>
        <option value="fog">🌫️</option>
      </select>
      <select
        value={state.districtMood}
        onChange={(e) => setDistrictMood(e.target.value as DistrictMood)}
        title="Mood"
      >
        <option value="neutral">⚪</option>
        <option value="safe">🟢</option>
        <option value="danger">🔴</option>
        <option value="corrupted">🟣</option>
        <option value="tech">🔵</option>
      </select>
    </div>
  );
}
