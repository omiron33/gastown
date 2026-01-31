/**
 * Memory Tracker - Interaction Logging for Persona System
 *
 * Logs significant interactions, feedback signals, and events to enable
 * the concierge to learn and adapt over time.
 *
 * Phase 2 implementation: Database-backed via Tauri commands to omi-db.
 */

import { invoke } from '@tauri-apps/api/tauri';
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
 * In-memory cache of loaded memories (for session).
 */
const memoryCache: Map<string, MemoryRecord> = new Map();

/**
 * Current session ID.
 */
let currentSessionId: string | null = null;

/**
 * Flag to track if memories have been loaded for the current session.
 */
let memoriesLoaded = false;

/**
 * Initialize a new session and load existing memories.
 */
export async function startSession(): Promise<string> {
  currentSessionId = `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  memoriesLoaded = false;

  // Load existing memories from database
  await loadMemoriesFromDB();

  return currentSessionId;
}

/**
 * Load memories from database into cache.
 */
async function loadMemoriesFromDB(): Promise<void> {
  const persona = getActivePersona();
  if (!persona) {
    console.warn('No active persona, skipping memory load');
    return;
  }

  try {
    const response = await invoke<{ ok: boolean; data?: MemoryRecord[] }>('get_persona_memories', {
      personaId: persona.personaId,
      memoryType: null,
      limit: null,
    });

    if (response.ok && response.data) {
      memoryCache.clear();
      for (const memory of response.data) {
        memoryCache.set(memory.id, {
          ...memory,
          createdAt: new Date(memory.createdAt),
        });
      }
      memoriesLoaded = true;
    }
  } catch (e) {
    console.error('Failed to load memories from database:', e);
  }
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
export async function logInteraction(
  content: string,
  metadata?: Record<string, unknown>
): Promise<MemoryRecord | null> {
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
export async function logCorrection(
  correction: string,
  trait?: string
): Promise<MemoryRecord | null> {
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
export async function logFeedback(
  feedback: 'positive' | 'negative',
  context: string
): Promise<MemoryRecord | null> {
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
export async function logEvent(
  eventType: string,
  description: string,
  impact?: 'positive' | 'negative' | 'neutral'
): Promise<MemoryRecord | null> {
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
export async function processGameEvent(details: GameEventDetails): Promise<GameEventResult> {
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
  const memory = await createMemory({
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
export async function onQuestComplete(
  questName: string,
  questId: string,
  reward?: string
): Promise<GameEventResult> {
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
export async function onPlayerFailure(
  context: string,
  severity: 'minor' | 'major' | 'critical' = 'minor'
): Promise<GameEventResult> {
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
export async function onFactionChange(
  oldFaction: string,
  newFaction: string,
  reason?: string
): Promise<GameEventResult> {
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
export async function onLongAbsence(durationDays: number): Promise<GameEventResult> {
  const duration = durationDays === 1 ? '1 day' : `${durationDays} days`;
  return processGameEvent({
    eventType: 'long_absence',
    context: { duration, durationDays: String(durationDays) },
  });
}

/**
 * Log a shared danger event.
 */
export async function onSharedDanger(threat: string, outcome: 'survived' | 'escaped' | 'defeated'): Promise<GameEventResult> {
  return processGameEvent({
    eventType: 'shared_danger',
    context: { threat, outcome },
  });
}

/**
 * Log a major decision event.
 */
export async function onMajorDecision(decision: string, consequences?: string): Promise<GameEventResult> {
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
export async function onMilestone(milestone: string, category?: string): Promise<GameEventResult> {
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
export async function checkForLongAbsence(lastSessionDate?: Date): Promise<GameEventResult | null> {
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
export async function getEventMemories(limit: number = 10): Promise<MemoryRecord[]> {
  return getMemories('event', limit);
}

/**
 * Get permanent (shared experience) memories.
 */
export async function getPermanentMemories(): Promise<MemoryRecord[]> {
  const persona = getActivePersona();
  if (!persona) return [];

  return Array.from(memoryCache.values())
    .filter(
      (m) =>
        m.personaId === persona.personaId &&
        m.type === 'event' &&
        m.metadata.persistence === 'permanent'
    )
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/**
 * Log an inferred preference (saves to persona_preferences table).
 */
export async function logPreference(
  preferenceKey: string,
  preferenceValue: string,
  confidence: number = 0.5
): Promise<void> {
  const persona = getActivePersona();
  if (!persona) {
    console.warn('No active persona, skipping preference save');
    return;
  }

  try {
    await invoke('save_persona_preference', {
      personaId: persona.personaId,
      preferenceKey,
      preferenceValue,
      confidence,
    });
  } catch (e) {
    console.error('Failed to save preference:', e);
  }
}

/**
 * Create a memory record and persist to database.
 */
async function createMemory(input: CreateMemoryInput): Promise<MemoryRecord | null> {
  const persona = getActivePersona();
  if (!persona) {
    console.warn('No active persona, skipping memory creation');
    return null;
  }

  try {
    const response = await invoke<{ ok: boolean; data?: MemoryRecord }>('save_persona_memory', {
      personaId: persona.personaId,
      memoryType: input.type,
      content: input.content,
      weight: input.weight ?? 1.0,
      sessionId: currentSessionId ?? undefined,
      metadata: input.metadata ?? {},
    });

    if (response.ok && response.data) {
      const memory = {
        ...response.data,
        createdAt: new Date(response.data.createdAt),
      };
      memoryCache.set(memory.id, memory);
      return memory;
    }
  } catch (e) {
    console.error('Failed to save memory to database:', e);
  }

  return null;
}

/**
 * Get memories for the active persona.
 */
export async function getMemories(
  type?: MemoryType,
  limit?: number
): Promise<MemoryRecord[]> {
  const persona = getActivePersona();
  if (!persona) return [];

  // Ensure memories are loaded
  if (!memoriesLoaded) {
    await loadMemoriesFromDB();
  }

  let memories = Array.from(memoryCache.values())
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
export async function getRelevantMemories(limit: number = 10): Promise<MemoryRecord[]> {
  const persona = getActivePersona();
  if (!persona) return [];

  try {
    const response = await invoke<{ ok: boolean; data?: MemoryRecord[] }>('get_relevant_memories', {
      personaId: persona.personaId,
      limit,
    });

    if (response.ok && response.data) {
      return response.data.map(m => ({
        ...m,
        createdAt: new Date(m.createdAt),
      }));
    }
  } catch (e) {
    console.error('Failed to fetch relevant memories:', e);
  }

  return [];
}

/**
 * Get memories from the current session.
 */
export async function getSessionMemories(): Promise<MemoryRecord[]> {
  if (!currentSessionId) return [];

  try {
    const response = await invoke<{ ok: boolean; data?: MemoryRecord[] }>('get_session_memories', {
      sessionId: currentSessionId,
    });

    if (response.ok && response.data) {
      return response.data.map(m => ({
        ...m,
        createdAt: new Date(m.createdAt),
      }));
    }
  } catch (e) {
    console.error('Failed to fetch session memories:', e);
  }

  return [];
}

/**
 * Update a memory's weight (e.g., when referenced again).
 * NOTE: Weight updates not yet implemented on backend. Would require UPDATE query.
 */
export function reinforceMemory(memoryId: string, weightDelta: number = 0.1): void {
  const memory = memoryCache.get(memoryId);
  if (memory) {
    memory.weight = Math.min(10, memory.weight + weightDelta);
    // TODO: Persist weight update to database
    console.warn('reinforceMemory: Weight updates not yet persisted to DB');
  }
}

/**
 * Decay old memories (reduce weight over time).
 * NOTE: Memory decay not yet implemented on backend. Would require batch UPDATE query.
 */
export function decayMemories(decayFactor: number = 0.95): void {
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000; // 7 days

  for (const memory of memoryCache.values()) {
    if (memory.createdAt.getTime() < cutoff) {
      memory.weight *= decayFactor;

      // Remove very low-weight memories from cache
      if (memory.weight < 0.1) {
        memoryCache.delete(memory.id);
        // TODO: Delete from database
        console.warn('decayMemories: Low-weight memory deletions not yet persisted to DB');
      }
    }
  }
}

/**
 * Export memories for persistence or transfer.
 */
export async function exportMemories(): Promise<MemoryRecord[]> {
  const persona = getActivePersona();
  if (!persona) return [];

  try {
    const response = await invoke<{ ok: boolean; data?: MemoryRecord[] }>('get_persona_memories', {
      personaId: persona.personaId,
      memoryType: null,
      limit: null,
    });

    if (response.ok && response.data) {
      return response.data.map(m => ({
        ...m,
        createdAt: new Date(m.createdAt),
      }));
    }
  } catch (e) {
    console.error('Failed to export memories:', e);
  }

  return [];
}

/**
 * Import memories (e.g., from database or save file).
 * NOTE: This only updates the cache. Use save_persona_memory command to persist.
 */
export function importMemories(memories: MemoryRecord[]): void {
  for (const memory of memories) {
    memoryCache.set(memory.id, {
      ...memory,
      createdAt: new Date(memory.createdAt),
    });
  }
}

/**
 * Clear all memories for the active persona.
 */
export async function clearPersonaMemories(): Promise<number> {
  const persona = getActivePersona();
  if (!persona) return 0;

  try {
    const response = await invoke<{ ok: boolean; data?: number }>('clear_persona_memories', {
      personaId: persona.personaId,
    });

    if (response.ok && response.data !== undefined) {
      // Clear cache as well
      for (const [id, memory] of memoryCache.entries()) {
        if (memory.personaId === persona.personaId) {
          memoryCache.delete(id);
        }
      }
      return response.data;
    }
  } catch (e) {
    console.error('Failed to clear memories:', e);
  }

  return 0;
}

// =============================================================================
// Beads Integration (Phase 2)
// =============================================================================

/**
 * Bead tag conventions for persona system:
 * - persona:interaction - significant exchanges with boss
 * - persona:correction - boss corrected agent behavior
 * - persona:feedback - explicit positive/negative feedback
 * - persona:experience - shared experiences (milestones, events)
 * - persona:preference - inferred user preferences
 * - summary - session summaries (also persona-relevant)
 * - reminder - context recovery (also persona-relevant)
 */
export const PERSONA_BEAD_TAGS = {
  interaction: 'persona:interaction',
  correction: 'persona:correction',
  feedback: 'persona:feedback',
  experience: 'persona:experience',
  preference: 'persona:preference',
  summary: 'summary',
  reminder: 'reminder',
} as const;

/**
 * Bead record from Gastown (simplified).
 */
export interface BeadRecord {
  id: string;
  title: string;
  description: string;
  status: string;
  labels: string[];
  created_at: string;
  updated_at: string;
  closed_at?: string;
}

/**
 * Map a bead tag to memory type.
 */
function beadTagToMemoryType(labels: string[]): MemoryType | null {
  if (labels.includes(PERSONA_BEAD_TAGS.correction)) return 'correction';
  if (labels.includes(PERSONA_BEAD_TAGS.feedback)) return 'feedback';
  if (labels.includes(PERSONA_BEAD_TAGS.experience)) return 'event';
  if (labels.includes(PERSONA_BEAD_TAGS.preference)) return 'preference';
  if (labels.includes(PERSONA_BEAD_TAGS.interaction)) return 'interaction';
  if (labels.includes(PERSONA_BEAD_TAGS.summary)) return 'interaction';
  if (labels.includes(PERSONA_BEAD_TAGS.reminder)) return 'interaction';
  return null;
}

/**
 * Calculate weight based on bead labels.
 */
function beadToWeight(labels: string[]): number {
  if (labels.includes(PERSONA_BEAD_TAGS.correction)) return 2.0;
  if (labels.includes(PERSONA_BEAD_TAGS.feedback)) return 1.5;
  if (labels.includes(PERSONA_BEAD_TAGS.experience)) return 2.0;
  if (labels.includes(PERSONA_BEAD_TAGS.preference)) return 1.0;
  return 1.0;
}

/**
 * Convert a bead record to a memory record.
 */
function beadToMemory(bead: BeadRecord, personaId: string): MemoryRecord | null {
  const memoryType = beadTagToMemoryType(bead.labels);
  if (!memoryType) return null;

  // Extract sentiment from labels for feedback
  let sentiment: 'positive' | 'negative' | undefined;
  if (bead.labels.includes('positive')) sentiment = 'positive';
  if (bead.labels.includes('negative')) sentiment = 'negative';

  return {
    id: `bead_${bead.id}`,
    personaId,
    type: memoryType,
    content: bead.description || bead.title,
    weight: beadToWeight(bead.labels),
    metadata: {
      beadId: bead.id,
      labels: bead.labels,
      sentiment,
      persistence: bead.labels.includes(PERSONA_BEAD_TAGS.experience) ? 'permanent' : 'temporary',
    },
    createdAt: new Date(bead.created_at),
  };
}

/**
 * Sync memories from beads JSONL file.
 *
 * This reads the beads issues.jsonl and imports persona-relevant beads
 * as memories. Call this periodically to keep memories up to date.
 *
 * @param beadsPath - Path to the .beads/issues.jsonl file
 * @returns Number of memories imported
 */
export async function syncFromBeads(beadsPath: string): Promise<number> {
  const persona = getActivePersona();
  if (!persona) {
    console.warn('No active persona, skipping beads sync');
    return 0;
  }

  try {
    // In browser context, we need to fetch via API
    // In Node/Tauri context, we can read directly
    // For now, return early - this needs Tauri command integration
    console.log('syncFromBeads called - needs Tauri command integration');
    return 0;
  } catch (e) {
    console.error('Failed to sync from beads:', e);
    return 0;
  }
}

/**
 * Import beads directly (for use from Tauri commands).
 *
 * @param beads - Array of bead records to import
 * @returns Number of memories imported
 */
export function importFromBeads(beads: BeadRecord[]): number {
  const persona = getActivePersona();
  if (!persona) {
    console.warn('No active persona, skipping beads import');
    return 0;
  }

  let imported = 0;
  for (const bead of beads) {
    const memory = beadToMemory(bead, persona.personaId);
    if (memory && !memoryCache.has(memory.id)) {
      memoryCache.set(memory.id, memory);
      imported++;
    }
  }

  return imported;
}

/**
 * Get beads CLI command to create a persona memory bead.
 *
 * Use this to generate the correct bd command for creating persona beads.
 */
export function getBeadCommand(
  type: keyof typeof PERSONA_BEAD_TAGS,
  content: string,
  additionalTags: string[] = []
): string {
  const tag = PERSONA_BEAD_TAGS[type];
  const allTags = [tag, ...additionalTags].join(',');
  const escapedContent = content.replace(/"/g, '\\"');
  return `bd create "${escapedContent}" --type=note --tag=${allTags}`;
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
  // Phase 2: Beads Integration
  PERSONA_BEAD_TAGS,
  syncFromBeads,
  importFromBeads,
  getBeadCommand,
};
