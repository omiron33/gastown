// @ts-nocheck
import create from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type { ImageRunRecord, ImageGenerationSettings } from "../imageTo3d/types";
import {
  listImageRuns as dbListRuns,
  getImageRun as dbGetRun,
  upsertImageRun as dbUpsertRun,
  deleteImageRun as dbDeleteRun,
  testImageRunDeserialize as dbTestDeserialize,
} from "../tauri/client";
import type { DbImageRunRecord } from "../tauri/types";
import { debugLog } from "../utils/debugLogger";
import { applyBackendToSettings } from "../imageTo3d/backend";

const TAG = "imageRunStore";

// =============================================================================
// Type Converters (camelCase TS <-> camelCase Rust)
// =============================================================================

/**
 * Safely convert a value to null if undefined/null, or return the value
 * This ensures no `undefined` values make it into the JSON
 */
const toNull = <T>(v: T | null | undefined): T | null =>
  v === undefined || v === null ? null : v;

/**
 * Safely convert to number or null - handles edge cases like NaN
 */
const toNumberOrNull = (v: number | null | undefined): number | null => {
  if (v === undefined || v === null) return null;
  if (typeof v !== "number" || Number.isNaN(v)) return null;
  return Math.floor(v); // Ensure integer for Rust i32
};

/**
 * Convert frontend ImageRunRecord to DB format.
 * CRITICAL: Ensures no undefined values, only null for optional fields.
 * Rust serde cannot deserialize `undefined`, only `null` for Option<T>.
 */
const toDbRecord = (run: ImageRunRecord): DbImageRunRecord => {
  // Ensure required fields have valid defaults
  const id = run.id || `unknown-${Date.now()}`;
  const prompt = run.prompt || "";
  const status = run.status || "draft";
  const createdAt = run.createdAt || new Date().toISOString();
  const updatedAt = run.updatedAt || new Date().toISOString();
  const imageModel = run.imageModel || "gpt-image-1.5";

  // Settings must be a valid object, never undefined
  const settings = run.settings || {
    backend: "openai" as const,
    model: "gpt-image-1.5" as const,
    size: "1024x1024" as const,
    quality: "auto" as const,
    background: "opaque" as const,
    outputFormat: "png" as const,
  };

  return {
    id,
    prompt,
    displayPrompt: toNull(run.displayPrompt),
    status,
    assetId: toNull(run.assetId),
    assetCategory: toNull(run.assetCategory),
    createdAt,
    updatedAt,
    imageModel,
    imageApproved: run.imageApproved === true, // Explicit boolean
    imageRequestId: toNull(run.imageRequestId),
    revisedPrompt: toNull(run.revisedPrompt),
    imageBase64: toNull(run.imageBase64),
    imagePath: toNull(run.imagePath),
    metadataPath: toNull(run.metadataPath),
    imageCandidates: toNull(run.imageCandidates),
    selectedCandidateIndex: toNumberOrNull(run.selectedCandidateIndex),
    meshStatus: toNull(run.meshStatus),
    meshBackend: toNull(run.meshBackend),
    meshPath: toNull(run.meshPath),
    meshMetadataPath: toNull(run.meshMetadataPath),
    meshJobPath: toNull(run.meshJobPath),
    sourceImagePaths: toNull(run.sourceImagePaths),
    sourceImageDir: toNull(run.sourceImageDir),
    meshError: toNull(run.meshError),
    tripoTaskId: toNull(run.tripoTaskId),
    multiviewBase64: toNull(run.multiviewBase64),
    multiviewPath: toNull(run.multiviewPath),
    multiviewMetadataPath: toNull(run.multiviewMetadataPath),
    multiviewRequestId: toNull(run.multiviewRequestId),
    multiviewError: toNull(run.multiviewError),
    multiviewImages: toNull(run.multiviewImages),
    meshApproved: run.meshApproved === true, // Explicit boolean
    meshHistory: toNull(run.meshHistory),
    activeMeshIndex: toNumberOrNull(run.activeMeshIndex),
    settings,
    error: toNull(run.error),
    manifestIntegration: toNull(run.manifestIntegration),
    manifestIntegrated: run.manifestIntegrated === true, // Explicit boolean
    imageCost: toNull(run.imageCost),
    meshCost: toNull(run.meshCost),
    costSummary: toNull(run.costSummary),
  };
};

