/**
 * Concierge Queue - Persona-aware work queue integration
 *
 * Wraps the Tauri queue functions to automatically include the
 * active concierge persona's system prompt.
 */

import { queueVibe, queueAgentRun, swarmVibe } from '../../app/tauri/client';
import type {
  QueueVibeInput,
  QueueAgentRunInput,
  SwarmVibeInput,
} from '../../app/tauri/types';
import { getActivePrompt, getActivePersona } from './personaLoader';

/**
 * Queue a vibe with the active persona's system prompt.
 *
 * If no persona is active, queues without a system prompt.
 */
export async function queueConciergeVibe(
  input: Omit<QueueVibeInput, 'system_prompt'>
) {
  const activePersona = getActivePersona();

  const fullInput: QueueVibeInput = {
    ...input,
    system_prompt: activePersona ? getActivePrompt() : null,
  };

  return queueVibe(fullInput);
}

/**
 * Queue an agent run with the active persona's system prompt.
 *
 * If no persona is active, queues without a system prompt.
 */
export async function queueConciergeAgentRun(
  input: Omit<QueueAgentRunInput, 'system_prompt'>
) {
  const activePersona = getActivePersona();

  const fullInput: QueueAgentRunInput = {
    ...input,
    system_prompt: activePersona ? getActivePrompt() : null,
  };

  return queueAgentRun(fullInput);
}

/**
 * Queue swarm vibes with the active persona's system prompt.
 *
 * If no persona is active, queues without a system prompt.
 */
export async function swarmConciergeVibe(
  input: Omit<SwarmVibeInput, 'system_prompt'>
) {
  const activePersona = getActivePersona();

  const fullInput: SwarmVibeInput = {
    ...input,
    system_prompt: activePersona ? getActivePrompt() : null,
  };

  return swarmVibe(fullInput);
}

/**
 * Check if a concierge persona is currently active.
 */
export function hasConciergePersona(): boolean {
  return getActivePersona() !== null;
}

/**
 * Get the current concierge's name for display purposes.
 */
export function getConciergeDisplayName(): string | null {
  const persona = getActivePersona();
  return persona ? persona.persona.name : null;
}

/**
 * Get the current concierge's title for display purposes.
 */
export function getConciergeTitle(): string | null {
  const persona = getActivePersona();
  return persona ? persona.persona.title : null;
}

export default {
  queueConciergeVibe,
  queueConciergeAgentRun,
  swarmConciergeVibe,
  hasConciergePersona,
  getConciergeDisplayName,
  getConciergeTitle,
};
