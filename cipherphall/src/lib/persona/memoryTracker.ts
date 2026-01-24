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
};
