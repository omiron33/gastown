// @ts-nocheck
/**
 * Catalog Image Queue
 *
 * Bridges the Asset Pipeline catalog with the Image-to-3D system.
 * When an asset is queued for image generation, this module:
 * 1. Builds the appropriate prompt using the theme system
 * 2. Creates an ImageRunRecord linked to the catalog asset
 * 3. Triggers actual OpenAI image generation
 * 4. Updates both the pipeline state and image run storage
 */

import type { AssetRequirement, AssetCategory } from "./types";
import type { ImageRunRecord, ImageGenerationSettings } from "../imageTo3d/types";
import { getActiveTheme } from "./themeManager";
import { buildAssetPrompt, CIPHERPHALL_THEME } from "./themes/cipherphall";
import { queueImageGeneration, completeImageGeneration, failImageGeneration, transitionAsset, queueMeshGeneration, completeMeshGeneration, updateAssetEntry, getAssetState } from "./stateManager";
import { generateImage, OpenAIImageError } from "../imageTo3d/openai";
import { applyBackendToSettings, loadImageGenBackend } from "../imageTo3d/backend";
import { useImageRunStore } from "../stores/imageRunStore";
import { debugLog } from "../utils/debugLogger";

const TAG = "catalogImageQueue";

// =============================================================================
// Constants
// =============================================================================

const DEFAULT_SETTINGS: ImageGenerationSettings = applyBackendToSettings(
  {
    model: "gpt-image-1.5",
    size: "1024x1024",
    quality: "auto",
    background: "opaque",
    outputFormat: "png",
  },
  loadImageGenBackend()
);

// =============================================================================
// Types
// =============================================================================

export type QueueResult = {
  success: boolean;
  runId?: string;
  error?: string;
};

export type BulkQueueResult = {
  queued: string[];
  failed: { assetId: string; error: string }[];
};

// =============================================================================
// Queue Functions
// =============================================================================

/**
 * Queue a single catalog asset for image generation
 */
