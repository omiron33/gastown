/**
 * Evolution Agent - Persona Learning and Adaptation System
 *
 * Analyzes interaction patterns, suggests persona adjustments, and maintains
 * character consistency over time. This agent runs periodic evolution cycles
 * to help the concierge persona adapt to the player's preferences.
 *
 * Key responsibilities:
 * - Analyze memories for behavioral patterns
 * - Suggest trait adjustments based on feedback
 * - Synthesize shared experiences for relationship building
 * - Generate vocabulary from player language patterns
 * - Validate character consistency to prevent drift
 */

import type { ConciergePersona, PersonaTraits } from '../../types/persona';
import { FACTION_CONSTRAINTS } from '../../types/persona';
import type { MemoryRecord, MemoryType } from './memoryTracker';
import { getMemories, getPermanentMemories } from './memoryTracker';
import { getActivePersona } from './personaLoader';

// =============================================================================
// Types
// =============================================================================

/**
 * Types of evolution suggestions the agent can make.
 */
export type EvolutionSuggestionType =
  | 'trait_adjustment'      // Adjust a personality trait
  | 'voice_element'         // Add/remove voice element
  | 'vocabulary_addition'   // Add new characteristic phrase
  | 'style_change'          // Change communication style
  | 'relationship_update';  // Update relationship aspect

/**
 * A suggestion for evolving the persona.
 */
export interface EvolutionSuggestion {
  /** Type of evolution being suggested */
  type: EvolutionSuggestionType;
  /** The trait, field, or element being targeted */
  target: string;
  /** Current value of the target */
  currentValue: unknown;
  /** Suggested new value */
  suggestedValue: unknown;
  /** Human-readable reason for the suggestion */
  reason: string;
  /** Confidence in this suggestion (0-1) */
  confidence: number;
}

/**
 * Report on character consistency analysis.
 */
export interface ConsistencyReport {
  /** Whether the persona is consistent with its definition */
  isConsistent: boolean;
  /** Overall consistency score (0-1) */
  score: number;
  /** Detected drift from persona definition */
  driftDetected: DriftInstance[];
  /** Suggested corrections to restore consistency */
  corrections: EvolutionSuggestion[];
  /** Timestamp of the analysis */
  analyzedAt: Date;
}

/**
 * A detected instance of character drift.
 */
export interface DriftInstance {
  /** What aspect drifted */
  aspect: 'formality' | 'tone' | 'vocabulary' | 'persona_boundary';
  /** Description of the drift */
  description: string;
  /** Severity of the drift (0-1) */
  severity: number;
  /** Example from recent output that shows the drift */
  example?: string;
}

/**
 * Result of running an evolution cycle.
 */
export interface EvolutionCycleResult {
  /** Suggestions from interaction analysis */
  interactionSuggestions: EvolutionSuggestion[];
  /** Suggestions from trait analysis */
  traitSuggestions: EvolutionSuggestion[];
  /** New shared experiences synthesized */
  newExperiences: string[];
  /** New vocabulary terms suggested */
  newVocabulary: string[];
  /** Consistency report */
  consistencyReport: ConsistencyReport | null;
  /** When the cycle ran */
  cycleTimestamp: Date;
}

// =============================================================================
// Pattern Analysis
// =============================================================================

/**
 * Analyze interaction patterns from memories to generate evolution suggestions.
 *
 * Looks for:
 * - Repeated corrections (indicating persistent mismatch)
 * - Feedback sentiment patterns (positive/negative trends)
 * - Unused voice elements (vocabulary not reflected in interactions)
 *
 * @param memories - Memory records to analyze
 * @returns Array of evolution suggestions based on patterns
 */
export function analyzeInteractionPatterns(
  memories: MemoryRecord[]
): EvolutionSuggestion[] {
  const suggestions: EvolutionSuggestion[] = [];

  // Group memories by type
  const corrections = memories.filter((m) => m.type === 'correction');
  const feedback = memories.filter((m) => m.type === 'feedback');
  const interactions = memories.filter((m) => m.type === 'interaction');

  // Analyze correction patterns
  const correctionPatterns = analyzeCorrectionPatterns(corrections);
  suggestions.push(...correctionPatterns);

  // Analyze feedback sentiment
  const feedbackPatterns = analyzeFeedbackSentiment(feedback);
  suggestions.push(...feedbackPatterns);

  // Analyze interaction density for unused elements
  const usagePatterns = analyzeVoiceUsage(interactions);
  suggestions.push(...usagePatterns);

  return suggestions;
}

