/**
 * Persona Sculpture System
 *
 * Interactive and procedural persona refinement. Supports:
 * - Guided mode: Step-by-step walkthrough with prompts
 * - Freeform mode: Direct natural language adjustments
 * - AI-assisted mode: Background agent suggests refinements
 */

import type {
  ConciergePersona,
  PersonaTraits,
  BriefingStyle,
  SculptureAdjustment,
  SculptureSession,
  PersonaPreferences,
} from '../../types/persona';
import { getActivePersona, updatePreferences, adjustTrait, customizeIdentity } from './personaLoader';

// Active sculpture session
let activeSession: SculptureSession | null = null;

/**
 * Guided sculpture prompts - questions to walk through persona refinement.
 */
const GUIDED_PROMPTS = {
  briefingStyle: {
    question: "How should I deliver updates to you?",
    options: [
      { value: 'conversational', label: "Talk to me naturally, but highlight the key stuff I can scan" },
      { value: 'tactical', label: "Just bullets. Fast and clean." },
      { value: 'narrative', label: "Tell me the story. I like context." },
      { value: 'minimal', label: "Data only. Skip the personality." },
    ],
  },
  formality: {
    question: "How should I talk to you?",
    options: [
      { value: 2, label: "Like we grew up together. Casual, real." },
      { value: 5, label: "Professional but not stiff." },
      { value: 8, label: "Keep it formal. This is business." },
    ],
  },
  warmth: {
    question: "What's our relationship like?",
    options: [
      { value: 2, label: "Strictly professional. No personal stuff." },
      { value: 5, label: "Friendly colleagues. We get along." },
      { value: 8, label: "We've been through it together. You trust me." },
    ],
  },
  directness: {
    question: "How do you want me to deliver bad news?",
    options: [
      { value: 3, label: "Ease into it. Give me context first." },
      { value: 6, label: "Be clear, but don't be harsh." },
      { value: 9, label: "Just say it. Don't soften anything." },
    ],
  },
  humor: {
    question: "Should I crack jokes?",
    options: [
      { value: 2, label: "This is serious work. Stay focused." },
      { value: 5, label: "Occasional wit is fine. Don't force it." },
      { value: 8, label: "Yeah, keep it light when you can." },
    ],
  },
  identity: {
    question: "What should I call myself?",
    type: 'input',
    fields: ['name', 'title'],
  },
};

/**
 * Start a new sculpture session.
 */
export function startSculptureSession(
  mode: 'guided' | 'freeform' | 'ai-assisted' = 'guided'
): SculptureSession {
  const persona = getActivePersona();
  if (!persona) {
    throw new Error('No active persona to sculpt');
  }

  activeSession = {
    id: `sculpt_${Date.now()}`,
    personaId: persona.personaId,
    startedAt: new Date(),
    adjustments: [],
    mode,
    status: 'active',
  };

  return activeSession;
}

/**
 * Get the current sculpture session.
 */
export function getSculptureSession(): SculptureSession | null {
  return activeSession;
}

/**
 * Get the next guided prompt based on what's been adjusted.
 */
export function getNextGuidedPrompt(): {
  key: string;
  prompt: typeof GUIDED_PROMPTS[keyof typeof GUIDED_PROMPTS];
} | null {
  if (!activeSession || activeSession.mode !== 'guided') {
    return null;
  }

  const adjustedKeys = new Set(activeSession.adjustments.map(a => a.target));
  const promptOrder = ['briefingStyle', 'formality', 'warmth', 'directness', 'humor', 'identity'];

  for (const key of promptOrder) {
    if (!adjustedKeys.has(key)) {
      return { key, prompt: GUIDED_PROMPTS[key as keyof typeof GUIDED_PROMPTS] };
    }
  }

  return null; // All prompts completed
}

/**
 * Apply a sculpture adjustment.
 */
export function applySculptureAdjustment(
  type: SculptureAdjustment['type'],
  target: string,
  value: unknown,
  source: SculptureAdjustment['source'] = 'user',
  reason?: string
): SculptureAdjustment {
  const adjustment: SculptureAdjustment = {
    type,
    target,
    value,
    source,
    reason,
    timestamp: new Date(),
  };

  // Apply the actual change
  switch (type) {
    case 'trait':
      if (typeof value === 'number') {
        const currentPersona = getActivePersona();
        if (currentPersona) {
          const current = currentPersona.persona.traits[target as keyof PersonaTraits];
          const delta = value - current;
          adjustTrait(target as keyof PersonaTraits, delta);
        }
      }
      break;

    case 'style':
      if (target === 'briefingStyle') {
        updatePreferences({ briefingStyle: value as BriefingStyle });
      }
      break;

    case 'identity':
      if (target === 'name' || target === 'title') {
        customizeIdentity(
          target === 'name' ? value as string : undefined,
          target === 'title' ? value as string : undefined
        );
      }
      break;
  }

  // Track in session
  if (activeSession) {
    activeSession.adjustments.push(adjustment);
  }

  return adjustment;
}