/** Convert DB record to frontend ImageRunRecord */
const fromDbRecord = (db: DbImageRunRecord): ImageRunRecord => {
  const rawSettings = (db.settings || {}) as ImageGenerationSettings;
  const backend = rawSettings.backend ?? "openai";
  const settings = applyBackendToSettings(
    {
      ...rawSettings,
      model: rawSettings.model ?? "gpt-image-1.5",
    },
    backend
  );

  return {
    id: db.id,
    prompt: db.prompt,
    displayPrompt: db.displayPrompt,
    status: db.status as ImageRunRecord["status"],
    assetId: db.assetId,
    assetCategory: db.assetCategory as ImageRunRecord["assetCategory"],
    createdAt: db.createdAt,
    updatedAt: db.updatedAt,
    imageModel: db.imageModel,
    imageApproved: db.imageApproved,
    imageRequestId: db.imageRequestId,
    revisedPrompt: db.revisedPrompt,
    imageBase64: db.imageBase64,
    imagePath: db.imagePath,
    metadataPath: db.metadataPath,
    imageCandidates: db.imageCandidates as ImageRunRecord["imageCandidates"],
    selectedCandidateIndex: db.selectedCandidateIndex,
    meshStatus: db.meshStatus as ImageRunRecord["meshStatus"],
    meshBackend: db.meshBackend as ImageRunRecord["meshBackend"],
    meshPath: db.meshPath,
    meshMetadataPath: db.meshMetadataPath,
    meshJobPath: db.meshJobPath,
    sourceImagePaths: db.sourceImagePaths as ImageRunRecord["sourceImagePaths"],
    sourceImageDir: db.sourceImageDir,
    meshError: db.meshError,
    tripoTaskId: db.tripoTaskId,
    multiviewBase64: db.multiviewBase64,
    multiviewPath: db.multiviewPath,
    multiviewMetadataPath: db.multiviewMetadataPath,
    multiviewRequestId: db.multiviewRequestId,
    multiviewError: db.multiviewError,
    multiviewImages: db.multiviewImages as ImageRunRecord["multiviewImages"],
    meshApproved: db.meshApproved,
    meshHistory: db.meshHistory as ImageRunRecord["meshHistory"],
    activeMeshIndex: db.activeMeshIndex ?? undefined,
    settings,
    error: db.error,
    manifestIntegration: db.manifestIntegration as ImageRunRecord["manifestIntegration"],
    manifestIntegrated: db.manifestIntegrated,
    imageCost: db.imageCost as ImageRunRecord["imageCost"],
    meshCost: db.meshCost as ImageRunRecord["meshCost"],
    costSummary: db.costSummary as ImageRunRecord["costSummary"],
  };
};

// =============================================================================
// Store Definition - DB is source of truth, store is just a cache
// =============================================================================

export type ImageRunStore = {
  // Cache state
  runs: ImageRunRecord[];
  selectedRunId: string | null;
  isLoading: boolean;
  lastSyncedAt: string | null;
  isInitialized: boolean;
  initPromise: Promise<void> | null;

  // UI state setters
  setSelectedRunId: (id: string | null) => void;

  // Database operations (these update DB first, then refresh cache)
  initialize: () => Promise<void>;
  loadFromDatabase: () => Promise<void>;
  upsertRun: (run: ImageRunRecord) => Promise<boolean>;
  updateRun: (id: string, updates: Partial<ImageRunRecord>) => Promise<boolean>;
  removeRun: (id: string) => Promise<boolean>;
  refreshRun: (id: string) => Promise<boolean>;

  // Convenience selectors (read from cache)
  getRunById: (id: string) => ImageRunRecord | undefined;
  getRunsForAsset: (assetId: string) => ImageRunRecord[];
  getSelectedRun: () => ImageRunRecord | null;
};

// Check if we're in Tauri environment
const checkTauri = () => typeof window !== "undefined" && Boolean(window.__TAURI__);

