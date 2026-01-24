/**
 * Asset Pipeline State Manager
 *
 * Manages the lifecycle of assets from catalog through image generation,
 * mesh generation, and manifest integration. State is persisted to PostgreSQL
 * via Tauri IPC commands.
 *
 * State Flow:
 * new → draft → image_queued → image_ready → image_approved →
 * mesh_queued → mesh_ready → mesh_approved → integrated
 */

import type {
  AssetStatus,
  AssetStateEntry,
  PipelineState,
  AssetCatalog,
  AssetRequirement,
  StateHistoryEntry,
  BudgetState,
  BudgetHistoryEntry,
  AssetCategory,
  SizeClass,
} from "./types";
import * as tauri from "../tauri/client";

// =============================================================================
// Constants
// =============================================================================

const STATE_VERSION = "1.0.0";

const DEFAULT_BUDGET_CONFIG = {
  totalCredits: 10000,
  costPerMesh: 30,
  alertThresholds: {
    warning: 0.75,
    critical: 0.90,
    stop: 0.95,
  },
};

// =============================================================================
// Local Cache (for synchronous access patterns)
// =============================================================================

let cachedState: PipelineState | null = null;
let cachePromise: Promise<PipelineState> | null = null;

// =============================================================================
// Default State
// =============================================================================

function createDefaultBudgetState(): BudgetState {
  return {
    totalBudget: DEFAULT_BUDGET_CONFIG.totalCredits,
    creditsUsed: 0,
    creditsRemaining: DEFAULT_BUDGET_CONFIG.totalCredits,
    meshesGenerated: 0,
    meshesFailed: 0,
    alertLevel: "ok",
    history: [],
  };
}

function createDefaultPipelineState(): PipelineState {
  return {
    version: STATE_VERSION,
    lastUpdated: new Date().toISOString(),
    activeThemeId: "cipherphall",
    entries: {},
    stats: {
      total: 0,
      byStatus: {} as Record<AssetStatus, number>,
      byCategory: {} as Record<AssetCategory, number>,
    },
    budget: createDefaultBudgetState(),
  };
}

// =============================================================================
// State Transitions (Valid Moves)
// =============================================================================

const VALID_TRANSITIONS: Record<AssetStatus, AssetStatus[]> = {
  new: ["draft"],
  draft: ["image_queued", "new"], // can go back to new
  image_queued: ["image_ready", "draft"], // can fail back to draft
  image_ready: ["image_approved", "draft"], // can reject back to draft
  // From image_approved: default path is cutout, mesh is opt-in for props
  image_approved: ["cutout_queued", "mesh_queued", "image_ready", "draft"],
  // Standee cutout path (default)
  cutout_queued: ["cutout_ready", "image_approved", "draft"], // can fail back or reset
  cutout_ready: ["cutout_approved", "image_approved", "draft"], // can reject or reset
  cutout_approved: ["integrated", "cutout_ready", "draft"], // can unapprove or reset
  // Mesh path (opt-in for props needing full 3D)
  mesh_queued: ["mesh_ready", "image_approved", "draft"], // can fail back or reset
  mesh_ready: ["mesh_approved", "image_approved", "draft"], // can reject or reset
  mesh_approved: ["integrated", "mesh_ready", "draft"], // can unapprove or reset
  integrated: [], // terminal state
};

// =============================================================================
// Type Converters (Database ↔ TypeScript)
// =============================================================================

function dbEntryToLocal(db: tauri.DbAssetStateEntry): AssetStateEntry {
  return {
    assetId: db.assetId,
    themeId: db.themeId,
    status: db.status as AssetStatus,
    imageRunId: db.imageRunId ?? null,
    imageStatus: (db.imageStatus as AssetStateEntry["imageStatus"]) ?? null,
    imagePath: db.imagePath ?? null,
    imageApprovedAt: db.imageApprovedAt ?? null,
    // Standee cutout tracking
    cutoutJobId: (db as Record<string, unknown>).cutoutJobId as string | null ?? null,
    cutoutStatus: ((db as Record<string, unknown>).cutoutStatus as AssetStateEntry["cutoutStatus"]) ?? null,
    cutoutBlendPath: (db as Record<string, unknown>).cutoutBlendPath as string | null ?? null,
    cutoutGlbPath: (db as Record<string, unknown>).cutoutGlbPath as string | null ?? null,
    cutoutApprovedAt: (db as Record<string, unknown>).cutoutApprovedAt as string | null ?? null,
    // Size class (defaults for migration)
    sizeClass: ((db as Record<string, unknown>).sizeClass as SizeClass) ?? "standard",
    hexFootprint: ((db as Record<string, unknown>).hexFootprint as number) ?? 1,
    // Mesh generation
    meshBackend: (db.meshBackend as AssetStateEntry["meshBackend"]) ?? null,
    meshStatus: (db.meshStatus as AssetStateEntry["meshStatus"]) ?? null,
    meshPath: db.meshPath ?? null,
    meshApprovedAt: db.meshApprovedAt ?? null,
    manifestEntryId: db.manifestEntryId ?? null,
    integratedAt: db.integratedAt ?? null,
    createdAt: db.createdAt,
    updatedAt: db.updatedAt,
    history: Array.isArray(db.history) ? db.history as StateHistoryEntry[] : [],
  };
}

