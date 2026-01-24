/**
 * Manifest Integration Module
 *
 * Handles the final integration of approved assets into the manifest system:
 * - Copies approved GLB files to the proper directory structure
 * - Generates manifest entries with provenance metadata
 * - Updates the assets.json manifest file
 * - Can update POI assetId references
 */

import type { AssetEntry, AssetManifest } from "../assets/manifest";
import type {
  AssetCategory as PipelineCategory,
  AssetRequirement,
  AssetStateEntry,
} from "./types";

// =============================================================================
// Types
// =============================================================================

export type IntegrationResult = {
  success: boolean;
  assetId: string;
  manifestEntry?: AssetEntry;
  destinationPath?: string;
  error?: string;
};

export type BatchIntegrationResult = {
  total: number;
  successful: number;
  failed: number;
  results: IntegrationResult[];
};

type CategoryMapping = {
  [key in PipelineCategory]: string;
};

// =============================================================================
// Constants
// =============================================================================

const CATEGORY_TO_FOLDER: CategoryMapping = {
  building: "buildings",
  prop: "props",
  npc: "npcs",
  ice: "ice",
  environment: "environment",
  marker: "markers",
  // Standee categories
  character: "standees/characters",
  enemy: "standees/enemies",
  drone: "standees/drones",
  terminal: "standees/terminals",
  vehicle: "standees/vehicles",
  terrain: "standees/terrain",
};

const MANIFEST_PATH = "manifests/assets.json";
const GLB_BASE_PATH = "assets/exported/glb";
const GENERATED_MESH_PATH = "generated/meshes";

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Maps pipeline category to manifest category
 */
const mapCategoryToManifest = (
  category: PipelineCategory
): AssetEntry["category"] => {
  switch (category) {
    case "building":
      return "building";
    case "prop":
      return "prop";
    case "npc":
      return "npc";
    case "ice":
      return "ice";
    case "marker":
      return "marker";
    case "environment":
      return "prop"; // Environment assets stored as props
    // Standee categories map to their manifest equivalents
    case "terminal":
      return "terminal";
    case "character":
      return "character";
    case "enemy":
      return "enemy";
    case "drone":
      return "drone";
    case "vehicle":
      return "vehicle";
    case "terrain":
      return "terrain";
    default:
      return "unknown";
  }
};

/**
 * Generates the destination path for an asset
 */
export const getAssetDestinationPath = (
  assetId: string,
  category: PipelineCategory
): string => {
  const folder = CATEGORY_TO_FOLDER[category] ?? "misc";
  return `${GLB_BASE_PATH}/${folder}/${assetId}.glb`;
};

/**
 * Gets the source mesh path from generation
 */
export const getSourceMeshPath = (assetId: string): string => {
  return `${GENERATED_MESH_PATH}/${assetId}.glb`;
};

// =============================================================================
// Manifest Entry Generation
// =============================================================================

/**
 * Creates a manifest entry from an asset requirement and state
 */
export const createManifestEntry = (
  requirement: AssetRequirement,
  state: AssetStateEntry
): AssetEntry => {
  const category = mapCategoryToManifest(requirement.category);
  const destinationPath = getAssetDestinationPath(
    requirement.id,
    requirement.category
  );

  const entry: AssetEntry = {
    id: requirement.id,
    path: destinationPath,
    category,
    scale: 1,
    pivot: requirement.pivot ?? "base",
    source: "Cipherphall Asset Pipeline",
    license: "generated",
    attribution: "Cipherphall",
    collider: requirement.collider ?? (category === "npc" ? "capsule" : "box"),
    tags: [...requirement.tags],
  };

  // Add optional fields if available
  if (requirement.triangleBudget) {
    entry.triangles = requirement.triangleBudget;
  }

  if (requirement.textureBudget) {
    entry.textureMax = requirement.textureBudget;
  }

  // Add provenance metadata to tags
  if (state.meshBackend) {
    entry.tags?.push(`backend:${state.meshBackend}`);
  }

  if (state.integratedAt) {
    entry.tags?.push(`integrated:${state.integratedAt.split("T")[0]}`);
  }

  return entry;
};

// =============================================================================
// Manifest Operations (Browser-safe stubs)
// =============================================================================

/**
 * Loads the current asset manifest
 * Note: In browser context, this fetches from the public path
 */
export const loadManifest = async (): Promise<AssetManifest> => {
  try {
    const response = await fetch(`/${MANIFEST_PATH}`);
    if (!response.ok) {
      throw new Error(`Failed to load manifest: ${response.statusText}`);
    }
    return (await response.json()) as AssetManifest;
  } catch (error) {
    console.warn("Failed to load manifest, returning empty:", error);
    return { assets: [] };
  }
};

/**
 * Checks if an asset already exists in the manifest
 */
export const assetExistsInManifest = (
  manifest: AssetManifest,
  assetId: string
): boolean => {
  return manifest.assets.some((asset) => asset.id === assetId);
};

/**
 * Validates that an asset is ready for integration
 */
