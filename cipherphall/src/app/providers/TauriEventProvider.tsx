// @ts-nocheck
import { useEffect, useCallback } from "react";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { useImageRunStore } from "../stores/imageRunStore";
import type { ImageRunRecord } from "../imageTo3d/types";

/** Event payload from Rust backend for image generation progress */
type ImageProgressEvent = {
  run_id: string;
  status: string;
  progress: number;
  partial_image_base64?: string | null;
  partial_index?: number | null;
};

/** Event payload from Rust backend for mesh generation progress */
type TripoProgressEvent = {
  run_id: string;
  status: string;
  progress: number;
  task_id?: string | null;
};

/** Event payload from Rust backend for mesh queue progress */
type MeshQueueProgressEvent = {
  run_id: string;
  status: string;
};

/** Event payload from Rust backend for mesh queue completion */
type MeshQueueCompleteEvent = {
  run_id: string;
  status: string;
  mesh_path?: string;
  error?: string;
};

/**
 * Provider that listens to Tauri events and updates global stores.
 * Should be mounted once at the app root.
 */
export const TauriEventProvider = ({ children }: { children: React.ReactNode }) => {
  const updateRun = useImageRunStore((s) => s.updateRun);

  // Wrap in useCallback since updateRun is async and we need a stable reference
  const handleImageProgress = useCallback(async (event: { payload: ImageProgressEvent }) => {
    const { run_id, status, progress, partial_image_base64 } = event.payload;

    // Map backend status to our status types
    let runStatus: ImageRunRecord["status"] | undefined;
    if (status === "starting" || status === "generating") {
      runStatus = "image_generating";
    } else if (status === "processing" || status === "saving") {
      runStatus = "image_generating";
    } else if (status === "completed") {
      runStatus = "image_ready";
    }

    const updates: Partial<ImageRunRecord> = {};
    if (runStatus) {
      updates.status = runStatus;
    }
    if (partial_image_base64) {
      updates.imageBase64 = partial_image_base64;
    }

    await updateRun(run_id, updates);
  }, [updateRun]);

  const handleTripoProgress = useCallback((event: { payload: TripoProgressEvent }) => {
    const { run_id, status } = event.payload;
    console.log(`[TauriEventProvider] Tripo progress: ${run_id} -> ${status}`);

    let meshStatus: ImageRunRecord["meshStatus"] | undefined;
    if (status === "uploading" || status === "queued" || status === "running") {
      meshStatus = "mesh_generating";
    } else if (status === "success") {
      meshStatus = "mesh_ready";
    } else if (status === "failed") {
      meshStatus = "mesh_failed";
    }

    // Only update local cache for UI responsiveness - don't write to DB
    // The backend is the source of truth and will update DB directly
    // Writing to DB here causes race conditions with backend status updates
    if (meshStatus) {
      const { runs } = useImageRunStore.getState();
      useImageRunStore.setState({
        runs: runs.map((r) =>
          r.id === run_id ? { ...r, meshStatus } : r
        ),
      });
    }
  }, []);

  // Refresh run from store - mesh queue can update DB directly, so we refetch
  const refreshRun = useImageRunStore((s) => s.refreshRun);

  const handleMeshQueueProgress = useCallback((event: { payload: MeshQueueProgressEvent }) => {
    const { run_id, status } = event.payload;
    console.log(`[TauriEventProvider] Mesh queue progress: ${run_id} -> ${status}`);

    // Only update local cache for UI responsiveness - don't write to DB
    // The backend is the source of truth and will emit mesh-queue-complete when done
    // Writing to DB here causes race conditions with backend status updates
    const { runs } = useImageRunStore.getState();
    const existingRun = runs.find((r) => r.id === run_id);
    if (existingRun) {
      useImageRunStore.setState({
        runs: runs.map((r) =>
          r.id === run_id ? { ...r, meshStatus: status as ImageRunRecord["meshStatus"] } : r
        ),
      });
    }
  }, []);

  const handleMeshQueueComplete = useCallback(async (event: { payload: MeshQueueCompleteEvent }) => {
    const { run_id, status, mesh_path, error } = event.payload;
    console.log(`[TauriEventProvider] Mesh queue complete: ${run_id} -> ${status}`);

    // Refresh the run from database to get all updated fields
    if (refreshRun) {
      await refreshRun(run_id);
    } else {
      // Fallback: update what we know
      const updates: Partial<ImageRunRecord> = {
        meshStatus: status as ImageRunRecord["meshStatus"],
      };
      if (mesh_path) {
        updates.meshPath = mesh_path;
      }
      if (error) {
        updates.meshError = error;
      }
      await updateRun(run_id, updates);
    }
  }, [updateRun, refreshRun]);

  useEffect(() => {
    // Only set up listeners in Tauri environment
    if (typeof window === "undefined" || !window.__TAURI__) {
      return;
    }

    const unlisteners: UnlistenFn[] = [];

    // Listen to image generation progress
    listen<ImageProgressEvent>("image-progress", handleImageProgress)
      .then((unlisten) => unlisteners.push(unlisten));

    // Listen to mesh generation progress
    listen<TripoProgressEvent>("tripo-progress", handleTripoProgress)
      .then((unlisten) => unlisteners.push(unlisten));

    // Listen to mesh queue progress
    listen<MeshQueueProgressEvent>("mesh-queue-progress", handleMeshQueueProgress)
      .then((unlisten) => unlisteners.push(unlisten));

    // Listen to mesh queue completion
    listen<MeshQueueCompleteEvent>("mesh-queue-complete", handleMeshQueueComplete)
      .then((unlisten) => unlisteners.push(unlisten));

    // Cleanup listeners on unmount
    return () => {
      unlisteners.forEach((unlisten) => unlisten());
    };
  }, [handleImageProgress, handleTripoProgress, handleMeshQueueProgress, handleMeshQueueComplete]);

  return <>{children}</>;
};
