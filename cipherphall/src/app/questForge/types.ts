/**
 * Quest Forge Types
 * Types for the visual quest graph editor and AI-powered narrative builder
 */

import type { QuestCategory, QuestArchetype, RewardBundle } from "../quests/schemas/questTemplate";

// =============================================================================
// Node Types
// =============================================================================

export type ForgeNodeType =
  | "quest"
  | "character"
  | "location"
  | "story_arc"
  | "item"
  | "faction";

export type ForgeNodeStatus =
  | "default"
  | "draft"
  | "active"
  | "complete"
  | "blocked"
  | "archived";

export interface ForgeNodeMetadata {
  archetype?: QuestArchetype;
  objectives?: number;
  npcGiver?: string | null;
  locations?: string[];
  rewards?: RewardBundle;
  category?: QuestCategory;
  // Ghost node metadata
  isGhost?: boolean;
  sourceNodeId?: string;
  aiGenerated?: boolean;
  generatedAt?: string;
  aiModel?: string;
  aiPrompt?: string;
  // Character metadata
  appearsIn?: string[];
  role?: string;
  personality?: string[];
  bio?: string;
  // Location metadata
  district?: string;
  locationType?: "hub" | "interior" | "district" | "ether";
  // Story arc metadata
  themes?: string[];
  questIds?: string[];
  // Item metadata
  itemType?: string;
  rarity?: string;
  // Faction metadata
  alignment?: string;
  influence?: number;
  // Notes and comments
  notes?: string[];
  sourceFile?: string;
  // Index signature for compatibility with Record<string, unknown>
  [key: string]: unknown;
}

export interface ForgeNode {
  id: string;
  slug: string;
  label: string;
  nodeType: ForgeNodeType;
  domain: string; // category for quests, or custom domain
  status: ForgeNodeStatus;
  summary?: string;
  description?: string;
  metadata: ForgeNodeMetadata;
  // Required by NeuronVisualNode
  connectionCount: number;
  createdAt: string;
  updatedAt: string;
  // Embedding for semantic search (optional)
  embedding?: number[];
}

// =============================================================================
// Edge Types
// =============================================================================

export type ForgeEdgeType =
  | "unlocks"      // Quest A completion unlocks Quest B
  | "requires"     // Quest B requires Quest A
  | "features"     // Quest features Character/Location/Item
  | "belongs_to"   // Quest belongs to Story Arc
  | "branches_to"  // Narrative branch (success/failure paths)
  | "references";  // Lore/dialogue reference

export interface ForgeEdge {
  id: string;
  from: string;
  to: string;
  relationshipType: ForgeEdgeType;
  label?: string;
  strength: number;
  metadata?: Record<string, unknown>;
}

// =============================================================================
// Cluster Types
// =============================================================================

export interface ForgeCluster {
  id: string;
  label: string;
  nodeIds: string[];
  color?: string;
  position?: { x: number; y: number; z: number };
  metadata?: Record<string, unknown>;
}

// =============================================================================
// Graph Data
// =============================================================================

export interface ForgeGraphData {
  nodes: ForgeNode[];
  edges: ForgeEdge[];
  clusters: ForgeCluster[];
}

// =============================================================================
// Domain Colors
// =============================================================================

// Cyberpunk color palette for Quest Forge
// Includes both node types and quest categories for domain-based coloring
export const DOMAIN_COLORS: Record<string, string> = {
  // Node types (non-quest)
  character: "#ff6b9d",  // Hot pink - NPCs and characters
  location: "#39ff14",   // Neon green - locations/places
  story_arc: "#bf5fff",  // Purple - narrative arcs
  item: "#ffb800",       // Gold - items/rewards
  faction: "#ff3131",    // Red - factions/groups
  // Quest categories
  onboarding: "#22c55e", // Green - tutorial/intro quests
  vibework: "#f59e0b",   // Amber - vibe work quests
  midgame: "#3b82f6",    // Blue - mid-game quests
  act2: "#8b5cf6",       // Violet - act 2 quests
  side: "#6b7280",       // Gray - side quests
  // Fallback for uncategorized quests
  quest: "#00d4ff",      // Cyan - default quest color
};

export const STATUS_COLORS: Record<ForgeNodeStatus, string> = {
  default: "#c0c5ff",    // light blue
  draft: "#fbbf24",      // amber (ghost nodes)
  active: "#22c55e",     // green
  complete: "#3b82f6",   // blue
  blocked: "#ef4444",    // red
  archived: "#6b7280",   // gray
};

export const CATEGORY_COLORS: Record<QuestCategory, string> = {
  onboarding: "#22c55e", // green
  vibework: "#f59e0b",   // amber
  midgame: "#3b82f6",    // blue
  act2: "#8b5cf6",       // violet
  side: "#6b7280",       // gray
  faction: "#ef4444",    // red
};

// =============================================================================
// AI Suggestion Types
// =============================================================================

export type SuggestionType = "edge" | "node" | "branch" | "bio" | "gap";
export type SuggestionStatus = "pending" | "approved" | "rejected";

export interface ForgeSuggestion {
  id: string;
  type: SuggestionType;
  status: SuggestionStatus;
  confidence: number;
  reasoning: string;
  payload: {
    node?: Partial<ForgeNode> & {
      // Extra fields from AI generation
      archetype?: string;
      connection_type?: string;
    };
    edge?: Partial<ForgeEdge>;
    text?: string;
  };
  aiModel: string;
  prompt: string;
  createdAt: string;
  reviewedAt?: string;
}

// =============================================================================
// AI Generation Types
// =============================================================================

export type AIGenerationType =
  | "suggest_branch"
  | "generate_bio"
  | "find_gaps"
  | "expand_arc"
  | "infer_edges";

export interface AIGenerationRequest {
  type: AIGenerationType;
  context: {
    nodeIds?: string[];
    questId?: string;
    questLabel?: string;
    questDescription?: string;
    questType?: string;
    characterName?: string;
    storyArc?: string;
    connectedNodes?: string[];
  };
  parameters?: {
    maxSuggestions?: number;
    creativity?: number;
  };
}

export interface AIGenerationResult {
  suggestions: ForgeSuggestion[];
  tokensUsed: number;
  model: string;
}

// =============================================================================
// Export Types
// =============================================================================

export type ExportFormat = "json" | "markdown" | "mermaid" | "agent";

export interface ExportOptions {
  format: ExportFormat;
  includeMetadata: boolean;
  includeEmbeddings: boolean;
  filterByStatus?: ForgeNodeStatus[];
  filterByDomain?: string[];
}

export interface ExportResult {
  content: string;
  filename: string;
  mimeType: string;
}

// =============================================================================
// Filter Types
// =============================================================================

export interface ForgeFilters {
  nodeTypes: ForgeNodeType[];
  domains: string[];
  statuses: ForgeNodeStatus[];
  searchQuery: string;
  showSuggestions: boolean;
  showGhostNodes: boolean;
}

export const DEFAULT_FILTERS: ForgeFilters = {
  nodeTypes: [],
  domains: [],
  statuses: [],
  searchQuery: "",
  showSuggestions: true,
  showGhostNodes: true,
};

// =============================================================================
// View State
// =============================================================================

export type ForgeViewMode = "graph" | "timeline" | "list";
export type ForgeDetailTab = "overview" | "connections" | "history" | "ai";

export interface ForgeViewState {
  mode: ForgeViewMode;
  selectedNodeId: string | null;
  focusedClusterId: string | null;
  detailTab: ForgeDetailTab;
  filters: ForgeFilters;
  zoom: number;
  cameraPosition: [number, number, number];
}