/**
 * Analyze correction memories for repeated patterns.
 */
function analyzeCorrectionPatterns(
  corrections: MemoryRecord[]
): EvolutionSuggestion[] {
  const suggestions: EvolutionSuggestion[] = [];

  // Count correction themes
  const themes: Map<string, number> = new Map();
  const traitMentions: Map<string, number> = new Map();

  for (const correction of corrections) {
    const content = correction.content.toLowerCase();
    const trait = correction.metadata.trait as string | undefined;

    // Track explicit trait corrections
    if (trait) {
      traitMentions.set(trait, (traitMentions.get(trait) ?? 0) + 1);
    }

    // Detect implicit themes
    if (content.includes('formal') || content.includes('casual')) {
      themes.set('formality', (themes.get('formality') ?? 0) + 1);
    }
    if (content.includes('direct') || content.includes('blunt') || content.includes('gentle')) {
      themes.set('directness', (themes.get('directness') ?? 0) + 1);
    }
    if (content.includes('brief') || content.includes('shorter') || content.includes('detailed')) {
      themes.set('length', (themes.get('length') ?? 0) + 1);
    }
    if (content.includes('humor') || content.includes('joke') || content.includes('serious')) {
      themes.set('humor', (themes.get('humor') ?? 0) + 1);
    }
  }

  // Generate suggestions for repeated corrections (3+ times)
  for (const [theme, count] of themes) {
    if (count >= 3) {
      suggestions.push({
        type: 'trait_adjustment',
        target: theme,
        currentValue: 'unknown',
        suggestedValue: 'needs_review',
        reason: `Received ${count} corrections related to ${theme} - consider adjusting this trait`,
        confidence: Math.min(0.9, 0.3 + count * 0.1),
      });
    }
  }

  return suggestions;
}

/**
 * Analyze feedback sentiment patterns.
 */
function analyzeFeedbackSentiment(
  feedback: MemoryRecord[]
): EvolutionSuggestion[] {
  const suggestions: EvolutionSuggestion[] = [];

  if (feedback.length < 5) {
    return suggestions; // Not enough data
  }

  let positiveCount = 0;
  let negativeCount = 0;

  for (const fb of feedback) {
    const sentiment = fb.metadata.sentiment as string;
    if (sentiment === 'positive') positiveCount++;
    if (sentiment === 'negative') negativeCount++;
  }

  const total = positiveCount + negativeCount;
  if (total === 0) return suggestions;

  const positiveRatio = positiveCount / total;

  // Strong negative trend
  if (positiveRatio < 0.3) {
    suggestions.push({
      type: 'style_change',
      target: 'overall_approach',
      currentValue: 'current',
      suggestedValue: 'needs_revision',
      reason: `Only ${Math.round(positiveRatio * 100)}% positive feedback - communication style may need adjustment`,
      confidence: 0.7,
    });
  }

  // Very positive trend - reinforce
  if (positiveRatio > 0.8 && total >= 10) {
    suggestions.push({
      type: 'relationship_update',
      target: 'trust_level',
      currentValue: 'current',
      suggestedValue: 'increase',
      reason: `${Math.round(positiveRatio * 100)}% positive feedback indicates strong rapport`,
      confidence: 0.6,
    });
  }

  return suggestions;
}

/**
 * Analyze voice element usage in interactions.
 */
function analyzeVoiceUsage(
  interactions: MemoryRecord[]
): EvolutionSuggestion[] {
  const suggestions: EvolutionSuggestion[] = [];
  const persona = getActivePersona();

  if (!persona || interactions.length < 10) {
    return suggestions;
  }

  // Track which vocabulary terms appear in interaction content
  const vocabularyUsage: Map<string, number> = new Map();
  const vocabulary = persona.persona.voice.vocabulary;

  for (const term of vocabulary) {
    vocabularyUsage.set(term, 0);
  }

  for (const interaction of interactions) {
    const content = interaction.content.toLowerCase();
    for (const term of vocabulary) {
      if (content.includes(term.toLowerCase())) {
        vocabularyUsage.set(term, (vocabularyUsage.get(term) ?? 0) + 1);
      }
    }
  }

  // Find unused vocabulary (never or rarely used)
  const unusedTerms: string[] = [];
  for (const [term, count] of vocabularyUsage) {
    if (count === 0) {
      unusedTerms.push(term);
    }
  }

  if (unusedTerms.length > vocabulary.length * 0.5) {
    suggestions.push({
      type: 'voice_element',
      target: 'vocabulary',
      currentValue: vocabulary,
      suggestedValue: vocabulary.filter((t) => !unusedTerms.includes(t)),
      reason: `${unusedTerms.length} vocabulary terms are unused - consider replacing with more natural phrases`,
      confidence: 0.5,
    });
  }

  return suggestions;
}