function localEntryToDb(entry: AssetStateEntry): tauri.DbAssetStateEntry {
  return {
    assetId: entry.assetId,
    themeId: entry.themeId,
    status: entry.status,
    imageRunId: entry.imageRunId,
    imageStatus: entry.imageStatus,
    imagePath: entry.imagePath,
    imageApprovedAt: entry.imageApprovedAt,
    // Standee cutout tracking
    cutoutJobId: entry.cutoutJobId,
    cutoutStatus: entry.cutoutStatus,
    cutoutBlendPath: entry.cutoutBlendPath,
    cutoutGlbPath: entry.cutoutGlbPath,
    cutoutApprovedAt: entry.cutoutApprovedAt,
    // Size class
    sizeClass: entry.sizeClass,
    hexFootprint: entry.hexFootprint,
    // Mesh generation
    meshBackend: entry.meshBackend,
    meshStatus: entry.meshStatus,
    meshPath: entry.meshPath,
    meshApprovedAt: entry.meshApprovedAt,
    manifestEntryId: entry.manifestEntryId,
    integratedAt: entry.integratedAt,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
    history: entry.history,
  } as tauri.DbAssetStateEntry;
}

function dbBudgetToLocal(db: tauri.DbPipelineState["budget"]): BudgetState {
  return {
    totalBudget: db.totalBudget,
    creditsUsed: db.creditsUsed,
    creditsRemaining: db.creditsRemaining,
    meshesGenerated: db.meshesGenerated,
    meshesFailed: db.meshesFailed,
    alertLevel: db.alertLevel as BudgetState["alertLevel"],
    history: Array.isArray(db.history) ? db.history as BudgetHistoryEntry[] : [],
  };
}

// =============================================================================
// Database Storage Functions (Async)
// =============================================================================

/**
 * Load pipeline state from database
 */
export async function loadPipelineStateAsync(): Promise<PipelineState> {
  try {
    // Load pipeline state (budget, theme)
    const stateResult = await tauri.getPipelineState();
    if (!stateResult.ok || !stateResult.data) {
      console.error("Failed to load pipeline state:", stateResult.error);
      return createDefaultPipelineState();
    }

    // Load all asset entries
    const entriesResult = await tauri.listAssetStates();
    if (!entriesResult.ok) {
      console.error("Failed to load asset states:", entriesResult.error);
      return createDefaultPipelineState();
    }

    const dbState = stateResult.data;
    const dbEntries = entriesResult.data ?? [];

    // Convert to local format
    const entries: Record<string, AssetStateEntry> = {};
    dbEntries.forEach((dbEntry) => {
      entries[dbEntry.assetId] = dbEntryToLocal(dbEntry);
    });

    const state: PipelineState = {
      version: dbState.version,
      lastUpdated: dbState.lastUpdated,
      activeThemeId: dbState.activeThemeId,
      entries,
      stats: {
        total: 0,
        byStatus: {} as Record<AssetStatus, number>,
        byCategory: {} as Record<AssetCategory, number>,
      },
      budget: dbBudgetToLocal(dbState.budget),
    };

    recalculateStats(state);
    cachedState = state;
    return state;
  } catch (error) {
    console.error("Failed to load pipeline state:", error);
    return createDefaultPipelineState();
  }
}

/**
 * Save an asset entry to database
 */
async function saveAssetEntryAsync(entry: AssetStateEntry): Promise<boolean> {
  try {
    const result = await tauri.upsertAssetState(localEntryToDb(entry));
    return result.ok && result.data === true;
  } catch (error) {
    console.error("Failed to save asset entry:", error);
    return false;
  }
}

/**
 * Save pipeline budget state to database
 */
async function saveBudgetStateAsync(state: PipelineState): Promise<boolean> {
  try {
    const dbState: tauri.DbPipelineState = {
      version: state.version,
      lastUpdated: new Date().toISOString(),
      activeThemeId: state.activeThemeId,
      budget: {
        totalBudget: state.budget.totalBudget,
        creditsUsed: state.budget.creditsUsed,
        creditsRemaining: state.budget.creditsRemaining,
        meshesGenerated: state.budget.meshesGenerated,
        meshesFailed: state.budget.meshesFailed,
        alertLevel: state.budget.alertLevel,
        history: state.budget.history,
      },
    };
    const result = await tauri.updatePipelineState(dbState);
    return result.ok && result.data === true;
  } catch (error) {
    console.error("Failed to save budget state:", error);
    return false;
  }
}

