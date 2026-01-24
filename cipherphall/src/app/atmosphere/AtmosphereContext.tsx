// src/app/atmosphere/AtmosphereContext.tsx
// React context for atmosphere system state management

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import type {
  AtmosphereState,
  WeatherType,
  DistrictMood,
  PerformanceTier,
  EffectSettings,
  ParticlePreset,
  ParticleBurst,
  DataStream,
  AtmosphereEvent,
  AtmosphereEventListener,
  PostProcessingPreset,
  PostProcessingConfig,
} from "./types";
import {
  DEFAULT_ATMOSPHERE_STATE,
  PERFORMANCE_TIER_SETTINGS,
  PARTICLE_DENSITY_MULTIPLIERS,
  WEATHER_CONFIGS,
  MOOD_CONFIGS,
  PARTICLE_CONFIGS,
  POST_PROCESSING_PRESETS,
  ANIMATION_TIMING,
} from "./constants";

// ============================================================================
// Actions
// ============================================================================

type AtmosphereAction =
  | { type: "SET_WEATHER"; weather: WeatherType }
  | { type: "SET_MOOD"; mood: DistrictMood }
  | { type: "SET_TIME_OF_DAY"; time: number }
  | { type: "TRIGGER_GLITCH"; intensity: number; duration: number }
  | { type: "CLEAR_GLITCH" }
  | { type: "ADD_PARTICLE_BURST"; burst: ParticleBurst }
  | { type: "REMOVE_PARTICLE_BURST"; id: string }
  | { type: "SET_PERFORMANCE_TIER"; tier: PerformanceTier }
  | { type: "SET_EFFECT_SETTINGS"; settings: EffectSettings }
  | { type: "SET_PARTICLE_DENSITY"; density: number }
  | { type: "SET_POST_PROCESSING_PRESET"; preset: PostProcessingPreset }
  | { type: "SET_DATA_STREAMS"; streams: DataStream[] }
  | { type: "ADD_DATA_STREAM"; stream: DataStream }
  | { type: "REMOVE_DATA_STREAM"; id: string }
  | { type: "START_TRANSITION"; from: WeatherType; to: WeatherType }
  | { type: "UPDATE_TRANSITION"; progress: number }
  | { type: "END_TRANSITION" };

// ============================================================================
// Reducer
// ============================================================================

function atmosphereReducer(
  state: AtmosphereState,
  action: AtmosphereAction
): AtmosphereState {
  switch (action.type) {
    case "SET_WEATHER":
      return { ...state, weather: action.weather };

    case "SET_MOOD":
      return { ...state, districtMood: action.mood };

    case "SET_TIME_OF_DAY":
      return { ...state, timeOfDay: Math.max(0, Math.min(24, action.time)) };

    case "TRIGGER_GLITCH":
      return {
        ...state,
        activeGlitch: {
          intensity: action.intensity,
          duration: action.duration,
        },
      };

    case "CLEAR_GLITCH":
      return { ...state, activeGlitch: null };

    case "ADD_PARTICLE_BURST":
      return {
        ...state,
        particleBursts: [...state.particleBursts, action.burst],
      };

    case "REMOVE_PARTICLE_BURST":
      return {
        ...state,
        particleBursts: state.particleBursts.filter((b) => b.id !== action.id),
      };

    case "SET_PERFORMANCE_TIER":
      return {
        ...state,
        performanceTier: action.tier,
        effectSettings: PERFORMANCE_TIER_SETTINGS[action.tier],
        particleDensity: PARTICLE_DENSITY_MULTIPLIERS[action.tier],
      };

    case "SET_EFFECT_SETTINGS":
      return { ...state, effectSettings: action.settings };

    case "SET_PARTICLE_DENSITY":
      return {
        ...state,
        particleDensity: Math.max(0, Math.min(1, action.density)),
      };

    case "SET_POST_PROCESSING_PRESET":
      return { ...state, postProcessingPreset: action.preset };

    case "SET_DATA_STREAMS":
      return { ...state, dataStreams: action.streams };

    case "ADD_DATA_STREAM":
      return {
        ...state,
        dataStreams: [...state.dataStreams, action.stream],
      };

    case "REMOVE_DATA_STREAM":
      return {
        ...state,
        dataStreams: state.dataStreams.filter((s) => s.id !== action.id),
      };

    case "START_TRANSITION":
      return {
        ...state,
        isTransitioning: true,
        previousWeather: action.from,
        weather: action.to,
        transitionProgress: 0,
      };

    case "UPDATE_TRANSITION":
      return { ...state, transitionProgress: action.progress };

    case "END_TRANSITION":
      return {
        ...state,
        isTransitioning: false,
        previousWeather: null,
        transitionProgress: 0,
      };

    default:
      return state;
  }
}

// ============================================================================
// Context Value Type
// ============================================================================

