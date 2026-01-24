/**
 * Async Thinking - Background Session Spawning
 *
 * Enables the concierge to spawn background sessions for complex queries,
 * returning a character-appropriate thinking phrase immediately while the
 * background session processes the request.
 *
 * Flow:
 * 1. Player asks complex question
 * 2. Concierge detects complexity
 * 3. Returns thinking phrase immediately
 * 4. Spawns background Claude/Codex session
 * 5. Background session works autonomously
 * 6. Result returned via callback/notification
 * 7. Concierge delivers answer in-character
 */

import type { ConciergePersona } from '../../types/persona';
import { getActivePersona, getActiveThinkingPhrase } from './personaLoader';
import { queueConciergeVibe } from './conciergeQueue';

/**
 * Complexity indicators that suggest a query needs background processing.
 */
const COMPLEXITY_KEYWORDS = [
  // Deep analysis
  'analyze', 'investigate', 'debug', 'trace', 'profile',
  'explain in detail', 'walk me through', 'step by step',
  // Multi-file operations
  'across the codebase', 'all files', 'everywhere', 'refactor',
  'find all', 'search for', 'grep', 'scan',
  // Planning and architecture
  'plan', 'design', 'architect', 'strategy', 'implement',
  'how should i', 'what\'s the best way',
  // Long-running tasks
  'generate', 'create', 'build', 'write tests', 'document',
  // Comparisons
  'compare', 'difference between', 'pros and cons', 'trade-offs',
];

/**
 * Simple queries that should NOT trigger background processing.
 */
const SIMPLE_PATTERNS = [
  /^(hi|hello|hey|thanks|ok|got it)/i,
  /^what('s| is) (the )?time/i,
  /^show me/i,
  /^list /i,
  /^status/i,
  /^help/i,
];

/**
 * Pending background thought tracking.
 */
export interface PendingThought {
  id: string;
  query: string;
  startedAt: Date;
  status: 'pending' | 'processing' | 'complete' | 'failed';
  result?: string;
  error?: string;
  jobId?: string;
}

// In-memory storage for pending thoughts
const pendingThoughts: Map<string, PendingThought> = new Map();

/**
 * Check if a query is complex enough to warrant background processing.
 */
export function isComplexQuery(query: string): boolean {
  const normalized = query.toLowerCase();

  // Check for simple patterns first
  for (const pattern of SIMPLE_PATTERNS) {
    if (pattern.test(normalized)) {
      return false;
    }
  }

  // Check for complexity keywords
  for (const keyword of COMPLEXITY_KEYWORDS) {
    if (normalized.includes(keyword)) {
      return true;
    }
  }

  // Long queries are often complex
  if (query.length > 200) {
    return true;
  }

  // Multi-sentence queries may be complex
  const sentences = query.split(/[.!?]/).filter((s) => s.trim().length > 0);
  if (sentences.length >= 3) {
    return true;
  }

  return false;
}

/**
 * Generate a unique thought ID.
 */
function generateThoughtId(): string {
  return `thought_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Start background processing for a complex query.
 *
 * Returns immediately with a thinking phrase while spawning a background job.
 */
export async function startBackgroundThinking(
  query: string,
  repoPath?: string | null
): Promise<{
  thinkingPhrase: string;
  thoughtId: string;
  isBackgrounding: boolean;
}> {
  const activePersona = getActivePersona();

  // If query is simple or no persona, return immediately without backgrounding
  if (!isComplexQuery(query) || !activePersona) {
    return {
      thinkingPhrase: '',
      thoughtId: '',
      isBackgrounding: false,
    };
  }

  const thoughtId = generateThoughtId();
  const thinkingPhrase = getActiveThinkingPhrase();

  // Create pending thought record
  const thought: PendingThought = {
    id: thoughtId,
    query,
    startedAt: new Date(),
    status: 'pending',
  };
  pendingThoughts.set(thoughtId, thought);

  // Spawn background job
  try {
    // Wrap the query with context about being a background thought
    const backgroundPrompt = `[BACKGROUND ANALYSIS REQUEST]

The player asked: "${query}"

Please provide a thorough analysis. Take your time to be comprehensive.
When you're done, structure your response clearly for delivery to the player.`;

    const result = await queueConciergeVibe({
      prompt: backgroundPrompt,
      provider: null,
      repo_path: repoPath ?? null,
    });

    if (result.ok && result.data) {
      thought.status = 'processing';
      thought.jobId = result.data.id;
    } else {
      thought.status = 'failed';
      thought.error = result.error?.message ?? 'Failed to start background job';
    }
  } catch (e) {
    thought.status = 'failed';
    thought.error = e instanceof Error ? e.message : 'Unknown error';
  }

  return {
    thinkingPhrase,
    thoughtId,
    isBackgrounding: thought.status === 'processing',
  };
}

/**
 * Check the status of a pending thought.
 */
export function getThoughtStatus(thoughtId: string): PendingThought | null {
  return pendingThoughts.get(thoughtId) ?? null;
}

/**
 * Get all pending thoughts.
 */
export function getPendingThoughts(): PendingThought[] {
  return Array.from(pendingThoughts.values()).filter(
    (t) => t.status === 'pending' || t.status === 'processing'
  );
}

/**
 * Mark a thought as complete with its result.
 *
 * Call this when the background job finishes (e.g., via polling or event).
 */
export function completeThought(thoughtId: string, result: string): void {
  const thought = pendingThoughts.get(thoughtId);
  if (thought) {
    thought.status = 'complete';
    thought.result = result;
  }
}

/**
 * Mark a thought as failed.
 */
export function failThought(thoughtId: string, error: string): void {
  const thought = pendingThoughts.get(thoughtId);
  if (thought) {
    thought.status = 'failed';
    thought.error = error;
  }
}

/**
 * Clear completed/failed thoughts older than the given age.
 */
export function cleanupOldThoughts(maxAgeMs: number = 3600000): number {
  const cutoff = Date.now() - maxAgeMs;
  let removed = 0;

  for (const [id, thought] of pendingThoughts.entries()) {
    if (
      (thought.status === 'complete' || thought.status === 'failed') &&
      thought.startedAt.getTime() < cutoff
    ) {
      pendingThoughts.delete(id);
      removed++;
    }
  }

  return removed;
}

/**
 * Deliver a completed thought's result in-character.
 *
 * Wraps the raw result with the persona's voice.
 */
export function deliverThoughtInCharacter(
  persona: ConciergePersona,
  result: string
): string {
  const greeting = persona.voice.greetings[
    Math.floor(Math.random() * persona.voice.greetings.length)
  ];

  const signoff = persona.voice.signoffs[
    Math.floor(Math.random() * persona.voice.signoffs.length)
  ];

  // For casual personas, use a more informal intro
  if (persona.traits.formality <= 3) {
    return `${greeting}, got your answer:

${result}

${signoff}`;
  }

  // For formal personas, use a structured intro
  if (persona.traits.formality >= 7) {
    return `I've completed the analysis you requested.

${result}

${signoff}`;
  }

  // Default middle ground
  return `Alright, here's what I found:

${result}

${signoff}`;
}

export default {
  isComplexQuery,
  startBackgroundThinking,
  getThoughtStatus,
  getPendingThoughts,
  completeThought,
  failThought,
  cleanupOldThoughts,
  deliverThoughtInCharacter,
};
