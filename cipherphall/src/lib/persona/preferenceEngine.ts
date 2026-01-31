/**
 * Preference Engine - Infers User Preferences from Interactions
 *
 * Tracks implicit preferences based on user behavior and feedback,
 * adjusting the persona's communication style over time.
 */

import { getActivePersona, updatePreferences } from './personaLoader';
import { getMemories, logPreference } from './memoryTracker';
import type { PersonaPreferences } from '../../types/persona';

/**
 * Preference keys that can be tracked.
 */
export type PreferenceKey =
  | 'responseLength'      // brief, moderate, detailed
  | 'formality'           // less, current, more
  | 'humor'               // less, current, more
  | 'directness'          // less, current, more
  | 'technicalDepth'      // shallow, moderate, deep
  | 'updateFrequency'     // minimal, balanced, frequent
  | 'greetingStyle';      // formal, casual, minimal

/**
 * Preference observation for tracking.
 */
interface PreferenceObservation {
  key: PreferenceKey;
  value: string;
  confidence: number;
  timestamp: Date;
}

/**
 * Inferred preferences store.
 */
const observationStore: Map<PreferenceKey, PreferenceObservation[]> = new Map();

/**
 * Minimum observations needed before applying a preference.
 */
const MIN_OBSERVATIONS = 3;

/**
 * Confidence threshold for applying a preference.
 */
const CONFIDENCE_THRESHOLD = 0.6;

/**
 * Record an observation about user preference.
 */
export function observePreference(
  key: PreferenceKey,
  value: string,
  confidence: number = 0.5
): void {
  const observations = observationStore.get(key) ?? [];
  observations.push({
    key,
    value,
    confidence,
    timestamp: new Date(),
  });

  // Keep only recent observations (last 20)
  if (observations.length > 20) {
    observations.shift();
  }

  observationStore.set(key, observations);

  // Check if we should update preferences
  maybeUpdatePreference(key);
}

/**
 * Analyze response length preference from user behavior.
 */
export function analyzeResponseLength(userMessage: string): void {
  const wordCount = userMessage.split(/\s+/).length;

  // Short messages often indicate preference for brief responses
  if (wordCount < 10) {
    observePreference('responseLength', 'brief', 0.3);
  } else if (wordCount > 50) {
    observePreference('responseLength', 'detailed', 0.3);
  }
}

/**
 * Analyze formality preference from language patterns.
 */
export function analyzeFormalityFromMessage(message: string): void {
  const lower = message.toLowerCase();

  // Informal indicators
  if (
    lower.includes('lol') ||
    lower.includes('haha') ||
    lower.includes('gonna') ||
    lower.includes('wanna') ||
    lower.includes('!'+ '!') ||
    /\bk\b/.test(lower) ||
    /\bu\b/.test(lower)
  ) {
    observePreference('formality', 'less', 0.4);
  }

  // Formal indicators
  if (
    /please\b/i.test(message) ||
    /thank you/i.test(message) ||
    /would you/i.test(message) ||
    /could you/i.test(message)
  ) {
    observePreference('formality', 'more', 0.3);
  }
}

/**
 * Analyze correction for preference signal.
 */
export function analyzeCorrection(correction: string): void {
  const lower = correction.toLowerCase();

  // Response length corrections
  if (lower.includes('shorter') || lower.includes('brief') || lower.includes('tldr')) {
    observePreference('responseLength', 'brief', 0.8);
  }
  if (lower.includes('more detail') || lower.includes('elaborate') || lower.includes('explain more')) {
    observePreference('responseLength', 'detailed', 0.8);
  }

  // Formality corrections
  if (lower.includes('less formal') || lower.includes('casual') || lower.includes('loosen up')) {
    observePreference('formality', 'less', 0.8);
  }
  if (lower.includes('more formal') || lower.includes('professional')) {
    observePreference('formality', 'more', 0.8);
  }

  // Humor corrections
  if (lower.includes('funnier') || lower.includes('more jokes') || lower.includes('lighter')) {
    observePreference('humor', 'more', 0.8);
  }
  if (lower.includes('less jokes') || lower.includes('serious') || lower.includes('cut the jokes')) {
    observePreference('humor', 'less', 0.8);
  }

  // Directness corrections
  if (lower.includes('blunt') || lower.includes('direct') || lower.includes('just say it')) {
    observePreference('directness', 'more', 0.8);
  }
  if (lower.includes('gentle') || lower.includes('softer')) {
    observePreference('directness', 'less', 0.8);
  }
}

