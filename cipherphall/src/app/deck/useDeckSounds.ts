// src/app/deck/useDeckSounds.ts
// Sound effects hook for The Deck
// Provides cyberpunk audio feedback for deck events

import { useCallback, useRef } from "react";

// =============================================================================
// Types
// =============================================================================

export type DeckSoundType =
  | "jackIn"
  | "jackOut"
  | "keypress"
  | "command"
  | "jobQueued"
  | "runStarted"
  | "iceAlert"
  | "checkpoint"
  | "runComplete"
  | "runFailed"
  | "error"
  | "notification";

interface SoundConfig {
  frequency: number;
  duration: number;
  type: OscillatorType;
  gain: number;
  ramp?: boolean;
  secondFreq?: number;
}

// =============================================================================
// Sound Configurations
// =============================================================================

const SOUND_CONFIGS: Record<DeckSoundType, SoundConfig | SoundConfig[]> = {
  // Jack in - synth whoosh + static
  jackIn: [
    { frequency: 200, duration: 150, type: "sawtooth", gain: 0.15, ramp: true, secondFreq: 800 },
    { frequency: 1200, duration: 100, type: "square", gain: 0.08 },
  ],

  // Jack out - reverse whoosh
  jackOut: [
    { frequency: 800, duration: 150, type: "sawtooth", gain: 0.12, ramp: true, secondFreq: 200 },
  ],

  // Keypress - mechanical click
  keypress: { frequency: 1800, duration: 30, type: "square", gain: 0.05 },

  // Command executed - confirmation beep
  command: [
    { frequency: 880, duration: 50, type: "sine", gain: 0.1 },
    { frequency: 1100, duration: 50, type: "sine", gain: 0.08 },
  ],

  // Job queued - low confirmation
  jobQueued: { frequency: 440, duration: 100, type: "triangle", gain: 0.12 },

  // Run started - digital ignition
  runStarted: [
    { frequency: 330, duration: 80, type: "sawtooth", gain: 0.1 },
    { frequency: 440, duration: 80, type: "sawtooth", gain: 0.12 },
    { frequency: 550, duration: 100, type: "sawtooth", gain: 0.1 },
  ],

  // ICE alert - alarm + static
  iceAlert: [
    { frequency: 800, duration: 100, type: "square", gain: 0.15 },
    { frequency: 600, duration: 100, type: "square", gain: 0.15 },
    { frequency: 800, duration: 100, type: "square", gain: 0.15 },
  ],

  // Checkpoint - soft cache sound
  checkpoint: [
    { frequency: 660, duration: 60, type: "sine", gain: 0.08 },
    { frequency: 880, duration: 80, type: "sine", gain: 0.06 },
  ],

  // Run complete - victory chime
  runComplete: [
    { frequency: 523, duration: 100, type: "sine", gain: 0.12 },
    { frequency: 659, duration: 100, type: "sine", gain: 0.1 },
    { frequency: 784, duration: 150, type: "sine", gain: 0.12 },
  ],

  // Run failed - flatline
  runFailed: [
    { frequency: 220, duration: 300, type: "sawtooth", gain: 0.15, ramp: true, secondFreq: 55 },
  ],

  // Error - static burst
  error: { frequency: 150, duration: 150, type: "sawtooth", gain: 0.1 },

  // Notification - subtle ping
  notification: { frequency: 1320, duration: 80, type: "sine", gain: 0.08 },
};

// =============================================================================
// Hook
// =============================================================================

export function useDeckSounds(enabled: boolean = true) {
  const audioContextRef = useRef<AudioContext | null>(null);

  // Get or create audio context
  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContextRef.current;
  }, []);

  // Play a single tone
  const playTone = useCallback(
    (config: SoundConfig, startTime: number = 0) => {
      if (!enabled) return;

      try {
        const ctx = getAudioContext();
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.type = config.type;
        oscillator.frequency.setValueAtTime(config.frequency, ctx.currentTime + startTime);

        // Ramp to second frequency if specified
        if (config.ramp && config.secondFreq) {
          oscillator.frequency.linearRampToValueAtTime(
            config.secondFreq,
            ctx.currentTime + startTime + config.duration / 1000
          );
        }

        // Set gain with fade out
        gainNode.gain.setValueAtTime(config.gain, ctx.currentTime + startTime);
        gainNode.gain.exponentialRampToValueAtTime(
          0.001,
          ctx.currentTime + startTime + config.duration / 1000
        );

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.start(ctx.currentTime + startTime);
        oscillator.stop(ctx.currentTime + startTime + config.duration / 1000);
      } catch (e) {
        // Silently fail if audio isn't available
        console.debug("Audio not available:", e);
      }
    },
    [enabled, getAudioContext]
  );

  // Play a sound effect
  const playSound = useCallback(
    (soundType: DeckSoundType) => {
      if (!enabled) return;

      const config = SOUND_CONFIGS[soundType];

      if (Array.isArray(config)) {
        // Play sequence of tones
        let offset = 0;
        config.forEach((tone) => {
          playTone(tone, offset);
          offset += tone.duration / 1000;
        });
      } else {
        playTone(config);
      }
    },
    [enabled, playTone]
  );

  // Convenience methods
  const sounds = {
    jackIn: useCallback(() => playSound("jackIn"), [playSound]),
    jackOut: useCallback(() => playSound("jackOut"), [playSound]),
    keypress: useCallback(() => playSound("keypress"), [playSound]),
    command: useCallback(() => playSound("command"), [playSound]),
    jobQueued: useCallback(() => playSound("jobQueued"), [playSound]),
    runStarted: useCallback(() => playSound("runStarted"), [playSound]),
    iceAlert: useCallback(() => playSound("iceAlert"), [playSound]),
    checkpoint: useCallback(() => playSound("checkpoint"), [playSound]),
    runComplete: useCallback(() => playSound("runComplete"), [playSound]),
    runFailed: useCallback(() => playSound("runFailed"), [playSound]),
    error: useCallback(() => playSound("error"), [playSound]),
    notification: useCallback(() => playSound("notification"), [playSound]),
  };

  return {
    playSound,
    sounds,
    enabled,
  };
}

export default useDeckSounds;