export const validateForIntegration = (
  requirement: AssetRequirement,
  state: AssetStateEntry
): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (state.status !== "mesh_approved") {
    errors.push(`Asset status must be 'mesh_approved', got '${state.status}'`);
  }

  if (!state.meshPath) {
    errors.push("No mesh path found in state");
  }

  if (state.meshStatus !== "approved") {
    errors.push(`Mesh must be approved, got '${state.meshStatus}'`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

/**
 * Generates the integration command for copying the mesh file
 * (For use with a backend/CLI tool)
 */
export const generateCopyCommand = (
  assetId: string,
  category: PipelineCategory
): string => {
  const source = getSourceMeshPath(assetId);
  const destination = getAssetDestinationPath(assetId, category);
  return `cp "${source}" "${destination}"`;
};

/**
 * Generates the manifest update JSON for a batch of assets
 * (For use with a backend/CLI tool)
 */
export const generateManifestPatch = (
  requirements: AssetRequirement[],
  states: Map<string, AssetStateEntry>
): AssetEntry[] => {
  const entries: AssetEntry[] = [];

  for (const req of requirements) {
    const state = states.get(req.id);
    if (!state) continue;

    const validation = validateForIntegration(req, state);
    if (!validation.valid) continue;

    entries.push(createManifestEntry(req, state));
  }

  return entries;
};

// =============================================================================
// Integration Workflow (Browser-side preparation)
// =============================================================================

/**
 * Prepares integration data that can be sent to a backend
 * for actual file operations
 */
export type IntegrationRequest = {
  assetId: string;
  sourcePath: string;
  destinationPath: string;
  manifestEntry: AssetEntry;
  linkedPoiIds?: string[];
};

export const prepareIntegrationRequest = (
  requirement: AssetRequirement,
  state: AssetStateEntry
): IntegrationRequest | null => {
  const validation = validateForIntegration(requirement, state);
  if (!validation.valid) {
    console.warn(
      `Asset ${requirement.id} not ready for integration:`,
      validation.errors
    );
    return null;
  }

  const manifestEntry = createManifestEntry(requirement, state);

  return {
    assetId: requirement.id,
    sourcePath: state.meshPath ?? getSourceMeshPath(requirement.id),
    destinationPath: getAssetDestinationPath(requirement.id, requirement.category),
    manifestEntry,
    linkedPoiIds: requirement.linkedPoiIds,
  };
};

/**
 * Prepares batch integration requests
 */
export const prepareBatchIntegration = (
  requirements: AssetRequirement[],
  states: Map<string, AssetStateEntry>
): IntegrationRequest[] => {
  const requests: IntegrationRequest[] = [];

  for (const req of requirements) {
    const state = states.get(req.id);
    if (!state) continue;

    const request = prepareIntegrationRequest(req, state);
    if (request) {
      requests.push(request);
    }
  }

  return requests;
};

// =============================================================================
// POI Linkage Helpers
// =============================================================================

/**
 * Generates a report of POI to asset ID mappings for manual update
 */
export const generatePoiLinkageReport = (
  requirements: AssetRequirement[]
): Map<string, string> => {
  const linkages = new Map<string, string>();

  for (const req of requirements) {
    if (req.linkedPoiIds?.length) {
      for (const poiId of req.linkedPoiIds) {
        linkages.set(poiId, req.id);
      }
    }
  }

  return linkages;
};

/**
 * Exports the POI linkage as a JSON object for manual review
 */
export const exportPoiLinkageJson = (
  requirements: AssetRequirement[]
): Record<string, string> => {
  const linkages = generatePoiLinkageReport(requirements);
  return Object.fromEntries(linkages);
};

// =============================================================================
// Export Integration Script Generator
// =============================================================================

/**
 * Generates a shell script that performs the actual integration
 * (For cases where file system access is needed from CLI)
 */
export const generateIntegrationScript = (
  requests: IntegrationRequest[]
): string => {
  const lines: string[] = [
    "#!/bin/bash",
    "# Asset Pipeline Integration Script",
    `# Generated at ${new Date().toISOString()}`,
    "",
    "set -e",
    "",
    "# Create directories if needed",
  ];

  // Collect unique destination directories
  const directories = new Set<string>();
  for (const req of requests) {
    const dir = req.destinationPath.replace(/\/[^/]+\.glb$/, "");
    directories.add(dir);
  }

  for (const dir of directories) {
    lines.push(`mkdir -p "${dir}"`);
  }

  lines.push("");
  lines.push("# Copy mesh files");

  for (const req of requests) {
    lines.push(`cp "${req.sourcePath}" "${req.destinationPath}"`);
    lines.push(`echo "Copied ${req.assetId}"`);
  }

  lines.push("");
  lines.push("echo 'Integration complete!'");
  lines.push(`echo 'Integrated ${requests.length} assets'`);

  return lines.join("\n");
};

/**
 * Generates the JSON to append to assets.json
 */
export const generateManifestAppendJson = (
  requests: IntegrationRequest[]
): string => {
  const entries = requests.map((req) => req.manifestEntry);
  return JSON.stringify(entries, null, 2);
};