export const useImageRunStore = create<ImageRunStore>(
  subscribeWithSelector((set, get) => ({
  runs: [],
  selectedRunId: null,
  isLoading: false,
  lastSyncedAt: null,
  isInitialized: false,
  initPromise: null,

  setSelectedRunId: (id) => set({ selectedRunId: id }),

  // Initialize store once - ensures DB data is loaded before use
  initialize: async () => {
    const state = get();

    // If already initialized, return immediately
    if (state.isInitialized) {
      return;
    }

    // If initialization is in progress, wait for it
    if (state.initPromise) {
      return state.initPromise;
    }

    // Start initialization
    const promise = (async () => {
      debugLog.info(TAG, "Initializing store...");
      await get().loadFromDatabase();
      set({ isInitialized: true, initPromise: null });
      debugLog.info(TAG, "Store initialized");
    })();

    set({ initPromise: promise });
    return promise;
  },

  // Load all runs from database into cache
  loadFromDatabase: async () => {
    if (!checkTauri()) {
      debugLog.info(TAG, "Not in Tauri environment, skipping DB load");
      set({ isInitialized: true }); // Mark as initialized even without Tauri
      return;
    }

    set({ isLoading: true });
    try {
      debugLog.info(TAG, "Loading runs from database...");
      const result = await dbListRuns(100);
      debugLog.info(TAG, "DB list_image_runs result", {
        ok: result.ok,
        dataLength: result.data?.length ?? 0,
        hasError: !!result.error,
        errorCode: result.error?.code,
        errorMessage: result.error?.message,
      });

      if (result.ok && result.data) {
        const runs = result.data.map(fromDbRecord);
        set({
          runs,
          lastSyncedAt: new Date().toISOString(),
        });
        debugLog.info(TAG, `Loaded ${runs.length} runs from database`);
        if (runs.length > 0) {
          debugLog.info(TAG, "First run", {
            id: runs[0].id,
            status: runs[0].status,
            assetId: runs[0].assetId,
            candidates: runs[0].imageCandidates?.length ?? 0,
          });
        }

        // Repair runs: mark as integrated if any of these conditions are true:
        // 1. manifestIntegration exists but manifestIntegrated is false
        // 2. meshApproved is true and mesh is in exported/glb folder (already integrated)
        const runsToRepair = runs.filter((r) => {
          if (r.manifestIntegrated) return false; // Already marked
          // Condition 1: has integration data
          if (r.manifestIntegration) return true;
          // Condition 2: mesh approved with path in exported folder
          if (r.meshApproved && r.meshPath?.includes("assets/exported/glb/")) return true;
          // Condition 3: has meshHistory with path in exported folder
          if (r.meshHistory?.some((m) => m.meshPath?.includes("assets/exported/glb/"))) return true;
          return false;
        });
        if (runsToRepair.length > 0) {
          debugLog.info(TAG, `Repairing ${runsToRepair.length} runs with inconsistent integration status`);
          for (const run of runsToRepair) {
            const repaired: ImageRunRecord = {
              ...run,
              manifestIntegrated: true,
              updatedAt: new Date().toISOString(),
            };
            await dbUpsertRun(toDbRecord(repaired));
            debugLog.info(TAG, `Repaired manifestIntegrated for run: ${run.id}`);
          }
          // Reload after repairs
          const reloadResult = await dbListRuns(100);
          if (reloadResult.ok && reloadResult.data) {
            set({ runs: reloadResult.data.map(fromDbRecord) });
          }
        }
      } else {
        debugLog.error(TAG, "Failed to load from database", result.error);
      }
    } catch (err) {
      debugLog.error(TAG, "Error loading from database", String(err));
    } finally {
      set({ isLoading: false });
    }
  },

  // Upsert a run: write to DB first, then refresh cache
  upsertRun: async (run) => {
    if (!checkTauri()) {
      // Fallback for non-Tauri: just update local cache
      set((state) => {
        const exists = state.runs.some((r) => r.id === run.id);
        if (exists) {
          return { runs: state.runs.map((r) => (r.id === run.id ? run : r)) };
        }
        return { runs: [run, ...state.runs] };
      });
      return true;
    }

    try {
      debugLog.info(TAG, "Upserting run to database", {
        id: run.id,
        status: run.status,
        assetId: run.assetId,
      });
      const dbRecord = toDbRecord(run);

      // Verify JSON serialization works before sending to Tauri
      try {
        JSON.stringify(dbRecord);
      } catch (jsonErr) {
        debugLog.error(TAG, "JSON serialization failed", String(jsonErr));
        return false;
      }

      // Test Tauri deserialization first (catches type mismatches early)
      const testResult = await dbTestDeserialize(dbRecord);
      if (!testResult.ok) {
        debugLog.error(TAG, "Tauri deserialization failed", testResult.error);
        return false;
      }

      // Now do the actual upsert
      const result = await dbUpsertRun(dbRecord);
      if (!result.ok) {
        debugLog.error(TAG, "DB upsert failed", result.error);
        return false;
      }

      debugLog.info(TAG, `Successfully upserted run: ${run.id}`);

      // Update local cache immediately (optimistic update)
      set((state) => {
        const exists = state.runs.some((r) => r.id === run.id);
        if (exists) {
          return { runs: state.runs.map((r) => (r.id === run.id ? run : r)) };
        }
        return { runs: [run, ...state.runs] };
      });

      return true;
    } catch (err) {
      debugLog.error(TAG, "Error upserting to database", String(err));
      return false;
    }
  },

  // Update a run with partial data: merges with existing, persists to DB
  updateRun: async (id, updates) => {
    const existingRun = get().runs.find((r) => r.id === id);
    if (!existingRun) {
      debugLog.warn(TAG, `updateRun called for non-existent run: ${id}`);
      return false;
    }

    // Merge updates with existing run
    const updatedRun: ImageRunRecord = {
      ...existingRun,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    // Use upsertRun to persist
    return get().upsertRun(updatedRun);
  },

  // Remove a run: delete from DB first, then refresh cache
  removeRun: async (id) => {
    if (!checkTauri()) {
      // Fallback for non-Tauri: just update local cache
      set((state) => ({
        runs: state.runs.filter((r) => r.id !== id),
        selectedRunId: state.selectedRunId === id ? null : state.selectedRunId,
      }));
      return true;
    }

    try {
      const result = await dbDeleteRun(id);

      if (!result.ok) {
        debugLog.error(TAG, "Failed to delete run", result.error);
        return false;
      }

      // Update local cache
      set((state) => ({
        runs: state.runs.filter((r) => r.id !== id),
        selectedRunId: state.selectedRunId === id ? null : state.selectedRunId,
      }));

      return true;
    } catch (err) {
      debugLog.error(TAG, "Error deleting from database", String(err));
      return false;
    }
  },

  // Refresh a single run from the database
  refreshRun: async (id) => {
    if (!checkTauri()) {
      debugLog.warn(TAG, "refreshRun called outside Tauri environment");
      return false;
    }

    try {
      const result = await dbGetRun(id);
      if (!result.ok) {
        debugLog.error(TAG, "Failed to get run from DB", result.error);
        return false;
      }

      if (!result.data) {
        debugLog.warn(TAG, `Run ${id} not found in database`);
        return false;
      }

      const run = fromDbRecord(result.data);

      // Update local cache
      set((state) => ({
        runs: state.runs.map((r) => (r.id === id ? run : r)),
      }));

      debugLog.info(TAG, `Refreshed run ${id} from database`);
      return true;
    } catch (err) {
      debugLog.error(TAG, "Error refreshing run from database", String(err));
      return false;
    }
  },

  getRunById: (id) => get().runs.find((r) => r.id === id),

  getRunsForAsset: (assetId) => get().runs.filter((r) => r.assetId === assetId),

  getSelectedRun: () => {
    const { runs, selectedRunId } = get();
    return selectedRunId ? runs.find((r) => r.id === selectedRunId) ?? null : null;
  },
})));

// =============================================================================
// Auto-initialize when in Tauri environment
// =============================================================================

// Initialize store on first import in Tauri environment
if (typeof window !== "undefined" && Boolean(window.__TAURI__)) {
  // Delay initialization slightly to allow app to mount
  setTimeout(() => {
    useImageRunStore.getState().initialize();
  }, 100);
}