// =============================================================================
// Trait Adjustment
// =============================================================================

/**
 * Suggest trait adjustments based on persona and memory analysis.
 *
 * Generates human-friendly suggestions like:
 * - "More direct (you seem to prefer quick answers)"
 * - "Less formal (you use casual language)"
 *
 * @param persona - The current persona
 * @param memories - Memory records to analyze
 * @returns Array of trait adjustment suggestions
 */
export function suggestTraitAdjustments(
  persona: ConciergePersona,
  memories: MemoryRecord[]
): EvolutionSuggestion[] {
  const suggestions: EvolutionSuggestion[] = [];
  const constraints = FACTION_CONSTRAINTS[persona.faction];

  // Analyze preferences from memories
  const preferences = analyzePreferencesFromMemories(memories);

  // Directness preference
  if (preferences.wantsDirectness && persona.traits.directness < 8) {
    const constraint = constraints.directness;
    const maxAllowed = constraint?.max ?? 10;
    const suggested = Math.min(maxAllowed, persona.traits.directness + 2);

    if (suggested > persona.traits.directness) {
      suggestions.push({
        type: 'trait_adjustment',
        target: 'directness',
        currentValue: persona.traits.directness,
        suggestedValue: suggested,
        reason: 'More direct (you seem to prefer quick answers)',
        confidence: preferences.directnessConfidence,
      });
    }
  }

  // Formality preference
  if (preferences.wantsCasual && persona.traits.formality > 3) {
    const constraint = constraints.formality;
    const minAllowed = constraint?.min ?? 1;
    const suggested = Math.max(minAllowed, persona.traits.formality - 2);

    if (suggested < persona.traits.formality) {
      suggestions.push({
        type: 'trait_adjustment',
        target: 'formality',
        currentValue: persona.traits.formality,
        suggestedValue: suggested,
        reason: 'Less formal (you use casual language)',
        confidence: preferences.formalityConfidence,
      });
    }
  }

  // Humor preference
  if (preferences.appreciatesHumor && persona.traits.humor < 7) {
    const constraint = constraints.humor;
    const maxAllowed = constraint?.max ?? 10;
    const suggested = Math.min(maxAllowed, persona.traits.humor + 2);

    if (suggested > persona.traits.humor) {
      suggestions.push({
        type: 'trait_adjustment',
        target: 'humor',
        currentValue: persona.traits.humor,
        suggestedValue: suggested,
        reason: 'More humor (you respond positively to lighter moments)',
        confidence: preferences.humorConfidence,
      });
    }
  }

  // Warmth based on relationship building
  if (preferences.buildingRapport && persona.traits.warmth < 8) {
    const constraint = constraints.warmth;
    const maxAllowed = constraint?.max ?? 10;
    const suggested = Math.min(maxAllowed, persona.traits.warmth + 1);

    if (suggested > persona.traits.warmth) {
      suggestions.push({
        type: 'trait_adjustment',
        target: 'warmth',
        currentValue: persona.traits.warmth,
        suggestedValue: suggested,
        reason: 'Warmer tone (relationship is developing positively)',
        confidence: preferences.rapportConfidence,
      });
    }
  }

  return suggestions;
}

/**
 * Analyze memories to infer user preferences.
 */
