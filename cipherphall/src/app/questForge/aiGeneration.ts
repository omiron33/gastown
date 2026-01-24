/**
 * Quest Forge AI Generation Pipeline
 * AI-powered quest branch generation, character bios, and narrative gap analysis
 */

import type {
  AIGenerationType,
  AIGenerationRequest,
  AIGenerationResult,
  ForgeSuggestion,
  ForgeNode,
  ForgeEdge,
} from "./types";

// =============================================================================
// AI Configuration
// =============================================================================

export interface AIConfig {
  apiKey?: string;
  model?: string;
  baseUrl?: string;
}

let aiConfig: AIConfig = {
  model: "gpt-4o-mini",
};

export function configureAI(config: Partial<AIConfig>): void {
  aiConfig = { ...aiConfig, ...config };
}

export function getAIConfig(): AIConfig {
  return { ...aiConfig };
}

export function isAIConfigured(): boolean {
  return !!aiConfig.apiKey;
}

// =============================================================================
// Prompt Builders
// =============================================================================

function buildBranchPrompt(ctx: AIGenerationRequest["context"]): string {
  const questName = ctx.questLabel || ctx.questId || "unknown quest";
  const questDesc = ctx.questDescription || "No description available";
  const connections = ctx.connectedNodes?.length
    ? ctx.connectedNodes.join(", ")
    : "no connections";

  return `You are designing quest branches for Cipherphall, a cyberpunk diegetic RPG set in Latchpoint.

CURRENT QUEST: "${questName}"
DESCRIPTION: ${questDesc}
STORY ARC: ${ctx.storyArc || "main"}
CONNECTED QUESTS: ${connections}

WORLD CONTEXT:
- Players interact through in-world terminals (diegetic UI)
- "Trace" is the danger mechanic - corp watchers track illegal activity
- NULL is a mysterious entity players may encounter
- Factions include corps, street gangs, independent fixers
- Quest archetypes: clear (combat), collect (gather items), retrieve (fetch), hack (data), sabotage (destroy), favor (social)

Generate 2-3 DETAILED branching quests that could follow "${questName}":

1. SUCCESS PATH: What compelling quest naturally follows successful completion? Consider escalation, new threats revealed, or rewards opening new opportunities.

2. FAILURE/ALTERNATE PATH: What quest opens if the player fails or makes different choices? This should feel like a consequence, not just a retry.

3. HIDDEN DISCOVERY: What optional side content could branch here? A secret revealed, a contact made, or a mystery thread.

For EACH suggestion, provide a DETAILED response:
- title: Evocative quest title (not generic)
- slug: kebab-case identifier
- description: 3-4 sentences explaining the quest premise, stakes, and player objective. Include specific NPCs, locations, or items where relevant.
- archetype: clear | collect | retrieve | hack | sabotage | favor
- connection_type: "unlocks" | "branches_to" | "requires"
- confidence: 0.0-1.0 how well this fits the narrative
- reasoning: 1-2 sentences explaining why this branch makes narrative sense

Respond ONLY with a JSON array. No markdown, no explanation outside the JSON.`;
}

function buildBioPrompt(ctx: AIGenerationRequest["context"]): string {
  return `Character "${ctx.characterName || "unknown"}" appears in the following quests:
${ctx.nodeIds?.join(", ") || "unknown quests"}

Generate a 200-word character bio including:
- Background and motivation (what drives them?)
- Relationship to player (ally, neutral, antagonist?)
- Key personality traits (3-4 defining characteristics)
- Potential future quest hooks (2-3 story threads)
- Faction affiliation if any

Respond in JSON format with fields: background, motivation, relationship, traits[], questHooks[], faction.`;
}

function buildGapsPrompt(ctx: AIGenerationRequest["context"]): string {
  return `Analyze the quest graph for narrative gaps.

Current story arcs: ${ctx.storyArc || "unknown"}
Node IDs in scope: ${ctx.nodeIds?.join(", ") || "all"}

Identify gaps in the narrative:
1. Characters mentioned but never featured as quest givers
2. Locations referenced but lacking quests set there
3. Story arcs that end abruptly without resolution
4. Factions with insufficient quest representation

For each gap, suggest a quest to fill it:
- gap_type: "character" | "location" | "arc" | "faction"
- gap_description: What's missing
- suggested_quest: { title, slug, description, archetype }
- confidence: 0-1

Respond in JSON format as array of gaps.`;
}

function buildExpandPrompt(ctx: AIGenerationRequest["context"]): string {
  return `Story arc "${ctx.storyArc || "unknown"}" currently contains:
${ctx.nodeIds?.join(", ") || "no quests"}

Expand this arc with 2-3 additional quests that:
1. Deepen the narrative themes
2. Introduce meaningful player choices
3. Connect to other story arcs where appropriate

For each suggestion:
- title: Quest title
- slug: kebab-case identifier
- description: 1-2 sentences
- archetype: clear | collect | retrieve | hack | sabotage | favor
- placement: "before" | "after" | "parallel" to existing quests
- connections: array of { toSlug, type } edges

Respond in JSON format as an array.`;
}