export async function queueCatalogAssetImage(
  asset: AssetRequirement,
  settings: ImageGenerationSettings = DEFAULT_SETTINGS
): Promise<QueueResult> {
  const resolvedSettings =
    settings === DEFAULT_SETTINGS
      ? applyBackendToSettings(settings, loadImageGenBackend())
      : settings;
  const supportsTauri =
    typeof window !== "undefined" && Boolean(window.__TAURI__);

  if (!supportsTauri) {
    return {
      success: false,
      error: "Image generation requires the Tauri desktop app.",
    };
  }

  // Build the full prompt using the theme system with full game context
  const theme = getActiveTheme() || CIPHERPHALL_THEME;
  const fullPrompt = buildAssetPrompt(theme, {
    category: asset.category as keyof typeof theme.visualStyles,
    basePrompt: asset.basePrompt,
    raceId: asset.race,
    districtId: asset.district,
    subcategory: asset.subcategory,
    // Additional context for richer prompts
    displayName: asset.displayName,
    notes: asset.notes,
    linkedPoiIds: asset.linkedPoiIds,
    tags: asset.tags,
  });

  const now = new Date().toISOString();
  const runId = `img-${Date.now()}-${asset.id}`;

  // Create the image run record linked to the catalog asset
  const run: ImageRunRecord = {
    id: runId,
    prompt: fullPrompt,
    displayPrompt: asset.basePrompt,
    status: "image_generating",
    createdAt: now,
    updatedAt: now,
    imageModel:
      resolvedSettings.backend === "comfyui"
        ? "flux1-schnell"
        : resolvedSettings.model,
    settings: resolvedSettings,
    imageApproved: false,
    assetId: asset.id,
    assetCategory: asset.category,
  };

  // Use Zustand store directly for cross-panel sync
  const store = useImageRunStore.getState();

  // Ensure store is initialized before proceeding
  if (!store.isInitialized) {
    debugLog.info(TAG, "Store not initialized, initializing now...");
    await store.initialize();
  }

  debugLog.info(TAG, "Creating run", {
    id: run.id,
    assetId: run.assetId,
    status: run.status,
    hasSettings: !!run.settings,
    prompt: run.prompt.substring(0, 100) + "...",
  });

  // Save the run immediately so it appears in the UI
  const upsertResult = await store.upsertRun(run);
  debugLog.info(TAG, `Initial upsert result: ${upsertResult}`);

  // Update pipeline state
  queueImageGeneration(asset.id, runId);

  // Trigger actual generation (async) - request 4 candidates for selection
  try {
    const result = await generateImage("", fullPrompt, resolvedSettings, { n: 4 });

    const updated: ImageRunRecord = {
      ...run,
      status: "image_ready",
      updatedAt: new Date().toISOString(),
      imageBase64: result.imageBase64,
      revisedPrompt: result.revisedPrompt ?? null,
      imageRequestId: result.requestId ?? null,
      imagePath: result.imagePath ?? null,
      metadataPath: result.metadataPath ?? null,
      imageCandidates: result.imageCandidates ?? null,
      selectedCandidateIndex: 0,
      // Don't auto-queue mesh - user must approve image first
      meshStatus: undefined,
      multiviewImages: result.multiviewImages ?? null,
      multiviewBase64: result.multiviewBase64 ?? null,
      multiviewPath: result.multiviewPath ?? null,
      multiviewMetadataPath: result.multiviewMetadataPath ?? null,
      multiviewRequestId: result.multiviewRequestId ?? null,
      multiviewError: result.multiviewError ?? null,
      imageCost: result.cost ?? null,
      error: null,
    };

    debugLog.info(TAG, "Updating run with image result", {
      id: updated.id,
      status: updated.status,
      hasImageBase64: !!updated.imageBase64,
      imageCandidates: updated.imageCandidates?.length ?? 0,
      imagePath: updated.imagePath,
    });

    const updateResult = await store.upsertRun(updated);
    debugLog.info(TAG, `Update upsert result: ${updateResult}`);

    // Verify the run is now in the store
    const verifyRun = store.getRunById(updated.id);
    debugLog.info(TAG, "Verification - run in store", {
      found: !!verifyRun,
      status: verifyRun?.status,
      candidates: verifyRun?.imageCandidates?.length ?? 0,
    });

    // Log all runs in store for debugging
    const allRuns = store.runs;
    debugLog.info(TAG, `Total runs in store: ${allRuns.length}`, {
      runIds: allRuns.map(r => ({ id: r.id, status: r.status, assetId: r.assetId })),
    });

    // Update pipeline state
    if (result.imagePath) {
      completeImageGeneration(asset.id, result.imagePath);
    }

    return { success: true, runId };
  } catch (err) {
    const message =
      err instanceof OpenAIImageError
        ? err.message
        : err instanceof Error
          ? err.message
          : "Image generation failed.";

    const failed: ImageRunRecord = {
      ...run,
      status: "image_failed",
      updatedAt: new Date().toISOString(),
      error: message,
    };

    await store.upsertRun(failed);
    failImageGeneration(asset.id, message);

    return { success: false, runId, error: message };
  }
}

/**
 * Queue multiple catalog assets for image generation
 * Assets are processed sequentially to avoid rate limiting
 */
