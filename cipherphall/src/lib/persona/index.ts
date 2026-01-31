/**
 * Concierge Persona System
 *
 * Dynamic AI character framework for faction-aware, relationship-building
 * concierge interactions.
 *
 * @example
 * ```typescript
 * import { loadFactionPersona, setActivePersona, getActivePrompt } from './persona';
 *
 * // Load uprising persona
 * const kira = await loadFactionPersona('uprising');
 *
 * // Activate it
 * await setActivePersona(kira.id);
 *
 * // Get system prompt for Claude/Codex
 * const prompt = getActivePrompt();
 * ```
 */

export * from './promptBuilder';
export * from './personaLoader';
export * from './sculpture';
export * from './conciergeQueue';
export * from './asyncThinking';
export * from './memoryTracker';
export * from './preferenceEngine';
export * from './factionConstraints';
export * from './evolutionAgent';
export * from './backstoryGenerator';
export * from './sculptingInterpreter';
export type * from '../../types/persona';
