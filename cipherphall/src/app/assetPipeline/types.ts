/**
 * Asset Pipeline Types
 *
 * Defines the theming system and asset generation workflow types.
 * Themes allow users to create different style profiles for different projects.
 */

// =============================================================================
// Theme System
// =============================================================================

/**
 * Metahuman race definitions for NPC generation
 */
export type RaceDefinition = {
  id: string;
  name: string;
  description: string;
  physicalTraits: string; // Prompt text describing physical characteristics
  scaleModifier: number;  // 1.0 = normal, 1.5 = troll-sized
};

/**
 * Visual style configuration for image generation
 */
export type VisualStyle = {
  id: string;
  name: string;
  stylePrefix: string;     // Prepended to all prompts
  styleSuffix?: string;    // Appended to all prompts
  colorPalette?: string;   // Color guidance
  lightingNotes?: string;  // Lighting style
};

/**
 * Asset category budget and metadata defaults
 */
export type CategoryDefaults = {
  triangleBudget: number;
  textureBudget: number;
  defaultPivot: "base" | "center";
  defaultCollider: "box" | "capsule" | "mesh";
};

/**
 * A Theme defines a complete style profile for asset generation.
 * Users can create multiple themes for different projects or art styles.
 */
export type AssetTheme = {
  id: string;
  name: string;
  description: string;

  // Visual style settings
  visualStyles: {
    default: VisualStyle;
    building?: VisualStyle;
    prop?: VisualStyle;
    npc?: VisualStyle;
    ice?: VisualStyle;
    environment?: VisualStyle;
  };

  // Race definitions (for NPCs)
  races: RaceDefinition[];

  // Category-specific defaults
  categoryDefaults: {
    building: CategoryDefaults;
    prop: CategoryDefaults;
    npc: CategoryDefaults;
    ice: CategoryDefaults;
    environment: CategoryDefaults;
    marker: CategoryDefaults;
  };

  // Prompt templates
  promptTemplates: {
    npcPose: string;          // Pose/framing for humanoid characters
    creatureFraming?: string; // Framing for creatures/animals (non-humanoid NPCs)
    buildingFraming: string;  // Framing for buildings
    propFraming: string;      // Framing for props
  };

  // Districts/locations defined by this theme
  districts: ThemeDistrict[];

  // Metadata
  createdAt: string;
  updatedAt: string;
  version: string;
};

/**
 * District definition within a theme
 */
export type ThemeDistrict = {
  id: string;
  name: string;
  description: string;
  visualMood?: string;     // Additional prompt text for district-specific assets
  dominantRaces?: string[]; // Race IDs more common in this district
};

// =============================================================================
// Asset Catalog
// =============================================================================

export type AssetCategory =
  | "building"
  | "prop"
  | "npc"
  | "ice"
  | "environment"
  | "marker"
  // Standee categories
  | "character"
  | "enemy"
  | "drone"
  | "terminal"
  | "vehicle"
  | "terrain";

export type AssetPriority = "critical" | "high" | "medium" | "low";

/**
 * Single asset requirement in the catalog
 */
export type AssetRequirement = {
  id: string;
  displayName: string;
  category: AssetCategory;
  subcategory?: string;

  // Standee-specific
  sizeClass: SizeClass;     // small | standard | large | huge
  hexFootprint: number;     // 1 or 2 hexes

  // Location/context
  district?: string;

  // Prompt configuration
  basePrompt: string;

  // NPC-specific
  race?: string;           // Race ID from theme

  // Pipeline flags
  needs3DMesh: boolean;    // True for props needing full 3D (Tripo)
  existsInManifest?: boolean;  // True if already present in assets.json manifest
  legacyId?: string;           // Legacy asset ID for cross-referencing

  // Budget overrides (uses theme defaults if not specified)
  triangleBudget?: number;
  textureBudget?: number;

  // Manifest integration
  pivot?: "base" | "center";
  collider?: "box" | "capsule" | "mesh";
  tags: string[];

  // POI linkage
  linkedPoiIds?: string[];

  // Quest dependencies
  questDependencies?: string[];

  // Priority
  priority: AssetPriority;

  // Notes
  notes?: string;
};

