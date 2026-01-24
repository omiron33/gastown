/**
 * Deck Image Store - Database persistence via Tauri commands
 *
 * Stores generated deck frame images in PostgreSQL for persistence.
 * Supports archive/restore functionality for recall without permanent deletion.
 */

import { useEffect, useState, useCallback, useRef } from "react";
import { invoke } from "@tauri-apps/api/tauri";
import { DeckVariant } from "./cyberdecks/types";

// =============================================================================
// Types
// =============================================================================

export interface DeckImage {
  id: string;
  variant: DeckVariant;
  imageBase64: string;
  locked: boolean;
  archived: boolean;
  selected: boolean; // UI-only, not persisted
  createdAt: string;
  updatedAt: string;
  prompt?: string;
  settings?: Record<string, unknown>;
  cost?: number;
}

/** Record format from Tauri backend (camelCase) */
interface DeckImageRecord {
  id: string;
  variant: string;
  imageBase64: string;
  locked: boolean;
  archived: boolean;
  prompt?: string;
  settings?: Record<string, unknown>;
  cost?: number;
  createdAt: string;
  updatedAt: string;
}

interface CommandResult<T> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    detail?: string;
  };
}

interface DeckImageStoreState {
  images: DeckImage[];
  archivedImages: DeckImage[];
  isLoading: boolean;
  error: string | null;
  showArchived: boolean;
}

// =============================================================================
// Tauri Command Helpers
// =============================================================================

async function listDeckImages(
  variant?: string,
  includeArchived = false,
  limit = 500
): Promise<DeckImageRecord[]> {
  const result = await invoke<CommandResult<DeckImageRecord[]>>("list_deck_images", {
    variant,
    includeArchived,
    limit,
  });
  if (!result.ok || !result.data) {
    throw new Error(result.error?.message || "Failed to list deck images");
  }
  return result.data;
}

async function insertDeckImages(records: DeckImageRecord[]): Promise<void> {
  const result = await invoke<CommandResult<boolean>>("insert_deck_images", {
    records,
  });
  if (!result.ok) {
    throw new Error(result.error?.message || "Failed to insert deck images");
  }
}

async function setDeckImageLocked(id: string, locked: boolean): Promise<void> {
  const result = await invoke<CommandResult<boolean>>("set_deck_image_locked", {
    id,
    locked,
  });
  if (!result.ok) {
    throw new Error(result.error?.message || "Failed to update lock status");
  }
}

async function archiveDeckImage(id: string): Promise<void> {
  const result = await invoke<CommandResult<boolean>>("archive_deck_image", { id });
  if (!result.ok) {
    throw new Error(result.error?.message || "Failed to archive deck image");
  }
}

async function unarchiveDeckImage(id: string): Promise<void> {
  const result = await invoke<CommandResult<boolean>>("unarchive_deck_image", { id });
  if (!result.ok) {
    throw new Error(result.error?.message || "Failed to unarchive deck image");
  }
}

async function archiveDeckImagesBatch(ids: string[]): Promise<number> {
  const result = await invoke<CommandResult<number>>("archive_deck_images_batch", { ids });
  if (!result.ok) {
    throw new Error(result.error?.message || "Failed to archive deck images");
  }
  return result.data || 0;
}

// =============================================================================
// Convert record to UI image
// =============================================================================

function recordToImage(record: DeckImageRecord): DeckImage {
  return {
    id: record.id,
    variant: record.variant as DeckVariant,
    imageBase64: record.imageBase64,
    locked: record.locked,
    archived: record.archived,
    selected: false, // UI-only state
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    prompt: record.prompt,
    settings: record.settings,
    cost: record.cost,
  };
}

function imageToRecord(image: Omit<DeckImage, "selected">): DeckImageRecord {
  return {
    id: image.id,
    variant: image.variant,
    imageBase64: image.imageBase64,
    locked: image.locked,
    archived: image.archived,
    prompt: image.prompt,
    settings: image.settings,
    cost: image.cost,
    createdAt: image.createdAt,
    updatedAt: image.updatedAt,
  };
}

// =============================================================================
// Hook
// =============================================================================

