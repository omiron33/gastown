/**
 * Memory Tracker - Interaction Logging for Persona System
 *
 * Logs significant interactions, feedback signals, and events to enable
 * the concierge to learn and adapt over time.
 *
 * Phase 2 implementation: Currently uses local storage with plans for
 * database persistence via Tauri commands.
 */

import { getActivePersona } from './personaLoader';

/**
 * Types of memories that can be stored.
 */
export type MemoryType =
  | 'interaction'   // General conversation exchange
  | 'preference'    // Inferred user preference
  | 'event'         // Game or system event
  | 'correction'    // User corrected the concierge
  | 'feedback';     // Explicit feedback (positive/negative)

/**
 * A stored memory record.
 */
export interface MemoryRecord {
  id: string;
  personaId: string;
  type: MemoryType;
  content: string;
  weight: number;
  sessionId?: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

/**
 * Input for creating a new memory.
 */
export interface CreateMemoryInput {
  type: MemoryType;
  content: string;
  weight?: number;
  metadata?: Record<string, unknown>;
}

/**
 * Local memory store (will be replaced with DB calls).
 */
const memoryStore: Map<string, MemoryRecord> = new Map();

/**
 * Current session ID.
 */
let currentSessionId: string | null = null;

/**
 * Initialize a new session.
 */
export function startSession(): string {
  currentSessionId = `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  return currentSessionId;
}

/**
 * Get the current session ID.
 */
export function getSessionId(): string | null {
  return currentSessionId;
}

/**
 * Generate a unique memory ID.
 */
function generateMemoryId(): string {
  return `mem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Log an interaction memory.
 */
export function logInteraction(
  content: string,
  metadata?: Record<string, unknown>
): MemoryRecord | null {
  return createMemory({
    type: 'interaction',
    content,
    weight: 1.0,
    metadata,
  });
}

/**
 * Log a user correction (when they say "be more X" or "less Y").
 */
export function logCorrection(
  correction: string,
  trait?: string
): MemoryRecord | null {
  return createMemory({
    type: 'correction',
    content: correction,
    weight: 2.0, // Corrections are weighted higher
    metadata: { trait },
  });
}

/**
 * Log user feedback (positive or negative reaction).
 */
export function logFeedback(
  feedback: 'positive' | 'negative',
  context: string
): MemoryRecord | null {
  return createMemory({
    type: 'feedback',
    content: context,
    weight: feedback === 'positive' ? 1.5 : 2.0,
    metadata: { sentiment: feedback },
  });
}

/**
 * Log a game event that affects the relationship.
 */
export function logEvent(
  eventType: string,
  description: string,
  impact?: 'positive' | 'negative' | 'neutral'
): MemoryRecord | null {
  return createMemory({
    type: 'event',
    content: description,
    weight: impact === 'positive' ? 1.5 : impact === 'negative' ? 1.5 : 1.0,
    metadata: { eventType, impact },
  });
}

// =============================================================================
// Game Event Hooks for Relationship (Phase 3.4)
// =============================================================================

/**
 * Game events that affect the concierge relationship.
 */
export type GameEventType =
  | 'quest_complete'      // Shared victory - increases trust
  | 'player_failure'      // How they respond to setbacks
  | 'faction_change'      // Loyalty test - major relationship shift
  | 'long_absence'        // Reunion behavior after being away
  | 'major_decision'      // Player made a significant choice
  | 'shared_danger'       // Survived something together
  | 'betrayal'            // Trust broken (by faction or NPC)
  | 'gift'                // Player gave something to concierge
  | 'milestone';          // Achievement or progression marker

/**
 * Event handler configuration for relationship effects.
 */
interface EventHandlerConfig {
  weight: number;
  trustDelta: number;
  memoryPersistence: 'temporary' | 'permanent';
  sharedExperienceTemplate?: string;
}

/**
 * Default event handler configurations.
 */
const EVENT_HANDLERS: Record<GameEventType, EventHandlerConfig> = {
  quest_complete: {
    weight: 2.0,
    trustDelta: 3,
    memoryPersistence: 'permanent',
    sharedExperienceTemplate: 'Completed {questName} together',
  },
  player_failure: {
    weight: 1.5,
    trustDelta: 0, // Trust doesn't decrease on failure by default
    memoryPersistence: 'temporary',
    sharedExperienceTemplate: 'Faced setback at {context}',
  },
  faction_change: {
    weight: 3.0,
    trustDelta: -10, // Major trust reset on faction change
    memoryPersistence: 'permanent',
    sharedExperienceTemplate: 'Witnessed faction shift to {newFaction}',
  },
  long_absence: {
    weight: 1.0,
    trustDelta: -2, // Slight trust decay from absence
    memoryPersistence: 'temporary',
    sharedExperienceTemplate: 'Reunion after {duration} away',
  },
  major_decision: {
    weight: 2.0,
    trustDelta: 1,
    memoryPersistence: 'permanent',
    sharedExperienceTemplate: 'Was there when you chose {decision}',
  },
  shared_danger: {
    weight: 2.5,
    trustDelta: 5,
    memoryPersistence: 'permanent',
    sharedExperienceTemplate: 'Survived {threat} together',
  },
  betrayal: {
    weight: 3.0,
    trustDelta: -15,
    memoryPersistence: 'permanent',
    sharedExperienceTemplate: 'Witnessed betrayal by {betrayer}',
  },
  gift: {
    weight: 1.5,
    trustDelta: 2,
    memoryPersistence: 'temporary',
  },
  milestone: {
    weight: 2.0,
    trustDelta: 2,
    memoryPersistence: 'permanent',
    sharedExperienceTemplate: 'Celebrated {milestone}',
  },
};

/**
 * Game event details for memory creation.
 */
export interface GameEventDetails {
  eventType: GameEventType;
  context: Record<string, string>;
  customDescription?: string;
  overrideTrustDelta?: number;
}

/**
 * Result of processing a game event.
 */
export interface GameEventResult {
  memory: MemoryRecord | null;
  trustDelta: number;
  sharedExperience?: string;
}

/**
 * Process a game event and create appropriate memories.
 *
 * This is the main entry point for hooking game events to the persona system.
 */
export function processGameEvent(details: GameEventDetails): GameEventResult {
  const { eventType, context, customDescription, overrideTrustDelta } = details;
  const handler = EVENT_HANDLERS[eventType];

  if (!handler) {
    console.warn(`Unknown game event type: ${eventType}`);
    return { memory: null, trustDelta: 0 };
  }

  // Build description from template or use custom
  let description = customDescription;
  if (!description && handler.sharedExperienceTemplate) {
    description = handler.sharedExperienceTemplate.replace(
      /\{(\w+)\}/g,
      (_, key) => context[key] ?? `[${key}]`
    );
  }
  if (!description) {
    description = `${eventType}: ${JSON.stringify(context)}`;
  }

  // Determine impact for memory
  const trustDelta = overrideTrustDelta ?? handler.trustDelta;
  const impact: 'positive' | 'negative' | 'neutral' =
    trustDelta > 0 ? 'positive' : trustDelta < 0 ? 'negative' : 'neutral';

  // Create the memory
  const memory = createMemory({
    type: 'event',
    content: description,
    weight: handler.weight,
    metadata: {
      eventType,
      impact,
      trustDelta,
      persistence: handler.memoryPersistence,
      ...context,
    },
  });

  // Build shared experience if this is a permanent memory
  let sharedExperience: string | undefined;
  if (handler.memoryPersistence === 'permanent' && description) {
    sharedExperience = description;
  }

  return {
    memory,
    trustDelta,
    sharedExperience,
  };
}

/**
 * Log a quest completion event.
 */
export function onQuestComplete(
  questName: string,
  questId: string,
  reward?: string
): GameEventResult {
  return processGameEvent({
    eventType: 'quest_complete',
    context: {
      questName,
      questId,
      reward: reward ?? 'unknown',
    },
  });
}

/**
 * Log a player failure event.
 */
export function onPlayerFailure(
  context: string,
  severity: 'minor' | 'major' | 'critical' = 'minor'
): GameEventResult {
  const trustDelta = severity === 'critical' ? -5 : severity === 'major' ? -2 : 0;
  return processGameEvent({
    eventType: 'player_failure',
    context: { context, severity },
    overrideTrustDelta: trustDelta,
  });
}

/**
 * Log a faction change event.
 */
export function onFactionChange(
  oldFaction: string,
  newFaction: string,
  reason?: string
): GameEventResult {
  return processGameEvent({
    eventType: 'faction_change',
    context: {
      oldFaction,
      newFaction,
      reason: reason ?? 'unknown',
    },
    customDescription: `Switched allegiance from ${oldFaction} to ${newFaction}`,
  });
}

/**
 * Log a long absence event (called when player returns after extended time).
 */
export function onLongAbsence(durationDays: number): GameEventResult {
  const duration = durationDays === 1 ? '1 day' : `${durationDays} days`;
  return processGameEvent({
    eventType: 'long_absence',
    context: { duration, durationDays: String(durationDays) },
  });
}

/**
 * Log a shared danger event.
 */
export function onSharedDanger(threat: string, outcome: 'survived' | 'escaped' | 'defeated'): GameEventResult {
  return processGameEvent({
    eventType: 'shared_danger',
    context: { threat, outcome },
  });
}

/**
 * Log a major decision event.
 */
export function onMajorDecision(decision: string, consequences?: string): GameEventResult {
  return processGameEvent({
    eventType: 'major_decision',
    context: {
      decision,
      consequences: consequences ?? 'unknown',
    },
  });
}

/**
 * Log a milestone event.
 */
export function onMilestone(milestone: string, category?: string): GameEventResult {
  return processGameEvent({
    eventType: 'milestone',
    context: {
      milestone,
      category: category ?? 'general',
    },
  });
}

/**
 * Check for long absence on session start.
 * Returns the absence event if the player was away for more than 3 days.
 */
export function checkForLongAbsence(lastSessionDate?: Date): GameEventResult | null {
  if (!lastSessionDate) return null;

  const now = new Date();
  const diffMs = now.getTime() - lastSessionDate.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays >= 3) {
    return onLongAbsence(diffDays);
  }

  return null;
}

/**
 * Get event memories for display in UI.
 */
export function getEventMemories(limit: number = 10): MemoryRecord[] {
  return getMemories('event', limit);
}

/**
 * Get permanent (shared experience) memories.
 */
export function getPermanentMemories(): MemoryRecord[] {
  const persona = getActivePersona();
  if (!persona) return [];

  return Array.from(memoryStore.values())
    .filter(
      (m) =>
        m.personaId === persona.personaId &&
        m.type === 'event' &&
        m.metadata.persistence === 'permanent'
    )
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/**
 * Log an inferred preference.
 */
export function logPreference(
  preferenceKey: string,
  preferenceValue: string,
  confidence: number = 0.5
): MemoryRecord | null {
  return createMemory({
    type: 'preference',
    content: `${preferenceKey}: ${preferenceValue}`,
    weight: confidence,
    metadata: { key: preferenceKey, value: preferenceValue, confidence },
  });
}

/**
 * Create a memory record.
 */
function createMemory(input: CreateMemoryInput): MemoryRecord | null {
  const persona = getActivePersona();
  if (!persona) {
    console.warn('No active persona, skipping memory creation');
    return null;
  }

  const memory: MemoryRecord = {
    id: generateMemoryId(),
    personaId: persona.personaId,
    type: input.type,
    content: input.content,
    weight: input.weight ?? 1.0,
    sessionId: currentSessionId ?? undefined,
    metadata: input.metadata ?? {},
    createdAt: new Date(),
  };

  memoryStore.set(memory.id, memory);

  // TODO: Persist to database via Tauri command
  // persistMemory(memory);

  return memory;
}

/**
 * Get memories for the active persona.
 */
export function getMemories(
  type?: MemoryType,
  limit?: number
): MemoryRecord[] {
  const persona = getActivePersona();
  if (!persona) return [];

  let memories = Array.from(memoryStore.values())
    .filter((m) => m.personaId === persona.personaId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  if (type) {
    memories = memories.filter((m) => m.type === type);
  }

  if (limit) {
    memories = memories.slice(0, limit);
  }

  return memories;
}

/**
 * Get the most relevant memories (highest weighted).
 */
export function getRelevantMemories(limit: number = 10): MemoryRecord[] {
  const persona = getActivePersona();
  if (!persona) return [];

  return Array.from(memoryStore.values())
    .filter((m) => m.personaId === persona.personaId)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, limit);
}

/**
 * Get memories from the current session.
 */
export function getSessionMemories(): MemoryRecord[] {
  if (!currentSessionId) return [];

  return Array.from(memoryStore.values())
    .filter((m) => m.sessionId === currentSessionId)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

/**
 * Update a memory's weight (e.g., when referenced again).
 */
export function reinforceMemory(memoryId: string, weightDelta: number = 0.1): void {
  const memory = memoryStore.get(memoryId);
  if (memory) {
    memory.weight = Math.min(10, memory.weight + weightDelta);
  }
}

/**
 * Decay old memories (reduce weight over time).
 */
export function decayMemories(decayFactor: number = 0.95): void {
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000; // 7 days

  for (const memory of memoryStore.values()) {
    if (memory.createdAt.getTime() < cutoff) {
      memory.weight *= decayFactor;

      // Remove very low-weight memories
      if (memory.weight < 0.1) {
        memoryStore.delete(memory.id);
      }
    }
  }
}

/**
 * Export memories for persistence or transfer.
 */
export function exportMemories(): MemoryRecord[] {
  return Array.from(memoryStore.values());
}

/**
 * Import memories (e.g., from database or save file).
 */
export function importMemories(memories: MemoryRecord[]): void {
  for (const memory of memories) {
    memoryStore.set(memory.id, {
      ...memory,
      createdAt: new Date(memory.createdAt),
    });
  }
}

/**
 * Clear all memories for the active persona.
 */
export function clearPersonaMemories(): number {
  const persona = getActivePersona();
  if (!persona) return 0;

  let count = 0;
  for (const [id, memory] of memoryStore.entries()) {
    if (memory.personaId === persona.personaId) {
      memoryStore.delete(id);
      count++;
    }
  }

  return count;
}

export default {
  startSession,
  getSessionId,
  logInteraction,
  logCorrection,
  logFeedback,
  logEvent,
  logPreference,
  getMemories,
  getRelevantMemories,
  getSessionMemories,
  reinforceMemory,
  decayMemories,
  exportMemories,
  importMemories,
  clearPersonaMemories,
  // Phase 3.4: Game Event Hooks
  processGameEvent,
  onQuestComplete,
  onPlayerFailure,
  onFactionChange,
  onLongAbsence,
  onSharedDanger,
  onMajorDecision,
  onMilestone,
  checkForLongAbsence,
  getEventMemories,
  getPermanentMemories,
};