/**
 * Parse natural language sculpture commands.
 */
export function parseNaturalSculptureCommand(input: string): SculptureAdjustment | null {
  const lower = input.toLowerCase();

  // Briefing style
  if (lower.includes('bullet') || lower.includes('scan') || lower.includes('quick')) {
    return {
      type: 'style',
      target: 'briefingStyle',
      value: 'conversational',
      source: 'user',
      reason: input,
      timestamp: new Date(),
    };
  }
  if (lower.includes('just data') || lower.includes('minimal') || lower.includes('no fluff')) {
    return {
      type: 'style',
      target: 'briefingStyle',
      value: 'minimal',
      source: 'user',
      reason: input,
      timestamp: new Date(),
    };
  }

  // Formality
  if (lower.includes('more casual') || lower.includes('less formal') || lower.includes('loosen up')) {
    return {
      type: 'trait',
      target: 'formality',
      value: -2, // Delta
      source: 'user',
      reason: input,
      timestamp: new Date(),
    };
  }
  if (lower.includes('more formal') || lower.includes('professional')) {
    return {
      type: 'trait',
      target: 'formality',
      value: 2,
      source: 'user',
      reason: input,
      timestamp: new Date(),
    };
  }

  // Directness
  if (lower.includes('be blunt') || lower.includes('just say it') || lower.includes('direct')) {
    return {
      type: 'trait',
      target: 'directness',
      value: 2,
      source: 'user',
      reason: input,
      timestamp: new Date(),
    };
  }
  if (lower.includes('softer') || lower.includes('gentle') || lower.includes('ease into')) {
    return {
      type: 'trait',
      target: 'directness',
      value: -2,
      source: 'user',
      reason: input,
      timestamp: new Date(),
    };
  }

  // Humor
  if (lower.includes('more jokes') || lower.includes('lighter') || lower.includes('funny')) {
    return {
      type: 'trait',
      target: 'humor',
      value: 2,
      source: 'user',
      reason: input,
      timestamp: new Date(),
    };
  }
  if (lower.includes('serious') || lower.includes('no jokes') || lower.includes('focus')) {
    return {
      type: 'trait',
      target: 'humor',
      value: -2,
      source: 'user',
      reason: input,
      timestamp: new Date(),
    };
  }

  // Name changes
  const callMeMatch = input.match(/call (?:me|yourself) ["\']?(\w+)["\']?/i);
  if (callMeMatch) {
    return {
      type: 'identity',
      target: 'name',
      value: callMeMatch[1],
      source: 'user',
      reason: input,
      timestamp: new Date(),
    };
  }

  return null;
}

/**
 * Complete the sculpture session and return summary.
 */
export function completeSculptureSession(): {
  session: SculptureSession;
  summary: string;
} {
  if (!activeSession) {
    throw new Error('No active sculpture session');
  }

  activeSession.status = 'completed';

  const summary = generateSessionSummary(activeSession);
  const completed = { ...activeSession };
  activeSession = null;

  return { session: completed, summary };
}

/**
 * Cancel the current sculpture session.
 */
export function cancelSculptureSession(): void {
  if (activeSession) {
    activeSession.status = 'cancelled';
    activeSession = null;
  }
}

/**
 * Generate a summary of sculpture changes.
 */
function generateSessionSummary(session: SculptureSession): string {
  if (session.adjustments.length === 0) {
    return "No changes made.";
  }

  const changes: string[] = [];

  for (const adj of session.adjustments) {
    switch (adj.type) {
      case 'trait':
        changes.push(`Adjusted ${adj.target} to ${adj.value}`);
        break;
      case 'style':
        changes.push(`Set ${adj.target} to "${adj.value}"`);
        break;
      case 'identity':
        changes.push(`Changed ${adj.target} to "${adj.value}"`);
        break;
    }
  }

  return `Made ${changes.length} adjustment(s):\n${changes.map(c => `- ${c}`).join('\n')}`;
}

/**
 * Generate sculpture mode entry message (in character).
 */
export function getSculptureModeIntro(personaName: string, mode: string): string {
  if (mode === 'guided') {
    return `Alright, let's dial this in. I'll ask you a few questions about how you want me to operate. Answer honestly — this is about making sure I'm useful to you, not about hurting my feelings.\n\nReady?`;
  }

  if (mode === 'freeform') {
    return `Sculpture mode. Tell me what to change — how I talk, how I deliver info, what to call myself. Say "done" when you're finished.\n\nWhat do you want to adjust?`;
  }

  if (mode === 'ai-assisted') {
    return `I'll watch how we work together and suggest adjustments over time. You can accept, reject, or tweak anything I propose.\n\nFor now, just work normally. I'll flag suggestions when I spot patterns.`;
  }

  return `Sculpture mode active. What do you want to change?`;
}

export default {
  startSculptureSession,
  getSculptureSession,
  getNextGuidedPrompt,
  applySculptureAdjustment,
  parseNaturalSculptureCommand,
  completeSculptureSession,
  cancelSculptureSession,
  getSculptureModeIntro,
};