function buildInferPrompt(ctx: AIGenerationRequest["context"]): string {
  return `Given these quest nodes:
${ctx.nodeIds?.join(", ") || "unknown"}

Analyze semantic relationships and suggest edges:
1. Which quests should unlock others?
2. Which quests share characters or locations?
3. Which quests belong to the same story arc?
4. Which quests reference each other in dialogue/lore?

For each edge suggestion:
- from: source node slug
- to: target node slug
- type: "unlocks" | "requires" | "features" | "belongs_to" | "references"
- confidence: 0-1
- reasoning: Why this connection exists

Respond in JSON format as array of edges.`;
}

function getPrompt(type: AIGenerationType, ctx: AIGenerationRequest["context"]): string {
  switch (type) {
    case "suggest_branch":
      return buildBranchPrompt(ctx);
    case "generate_bio":
      return buildBioPrompt(ctx);
    case "find_gaps":
      return buildGapsPrompt(ctx);
    case "expand_arc":
      return buildExpandPrompt(ctx);
    case "infer_edges":
      return buildInferPrompt(ctx);
    default:
      return "";
  }
}

// =============================================================================
// Generation Functions
// =============================================================================

export async function generateSuggestions(
  request: AIGenerationRequest
): Promise<AIGenerationResult> {
  console.log("[AI Generation] Starting with config:", {
    hasApiKey: !!aiConfig.apiKey,
    model: aiConfig.model,
    type: request.type,
  });

  if (!aiConfig.apiKey) {
    console.log("[AI Generation] No API key, using mock data");
    return generateMockSuggestions(request);
  }

  const prompt = getPrompt(request.type, request.context);
  console.log("[AI Generation] Prompt length:", prompt.length);

  try {
    const response = await fetch(
      aiConfig.baseUrl || "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${aiConfig.apiKey}`,
        },
        body: JSON.stringify({
          model: aiConfig.model,
          messages: [
            {
              role: "system",
              content:
                "You are a narrative designer for Cipherphall, a cyberpunk diegetic RPG. Generate detailed, evocative quest content. Always respond with valid JSON only - no markdown code blocks, no explanatory text.",
            },
            { role: "user", content: prompt },
          ],
          temperature: request.parameters?.creativity ?? 0.7,
          max_tokens: 3000,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[AI Generation] API error:", response.status, errorText);
      throw new Error(`AI API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log("[AI Generation] Response received, tokens:", data.usage?.total_tokens);

    let content = data.choices[0]?.message?.content || "[]";

    // Strip markdown code blocks if present
    content = content.replace(/^```json\n?/, "").replace(/\n?```$/, "").trim();

    console.log("[AI Generation] Raw content:", content.substring(0, 200) + "...");

    const parsed = JSON.parse(content);
    console.log("[AI Generation] Parsed items:", Array.isArray(parsed) ? parsed.length : "not array");

    const suggestions = transformToSuggestions(request.type, parsed);

    return {
      suggestions,
      tokensUsed: data.usage?.total_tokens || 0,
      model: aiConfig.model || "gpt-4o-mini",
    };
  } catch (error) {
    console.error("[AI Generation] Error:", error);
    console.log("[AI Generation] Falling back to mock data");
    return generateMockSuggestions(request);
  }
}

function transformToSuggestions(
  type: AIGenerationType,
  data: unknown
): ForgeSuggestion[] {
  const now = new Date().toISOString();
  const suggestions: ForgeSuggestion[] = [];

  if (Array.isArray(data)) {
    for (const item of data) {
      console.log("[AI Generation] Processing item:", item);

      suggestions.push({
        id: `suggestion_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        type:
          type === "suggest_branch"
            ? "branch"
            : type === "generate_bio"
              ? "bio"
              : "node",
        status: "pending",
        confidence: item.confidence ?? 0.7,
        reasoning: item.reasoning || "",
        payload: {
          node: item.title
            ? {
                slug: item.slug,
                label: item.title,
                description: item.description,
                archetype: item.archetype,
                connection_type: item.connection_type,
              }
            : undefined,
          edge:
            item.from && item.to
              ? {
                  from: item.from,
                  to: item.to,
                  relationshipType: item.type || item.connection_type,
                  strength: item.confidence ?? 0.7,
                }
              : undefined,
          text: item.background ? JSON.stringify(item, null, 2) : undefined,
        },
        aiModel: aiConfig.model || "gpt-4o-mini",
        prompt: type,
        createdAt: now,
      });
    }
  }

  return suggestions;
}

// =============================================================================
// Mock Generation (for demo without API key)
// =============================================================================