function analyzePreferencesFromMemories(memories: MemoryRecord[]): {
  wantsDirectness: boolean;
  directnessConfidence: number;
  wantsCasual: boolean;
  formalityConfidence: number;
  appreciatesHumor: boolean;
  humorConfidence: number;
  buildingRapport: boolean;
  rapportConfidence: number;
} {
  const corrections = memories.filter((m) => m.type === 'correction');
  const feedback = memories.filter((m) => m.type === 'feedback');
  const preferences = memories.filter((m) => m.type === 'preference');

  // Check corrections for directness signals
  let directnessSignals = 0;
  let casualSignals = 0;
  let humorSignals = 0;

  for (const c of corrections) {
    const content = c.content.toLowerCase();
    if (content.includes('direct') || content.includes('blunt') || content.includes('just say')) {
      directnessSignals++;
    }
    if (content.includes('casual') || content.includes('less formal') || content.includes('loosen')) {
      casualSignals++;
    }
    if (content.includes('funnier') || content.includes('joke') || content.includes('lighter')) {
      humorSignals++;
    }
  }

  // Check preferences for stored signals
  for (const p of preferences) {
    const key = p.metadata.key as string;
    const value = p.metadata.value as string;

    if (key === 'directness' && value === 'more') directnessSignals++;
    if (key === 'formality' && value === 'less') casualSignals++;
    if (key === 'humor' && (value === 'more' || value === 'positive')) humorSignals++;
  }

  // Check feedback for rapport building
  const positiveFeedback = feedback.filter((f) => f.metadata.sentiment === 'positive');
  const buildingRapport = positiveFeedback.length >= 5;

  return {
    wantsDirectness: directnessSignals >= 2,
    directnessConfidence: Math.min(0.9, 0.4 + directnessSignals * 0.15),
    wantsCasual: casualSignals >= 2,
    formalityConfidence: Math.min(0.9, 0.4 + casualSignals * 0.15),
    appreciatesHumor: humorSignals >= 2,
    humorConfidence: Math.min(0.9, 0.4 + humorSignals * 0.15),
    buildingRapport,
    rapportConfidence: Math.min(0.8, 0.3 + positiveFeedback.length * 0.05),
  };
}

// =============================================================================
// Shared Experiences
// =============================================================================

/**
 * Synthesize shared experiences from permanent event memories.
 *
 * Extracts significant events that can be referenced in future conversations
 * to build the sense of a shared history.
 *
 * @param memories - Memory records to analyze
 * @returns Array of shareable experience strings
 */
export function synthesizeSharedExperiences(memories: MemoryRecord[]): string[] {
  const experiences: string[] = [];

  // Get permanent event memories
  const permanentEvents = memories.filter(
    (m) => m.type === 'event' && m.metadata.persistence === 'permanent'
  );

  // Sort by weight (most impactful first)
  permanentEvents.sort((a, b) => b.weight - a.weight);

  // Take top experiences
  const topEvents = permanentEvents.slice(0, 10);

  for (const event of topEvents) {
    // Format based on event type
    const eventType = event.metadata.eventType as string;
    const impact = event.metadata.impact as string;

    let experience = event.content;

    // Make experiences more conversational
    if (eventType === 'quest_complete') {
      experience = `We ${event.content.toLowerCase()}`;
    } else if (eventType === 'shared_danger') {
      experience = `That time we ${event.content.toLowerCase()}`;
    } else if (eventType === 'milestone') {
      experience = `When you ${event.content.toLowerCase()}`;
    } else if (eventType === 'major_decision') {
      experience = `I was there when you ${event.content.toLowerCase()}`;
    }

    // Add impact flavor
    if (impact === 'positive' && !experience.includes('together')) {
      experience += ' - a good memory';
    }

    experiences.push(experience);
  }

  return experiences;
}

// =============================================================================
// Vocabulary Generation
// =============================================================================

/**
 * Generate new vocabulary suggestions from player language patterns.
 *
 * Analyzes the player's speech patterns to find characteristic phrases
 * the concierge could adopt to mirror communication style.
 *
 * @param memories - Memory records containing interaction content
 * @returns Array of suggested vocabulary terms
 */
