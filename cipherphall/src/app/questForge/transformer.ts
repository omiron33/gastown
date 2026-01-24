/**
 * Quest Forge Transformer
 * Converts quest templates to graph nodes and edges
 */

import type { QuestTemplate, QuestChain } from "../quests/schemas/questTemplate";
import type {
  ForgeNode,
  ForgeEdge,
  ForgeCluster,
  ForgeGraphData,
} from "./types";

// =============================================================================
// Quest → Node Transformation
// =============================================================================

export function questToNode(template: QuestTemplate): ForgeNode {
  const now = new Date().toISOString();
  return {
    id: template.slug,
    slug: template.slug,
    label: template.title,
    nodeType: "quest",
    domain: template.category,
    status: "default", // Will be derived from game state later
    summary: template.description,
    description: template.description,
    metadata: {
      archetype: template.archetype,
      objectives: template.objectives.length,
      npcGiver: template.npc_giver_id,
      locations: template.location_tags,
      rewards: template.reward_bundle,
      category: template.category,
    },
    connectionCount: 0, // Will be calculated after edges are built
    createdAt: now,
    updatedAt: now,
  };
}

// =============================================================================
// Location Extraction
// =============================================================================

export function extractLocationNodes(templates: QuestTemplate[]): ForgeNode[] {
  const locationSet = new Set<string>();
  const now = new Date().toISOString();

  for (const quest of templates) {
    for (const loc of quest.location_tags) {
      locationSet.add(loc);
    }
  }

  return Array.from(locationSet).map((loc) => ({
    id: `loc_${loc}`,
    slug: `loc_${loc}`,
    label: formatLocationLabel(loc),
    nodeType: "location" as const,
    domain: "location",
    status: "default" as const,
    summary: `Location: ${loc}`,
    metadata: {},
    connectionCount: 0,
    createdAt: now,
    updatedAt: now,
  }));
}

function formatLocationLabel(loc: string): string {
  // Convert "Latchpoint" → "Latchpoint", "CorpTelemetry" → "Corp Telemetry"
  return loc
    .replace(/([A-Z])/g, " $1")
    .trim()
    .replace(/^./, (s) => s.toUpperCase());
}

// =============================================================================
// Character Extraction
// =============================================================================

export function extractCharacterNodes(templates: QuestTemplate[]): ForgeNode[] {
  const characterMap = new Map<string, { id: string; appearsIn: string[] }>();

  for (const quest of templates) {
    if (quest.npc_giver_id) {
      const existing = characterMap.get(quest.npc_giver_id);
      if (existing) {
        existing.appearsIn.push(quest.slug);
      } else {
        characterMap.set(quest.npc_giver_id, {
          id: quest.npc_giver_id,
          appearsIn: [quest.slug],
        });
      }
    }
  }

  const now = new Date().toISOString();
  return Array.from(characterMap.values()).map((char) => ({
    id: char.id,
    slug: char.id,
    label: formatCharacterLabel(char.id),
    nodeType: "character" as const,
    domain: "character",
    status: "default" as const,
    summary: `NPC appearing in ${char.appearsIn.length} quest(s)`,
    metadata: {
      appearsIn: char.appearsIn,
      role: "quest_giver",
    },
    connectionCount: char.appearsIn.length,
    createdAt: now,
    updatedAt: now,
  }));
}

function formatCharacterLabel(id: string): string {
  // Convert "npc_rook_vance" → "Rook Vance"
  return id
    .replace(/^npc_/, "")
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

// =============================================================================
// Edge Extraction
// =============================================================================

export function extractEdges(templates: QuestTemplate[]): ForgeEdge[] {
  const edges: ForgeEdge[] = [];
  const templateMap = new Map(templates.map((t) => [t.slug, t]));

  for (const quest of templates) {
    // 1. unlocks_on_complete → "unlocks" edges
    for (const targetSlug of quest.unlocks_on_complete ?? []) {
      // Only add edge if target exists
      if (templateMap.has(targetSlug)) {
        edges.push({
          id: `${quest.slug}→unlocks→${targetSlug}`,
          from: quest.slug,
          to: targetSlug,
          relationshipType: "unlocks",
          label: "unlocks",
          strength: 1.0,
        });
      }
    }

    // 2. unlock_gates (quest_complete type) → "requires" edges
    for (const gate of quest.unlock_gates ?? []) {
      if (gate.type === "quest_complete" && typeof gate.key === "string") {
        if (templateMap.has(gate.key)) {
          edges.push({
            id: `${gate.key}→requires→${quest.slug}`,
            from: gate.key,
            to: quest.slug,
            relationshipType: "requires",
            label: "requires",
            strength: 1.0,
          });
        }
      }
    }

    // 3. npc_giver_id → "features" edge to character
    if (quest.npc_giver_id) {
      edges.push({
        id: `${quest.slug}→features→${quest.npc_giver_id}`,
        from: quest.slug,
        to: quest.npc_giver_id,
        relationshipType: "features",
        label: "features",
        strength: 0.5,
      });
    }

    // 4. location_tags → "features" edges to locations (optional, can be noisy)
    // Uncomment if you want location edges:
    // for (const loc of quest.location_tags) {
    //   edges.push({
    //     id: `${quest.slug}→features→loc_${loc}`,
    //     from: quest.slug,
    //     to: `loc_${loc}`,
    //     relationshipType: "features",
    //     label: "at",
    //   });
    // }
  }

  return edges;
}

// =============================================================================
// Cluster Transformation
// =============================================================================

export function chainsToCluster(chains: QuestChain[]): ForgeCluster[] {
  return chains.map((chain) => ({
    id: chain.id,
    label: formatChainLabel(chain.id),
    nodeIds: chain.quests,
  }));
}

function formatChainLabel(chainId: string): string {
  // Convert "onboarding-chain" → "Onboarding"
  // Convert "crew-cluster" → "Raise Crew"
  const labelMap: Record<string, string> = {
    "onboarding-chain": "Onboarding",
    "vibework-chain": "Vibe Work",
    "crew-cluster": "Raise Crew",
    "icewall-cluster": "Break ICE Wall",
    "backdoor-cluster": "Plant Backdoor",
    "act2-chain": "Act 2 Missions",
  };

  return (
    labelMap[chainId] ??
    chainId
      .replace(/-chain$/, "")
      .replace(/-cluster$/, "")
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
  );
}

// =============================================================================
// Full Graph Transformation
// =============================================================================

export function transformQuestsToGraph(
  templates: QuestTemplate[],
  chains: QuestChain[]
): ForgeGraphData {
  // Build nodes
  const questNodes = templates.map(questToNode);
  const characterNodes = extractCharacterNodes(templates);
  // Location nodes are optional - can add later if needed
  // const locationNodes = extractLocationNodes(templates);

  const nodes = [...questNodes, ...characterNodes];

  // Build edges
  const edges = extractEdges(templates);

  // Calculate connection counts for each node
  const connectionCounts = new Map<string, number>();
  for (const edge of edges) {
    connectionCounts.set(edge.from, (connectionCounts.get(edge.from) ?? 0) + 1);
    connectionCounts.set(edge.to, (connectionCounts.get(edge.to) ?? 0) + 1);
  }

  // Update nodes with connection counts
  for (const node of nodes) {
    node.connectionCount = connectionCounts.get(node.id) ?? 0;
  }

  // Build clusters
  const clusters = chainsToCluster(chains);

  return { nodes, edges, clusters };
}
