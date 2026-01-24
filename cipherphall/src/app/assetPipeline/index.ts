/**
 * Asset Pipeline Module
 *
 * Provides theming system and asset generation workflow for the Cipherphall project.
 *
 * Key exports:
 * - Types for themes, catalogs, and pipeline state
 * - Theme manager for CRUD operations
 * - Built-in Cipherphall theme
 */

// Types
export * from "./types";

// Theme management
export {
  loadThemeStorage,
  saveThemeStorage,
  getAllThemes,
  getTheme,
  getActiveTheme,
  getActiveThemeId,
  setActiveTheme,
  createTheme,
  updateTheme,
  deleteTheme,
  duplicateTheme,
  exportTheme,
  importTheme,
  exportAllThemes,
  useTheme,
} from "./themeManager";

// Built-in themes
export {
  CIPHERPHALL_THEME,
  CIPHERPHALL_RACES,
  CIPHERPHALL_DISTRICTS,
  getStyleForCategory,
  getRaceById,
  getDistrictById,
  buildAssetPrompt,
} from "./themes/cipherphall";

// State management
export {
  // Storage
  loadPipelineState,
  savePipelineState,
  clearPipelineState,
  exportStateToJson,
  importStateFromJson,
  // Catalog import
  importCatalogToState,
  // Transitions
  canTransition,
  transitionAsset,
  transitionAssets,
  // Image generation
  queueImageGeneration,
  completeImageGeneration,
  failImageGeneration,
  // Cutout generation (standee-first path)
  queueCutoutGeneration,
  completeCutoutGeneration,
  failCutoutGeneration,
  approveCutout,
  // Mesh generation (optional path)
  canGenerateMesh,
  queueMeshGeneration,
  completeMeshGeneration,
  failMeshGeneration,
  // Integration
  markAsIntegrated,
  // Budget
  getBudgetState,
  adjustBudget,
  // Queries
  getAssetsByStatus,
  getAssetState,
  getAllAssetStates,
  getPipelineStats,
} from "./stateManager";

// Catalog image queue (bridges Asset Pipeline with Image-to-3D)
export {
  queueCatalogAssetImage,
  queueCatalogAssetsBulk,
  getCatalogImageRuns,
  getImageRunForAsset,
  approveImageRun,
  rejectImageRun,
  resetAssetToDraft,
  syncMeshQueued,
  syncMeshComplete,
  syncMeshApproved,
  syncAssetIntegrated,
  syncAllIntegratedAssets,
} from "./catalogImageQueue";

// Manifest integration
export {
  // Types
  type IntegrationResult,
  type BatchIntegrationResult,
  type IntegrationRequest,
  // Path helpers
  getAssetDestinationPath,
  getSourceMeshPath,
  // Entry generation
  createManifestEntry,
  // Manifest operations
  loadManifest,
  assetExistsInManifest,
  validateForIntegration,
  // Command generation
  generateCopyCommand,
  generateManifestPatch,
  // Integration workflow
  prepareIntegrationRequest,
  prepareBatchIntegration,
  // POI linkage
  generatePoiLinkageReport,
  exportPoiLinkageJson,
  // Script generation
  generateIntegrationScript,
  generateManifestAppendJson,
} from "./manifestIntegration";