export function useDeckImageStore() {
  const [state, setState] = useState<DeckImageStoreState>({
    images: [],
    archivedImages: [],
    isLoading: true,
    error: null,
    showArchived: false,
  });

  const isInitialized = useRef(false);

  // Load images on mount
  useEffect(() => {
    if (isInitialized.current) return;
    isInitialized.current = true;

    async function loadImages() {
      try {
        // Load active images
        const activeRecords = await listDeckImages(undefined, false);
        const activeImages = activeRecords.map(recordToImage);

        // Load archived images
        const archivedRecords = await listDeckImages(undefined, true);
        const archivedImages = archivedRecords
          .filter((r) => r.archived)
          .map(recordToImage);

        setState({
          images: activeImages,
          archivedImages,
          isLoading: false,
          error: null,
          showArchived: false,
        });
      } catch (error) {
        console.error("Failed to load deck images:", error);
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: error instanceof Error ? error.message : "Failed to load images",
        }));
      }
    }

    loadImages();
  }, []);

  // Add new images (after generation)
  const addImages = useCallback(async (newImages: Omit<DeckImage, "selected" | "archived" | "updatedAt">[]) => {
    const now = new Date().toISOString();
    const records: DeckImageRecord[] = newImages.map((img) => ({
      id: img.id,
      variant: img.variant,
      imageBase64: img.imageBase64,
      locked: img.locked,
      archived: false,
      prompt: img.prompt,
      settings: img.settings,
      cost: img.cost,
      createdAt: img.createdAt,
      updatedAt: now,
    }));

    try {
      await insertDeckImages(records);

      // Add to local state
      const uiImages: DeckImage[] = records.map(recordToImage);
      setState((prev) => ({
        ...prev,
        images: [...uiImages, ...prev.images],
      }));
    } catch (error) {
      console.error("Failed to save images:", error);
    }
  }, []);

  // Toggle lock on a single image
  const toggleLock = useCallback(async (imageId: string) => {
    // Optimistic update
    setState((prev) => {
      const image = prev.images.find((img) => img.id === imageId);
      if (!image) return prev;

      const newLocked = !image.locked;

      // Update in background
      setDeckImageLocked(imageId, newLocked).catch(console.error);

      return {
        ...prev,
        images: prev.images.map((img) =>
          img.id === imageId ? { ...img, locked: newLocked } : img
        ),
      };
    });
  }, []);

  // Toggle selection (UI-only, not persisted)
  const toggleSelect = useCallback((imageId: string) => {
    setState((prev) => ({
      ...prev,
      images: prev.images.map((img) =>
        img.id === imageId ? { ...img, selected: !img.selected } : img
      ),
    }));
  }, []);

  // Select/deselect all for a variant
  const toggleSelectAll = useCallback((variant: DeckVariant, selectAll: boolean) => {
    setState((prev) => ({
      ...prev,
      images: prev.images.map((img) =>
        img.variant === variant ? { ...img, selected: selectAll } : img
      ),
    }));
  }, []);

  // Clear selection for a variant
  const clearSelection = useCallback((variant: DeckVariant) => {
    setState((prev) => ({
      ...prev,
      images: prev.images.map((img) =>
        img.variant === variant ? { ...img, selected: false } : img
      ),
    }));
  }, []);

  // Archive a single image (soft delete)
  const archiveImage = useCallback(async (imageId: string) => {
    const image = state.images.find((img) => img.id === imageId);
    if (!image || image.locked) return;

    try {
      await archiveDeckImage(imageId);

      setState((prev) => ({
        ...prev,
        images: prev.images.filter((img) => img.id !== imageId),
        archivedImages: [{ ...image, archived: true }, ...prev.archivedImages],
      }));
    } catch (error) {
      console.error("Failed to archive image:", error);
    }
  }, [state.images]);

  // Restore an archived image
  const restoreImage = useCallback(async (imageId: string) => {
    const image = state.archivedImages.find((img) => img.id === imageId);
    if (!image) return;

    try {
      await unarchiveDeckImage(imageId);

      setState((prev) => ({
        ...prev,
        archivedImages: prev.archivedImages.filter((img) => img.id !== imageId),
        images: [{ ...image, archived: false, selected: false }, ...prev.images],
      }));
    } catch (error) {
      console.error("Failed to restore image:", error);
    }
  }, [state.archivedImages]);

  // Bulk archive selected unlocked images for a variant
  const bulkArchive = useCallback(async (variant: DeckVariant) => {
    const toArchive = state.images.filter(
      (img) => img.variant === variant && img.selected && !img.locked
    );

    if (toArchive.length === 0) return;

    try {
      await archiveDeckImagesBatch(toArchive.map((img) => img.id));

      setState((prev) => ({
        ...prev,
        images: prev.images.filter(
          (img) => !(img.variant === variant && img.selected && !img.locked)
        ),
        archivedImages: [
          ...toArchive.map((img) => ({ ...img, archived: true, selected: false })),
          ...prev.archivedImages,
        ],
      }));
    } catch (error) {
      console.error("Failed to bulk archive:", error);
    }
  }, [state.images]);

  // Toggle show archived
  const toggleShowArchived = useCallback(() => {
    setState((prev) => ({ ...prev, showArchived: !prev.showArchived }));
  }, []);

  return {
    images: state.images,
    archivedImages: state.archivedImages,
    isLoading: state.isLoading,
    error: state.error,
    showArchived: state.showArchived,
    addImages,
    toggleLock,
    toggleSelect,
    toggleSelectAll,
    clearSelection,
    archiveImage,
    restoreImage,
    bulkArchive,
    toggleShowArchived,
  };
}