/**
 * Check if we have enough observations to update a preference.
 */
function maybeUpdatePreference(key: PreferenceKey): void {
  const observations = observationStore.get(key);
  if (!observations || observations.length < MIN_OBSERVATIONS) {
    return;
  }

  // Calculate weighted average of recent observations
  const recentObs = observations.slice(-10);
  const valueVotes: Map<string, number> = new Map();

  for (const obs of recentObs) {
    const current = valueVotes.get(obs.value) ?? 0;
    valueVotes.set(obs.value, current + obs.confidence);
  }

  // Find the most confident value
  let bestValue = '';
  let bestScore = 0;

  for (const [value, score] of valueVotes) {
    if (score > bestScore) {
      bestValue = value;
      bestScore = score;
    }
  }

  // Normalize confidence
  const totalConfidence = Array.from(valueVotes.values()).reduce((a, b) => a + b, 0);
  const normalizedConfidence = bestScore / totalConfidence;

  if (normalizedConfidence >= CONFIDENCE_THRESHOLD) {
    applyPreference(key, bestValue, normalizedConfidence);
  }
}

/**
 * Apply a preference update.
 */
function applyPreference(key: PreferenceKey, value: string, confidence: number): void {
  const persona = getActivePersona();
  if (!persona) return;

  // Log the preference
  logPreference(key, value, confidence);

  // Update the active preferences
  const updates: Partial<PersonaPreferences> = {};

  switch (key) {
    case 'responseLength':
      updates.preferredResponseLength = value as 'brief' | 'moderate' | 'detailed';
      break;
    case 'formality':
      updates.formalityPreference = value as 'less' | 'current' | 'more';
      break;
    case 'humor':
      // Map values to valid humorReception types
      if (value === 'less') updates.humorReception = 'negative';
      else if (value === 'more') updates.humorReception = 'positive';
      else updates.humorReception = 'neutral';
      break;
    // Add more cases as needed
  }

  if (Object.keys(updates).length > 0) {
    updatePreferences(updates);
  }
}

/**
 * Get current inferred preferences.
 */
export function getInferredPreferences(): Map<PreferenceKey, { value: string; confidence: number }> {
  const result = new Map<PreferenceKey, { value: string; confidence: number }>();

  for (const [key, observations] of observationStore) {
    if (observations.length < MIN_OBSERVATIONS) continue;

    const recentObs = observations.slice(-10);
    const valueVotes: Map<string, number> = new Map();

    for (const obs of recentObs) {
      const current = valueVotes.get(obs.value) ?? 0;
      valueVotes.set(obs.value, current + obs.confidence);
    }

    let bestValue = '';
    let bestScore = 0;

    for (const [value, score] of valueVotes) {
      if (score > bestScore) {
        bestValue = value;
        bestScore = score;
      }
    }

    const totalConfidence = Array.from(valueVotes.values()).reduce((a, b) => a + b, 0);
    result.set(key, {
      value: bestValue,
      confidence: bestScore / totalConfidence,
    });
  }

  return result;
}

/**
 * Clear all observations (e.g., on persona change).
 */
export function clearObservations(): void {
  observationStore.clear();
}

/**
 * Hook into user messages to analyze preferences.
 */
export function processUserMessage(message: string): void {
  analyzeResponseLength(message);
  analyzeFormalityFromMessage(message);
}

/**
 * Hook into user corrections to update preferences.
 */
export function processCorrection(correction: string): void {
  analyzeCorrection(correction);
}

export default {
  observePreference,
  analyzeResponseLength,
  analyzeFormalityFromMessage,
  analyzeCorrection,
  getInferredPreferences,
  clearObservations,
  processUserMessage,
  processCorrection,
};