// =============================================================================
// Synchronous API (Uses Cache)
// =============================================================================

/**
 * Load pipeline state from cache (synchronous)
 * Call ensureCacheLoaded() first if cache might be empty
 */
export function loadPipelineState(): PipelineState {
  if (cachedState) {
    return cachedState;
  }
  // Return default state if cache not loaded
  // Caller should use loadPipelineStateAsync() or ensureCacheLoaded() for async loading
  return createDefaultPipelineState();
}

/**
 * Ensure cache is loaded (call once on app init)
 */
export async function ensureCacheLoaded(): Promise<PipelineState> {
  if (cachedState) {
    return cachedState;
  }
  if (cachePromise) {
    return cachePromise;
  }
  cachePromise = loadPipelineStateAsync();
  const state = await cachePromise;
  cachePromise = null;
  return state;
}

/**
 * Invalidate the cache (forces reload on next access)
 */
export function invalidateCache(): void {
  cachedState = null;
  cachePromise = null;
}

/**
 * Save pipeline state - updates cache and persists to database
 * Note: This is now async internally but maintains sync signature for compatibility
 */
export function savePipelineState(state: PipelineState): void {
  state.lastUpdated = new Date().toISOString();
  cachedState = state;
  // Fire-and-forget save to database (errors logged internally)
  saveBudgetStateAsync(state).catch((err) =>
    console.error("Failed to persist pipeline state:", err)
  );
}

/**
 * Clear all pipeline state (for reset)
 */
export function clearPipelineState(): void {
  cachedState = null;
  cachePromise = null;
  // Note: Doesn't clear database - add explicit database clear if needed
}

// =============================================================================
// Catalog Import
// =============================================================================

/**
 * Initialize state entries from a catalog (async)
 * Creates state entries for assets not already tracked
 */
export async function importCatalogToStateAsync(
  catalog: AssetCatalog
): Promise<PipelineState> {
  const state = await ensureCacheLoaded();

  const newEntries: AssetStateEntry[] = [];
  catalog.requirements.forEach((req) => {
    if (!state.entries[req.id]) {
      const entry = createStateEntry(req, catalog.themeId);
      state.entries[req.id] = entry;
      newEntries.push(entry);
    }
  });

  // Batch save new entries to database
  if (newEntries.length > 0) {
    try {
      const dbEntries = newEntries.map(localEntryToDb);
      await tauri.batchUpsertAssetStates(dbEntries);
    } catch (error) {
      console.error("Failed to save new catalog entries:", error);
    }
  }

  recalculateStats(state);
  cachedState = state;

  return state;
}

/**
 * Synchronous wrapper (uses cache)
 */
export function importCatalogToState(catalog: AssetCatalog): PipelineState {
  const state = loadPipelineState();

  catalog.requirements.forEach((req) => {
    if (!state.entries[req.id]) {
      state.entries[req.id] = createStateEntry(req, catalog.themeId);
    }
  });

  recalculateStats(state);
  cachedState = state;

  // Fire-and-forget batch save
  const newEntries = catalog.requirements
    .filter((req) => !state.entries[req.id])
    .map((req) => createStateEntry(req, catalog.themeId));
  if (newEntries.length > 0) {
    tauri.batchUpsertAssetStates(newEntries.map(localEntryToDb)).catch((err) =>
      console.error("Failed to persist catalog entries:", err)
    );
  }

  return state;
}

/**
 * Create a new state entry from a catalog requirement
 */
function createStateEntry(
  req: AssetRequirement,
  themeId: string
): AssetStateEntry {
  const now = new Date().toISOString();
  return {
    assetId: req.id,
    themeId,
    status: "new",
    imageRunId: null,
    imageStatus: null,
    imagePath: null,
    imageApprovedAt: null,
    // Standee cutout tracking
    cutoutJobId: null,
    cutoutStatus: null,
    cutoutBlendPath: null,
    cutoutGlbPath: null,
    cutoutApprovedAt: null,
    // Size class from catalog requirement
    sizeClass: req.sizeClass ?? "standard",
    hexFootprint: req.hexFootprint ?? 1,
    // Mesh generation
    meshBackend: null,
    meshStatus: null,
    meshPath: null,
    meshApprovedAt: null,
    manifestEntryId: null,
    integratedAt: null,
    createdAt: now,
    updatedAt: now,
    history: [
      {
        timestamp: now,
        action: "created",
        fromStatus: "new",
        toStatus: "new",
      },
    ],
  };
}

// =============================================================================
// State Transitions
// =============================================================================