/**
 * Complete asset catalog for a theme
 */
export type AssetCatalog = {
  themeId: string;
  version: string;
  generatedAt: string;
  requirements: AssetRequirement[];
};

// =============================================================================
// Pipeline State
// =============================================================================

export type AssetStatus =
  | "new"            // Untouched, no work started
  | "draft"          // Prompt ready for image generation
  | "image_queued"   // Image generation in progress
  | "image_ready"    // Image generated, awaiting review
  | "image_approved" // Image approved for cutout/mesh generation
  // Standee cutout path (default)
  | "cutout_queued"  // Blender cutout processing in progress
  | "cutout_ready"   // Cutout generated, awaiting review
  | "cutout_approved" // Cutout approved for manifest integration
  // Mesh path (opt-in for props)
  | "mesh_queued"    // Mesh generation in progress
  | "mesh_ready"     // Mesh generated, awaiting review
  | "mesh_approved"  // Mesh approved for manifest integration
  | "integrated";    // Added to manifest and linked to POIs

export type MeshBackend = "tripo" | "meshy" | "object_capture" | "photogrammetry" | "blender_cutout";

/**
 * Standee size classes for hex grid integration
 */
export type SizeClass = "small" | "standard" | "large" | "huge";

/**
 * State entry for a single asset in the pipeline
 */
export type AssetStateEntry = {
  assetId: string;
  themeId: string;
  status: AssetStatus;

  // Image generation
  imageRunId: string | null;
  imageStatus: "pending" | "generating" | "ready" | "failed" | "approved" | null;
  imagePath: string | null;
  imageApprovedAt: string | null;

  // Standee cutout tracking
  cutoutJobId: string | null;
  cutoutStatus: "pending" | "processing" | "ready" | "failed" | "approved" | null;
  cutoutBlendPath: string | null;
  cutoutGlbPath: string | null;
  cutoutApprovedAt: string | null;

  // Size class
  sizeClass: SizeClass;
  hexFootprint: number;

  // Mesh generation (opt-in for props needing full 3D)
  meshBackend: MeshBackend | null;
  meshStatus: "pending" | "queued" | "generating" | "ready" | "failed" | "approved" | null;
  meshPath: string | null;
  meshApprovedAt: string | null;

  // Manifest integration
  manifestEntryId: string | null;
  integratedAt: string | null;

  // Audit
  createdAt: string;
  updatedAt: string;
  history: StateHistoryEntry[];
};

export type StateHistoryEntry = {
  timestamp: string;
  action: string;
  fromStatus: AssetStatus;
  toStatus: AssetStatus;
  metadata?: Record<string, unknown>;
};

/**
 * Budget tracking for mesh generation
 */
export type BudgetConfig = {
  totalCredits: number;
  costPerMesh: number;
  alertThresholds: {
    warning: number;   // e.g., 0.75 (75%)
    critical: number;  // e.g., 0.90 (90%)
    stop: number;      // e.g., 0.95 (95%)
  };
};

export type BudgetState = {
  totalBudget: number;
  creditsUsed: number;
  creditsRemaining: number;
  meshesGenerated: number;
  meshesFailed: number;
  alertLevel: "ok" | "warning" | "critical" | "stop";
  history: BudgetHistoryEntry[];
};

export type BudgetHistoryEntry = {
  timestamp: string;
  assetId: string;
  credits: number;
  success: boolean;
  runningTotal: number;
};

/**
 * Complete pipeline state
 */
export type PipelineState = {
  version: string;
  lastUpdated: string;
  activeThemeId: string;
  entries: Record<string, AssetStateEntry>; // keyed by assetId
  stats: {
    total: number;
    byStatus: Record<AssetStatus, number>;
    byCategory: Record<AssetCategory, number>;
  };
  budget: BudgetState;
};

// =============================================================================
// Theme Storage
// =============================================================================

/**
 * Storage structure for themes
 */
export type ThemeStorage = {
  version: string;
  themes: Record<string, AssetTheme>; // keyed by theme ID
  activeThemeId: string;
};