type AtmosphereContextValue = {
  // State
  state: AtmosphereState;

  // Computed values
  weatherConfig: (typeof WEATHER_CONFIGS)[WeatherType];
  moodConfig: (typeof MOOD_CONFIGS)[DistrictMood];
  particleConfig: (typeof PARTICLE_CONFIGS)[ParticlePreset];
  postProcessingConfig: PostProcessingConfig;
  effectiveParticleCount: number;

  // Weather actions
  setWeather: (weather: WeatherType, transition?: boolean) => void;
  setDistrictMood: (mood: DistrictMood) => void;
  setTimeOfDay: (time: number) => void;

  // Effect actions
  triggerGlitch: (intensity: number, duration: number) => void;
  spawnParticleBurst: (
    position: [number, number, number],
    type: ParticlePreset,
    duration?: number
  ) => void;
  triggerLightningFlash: () => void;

  // Settings actions
  setPerformanceTier: (tier: PerformanceTier) => void;
  setEffectSettings: (settings: Partial<EffectSettings>) => void;
  setParticleDensity: (density: number) => void;
  setPostProcessingPreset: (preset: PostProcessingPreset) => void;

  // Data stream actions
  setDataStreams: (streams: DataStream[]) => void;
  addDataStream: (stream: Omit<DataStream, "id">) => string;
  removeDataStream: (id: string) => void;

  // Event subscription (for audio integration)
  subscribe: (listener: AtmosphereEventListener) => () => void;

  // Helpers
  isEffectEnabled: (effect: keyof EffectSettings) => boolean;
};

const AtmosphereContext = createContext<AtmosphereContextValue | null>(null);

// ============================================================================
// Provider Component
// ============================================================================

type AtmosphereProviderProps = {
  children: ReactNode;
  initialWeather?: WeatherType;
  initialMood?: DistrictMood;
};