/**
 * Check if a transition is valid
 */
export function canTransition(from: AssetStatus, to: AssetStatus): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

/**
 * Transition a single asset to a new status (async)
 */
export async function transitionAssetAsync(
  assetId: string,
  toStatus: AssetStatus,
  metadata?: Record<string, unknown>
): Promise<AssetStateEntry | null> {
  const state = await ensureCacheLoaded();
  const entry = state.entries[assetId];

  if (!entry) {
    console.error(`Asset not found: ${assetId}`);
    return null;
  }

  if (!canTransition(entry.status, toStatus)) {
    console.error(
      `Invalid transition: ${entry.status} → ${toStatus} for asset ${assetId}`
    );
    return null;
  }

  const historyEntry: StateHistoryEntry = {
    timestamp: new Date().toISOString(),
    action: `transition_to_${toStatus}`,
    fromStatus: entry.status,
    toStatus,
    metadata,
  };

  entry.status = toStatus;
  entry.updatedAt = new Date().toISOString();
  entry.history.push(historyEntry);

  // Update status-specific fields
  switch (toStatus) {
    case "image_approved":
      entry.imageApprovedAt = new Date().toISOString();
      break;
    case "cutout_approved":
      entry.cutoutApprovedAt = new Date().toISOString();
      break;
    case "mesh_approved":
      entry.meshApprovedAt = new Date().toISOString();
      break;
    case "integrated":
      entry.integratedAt = new Date().toISOString();
      break;
  }

  // Save to database
  await saveAssetEntryAsync(entry);

  recalculateStats(state);
  cachedState = state;

  return entry;
}

/**
 * Transition a single asset to a new status (sync with async fire-and-forget)
 */
export function transitionAsset(
  assetId: string,
  toStatus: AssetStatus,
  metadata?: Record<string, unknown>
): AssetStateEntry | null {
  const state = loadPipelineState();
  const entry = state.entries[assetId];

  if (!entry) {
    console.error(`Asset not found: ${assetId}`);
    return null;
  }

  if (!canTransition(entry.status, toStatus)) {
    console.error(
      `Invalid transition: ${entry.status} → ${toStatus} for asset ${assetId}`
    );
    return null;
  }

  const historyEntry: StateHistoryEntry = {
    timestamp: new Date().toISOString(),
    action: `transition_to_${toStatus}`,
    fromStatus: entry.status,
    toStatus,
    metadata,
  };

  entry.status = toStatus;
  entry.updatedAt = new Date().toISOString();
  entry.history.push(historyEntry);

  // Update status-specific fields
  switch (toStatus) {
    case "image_approved":
      entry.imageApprovedAt = new Date().toISOString();
      break;
    case "cutout_approved":
      entry.cutoutApprovedAt = new Date().toISOString();
      break;
    case "mesh_approved":
      entry.meshApprovedAt = new Date().toISOString();
      break;
    case "integrated":
      entry.integratedAt = new Date().toISOString();
      break;
  }

  recalculateStats(state);
  cachedState = state;

  // Fire-and-forget save to database
  saveAssetEntryAsync(entry).catch((err) =>
    console.error("Failed to persist asset transition:", err)
  );

  return entry;
}

/**
 * Batch transition multiple assets
 */
export function transitionAssets(
  assetIds: string[],
  toStatus: AssetStatus,
  metadata?: Record<string, unknown>
): { success: string[]; failed: string[] } {
  const success: string[] = [];
  const failed: string[] = [];

  assetIds.forEach((id) => {
    const result = transitionAsset(id, toStatus, metadata);
    if (result) {
      success.push(id);
    } else {
      failed.push(id);
    }
  });

  return { success, failed };
}

// =============================================================================
// Image Generation Tracking
// =============================================================================

/**
 * Mark asset as queued for image generation
 */
export function queueImageGeneration(assetId: string, runId: string): boolean {
  const state = loadPipelineState();
  const entry = state.entries[assetId];

  if (!entry || entry.status !== "draft") {
    return false;
  }

  entry.status = "image_queued";
  entry.imageRunId = runId;
  entry.imageStatus = "generating";
  entry.updatedAt = new Date().toISOString();
  entry.history.push({
    timestamp: new Date().toISOString(),
    action: "image_generation_started",
    fromStatus: "draft",
    toStatus: "image_queued",
    metadata: { runId },
  });

  cachedState = state;
  saveAssetEntryAsync(entry).catch((err) =>
    console.error("Failed to persist image queue:", err)
  );
  return true;
}

/**
 * Mark image generation as complete
 */
