/**
 * Concierge Persona System - Type Definitions
 *
 * Defines the structure for dynamic AI characters that serve as the player's
 * second-in-command. Personas adapt based on faction, relationship, and
 * player progression.
 */

export type FactionId = 'uprising' | 'syndicate' | 'corporate' | 'solo';

/**
 * Core personality traits on a 1-10 scale.
 * These drive the AI's communication style and behavior.
 */
export interface PersonaTraits {
  /** 1=casual banter, 10=rigid protocol */
  formality: number;
  /** 1=cold professional, 10=trusted friend */
  warmth: number;
  /** 1=euphemistic/diplomatic, 10=blunt/terse */
  directness: number;
  /** 1=deadly serious, 10=quippy/sarcastic */
  humor: number;
  /** 1=uncertain/bumbling, 10=hyper-competent */
  competence: number;
  /** 1=self-interested mercenary, 10=ride-or-die devotion */
  loyalty: number;
}

/**
 * Voice configuration - how the character speaks.
 */
export interface PersonaVoice {
  /** How they address the player: "Boss", "Partner", "Sir", etc. */
  greetings: string[];
  /** How they end messages: "Stay sharp", "That's the situation", etc. */
  signoffs: string[];
  /** Reactions to events: "Hell yeah!", "Acknowledged.", etc. */
  exclamations: string[];
  /** Characteristic words/phrases they use */
  vocabulary: string[];
}

/**
 * Relationship state - evolves over time through play.
 */
export interface PersonaRelationship {
  /** Backstory summary - how you know this character */
  history: string;
  /** Trust level 0-100, affects what they'll share/do */
  trustLevel: number;
  /** Key moments the character can reference */
  sharedExperiences: string[];
}

/**
 * What the concierge actually does in-game.
 */
export interface PersonaRole {
  /** What they're responsible for */
  responsibilities: string[];
  /** What they can't/won't do */
  limitations: string[];
  /** Areas of particular expertise */
  specialties: string[];
}

/**
 * Complete persona definition.
 */
export interface ConciergePersona {
  /** Unique identifier */
  id: string;
  /** Character name */
  name: string;
  /** Role title: "Handler", "Partner", "Fixer", etc. */
  title: string;
  /** Associated faction */
  faction: FactionId;
  /** Core personality traits */
  traits: PersonaTraits;
  /** Voice and communication style */
  voice: PersonaVoice;
  /** Relationship with player */
  relationship: PersonaRelationship;
  /** In-game role and capabilities */
  role: PersonaRole;
}

/**
 * Trait bounds for faction-specific constraints.
 */
export interface TraitBound {
  min?: number;
  max?: number;
}

export type TraitBounds = {
  [K in keyof PersonaTraits]?: TraitBound;
};

/**
 * Faction-specific trait constraints.
 * Each faction has personality guardrails.
 */
export const FACTION_CONSTRAINTS: Record<FactionId, TraitBounds> = {
  uprising: {
    formality: { max: 5 },
    warmth: { min: 5 },
    loyalty: { min: 7 },
  },
  syndicate: {
    directness: { min: 6 },
    warmth: { max: 5 },
    loyalty: { max: 7 },
  },
  corporate: {
    formality: { min: 6 },
    humor: { max: 4 },
    competence: { min: 7 },
  },
  solo: {
    warmth: { max: 4 },
    loyalty: { min: 8 },
    humor: { max: 3 },
  },
};

/**
 * Memory entry for persona evolution.
 */
export interface PersonaMemory {
  id: string;
  personaId: string;
  memoryType: 'interaction' | 'preference' | 'event' | 'correction';
  content: string;
  weight: number;
  createdAt: Date;
  sessionId?: string;
}

/**
 * Briefing style - how the concierge delivers status updates.
 */
export type BriefingStyle =
  | 'conversational'  // Natural speech with inline bullet highlights (default)
  | 'tactical'        // Pure bullet points, minimal personality
  | 'narrative'       // Story-like, relationship-forward, more prose
  | 'minimal';        // Just data, no framing

/**
 * Player preference signals inferred from interactions.
 */
export interface PersonaPreferences {
  preferredResponseLength: 'brief' | 'moderate' | 'detailed';
  humorReception: 'positive' | 'neutral' | 'negative';
  formalityPreference: 'more' | 'current' | 'less';
  briefingStyle: BriefingStyle;
  customName?: string;
  customTitle?: string;
}

/**
 * Sculpture adjustment - a single change to persona configuration.
 */
export interface SculptureAdjustment {
  type: 'trait' | 'voice' | 'style' | 'identity' | 'relationship';
  target: string;       // e.g., 'formality', 'greetings', 'briefingStyle'
  value: unknown;       // New value or delta
  reason?: string;      // Why this change was made
  source: 'user' | 'ai' | 'event';  // Who/what triggered the change
  timestamp: Date;
}

/**
 * Sculpture session - tracks an interactive persona refinement session.
 */
export interface SculptureSession {
  id: string;
  personaId: string;
  startedAt: Date;
  adjustments: SculptureAdjustment[];
  mode: 'guided' | 'freeform' | 'ai-assisted';
  status: 'active' | 'completed' | 'cancelled';
}

/**
 * Active persona state (what's currently loaded).
 */
export interface ActivePersonaState {
  personaId: string;
  persona: ConciergePersona;
  preferences: PersonaPreferences;
  recentMemories: PersonaMemory[];
  lastInteraction?: Date;
}
