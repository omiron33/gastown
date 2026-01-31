/**
 * Persona Loader
 *
 * Loads, switches, and manages concierge personas. Handles the active
 * persona state and coordinates with the prompt builder.
 */

import type {
  ConciergePersona,
  FactionId,
  ActivePersonaState,
  PersonaPreferences,
  PersonaMemory,
} from '../../types/persona';
import { FACTION_CONSTRAINTS } from '../../types/persona';
import { buildConciergePrompt, getThinkingPhrase } from './promptBuilder';

// In-memory cache of loaded personas
const personaCache: Map<string, ConciergePersona> = new Map();

// Current active persona state
let activeState: ActivePersonaState | null = null;

/**
 * Base persona templates bundled with the app.
 */
const BASE_PERSONAS: Record<FactionId, string> = {
  uprising: 'uprising-rebel',
  syndicate: 'syndicate-fixer',
  corporate: 'corporate-handler',
  solo: 'solo-construct',
};

/**
 * Special personas outside the faction system.
 * These are meta-level or custom personas like the boss's personal concierge.
 */
const SPECIAL_PERSONAS: string[] = [
  'personal-concierge', // The Fixer - boss's autonomous second-in-command
];

/**
 * Load a persona from assets or cache.
 */
export async function loadPersona(personaId: string): Promise<ConciergePersona> {
  // Check cache first
  if (personaCache.has(personaId)) {
    return personaCache.get(personaId)!;
  }

  // Try to load from assets
  try {
    // In browser/Vite context
    const module = await import(`../../../assets/personas/${personaId}.json`);
    const persona = module.default as ConciergePersona;
    personaCache.set(personaId, persona);
    return persona;
  } catch (e) {
    throw new Error(`Failed to load persona: ${personaId}`);
  }
}

/**
 * Load the default persona for a faction.
 */
export async function loadFactionPersona(faction: FactionId): Promise<ConciergePersona> {
  const personaId = BASE_PERSONAS[faction];
  return loadPersona(personaId);
}

/**
 * Get all available persona IDs (base + special).
 */
export function getAvailablePersonas(): string[] {
  return [...Object.values(BASE_PERSONAS), ...SPECIAL_PERSONAS];
}

/**
 * Get special/meta personas (outside faction system).
 */
export function getSpecialPersonas(): string[] {
  return [...SPECIAL_PERSONAS];
}

/**
 * Set the active persona for the current session.
 */
export async function setActivePersona(
  personaId: string,
  preferences?: PersonaPreferences,
  memories?: PersonaMemory[]
): Promise<ActivePersonaState> {
  const persona = await loadPersona(personaId);

  activeState = {
    personaId,
    persona,
    preferences: preferences ?? {
      preferredResponseLength: 'moderate',
      humorReception: 'neutral',
      formalityPreference: 'current',
      briefingStyle: 'conversational',
    },
    recentMemories: memories ?? [],
    lastInteraction: new Date(),
  };

  return activeState;
}

/**
 * Get the current active persona state.
 */
export function getActivePersona(): ActivePersonaState | null {
  return activeState;
}

/**
 * Update preferences for the active persona.
 */
export function updatePreferences(updates: Partial<PersonaPreferences>): void {
  if (!activeState) {
    throw new Error('No active persona');
  }

  activeState.preferences = {
    ...activeState.preferences,
    ...updates,
  };
}

/**
 * Add a memory to the active persona.
 */
export function addMemory(memory: Omit<PersonaMemory, 'id' | 'createdAt'>): PersonaMemory {
  if (!activeState) {
    throw new Error('No active persona');
  }

  const newMemory: PersonaMemory = {
    ...memory,
    id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date(),
  };

  activeState.recentMemories.unshift(newMemory);

  // Keep only most recent N memories in active state
  if (activeState.recentMemories.length > 20) {
    activeState.recentMemories = activeState.recentMemories.slice(0, 20);
  }

  return newMemory;
}

/**
 * Generate the system prompt for the active persona.
 */
export function getActivePrompt(): string {
  if (!activeState) {
    throw new Error('No active persona');
  }

  return buildConciergePrompt(
    activeState.persona,
    activeState.preferences,
    activeState.recentMemories
  );
}

/**
 * Get a character-appropriate "thinking" phrase for async operations.
 */
export function getActiveThinkingPhrase(): string {
  if (!activeState) {
    return 'Processing...';
  }

  return getThinkingPhrase(activeState.persona);
}

/**
 * Apply a trait adjustment within faction constraints.
 */