export function completeImageGeneration(
  assetId: string,
  imagePath: string
): boolean {
  const state = loadPipelineState();
  const entry = state.entries[assetId];

  if (!entry || entry.status !== "image_queued") {
    return false;
  }

  entry.status = "image_ready";
  entry.imageStatus = "ready";
  entry.imagePath = imagePath;
  entry.updatedAt = new Date().toISOString();
  entry.history.push({
    timestamp: new Date().toISOString(),
    action: "image_generation_completed",
    fromStatus: "image_queued",
    toStatus: "image_ready",
    metadata: { imagePath },
  });

  recalculateStats(state);
  cachedState = state;
  saveAssetEntryAsync(entry).catch((err) =>
    console.error("Failed to persist image completion:", err)
  );
  return true;
}

/**
 * Mark image generation as failed
 */
export function failImageGeneration(assetId: string, error: string): boolean {
  const state = loadPipelineState();
  const entry = state.entries[assetId];

  if (!entry || entry.status !== "image_queued") {
    return false;
  }

  entry.status = "draft";
  entry.imageStatus = "failed";
  entry.imageRunId = null;
  entry.updatedAt = new Date().toISOString();
  entry.history.push({
    timestamp: new Date().toISOString(),
    action: "image_generation_failed",
    fromStatus: "image_queued",
    toStatus: "draft",
    metadata: { error },
  });

  recalculateStats(state);
  cachedState = state;
  saveAssetEntryAsync(entry).catch((err) =>
    console.error("Failed to persist image failure:", err)
  );
  return true;
}

// =============================================================================
// Standee Cutout Generation Tracking
// =============================================================================

/**
 * Mark asset as queued for Blender cutout generation (standee path)
 */
export function queueCutoutGeneration(assetId: string, jobId: string): boolean {
  const state = loadPipelineState();
  const entry = state.entries[assetId];

  if (!entry || entry.status !== "image_approved") {
    return false;
  }

  entry.status = "cutout_queued";
  entry.cutoutJobId = jobId;
  entry.cutoutStatus = "processing";
  entry.updatedAt = new Date().toISOString();
  entry.history.push({
    timestamp: new Date().toISOString(),
    action: "cutout_generation_started",
    fromStatus: "image_approved",
    toStatus: "cutout_queued",
    metadata: { jobId },
  });

  cachedState = state;
  saveAssetEntryAsync(entry).catch((err) =>
    console.error("Failed to persist cutout queue:", err)
  );
  return true;
}

/**
 * Mark cutout generation as complete
 */
export function completeCutoutGeneration(
  assetId: string,
  blendPath: string,
  glbPath: string
): boolean {
  const state = loadPipelineState();
  const entry = state.entries[assetId];

  if (!entry || entry.status !== "cutout_queued") {
    return false;
  }

  entry.status = "cutout_ready";
  entry.cutoutStatus = "ready";
  entry.cutoutBlendPath = blendPath;
  entry.cutoutGlbPath = glbPath;
  entry.updatedAt = new Date().toISOString();
  entry.history.push({
    timestamp: new Date().toISOString(),
    action: "cutout_generation_completed",
    fromStatus: "cutout_queued",
    toStatus: "cutout_ready",
    metadata: { blendPath, glbPath },
  });

  recalculateStats(state);
  cachedState = state;
  saveAssetEntryAsync(entry).catch((err) =>
    console.error("Failed to persist cutout completion:", err)
  );
  return true;
}

/**
 * Mark cutout generation as failed
 */
export function failCutoutGeneration(assetId: string, error: string): boolean {
  const state = loadPipelineState();
  const entry = state.entries[assetId];

  if (!entry || entry.status !== "cutout_queued") {
    return false;
  }

  entry.status = "image_approved";
  entry.cutoutStatus = "failed";
  entry.cutoutJobId = null;
  entry.updatedAt = new Date().toISOString();
  entry.history.push({
    timestamp: new Date().toISOString(),
    action: "cutout_generation_failed",
    fromStatus: "cutout_queued",
    toStatus: "image_approved",
    metadata: { error },
  });

  recalculateStats(state);
  cachedState = state;
  saveAssetEntryAsync(entry).catch((err) =>
    console.error("Failed to persist cutout failure:", err)
  );
  return true;
}

/**
 * Approve a completed cutout for manifest integration
 */
export function approveCutout(assetId: string): boolean {
  const state = loadPipelineState();
  const entry = state.entries[assetId];

  if (!entry || entry.status !== "cutout_ready") {
    return false;
  }

  entry.status = "cutout_approved";
  entry.cutoutStatus = "approved";
  entry.updatedAt = new Date().toISOString();
  entry.history.push({
    timestamp: new Date().toISOString(),
    action: "cutout_approved",
    fromStatus: "cutout_ready",
    toStatus: "cutout_approved",
  });

  recalculateStats(state);
  cachedState = state;
  saveAssetEntryAsync(entry).catch((err) =>
    console.error("Failed to persist cutout approval:", err)
  );
  return true;
}