export async function queueCatalogAssetsBulk(
  assets: AssetRequirement[],
  settings: ImageGenerationSettings = DEFAULT_SETTINGS,
  onProgress?: (completed: number, total: number, current: AssetRequirement) => void
): Promise<BulkQueueResult> {
  const queued: string[] = [];
  const failed: { assetId: string; error: string }[] = [];

  for (let i = 0; i < assets.length; i++) {
    const asset = assets[i];
    onProgress?.(i, assets.length, asset);

    const result = await queueCatalogAssetImage(asset, settings);

    if (result.success) {
      queued.push(asset.id);
    } else {
      failed.push({ assetId: asset.id, error: result.error || "Unknown error" });
    }

    // Small delay between requests to avoid rate limiting
    if (i < assets.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  onProgress?.(assets.length, assets.length, assets[assets.length - 1]);

  return { queued, failed };
}

/**
 * Get all image runs that are linked to catalog assets
 */
export function getCatalogImageRuns(): ImageRunRecord[] {
  const store = useImageRunStore.getState();
  return store.runs.filter((run) => run.assetId != null);
}

/**
 * Get image run for a specific catalog asset
 */
export function getImageRunForAsset(assetId: string): ImageRunRecord | null {
  const store = useImageRunStore.getState();
  const runs = store.runs.filter((run) => run.assetId === assetId);
  // Return the most recent run for this asset
  return runs.length > 0 ? runs[0] : null;
}

/**
 * Approve an image run - marks it approved and syncs to Asset Pipeline
 * Called when user clicks "Keep" in Image-to-3D screen
 */
export async function approveImageRun(runId: string): Promise<boolean> {
  const store = useImageRunStore.getState();
  const run = store.runs.find((r) => r.id === runId);

  if (!run) {
    return false;
  }

  // Mark image as approved in the run record
  const updated: ImageRunRecord = {
    ...run,
    imageApproved: true,
    updatedAt: new Date().toISOString(),
  };
  await store.upsertRun(updated);

  // If linked to an asset, update it to image_approved status
  // Use updateAssetEntry to bypass transition validation since
  // Image-to-3D can approve images at any point in the workflow
  if (run.assetId) {
    const currentState = getAssetState(run.assetId);
    const now = new Date().toISOString();

    // Only update if not already at a later stage (mesh_ready, mesh_approved, integrated)
    const laterStages = ["mesh_ready", "mesh_approved", "integrated"];
    if (!currentState || !laterStages.includes(currentState.status)) {
      updateAssetEntry(run.assetId, {
        status: "image_approved",
        imageStatus: "approved",
        imagePath: run.imagePath,
        imageApprovedAt: now,
        imageRunId: run.id,
      });
      debugLog.info(TAG, "Approved image run synced to asset pipeline", {
        runId,
        assetId: run.assetId,
        previousStatus: currentState?.status ?? "none",
      });
    }
  }

  return true;
}

/**
 * Sync mesh generation start to Asset Pipeline
 * Called when mesh generation is initiated from Image-to-3D screen
 */
export function syncMeshQueued(runId: string): boolean {
  const store = useImageRunStore.getState();
  const run = store.runs.find((r) => r.id === runId);

  if (!run || !run.assetId) {
    return false;
  }

  // Transition asset to mesh_queued
  return queueMeshGeneration(run.assetId);
}

/**
 * Sync mesh generation completion to Asset Pipeline
 * Called when mesh is successfully generated in Image-to-3D screen
 */
export function syncMeshComplete(runId: string, meshPath: string): boolean {
  const store = useImageRunStore.getState();
  const run = store.runs.find((r) => r.id === runId);

  if (!run || !run.assetId) {
    return false;
  }

  // Transition asset to mesh_ready
  return completeMeshGeneration(run.assetId, meshPath);
}

/**
 * Sync mesh approval to Asset Pipeline
 * Called when user approves a mesh in Image-to-3D screen
 */
export function syncMeshApproved(runId: string): boolean {
  const store = useImageRunStore.getState();
  const run = store.runs.find((r) => r.id === runId);

  if (!run || !run.assetId) {
    return false;
  }

  // Transition asset to mesh_approved
  const result = transitionAsset(run.assetId, "mesh_approved", {
    approvedAt: new Date().toISOString(),
    meshPath: run.meshPath,
  });
  return result !== null;
}

/**
 * Sync asset integration status to Image-to-3D run
 * Called when an asset is integrated from Asset Pipeline
 */
export async function syncAssetIntegrated(assetId: string): Promise<boolean> {
  const store = useImageRunStore.getState();
  const run = store.runs.find((r) => r.assetId === assetId);

  if (!run || !run.meshPath) {
    return false;
  }

  // Update the Asset Pipeline state to mark as integrated
  const { syncAssetIntegrated: syncToPipeline } = await import("./stateManager");
  syncToPipeline(assetId, assetId, run.meshPath);

  return true;
}

/**
 * Sync all integrated assets from Asset Pipeline to Image-to-3D runs
 * Use this to retroactively update runs that were integrated before sync was added
 */
export async function syncAllIntegratedAssets(): Promise<{ synced: string[]; notFound: string[] }> {
  const store = useImageRunStore.getState();

  // Load integrated assets from database via pipeline state
  const { getAssetsByStatus, ensureCacheLoaded } = await import("./stateManager");
  await ensureCacheLoaded();
  const integratedAssets = getAssetsByStatus("integrated");

  const synced: string[] = [];
  const notFound: string[] = [];

  for (const entry of integratedAssets) {
    const run = store.runs.find((r) => r.assetId === entry.assetId);
    if (run && !run.manifestIntegrated) {
      const updated = {
        ...run,
        manifestIntegrated: true,
        updatedAt: new Date().toISOString(),
      };
      await store.upsertRun(updated);
      synced.push(entry.assetId);
    } else if (!run) {
      notFound.push(entry.assetId);
    }
  }

  return { synced, notFound };
}

/**
 * Reject an image run by deleting it and transitioning the linked asset back to draft
 */
export async function rejectImageRun(runId: string): Promise<boolean> {
  const store = useImageRunStore.getState();
  const run = store.runs.find((r) => r.id === runId);

  if (!run) {
    return false;
  }

  // If linked to an asset, transition it back to draft
  if (run.assetId) {
    transitionAsset(run.assetId, "draft", {
      reason: "image_rejected",
      rejectedAt: new Date().toISOString()
    });
  }

  // Remove the run from the store
  await store.removeRun(runId);

  return true;
}

/**
 * Reset an asset to draft status, clearing all associated image runs and generated files
 * This is used when you want to start fresh with an asset
 */
export async function resetAssetToDraft(assetId: string): Promise<{ success: boolean; deletedFiles: string[]; error?: string }> {
  const store = useImageRunStore.getState();
  const deletedFiles: string[] = [];

  // Find all image runs for this asset
  const runs = store.runs.filter((run) => run.assetId === assetId);

  // Collect file paths to delete
  const filesToDelete: string[] = [];
  for (const run of runs) {
    // Add image paths
    if (run.imagePath) filesToDelete.push(run.imagePath);
    if (run.metadataPath) filesToDelete.push(run.metadataPath);
    if (run.multiviewPath) filesToDelete.push(run.multiviewPath);
    if (run.multiviewMetadataPath) filesToDelete.push(run.multiviewMetadataPath);
    if (run.meshPath) filesToDelete.push(run.meshPath);
    if (run.meshMetadataPath) filesToDelete.push(run.meshMetadataPath);
    if (run.meshJobPath) filesToDelete.push(run.meshJobPath);

    // Add image candidates paths
    if (run.imageCandidates && Array.isArray(run.imageCandidates)) {
      for (const candidate of run.imageCandidates) {
        if (candidate.imagePath) filesToDelete.push(candidate.imagePath);
        if (candidate.metadataPath) filesToDelete.push(candidate.metadataPath);
      }
    }

    // Add multiview images paths
    if (run.multiviewImages && Array.isArray(run.multiviewImages)) {
      for (const mv of run.multiviewImages) {
        if (mv.imagePath) filesToDelete.push(mv.imagePath);
        if (mv.metadataPath) filesToDelete.push(mv.metadataPath);
      }
    }

    // Add mesh history paths
    if (run.meshHistory && Array.isArray(run.meshHistory)) {
      for (const mesh of run.meshHistory) {
        if (mesh.meshPath) filesToDelete.push(mesh.meshPath);
        if (mesh.metadataPath) filesToDelete.push(mesh.metadataPath);
      }
    }

    // Add source image paths
    if (run.sourceImagePaths && Array.isArray(run.sourceImagePaths)) {
      filesToDelete.push(...run.sourceImagePaths);
    }

    // Remove the run from the store (this also deletes from database)
    await store.removeRun(run.id);
  }

  // Delete files via filesystem
  // Note: In Tauri, we'd use fs commands. For now, we'll collect the paths
  // and the files should be deleted by the caller or via a Tauri command
  if (filesToDelete.length > 0) {
    const supportsTauri = typeof window !== "undefined" && Boolean(window.__TAURI__);

    if (supportsTauri) {
      try {
        // Use Tauri's fs API to delete files
        const { removeFile } = await import("@tauri-apps/api/fs");

        for (const filePath of filesToDelete) {
          if (!filePath) continue;
          try {
            // Files are stored with relative paths from repo root
            // Just attempt to delete - Tauri handles the path resolution
            await removeFile(filePath);
            deletedFiles.push(filePath);
          } catch (err) {
            // File might not exist, that's OK
            console.warn(`[resetAssetToDraft] Could not delete ${filePath}:`, err);
          }
        }
      } catch (err) {
        console.error("[resetAssetToDraft] Error deleting files:", err);
      }
    }
  }

  // Transition the asset back to draft
  transitionAsset(assetId, "draft", {
    reason: "reset_to_draft",
    resetAt: new Date().toISOString(),
    deletedFiles,
  });

  return { success: true, deletedFiles };
}