export function AtmosphereProvider({
  children,
  initialWeather,
  initialMood,
}: AtmosphereProviderProps) {
  const [state, dispatch] = useReducer(atmosphereReducer, {
    ...DEFAULT_ATMOSPHERE_STATE,
    weather: initialWeather ?? DEFAULT_ATMOSPHERE_STATE.weather,
    districtMood: initialMood ?? DEFAULT_ATMOSPHERE_STATE.districtMood,
  });

  // Event listeners for audio integration
  const listenersRef = useRef<Set<AtmosphereEventListener>>(new Set());

  // Emit event to all listeners
  const emit = useCallback((event: AtmosphereEvent) => {
    listenersRef.current.forEach((listener) => {
      try {
        listener(event);
      } catch (e) {
        console.error("Atmosphere event listener error:", e);
      }
    });
  }, []);

  // ========================================
  // Weather Actions
  // ========================================

  const setWeather = useCallback(
    (weather: WeatherType, transition = true) => {
      if (weather === state.weather) return;

      const previousWeather = state.weather;

      if (transition) {
        dispatch({ type: "START_TRANSITION", from: previousWeather, to: weather });

        // Animate transition
        const startTime = Date.now();
        const animate = () => {
          const elapsed = Date.now() - startTime;
          const progress = Math.min(elapsed / ANIMATION_TIMING.weatherTransitionMs, 1);

          dispatch({ type: "UPDATE_TRANSITION", progress });

          if (progress < 1) {
            requestAnimationFrame(animate);
          } else {
            dispatch({ type: "END_TRANSITION" });
          }
        };
        requestAnimationFrame(animate);
      } else {
        dispatch({ type: "SET_WEATHER", weather });
      }

      // Emit events
      emit({ type: "weather_change", from: previousWeather, to: weather });

      const newConfig = WEATHER_CONFIGS[weather];
      const oldConfig = WEATHER_CONFIGS[previousWeather];

      if (newConfig.rain !== "none" && oldConfig.rain === "none") {
        emit({ type: "rain_start", intensity: newConfig.rain });
      } else if (newConfig.rain === "none" && oldConfig.rain !== "none") {
        emit({ type: "rain_stop" });
      }
    },
    [state.weather, emit]
  );

  const setDistrictMood = useCallback(
    (mood: DistrictMood) => {
      if (mood === state.districtMood) return;

      const previousMood = state.districtMood;
      dispatch({ type: "SET_MOOD", mood });
      emit({ type: "mood_change", from: previousMood, to: mood });
    },
    [state.districtMood, emit]
  );

  const setTimeOfDay = useCallback((time: number) => {
    dispatch({ type: "SET_TIME_OF_DAY", time });
  }, []);

  // ========================================
  // Effect Actions
  // ========================================

  const triggerGlitch = useCallback(
    (intensity: number, duration: number) => {
      const clampedIntensity = Math.max(0, Math.min(1, intensity));
      const clampedDuration = Math.max(
        ANIMATION_TIMING.glitchMinDurationMs,
        Math.min(ANIMATION_TIMING.glitchMaxDurationMs, duration)
      );

      dispatch({
        type: "TRIGGER_GLITCH",
        intensity: clampedIntensity,
        duration: clampedDuration,
      });

      emit({
        type: "glitch_trigger",
        intensity: clampedIntensity,
        duration: clampedDuration,
      });

      // Auto-clear after duration
      setTimeout(() => {
        dispatch({ type: "CLEAR_GLITCH" });
      }, clampedDuration);
    },
    [emit]
  );

  const spawnParticleBurst = useCallback(
    (
      position: [number, number, number],
      type: ParticlePreset,
      duration = 2000
    ) => {
      const id = `burst_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      const burst: ParticleBurst = {
        id,
        position,
        type,
        startTime: Date.now(),
        duration,
      };

      dispatch({ type: "ADD_PARTICLE_BURST", burst });

      // Auto-remove after duration
      setTimeout(() => {
        dispatch({ type: "REMOVE_PARTICLE_BURST", id });
      }, duration);
    },
    []
  );

  const triggerLightningFlash = useCallback(() => {
    const intensity = 0.5 + Math.random() * 0.5;
    emit({ type: "lightning_flash", intensity });

    // Also trigger thunder after delay
    const thunderDelay = 500 + Math.random() * 2000;
    setTimeout(() => {
      emit({ type: "thunder_strike", intensity });
    }, thunderDelay);
  }, [emit]);

  // ========================================
  // Settings Actions
  // ========================================

  const setPerformanceTier = useCallback((tier: PerformanceTier) => {
    dispatch({ type: "SET_PERFORMANCE_TIER", tier });
  }, []);

  const setEffectSettings = useCallback(
    (settings: Partial<EffectSettings>) => {
      dispatch({
        type: "SET_EFFECT_SETTINGS",
        settings: { ...state.effectSettings, ...settings },
      });
    },
    [state.effectSettings]
  );

  const setParticleDensity = useCallback((density: number) => {
    dispatch({ type: "SET_PARTICLE_DENSITY", density });
  }, []);

  const setPostProcessingPreset = useCallback((preset: PostProcessingPreset) => {
    dispatch({ type: "SET_POST_PROCESSING_PRESET", preset });
  }, []);

  // ========================================
  // Data Stream Actions
  // ========================================

  const setDataStreams = useCallback((streams: DataStream[]) => {
    dispatch({ type: "SET_DATA_STREAMS", streams });
  }, []);

  const addDataStream = useCallback((stream: Omit<DataStream, "id">) => {
    const id = `stream_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    dispatch({ type: "ADD_DATA_STREAM", stream: { ...stream, id } });
    return id;
  }, []);

  const removeDataStream = useCallback((id: string) => {
    dispatch({ type: "REMOVE_DATA_STREAM", id });
  }, []);

  // ========================================
  // Event Subscription
  // ========================================

  const subscribe = useCallback((listener: AtmosphereEventListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  // ========================================
  // Computed Values
  // ========================================

  const weatherConfig = useMemo(
    () => WEATHER_CONFIGS[state.weather],
    [state.weather]
  );

  const moodConfig = useMemo(
    () => MOOD_CONFIGS[state.districtMood],
    [state.districtMood]
  );

  const particleConfig = useMemo(
    () => PARTICLE_CONFIGS[moodConfig.particleType],
    [moodConfig.particleType]
  );

  const postProcessingConfig = useMemo(() => {
    const preset = state.postProcessingPreset ?? "cinematic";
    const baseConfig = POST_PROCESSING_PRESETS[preset];

    // Apply mood-based glitch if corrupted
    if (state.districtMood === "corrupted" || state.activeGlitch) {
      const glitchIntensity =
        state.activeGlitch?.intensity ?? moodConfig.glitchIntensity;
      return {
        ...baseConfig,
        glitch: {
          enabled: glitchIntensity > 0,
          intensity: glitchIntensity,
          wild: glitchIntensity > 0.3,
        },
      };
    }

    return baseConfig;
  }, [state.postProcessingPreset, state.districtMood, state.activeGlitch, moodConfig.glitchIntensity]);

  const effectiveParticleCount = useMemo(() => {
    if (!state.effectSettings.particles) return 0;
    return Math.round(particleConfig.count * state.particleDensity);
  }, [state.effectSettings.particles, particleConfig.count, state.particleDensity]);

  const isEffectEnabled = useCallback(
    (effect: keyof EffectSettings) => state.effectSettings[effect],
    [state.effectSettings]
  );

  // ========================================
  // Context Value
  // ========================================

  const value: AtmosphereContextValue = {
    state,
    weatherConfig,
    moodConfig,
    particleConfig,
    postProcessingConfig,
    effectiveParticleCount,
    setWeather,
    setDistrictMood,
    setTimeOfDay,
    triggerGlitch,
    spawnParticleBurst,
    triggerLightningFlash,
    setPerformanceTier,
    setEffectSettings,
    setParticleDensity,
    setPostProcessingPreset,
    setDataStreams,
    addDataStream,
    removeDataStream,
    subscribe,
    isEffectEnabled,
  };

  return (
    <AtmosphereContext.Provider value={value}>
      {children}
    </AtmosphereContext.Provider>
  );
}

// ============================================================================
// Hook
// ============================================================================

export function useAtmosphere(): AtmosphereContextValue {
  const context = useContext(AtmosphereContext);
  if (!context) {
    throw new Error("useAtmosphere must be used within an AtmosphereProvider");
  }
  return context;
}

// Optional hook that doesn't throw (for components that may render outside provider)
export function useAtmosphereOptional(): AtmosphereContextValue | null {
  return useContext(AtmosphereContext);
}