// =============================================================================
// Mesh Generation Tracking
// =============================================================================

/**
 * Check if budget allows mesh generation
 */
export function canGenerateMesh(): { allowed: boolean; reason?: string } {
  const state = loadPipelineState();
  const { budget } = state;

  if (budget.alertLevel === "stop") {
    return {
      allowed: false,
      reason: `Budget exceeded 95% (${budget.creditsUsed}/${budget.totalBudget}). Manual approval required.`,
    };
  }

  if (budget.creditsRemaining < DEFAULT_BUDGET_CONFIG.costPerMesh) {
    return {
      allowed: false,
      reason: `Insufficient credits. Need ${DEFAULT_BUDGET_CONFIG.costPerMesh}, have ${budget.creditsRemaining}.`,
    };
  }

  return { allowed: true };
}

/**
 * Mark asset as queued for mesh generation
 */
export function queueMeshGeneration(
  assetId: string,
  backend: "tripo" | "meshy" = "tripo"
): boolean {
  const state = loadPipelineState();
  const entry = state.entries[assetId];

  if (!entry || entry.status !== "image_approved") {
    return false;
  }

  // Check budget
  const budgetCheck = canGenerateMesh();
  if (!budgetCheck.allowed) {
    console.warn(`Cannot queue mesh generation: ${budgetCheck.reason}`);
    return false;
  }

  entry.status = "mesh_queued";
  entry.meshBackend = backend;
  entry.meshStatus = "queued";
  entry.updatedAt = new Date().toISOString();
  entry.history.push({
    timestamp: new Date().toISOString(),
    action: "mesh_generation_queued",
    fromStatus: "image_approved",
    toStatus: "mesh_queued",
    metadata: { backend },
  });

  cachedState = state;
  saveAssetEntryAsync(entry).catch((err) =>
    console.error("Failed to persist mesh queue:", err)
  );
  return true;
}

/**
 * Mark mesh generation as complete (deducts budget)
 * Accepts either mesh_queued or image_approved status (for direct generation from Image-to-3D)
 */
export function completeMeshGeneration(
  assetId: string,
  meshPath: string
): boolean {
  const state = loadPipelineState();
  const entry = state.entries[assetId];

  // Accept mesh_queued (normal flow) or image_approved (direct from Image-to-3D)
  if (
    !entry ||
    (entry.status !== "mesh_queued" && entry.status !== "image_approved")
  ) {
    return false;
  }

  const fromStatus = entry.status;

  // Deduct from budget
  const cost = DEFAULT_BUDGET_CONFIG.costPerMesh;
  state.budget.creditsUsed += cost;
  state.budget.creditsRemaining =
    state.budget.totalBudget - state.budget.creditsUsed;
  state.budget.meshesGenerated += 1;

  // Add history entry
  const budgetEntry: BudgetHistoryEntry = {
    timestamp: new Date().toISOString(),
    assetId,
    credits: cost,
    success: true,
    runningTotal: state.budget.creditsUsed,
  };
  state.budget.history.push(budgetEntry);

  // Update alert level
  updateBudgetAlertLevel(state);

  // Update entry
  entry.status = "mesh_ready";
  entry.meshStatus = "ready";
  entry.meshPath = meshPath;
  entry.updatedAt = new Date().toISOString();
  entry.history.push({
    timestamp: new Date().toISOString(),
    action: "mesh_generation_completed",
    fromStatus,
    toStatus: "mesh_ready",
    metadata: { meshPath, cost },
  });

  recalculateStats(state);
  cachedState = state;

  // Save both entry and budget to database
  Promise.all([saveAssetEntryAsync(entry), saveBudgetStateAsync(state)]).catch(
    (err) => console.error("Failed to persist mesh completion:", err)
  );

  return true;
}

/**
 * Mark mesh generation as failed (still deducts budget)
 */
export function failMeshGeneration(assetId: string, error: string): boolean {
  const state = loadPipelineState();
  const entry = state.entries[assetId];

  if (!entry || entry.status !== "mesh_queued") {
    return false;
  }

  // Still deduct from budget (Tripo charges on attempt)
  const cost = DEFAULT_BUDGET_CONFIG.costPerMesh;
  state.budget.creditsUsed += cost;
  state.budget.creditsRemaining =
    state.budget.totalBudget - state.budget.creditsUsed;
  state.budget.meshesFailed += 1;

  const budgetEntry: BudgetHistoryEntry = {
    timestamp: new Date().toISOString(),
    assetId,
    credits: cost,
    success: false,
    runningTotal: state.budget.creditsUsed,
  };
  state.budget.history.push(budgetEntry);

  updateBudgetAlertLevel(state);

  entry.status = "image_approved";
  entry.meshStatus = "failed";
  entry.meshBackend = null;
  entry.updatedAt = new Date().toISOString();
  entry.history.push({
    timestamp: new Date().toISOString(),
    action: "mesh_generation_failed",
    fromStatus: "mesh_queued",
    toStatus: "image_approved",
    metadata: { error, cost },
  });

  recalculateStats(state);
  cachedState = state;

  // Save both entry and budget to database
  Promise.all([saveAssetEntryAsync(entry), saveBudgetStateAsync(state)]).catch(
    (err) => console.error("Failed to persist mesh failure:", err)
  );

  return true;
}