export function generateNewVocabulary(memories: MemoryRecord[]): string[] {
  const vocabulary: string[] = [];
  const interactions = memories.filter((m) => m.type === 'interaction');

  if (interactions.length < 20) {
    return vocabulary; // Need sufficient data
  }

  // Track phrase frequencies
  const phraseFrequency: Map<string, number> = new Map();

  // Common phrases to detect
  const commonPhrases = [
    'sounds good',
    'got it',
    'makes sense',
    'fair enough',
    'no worries',
    'all good',
    'let\'s do it',
    'on it',
    'roger that',
    'copy that',
    'understood',
    'perfect',
    'awesome',
    'nice',
    'cool',
    'sweet',
  ];

  for (const interaction of interactions) {
    const content = interaction.content.toLowerCase();

    for (const phrase of commonPhrases) {
      if (content.includes(phrase)) {
        phraseFrequency.set(phrase, (phraseFrequency.get(phrase) ?? 0) + 1);
      }
    }

    // Detect repeated short expressions (2-4 words)
    const words = content.split(/\s+/);
    for (let i = 0; i < words.length - 1; i++) {
      const twoWord = `${words[i]} ${words[i + 1]}`;
      if (twoWord.length > 4 && twoWord.length < 20) {
        phraseFrequency.set(twoWord, (phraseFrequency.get(twoWord) ?? 0) + 1);
      }
    }
  }

  // Get phrases used 3+ times
  const frequentPhrases = Array.from(phraseFrequency.entries())
    .filter(([_, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([phrase]) => phrase);

  vocabulary.push(...frequentPhrases);

  return vocabulary;
}

// =============================================================================
// Consistency Validation
// =============================================================================

/**
 * Validate character consistency between persona definition and recent outputs.
 *
 * Checks for drift from the persona's defined traits and voice, flagging
 * any inconsistencies that may have developed over time.
 *
 * @param persona - The persona definition
 * @param recentOutputs - Recent concierge outputs to analyze
 * @returns Consistency report with findings and corrections
 */
export function validateCharacterConsistency(
  persona: ConciergePersona,
  recentOutputs: string[]
): ConsistencyReport {
  const driftDetected: DriftInstance[] = [];
  const corrections: EvolutionSuggestion[] = [];

  if (recentOutputs.length === 0) {
    return {
      isConsistent: true,
      score: 1.0,
      driftDetected: [],
      corrections: [],
      analyzedAt: new Date(),
    };
  }

  // Analyze formality drift
  const formalityDrift = checkFormalityDrift(persona, recentOutputs);
  if (formalityDrift) {
    driftDetected.push(formalityDrift);
  }

  // Analyze tone drift
  const toneDrift = checkToneDrift(persona, recentOutputs);
  if (toneDrift) {
    driftDetected.push(toneDrift);
  }

  // Analyze vocabulary usage
  const vocabDrift = checkVocabularyDrift(persona, recentOutputs);
  if (vocabDrift) {
    driftDetected.push(vocabDrift);
  }

  // Analyze persona boundary violations
  const boundaryDrift = checkBoundaryViolations(persona, recentOutputs);
  if (boundaryDrift) {
    driftDetected.push(boundaryDrift);
  }

  // Generate corrections for detected drift
  for (const drift of driftDetected) {
    if (drift.severity > 0.5) {
      corrections.push({
        type: 'style_change',
        target: drift.aspect,
        currentValue: 'drifted',
        suggestedValue: 'restore_original',
        reason: drift.description,
        confidence: drift.severity,
      });
    }
  }

  // Calculate overall consistency score
  const totalSeverity = driftDetected.reduce((sum, d) => sum + d.severity, 0);
  const maxPossibleSeverity = 4; // One for each aspect
  const score = Math.max(0, 1 - totalSeverity / maxPossibleSeverity);

  return {
    isConsistent: score > 0.7,
    score,
    driftDetected,
    corrections,
    analyzedAt: new Date(),
  };
}

/**
 * Check for formality drift in recent outputs.
 */
function checkFormalityDrift(
  persona: ConciergePersona,
  outputs: string[]
): DriftInstance | null {
  const expectedFormality = persona.traits.formality;

  // Indicators of different formality levels
  const formalIndicators = ['shall', 'indeed', 'furthermore', 'regarding', 'hereby'];
  const informalIndicators = ['gonna', 'wanna', 'gotta', 'yeah', 'nope', 'kinda', 'sorta'];

  let formalCount = 0;
  let informalCount = 0;
  let sampleOutput = '';

  for (const output of outputs) {
    const lower = output.toLowerCase();
    for (const indicator of formalIndicators) {
      if (lower.includes(indicator)) {
        formalCount++;
        if (!sampleOutput) sampleOutput = output.slice(0, 100);
      }
    }
    for (const indicator of informalIndicators) {
      if (lower.includes(indicator)) {
        informalCount++;
        if (!sampleOutput) sampleOutput = output.slice(0, 100);
      }
    }
  }

  // Expected: high formality (>6) should have more formal indicators
  // Expected: low formality (<5) should have more informal indicators
  const total = formalCount + informalCount;
  if (total < 3) return null; // Not enough data

  const formalRatio = formalCount / total;

  if (expectedFormality > 6 && formalRatio < 0.3) {
    return {
      aspect: 'formality',
      description: 'Output is too casual for the persona\'s formality level',
      severity: 0.6,
      example: sampleOutput,
    };
  }

  if (expectedFormality < 5 && formalRatio > 0.7) {
    return {
      aspect: 'formality',
      description: 'Output is too formal for the persona\'s casual nature',
      severity: 0.6,
      example: sampleOutput,
    };
  }

  return null;
}

/**
 * Check for tone drift (warmth/directness).
 */
function checkToneDrift(
  persona: ConciergePersona,
  outputs: string[]
): DriftInstance | null {
  const expectedWarmth = persona.traits.warmth;
  const expectedDirectness = persona.traits.directness;

  // Warmth indicators
  const warmIndicators = ['happy to', 'glad', 'wonderful', 'friend', 'appreciate', 'care'];
  const coldIndicators = ['merely', 'simply', 'irrelevant', 'unnecessary', 'efficient'];

  let warmCount = 0;
  let coldCount = 0;

  for (const output of outputs) {
    const lower = output.toLowerCase();
    for (const indicator of warmIndicators) {
      if (lower.includes(indicator)) warmCount++;
    }
    for (const indicator of coldIndicators) {
      if (lower.includes(indicator)) coldCount++;
    }
  }

  const total = warmCount + coldCount;
  if (total < 3) return null;

  const warmRatio = warmCount / total;

  if (expectedWarmth > 6 && warmRatio < 0.3) {
    return {
      aspect: 'tone',
      description: 'Output feels colder than the persona\'s warmth level suggests',
      severity: 0.5,
    };
  }

  if (expectedWarmth < 4 && warmRatio > 0.7) {
    return {
      aspect: 'tone',
      description: 'Output is warmer than the persona\'s professional distance',
      severity: 0.5,
    };
  }

  return null;
}

/**
 * Check for vocabulary drift (using persona vocabulary).
 */
function checkVocabularyDrift(
  persona: ConciergePersona,
  outputs: string[]
): DriftInstance | null {
  const vocabulary = persona.voice.vocabulary;
  if (vocabulary.length === 0) return null;

  let vocabUsageCount = 0;
  const combinedOutput = outputs.join(' ').toLowerCase();

  for (const term of vocabulary) {
    if (combinedOutput.includes(term.toLowerCase())) {
      vocabUsageCount++;
    }
  }

  const usageRatio = vocabUsageCount / vocabulary.length;

  // If less than 10% of vocabulary is being used, that's drift
  if (usageRatio < 0.1 && outputs.length > 10) {
    return {
      aspect: 'vocabulary',
      description: 'Character vocabulary is underutilized in recent outputs',
      severity: 0.4,
    };
  }

  return null;
}

/**
 * Check for persona boundary violations.
 */
function checkBoundaryViolations(
  persona: ConciergePersona,
  outputs: string[]
): DriftInstance | null {
  const limitations = persona.role.limitations;

  // Check if outputs reference doing things the persona shouldn't
  for (const output of outputs) {
    const lower = output.toLowerCase();

    for (const limitation of limitations) {
      // Simple keyword matching - could be more sophisticated
      const keywords = limitation.toLowerCase().split(' ').filter((w) => w.length > 4);
      const matchCount = keywords.filter((k) => lower.includes(k)).length;

      if (matchCount >= 2) {
        return {
          aspect: 'persona_boundary',
          description: `Output may violate limitation: "${limitation}"`,
          severity: 0.7,
          example: output.slice(0, 100),
        };
      }
    }
  }

  return null;
}

// =============================================================================
// Evolution Cycle
// =============================================================================

/**
 * Run a complete evolution cycle for the active persona.
 *
 * This is the main entry point that orchestrates all evolution analyses:
 * 1. Analyzes interaction patterns
 * 2. Suggests trait adjustments
 * 3. Synthesizes shared experiences
 * 4. Generates new vocabulary
 * 5. Validates character consistency
 *
 * @returns Complete evolution cycle result
 */
export async function runEvolutionCycle(): Promise<EvolutionCycleResult> {
  const activeState = getActivePersona();

  if (!activeState) {
    return {
      interactionSuggestions: [],
      traitSuggestions: [],
      newExperiences: [],
      newVocabulary: [],
      consistencyReport: null,
      cycleTimestamp: new Date(),
    };
  }

  const persona = activeState.persona;

  // Get all memories for analysis
  const allMemories = await getMemories();
  const recentMemories = allMemories.slice(0, 100); // Last 100 memories

  // 1. Analyze interaction patterns
  const interactionSuggestions = analyzeInteractionPatterns(recentMemories);

  // 2. Suggest trait adjustments
  const traitSuggestions = suggestTraitAdjustments(persona, recentMemories);

  // 3. Synthesize shared experiences
  const permanentMemories = await getPermanentMemories();
  const newExperiences = synthesizeSharedExperiences(permanentMemories);

  // 4. Generate new vocabulary
  const newVocabulary = generateNewVocabulary(recentMemories);

  // 5. Validate consistency (using recent interaction contents as proxy for outputs)
  const recentInteractions = recentMemories
    .filter((m: any) => m.type === 'interaction')
    .slice(0, 20)
    .map((m: any) => m.content);
  const consistencyReport = validateCharacterConsistency(persona, recentInteractions);

  return {
    interactionSuggestions,
    traitSuggestions,
    newExperiences,
    newVocabulary,
    consistencyReport,
    cycleTimestamp: new Date(),
  };
}

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Apply an evolution suggestion to the persona.
 *
 * Note: This modifies the persona in-place. The caller should persist changes.
 *
 * @param persona - Persona to modify
 * @param suggestion - Suggestion to apply
 * @returns Whether the suggestion was applied
 */
export function applySuggestion(
  persona: ConciergePersona,
  suggestion: EvolutionSuggestion
): boolean {
  const constraints = FACTION_CONSTRAINTS[persona.faction];

  switch (suggestion.type) {
    case 'trait_adjustment': {
      const traitName = suggestion.target as keyof PersonaTraits;
      if (!(traitName in persona.traits)) return false;

      let newValue = suggestion.suggestedValue as number;
      const constraint = constraints[traitName];

      // Apply constraints
      if (constraint?.min !== undefined) {
        newValue = Math.max(constraint.min, newValue);
      }
      if (constraint?.max !== undefined) {
        newValue = Math.min(constraint.max, newValue);
      }

      // Clamp to 1-10
      newValue = Math.max(1, Math.min(10, newValue));

      persona.traits[traitName] = newValue;
      return true;
    }

    case 'vocabulary_addition': {
      const newTerms = suggestion.suggestedValue as string[];
      if (!Array.isArray(newTerms)) return false;

      for (const term of newTerms) {
        if (!persona.voice.vocabulary.includes(term)) {
          persona.voice.vocabulary.push(term);
        }
      }

      // Keep vocabulary to reasonable size
      if (persona.voice.vocabulary.length > 20) {
        persona.voice.vocabulary = persona.voice.vocabulary.slice(-20);
      }

      return true;
    }

    case 'voice_element': {
      if (suggestion.target === 'vocabulary') {
        const newVocab = suggestion.suggestedValue as string[];
        if (Array.isArray(newVocab)) {
          persona.voice.vocabulary = newVocab;
          return true;
        }
      }
      return false;
    }

    default:
      return false;
  }
}

/**
 * Get high-confidence suggestions from an evolution cycle result.
 *
 * @param result - Evolution cycle result
 * @param minConfidence - Minimum confidence threshold (default 0.6)
 * @returns Array of high-confidence suggestions
 */
export function getHighConfidenceSuggestions(
  result: EvolutionCycleResult,
  minConfidence: number = 0.6
): EvolutionSuggestion[] {
  const allSuggestions = [
    ...result.interactionSuggestions,
    ...result.traitSuggestions,
    ...(result.consistencyReport?.corrections ?? []),
  ];

  return allSuggestions.filter((s) => s.confidence >= minConfidence);
}

// =============================================================================
// Scheduled Evolution (Phase 2)
// =============================================================================

/**
 * Evolution cycle log entry.
 */
export interface EvolutionLogEntry {
  timestamp: Date;
  cycleResult: EvolutionCycleResult;
  appliedSuggestions: EvolutionSuggestion[];
  skippedSuggestions: EvolutionSuggestion[];
  personaSnapshot: {
    traits: Record<string, number>;
    vocabularyCount: number;
    experiencesCount: number;
  };
}

/**
 * In-memory log of evolution cycles.
 * TODO: Persist to database via Tauri command.
 */
const evolutionLog: EvolutionLogEntry[] = [];

/**
 * Last evolution cycle timestamp.
 */
let lastEvolutionTime: Date | null = null;

/**
 * Minimum interval between evolution cycles (in milliseconds).
 * Default: 15 minutes.
 */
const EVOLUTION_INTERVAL_MS = 15 * 60 * 1000;

/**
 * Check if enough time has passed for a new evolution cycle.
 */
export function shouldRunEvolution(): boolean {
  if (!lastEvolutionTime) return true;
  const elapsed = Date.now() - lastEvolutionTime.getTime();
  return elapsed >= EVOLUTION_INTERVAL_MS;
}

/**
 * Get time until next evolution cycle is due.
 */
export function getTimeUntilNextEvolution(): number {
  if (!lastEvolutionTime) return 0;
  const elapsed = Date.now() - lastEvolutionTime.getTime();
  return Math.max(0, EVOLUTION_INTERVAL_MS - elapsed);
}

/**
 * Run a scheduled evolution cycle with automatic suggestion application.
 *
 * This is the main entry point for periodic evolution. It:
 * 1. Checks if enough time has passed
 * 2. Runs the evolution cycle
 * 3. Applies high-confidence suggestions automatically
 * 4. Logs the results
 *
 * @param forceRun - Run even if interval hasn't elapsed
 * @param autoApplyThreshold - Confidence threshold for auto-applying suggestions (default 0.7)
 * @returns Evolution log entry, or null if skipped
 */
export async function runScheduledEvolution(
  forceRun: boolean = false,
  autoApplyThreshold: number = 0.7
): Promise<EvolutionLogEntry | null> {
  // Check interval
  if (!forceRun && !shouldRunEvolution()) {
    return null;
  }

  const activeState = getActivePersona();
  if (!activeState) {
    console.warn('No active persona for evolution');
    return null;
  }

  // Run the evolution cycle
  const cycleResult = await runEvolutionCycle();

  // Get high-confidence suggestions
  const allSuggestions = getHighConfidenceSuggestions(cycleResult, autoApplyThreshold);

  // Apply suggestions and track results
  const appliedSuggestions: EvolutionSuggestion[] = [];
  const skippedSuggestions: EvolutionSuggestion[] = [];

  for (const suggestion of allSuggestions) {
    const applied = applySuggestion(activeState.persona, suggestion);
    if (applied) {
      appliedSuggestions.push(suggestion);
    } else {
      skippedSuggestions.push(suggestion);
    }
  }

  // Create log entry
  const logEntry: EvolutionLogEntry = {
    timestamp: new Date(),
    cycleResult,
    appliedSuggestions,
    skippedSuggestions,
    personaSnapshot: {
      traits: { ...activeState.persona.traits },
      vocabularyCount: activeState.persona.voice.vocabulary.length,
      experiencesCount: activeState.persona.relationship.sharedExperiences.length,
    },
  };

  // Store in log
  evolutionLog.push(logEntry);
  if (evolutionLog.length > 100) {
    evolutionLog.shift(); // Keep last 100 entries
  }

  // Update last evolution time
  lastEvolutionTime = new Date();

  // Log summary
  console.log(`[Evolution] Cycle complete:`, {
    suggestions: allSuggestions.length,
    applied: appliedSuggestions.length,
    skipped: skippedSuggestions.length,
    consistencyScore: cycleResult.consistencyReport?.score ?? 'N/A',
  });

  return logEntry;
}

/**
 * Get the evolution log.
 */
export function getEvolutionLog(): EvolutionLogEntry[] {
  return [...evolutionLog];
}

/**
 * Get the last evolution entry.
 */
export function getLastEvolution(): EvolutionLogEntry | null {
  return evolutionLog.length > 0 ? evolutionLog[evolutionLog.length - 1] : null;
}

/**
 * Generate a summary of recent evolution activity.
 * Useful for briefings and status reports.
 */
export function getEvolutionSummary(): string {
  const last = getLastEvolution();
  if (!last) {
    return 'No evolution cycles have run yet.';
  }

  const timeSince = Math.round((Date.now() - last.timestamp.getTime()) / 60000);
  const nextIn = Math.round(getTimeUntilNextEvolution() / 60000);

  let summary = `Last evolution: ${timeSince}m ago`;

  if (last.appliedSuggestions.length > 0) {
    summary += `\nApplied ${last.appliedSuggestions.length} adjustments:`;
    for (const s of last.appliedSuggestions.slice(0, 3)) {
      summary += `\n  - ${s.reason}`;
    }
  }

  if (last.cycleResult.consistencyReport) {
    const score = Math.round(last.cycleResult.consistencyReport.score * 100);
    summary += `\nConsistency: ${score}%`;
  }

  if (nextIn > 0) {
    summary += `\nNext cycle: ${nextIn}m`;
  }

  return summary;
}

// =============================================================================
// Exports
// =============================================================================

export default {
  // Pattern analysis
  analyzeInteractionPatterns,

  // Trait adjustments
  suggestTraitAdjustments,

  // Shared experiences
  synthesizeSharedExperiences,

  // Vocabulary generation
  generateNewVocabulary,

  // Consistency validation
  validateCharacterConsistency,

  // Main entry point
  runEvolutionCycle,

  // Utilities
  applySuggestion,
  getHighConfidenceSuggestions,

  // Scheduled evolution (Phase 2)
  shouldRunEvolution,
  getTimeUntilNextEvolution,
  runScheduledEvolution,
  getEvolutionLog,
  getLastEvolution,
  getEvolutionSummary,
};