export function adjustTrait(
  traitName: keyof ConciergePersona['traits'],
  delta: number
): number {
  if (!activeState) {
    throw new Error('No active persona');
  }

  const faction = activeState.persona.faction;
  const constraints = FACTION_CONSTRAINTS[faction];
  const constraint = constraints[traitName];

  let newValue = activeState.persona.traits[traitName] + delta;

  // Clamp to 1-10
  newValue = Math.max(1, Math.min(10, newValue));

  // Apply faction constraints
  if (constraint?.min !== undefined) {
    newValue = Math.max(constraint.min, newValue);
  }
  if (constraint?.max !== undefined) {
    newValue = Math.min(constraint.max, newValue);
  }

  activeState.persona.traits[traitName] = newValue;
  return newValue;
}

/**
 * Customize the persona's name and title.
 */
export function customizeIdentity(name?: string, title?: string): void {
  if (!activeState) {
    throw new Error('No active persona');
  }

  if (name) {
    activeState.persona.name = name;
  }
  if (title) {
    activeState.persona.title = title;
  }
}

/**
 * Add a shared experience to the relationship.
 */
export function addSharedExperience(experience: string): void {
  if (!activeState) {
    throw new Error('No active persona');
  }

  activeState.persona.relationship.sharedExperiences.push(experience);

  // Keep last 10 experiences
  if (activeState.persona.relationship.sharedExperiences.length > 10) {
    activeState.persona.relationship.sharedExperiences =
      activeState.persona.relationship.sharedExperiences.slice(-10);
  }
}

/**
 * Adjust trust level.
 */
export function adjustTrust(delta: number): number {
  if (!activeState) {
    throw new Error('No active persona');
  }

  let newTrust = activeState.persona.relationship.trustLevel + delta;
  newTrust = Math.max(0, Math.min(100, newTrust));
  activeState.persona.relationship.trustLevel = newTrust;
  return newTrust;
}

/**
 * Export the current persona state for persistence.
 */
export function exportPersonaState(): {
  persona: ConciergePersona;
  preferences: PersonaPreferences;
  memories: PersonaMemory[];
} | null {
  if (!activeState) {
    return null;
  }

  return {
    persona: activeState.persona,
    preferences: activeState.preferences,
    memories: activeState.recentMemories,
  };
}

/**
 * Import a saved persona state.
 */
export function importPersonaState(state: {
  persona: ConciergePersona;
  preferences: PersonaPreferences;
  memories: PersonaMemory[];
}): void {
  activeState = {
    personaId: state.persona.id,
    persona: state.persona,
    preferences: state.preferences,
    recentMemories: state.memories,
    lastInteraction: new Date(),
  };

  personaCache.set(state.persona.id, state.persona);
}

/**
 * Game state concierge config (matches ProgressionView.concierge)
 */
export interface GameConciergeConfig {
  activePersonaId: string;
  briefingStyle?: 'conversational' | 'tactical' | 'narrative' | 'minimal';
  customName?: string;
  customTitle?: string;
}

/**
 * Initialize persona system from game state.
 *
 * Call this on game load to sync the persona system with persisted state.
 */
export async function initializeFromGameState(
  config: GameConciergeConfig | undefined
): Promise<ActivePersonaState | null> {
  if (!config) {
    return null;
  }

  try {
    const persona = await loadPersona(config.activePersonaId);

    // Apply customizations
    if (config.customName) {
      persona.name = config.customName;
    }
    if (config.customTitle) {
      persona.title = config.customTitle;
    }

    const preferences: PersonaPreferences = {
      preferredResponseLength: 'moderate',
      humorReception: 'neutral',
      formalityPreference: 'current',
      briefingStyle: config.briefingStyle ?? 'conversational',
      customName: config.customName,
      customTitle: config.customTitle,
    };

    return setActivePersona(config.activePersonaId, preferences);
  } catch (e) {
    console.error('Failed to initialize persona from game state:', e);
    return null;
  }
}

/**
 * Export current persona state to game state format.
 */
export function exportToGameState(): GameConciergeConfig | null {
  if (!activeState) {
    return null;
  }

  return {
    activePersonaId: activeState.personaId,
    briefingStyle: activeState.preferences.briefingStyle,
    customName: activeState.preferences.customName,
    customTitle: activeState.preferences.customTitle,
  };
}

export default {
  loadPersona,
  loadFactionPersona,
  getAvailablePersonas,
  getSpecialPersonas,
  setActivePersona,
  getActivePersona,
  updatePreferences,
  addMemory,
  getActivePrompt,
  getActiveThinkingPhrase,
  adjustTrait,
  customizeIdentity,
  addSharedExperience,
  adjustTrust,
  exportPersonaState,
  importPersonaState,
  initializeFromGameState,
  exportToGameState,
};