// =============================================================================
// Manifest Integration
// =============================================================================

/**
 * Mark asset as integrated into manifest
 * Accepts both cutout_approved (standee path) and mesh_approved (3D mesh path)
 */
export function markAsIntegrated(
  assetId: string,
  manifestEntryId: string
): boolean {
  const state = loadPipelineState();
  const entry = state.entries[assetId];

  // Accept either cutout_approved (standee path) or mesh_approved (3D mesh path)
  if (!entry || (entry.status !== "mesh_approved" && entry.status !== "cutout_approved")) {
    return false;
  }

  const fromStatus = entry.status;
  entry.status = "integrated";
  entry.manifestEntryId = manifestEntryId;
  entry.integratedAt = new Date().toISOString();
  entry.updatedAt = new Date().toISOString();
  entry.history.push({
    timestamp: new Date().toISOString(),
    action: "integrated_to_manifest",
    fromStatus,
    toStatus: "integrated",
    metadata: { manifestEntryId },
  });

  recalculateStats(state);
  cachedState = state;

  saveAssetEntryAsync(entry).catch((err) =>
    console.error("Failed to persist integration:", err)
  );

  return true;
}

// =============================================================================
// Budget Management
// =============================================================================

/**
 * Update budget alert level based on usage
 */
function updateBudgetAlertLevel(state: PipelineState): void {
  const usageRatio = state.budget.creditsUsed / state.budget.totalBudget;
  const thresholds = DEFAULT_BUDGET_CONFIG.alertThresholds;

  if (usageRatio >= thresholds.stop) {
    state.budget.alertLevel = "stop";
  } else if (usageRatio >= thresholds.critical) {
    state.budget.alertLevel = "critical";
  } else if (usageRatio >= thresholds.warning) {
    state.budget.alertLevel = "warning";
  } else {
    state.budget.alertLevel = "ok";
  }
}

/**
 * Get current budget state
 */
export function getBudgetState(): BudgetState {
  const state = loadPipelineState();
  return state.budget;
}

/**
 * Manually adjust budget (for corrections)
 */
export function adjustBudget(adjustment: number, reason: string): BudgetState {
  const state = loadPipelineState();

  state.budget.creditsUsed += adjustment;
  state.budget.creditsRemaining =
    state.budget.totalBudget - state.budget.creditsUsed;

  state.budget.history.push({
    timestamp: new Date().toISOString(),
    assetId: "ADJUSTMENT",
    credits: adjustment,
    success: true,
    runningTotal: state.budget.creditsUsed,
  });

  updateBudgetAlertLevel(state);
  cachedState = state;

  saveBudgetStateAsync(state).catch((err) =>
    console.error("Failed to persist budget adjustment:", err)
  );

  return state.budget;
}

// =============================================================================
// Queries
// =============================================================================

/**
 * Get all assets with a specific status
 */
export function getAssetsByStatus(status: AssetStatus): AssetStateEntry[] {
  const state = loadPipelineState();
  return Object.values(state.entries).filter((e) => e.status === status);
}

/**
 * Get a single asset state entry
 */
export function getAssetState(assetId: string): AssetStateEntry | null {
  const state = loadPipelineState();
  return state.entries[assetId] ?? null;
}

/**
 * Get all entries
 */
export function getAllAssetStates(): AssetStateEntry[] {
  const state = loadPipelineState();
  return Object.values(state.entries);
}

/**
 * Get pipeline statistics
 */
export function getPipelineStats(): PipelineState["stats"] {
  const state = loadPipelineState();
  return state.stats;
}

// =============================================================================
// Statistics
// =============================================================================

/**
 * Recalculate all statistics from entries
 */
function recalculateStats(state: PipelineState): void {
  const entries = Object.values(state.entries);

  state.stats.total = entries.length;
  state.stats.byStatus = {} as Record<AssetStatus, number>;
  state.stats.byCategory = {} as Record<AssetCategory, number>;

  entries.forEach((entry) => {
    state.stats.byStatus[entry.status] =
      (state.stats.byStatus[entry.status] || 0) + 1;
  });
}

// =============================================================================
// Export for JSON (file-based persistence alternative)
// =============================================================================

/**
 * Export current state as JSON string
 */