function generateMockSuggestions(
  request: AIGenerationRequest
): AIGenerationResult {
  const now = new Date().toISOString();
  const suggestions: ForgeSuggestion[] = [];

  switch (request.type) {
    case "suggest_branch":
      suggestions.push(
        {
          id: `mock_${Date.now()}_1`,
          type: "branch",
          status: "pending",
          confidence: 0.85,
          reasoning:
            "Natural continuation after completing the current quest objective",
          payload: {
            node: {
              slug: `${request.context.questId}-followup`,
              label: "Continue the Investigation",
              description:
                "Follow up on leads discovered during the previous mission",
            },
          },
          aiModel: "mock",
          prompt: request.type,
          createdAt: now,
        },
        {
          id: `mock_${Date.now()}_2`,
          type: "branch",
          status: "pending",
          confidence: 0.72,
          reasoning: "Failure branch that opens alternate narrative path",
          payload: {
            node: {
              slug: `${request.context.questId}-recovery`,
              label: "Damage Control",
              description: "Clean up the mess from a failed operation",
            },
          },
          aiModel: "mock",
          prompt: request.type,
          createdAt: now,
        }
      );
      break;

    case "generate_bio":
      suggestions.push({
        id: `mock_${Date.now()}_bio`,
        type: "bio",
        status: "pending",
        confidence: 0.9,
        reasoning: "Character bio generated from quest appearances",
        payload: {
          text: JSON.stringify({
            background:
              "A former corp security specialist who went independent after witnessing corporate overreach.",
            motivation:
              "Seeks to expose corp secrets while maintaining enough income to survive in Latchpoint.",
            relationship:
              "Neutral contact who provides jobs and information for appropriate compensation.",
            traits: ["Pragmatic", "Cautious", "Well-connected", "Morally flexible"],
            questHooks: [
              "Has access to restricted corp databases",
              "Knows about a hidden cache in the industrial district",
            ],
            faction: "Independent",
          }),
        },
        aiModel: "mock",
        prompt: request.type,
        createdAt: now,
      });
      break;

    case "find_gaps":
      suggestions.push({
        id: `mock_${Date.now()}_gap`,
        type: "gap",
        status: "pending",
        confidence: 0.78,
        reasoning: "Location mentioned in dialogue but no quests set there",
        payload: {
          node: {
            slug: "industrial-district-intro",
            label: "Industrial Sector Reconnaissance",
            description:
              "Scout the industrial district for opportunities and threats",
          },
        },
        aiModel: "mock",
        prompt: request.type,
        createdAt: now,
      });
      break;

    case "expand_arc":
      suggestions.push({
        id: `mock_${Date.now()}_expand`,
        type: "node",
        status: "pending",
        confidence: 0.8,
        reasoning: "Expands the story arc with additional narrative depth",
        payload: {
          node: {
            slug: `${request.context.storyArc}-expansion`,
            label: "Deeper Into the Web",
            description: "Uncover hidden connections in the ongoing investigation",
          },
        },
        aiModel: "mock",
        prompt: request.type,
        createdAt: now,
      });
      break;

    case "infer_edges":
      suggestions.push({
        id: `mock_${Date.now()}_edge`,
        type: "edge",
        status: "pending",
        confidence: 0.82,
        reasoning: "These quests share the same NPC and should be linked",
        payload: {
          edge: {
            from: request.context.nodeIds?.[0] || "quest-a",
            to: request.context.nodeIds?.[1] || "quest-b",
            relationshipType: "references",
            strength: 0.82,
          },
        },
        aiModel: "mock",
        prompt: request.type,
        createdAt: now,
      });
      break;
  }

  return {
    suggestions,
    tokensUsed: 0,
    model: "mock",
  };
}

// =============================================================================
// Suggestion Management
// =============================================================================

export function approveSuggestion(
  suggestion: ForgeSuggestion,
  graphData: { nodes: ForgeNode[]; edges: ForgeEdge[] }
): { nodes: ForgeNode[]; edges: ForgeEdge[] } {
  const now = new Date().toISOString();
  const nodes = [...graphData.nodes];
  const edges = [...graphData.edges];

  if (suggestion.payload.node) {
    const newNode: ForgeNode = {
      id: suggestion.payload.node.slug || `ai_${Date.now()}`,
      slug: suggestion.payload.node.slug || `ai_${Date.now()}`,
      label: suggestion.payload.node.label || "AI Generated",
      nodeType: "quest",
      domain: "ai_generated",
      status: "draft",
      description: suggestion.payload.node.description,
      metadata: {
        aiGenerated: true,
        aiModel: suggestion.aiModel,
        aiPrompt: suggestion.prompt,
        generatedAt: now,
      },
      connectionCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    nodes.push(newNode);
  }

  if (suggestion.payload.edge) {
    const newEdge: ForgeEdge = {
      id: `ai_edge_${Date.now()}`,
      from: suggestion.payload.edge.from || "",
      to: suggestion.payload.edge.to || "",
      relationshipType: suggestion.payload.edge.relationshipType || "references",
      strength: suggestion.payload.edge.strength || 0.7,
      metadata: {
        aiGenerated: true,
        aiModel: suggestion.aiModel,
      },
    };
    edges.push(newEdge);
  }

  return { nodes, edges };
}

export function rejectSuggestion(suggestion: ForgeSuggestion): ForgeSuggestion {
  return {
    ...suggestion,
    status: "rejected",
    reviewedAt: new Date().toISOString(),
  };
}