export function exportStateToJson(): string {
  const state = loadPipelineState();
  return JSON.stringify(state, null, 2);
}

/**
 * Import state from JSON string
 */
export function importStateFromJson(json: string): PipelineState {
  const state = JSON.parse(json) as PipelineState;
  cachedState = state;
  savePipelineState(state);
  return state;
}

// =============================================================================
// Direct Entry Updates (for Image-to-3D sync)
// =============================================================================

/**
 * Update an asset entry directly (for sync from Image-to-3D or standee pipeline)
 * This bypasses transition validation for direct state updates
 */
export function updateAssetEntry(
  assetId: string,
  updates: Partial<AssetStateEntry>
): AssetStateEntry | null {
  const state = loadPipelineState();
  const entry = state.entries[assetId];

  if (!entry) {
    // Create new entry if it doesn't exist
    const newEntry: AssetStateEntry = {
      assetId,
      themeId: updates.themeId ?? "cipherphall",
      status: (updates.status as AssetStatus) ?? "new",
      imageRunId: updates.imageRunId ?? null,
      imageStatus: updates.imageStatus ?? null,
      imagePath: updates.imagePath ?? null,
      imageApprovedAt: updates.imageApprovedAt ?? null,
      // Standee cutout tracking
      cutoutJobId: updates.cutoutJobId ?? null,
      cutoutStatus: updates.cutoutStatus ?? null,
      cutoutBlendPath: updates.cutoutBlendPath ?? null,
      cutoutGlbPath: updates.cutoutGlbPath ?? null,
      cutoutApprovedAt: updates.cutoutApprovedAt ?? null,
      // Size class
      sizeClass: updates.sizeClass ?? "standard",
      hexFootprint: updates.hexFootprint ?? 1,
      // Mesh generation
      meshBackend: updates.meshBackend ?? null,
      meshStatus: updates.meshStatus ?? null,
      meshPath: updates.meshPath ?? null,
      meshApprovedAt: updates.meshApprovedAt ?? null,
      manifestEntryId: updates.manifestEntryId ?? null,
      integratedAt: updates.integratedAt ?? null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      history: [],
    };
    state.entries[assetId] = newEntry;
    recalculateStats(state);
    cachedState = state;
    saveAssetEntryAsync(newEntry).catch((err) =>
      console.error("Failed to persist new entry:", err)
    );
    return newEntry;
  }

  // Update existing entry
  Object.assign(entry, updates);
  entry.updatedAt = new Date().toISOString();

  recalculateStats(state);
  cachedState = state;
  saveAssetEntryAsync(entry).catch((err) =>
    console.error("Failed to persist entry update:", err)
  );

  return entry;
}

/**
 * Sync an integrated asset from Image-to-3D or standee pipeline
 */
export function syncAssetIntegrated(
  assetId: string,
  manifestEntryId: string,
  meshPath: string
): boolean {
  const state = loadPipelineState();
  let entry = state.entries[assetId];

  if (!entry) {
    // Create entry if it doesn't exist
    entry = {
      assetId,
      themeId: "cipherphall",
      status: "integrated",
      imageRunId: null,
      imageStatus: "approved",
      imagePath: null,
      imageApprovedAt: new Date().toISOString(),
      // Standee cutout tracking (null for mesh-only sync)
      cutoutJobId: null,
      cutoutStatus: null,
      cutoutBlendPath: null,
      cutoutGlbPath: null,
      cutoutApprovedAt: null,
      // Size class defaults
      sizeClass: "standard",
      hexFootprint: 1,
      // Mesh generation
      meshBackend: "tripo",
      meshStatus: "approved",
      meshPath,
      meshApprovedAt: new Date().toISOString(),
      manifestEntryId,
      integratedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      history: [
        {
          timestamp: new Date().toISOString(),
          action: "synced_from_image_to_3d",
          fromStatus: "new",
          toStatus: "integrated",
          metadata: { manifestEntryId, meshPath },
        },
      ],
    };
    state.entries[assetId] = entry;
  } else {
    // Update existing entry to integrated
    entry.status = "integrated";
    entry.manifestEntryId = manifestEntryId;
    entry.meshPath = meshPath;
    entry.meshStatus = "approved";
    entry.meshApprovedAt = new Date().toISOString();
    entry.integratedAt = new Date().toISOString();
    entry.updatedAt = new Date().toISOString();
    entry.history.push({
      timestamp: new Date().toISOString(),
      action: "synced_from_image_to_3d",
      fromStatus: entry.status,
      toStatus: "integrated",
      metadata: { manifestEntryId, meshPath },
    });
  }

  recalculateStats(state);
  cachedState = state;
  saveAssetEntryAsync(entry).catch((err) =>
    console.error("Failed to persist integrated sync:", err)
  );

  return true;
}
