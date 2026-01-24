/**
 * Theme Manager
 *
 * Handles storage, retrieval, and switching of asset generation themes.
 * Themes are stored in localStorage and can be exported/imported as JSON.
 */

import type { AssetTheme, ThemeStorage } from "./types";
import { CIPHERPHALL_THEME } from "./themes/cipherphall";

const THEME_STORAGE_KEY = "cipherphall_asset_themes";
const THEME_STORAGE_VERSION = "1.0.0";

// =============================================================================
// Default State
// =============================================================================

const DEFAULT_THEME_STORAGE: ThemeStorage = {
  version: THEME_STORAGE_VERSION,
  themes: {
    cipherphall: CIPHERPHALL_THEME,
  },
  activeThemeId: "cipherphall",
};

// =============================================================================
// Storage Functions
// =============================================================================

/**
 * Load theme storage from localStorage
 */
export function loadThemeStorage(): ThemeStorage {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (!stored) {
      return DEFAULT_THEME_STORAGE;
    }

    const parsed = JSON.parse(stored) as ThemeStorage;

    // Ensure built-in themes are always present
    if (!parsed.themes.cipherphall) {
      parsed.themes.cipherphall = CIPHERPHALL_THEME;
    }

    return parsed;
  } catch (error) {
    console.error("Failed to load theme storage:", error);
    return DEFAULT_THEME_STORAGE;
  }
}

/**
 * Save theme storage to localStorage
 */
export function saveThemeStorage(storage: ThemeStorage): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(storage));
  } catch (error) {
    console.error("Failed to save theme storage:", error);
  }
}

// =============================================================================
// Theme CRUD Operations
// =============================================================================

/**
 * Get all available themes
 */
export function getAllThemes(): AssetTheme[] {
  const storage = loadThemeStorage();
  return Object.values(storage.themes);
}

/**
 * Get a theme by ID
 */
export function getTheme(themeId: string): AssetTheme | undefined {
  const storage = loadThemeStorage();
  return storage.themes[themeId];
}

/**
 * Get the currently active theme
 */
export function getActiveTheme(): AssetTheme {
  const storage = loadThemeStorage();
  return storage.themes[storage.activeThemeId] ?? CIPHERPHALL_THEME;
}

/**
 * Get the active theme ID
 */
export function getActiveThemeId(): string {
  const storage = loadThemeStorage();
  return storage.activeThemeId;
}

/**
 * Set the active theme
 */
export function setActiveTheme(themeId: string): boolean {
  const storage = loadThemeStorage();
  if (!storage.themes[themeId]) {
    console.error(`Theme not found: ${themeId}`);
    return false;
  }

  storage.activeThemeId = themeId;
  saveThemeStorage(storage);
  return true;
}

/**
 * Create a new theme
 */
export function createTheme(theme: AssetTheme): void {
  const storage = loadThemeStorage();

  // Ensure unique ID
  if (storage.themes[theme.id]) {
    throw new Error(`Theme with ID "${theme.id}" already exists`);
  }

  storage.themes[theme.id] = {
    ...theme,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  saveThemeStorage(storage);
}

/**
 * Update an existing theme
 */
export function updateTheme(themeId: string, updates: Partial<AssetTheme>): void {
  const storage = loadThemeStorage();

  if (!storage.themes[themeId]) {
    throw new Error(`Theme not found: ${themeId}`);
  }

  // Prevent modifying built-in themes' core properties
  if (themeId === "cipherphall" && updates.id && updates.id !== "cipherphall") {
    throw new Error("Cannot change ID of built-in Cipherphall theme");
  }

  storage.themes[themeId] = {
    ...storage.themes[themeId],
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  saveThemeStorage(storage);
}

/**
 * Delete a theme (cannot delete built-in themes)
 */
export function deleteTheme(themeId: string): boolean {
  if (themeId === "cipherphall") {
    console.error("Cannot delete built-in Cipherphall theme");
    return false;
  }

  const storage = loadThemeStorage();

  if (!storage.themes[themeId]) {
    console.error(`Theme not found: ${themeId}`);
    return false;
  }

  delete storage.themes[themeId];

  // Reset to default if active theme was deleted
  if (storage.activeThemeId === themeId) {
    storage.activeThemeId = "cipherphall";
  }

  saveThemeStorage(storage);
  return true;
}

/**
 * Duplicate an existing theme with a new ID
 */
export function duplicateTheme(sourceThemeId: string, newId: string, newName: string): AssetTheme {
  const storage = loadThemeStorage();
  const source = storage.themes[sourceThemeId];

  if (!source) {
    throw new Error(`Source theme not found: ${sourceThemeId}`);
  }

  if (storage.themes[newId]) {
    throw new Error(`Theme with ID "${newId}" already exists`);
  }

  const newTheme: AssetTheme = {
    ...JSON.parse(JSON.stringify(source)), // Deep clone
    id: newId,
    name: newName,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  storage.themes[newId] = newTheme;
  saveThemeStorage(storage);

  return newTheme;
}

// =============================================================================
// Import/Export
// =============================================================================

/**
 * Export a theme as JSON string
 */
export function exportTheme(themeId: string): string {
  const theme = getTheme(themeId);
  if (!theme) {
    throw new Error(`Theme not found: ${themeId}`);
  }
  return JSON.stringify(theme, null, 2);
}

/**
 * Import a theme from JSON string
 */
export function importTheme(jsonString: string, overwrite = false): AssetTheme {
  const theme = JSON.parse(jsonString) as AssetTheme;

  // Validate required fields
  if (!theme.id || !theme.name || !theme.visualStyles || !theme.races) {
    throw new Error("Invalid theme format: missing required fields");
  }

  const storage = loadThemeStorage();

  if (storage.themes[theme.id] && !overwrite) {
    throw new Error(`Theme with ID "${theme.id}" already exists. Set overwrite=true to replace.`);
  }

  storage.themes[theme.id] = {
    ...theme,
    updatedAt: new Date().toISOString(),
  };

  saveThemeStorage(storage);
  return theme;
}

/**
 * Export all themes as JSON
 */
export function exportAllThemes(): string {
  const storage = loadThemeStorage();
  return JSON.stringify(storage, null, 2);
}

// =============================================================================
// React Hook (for components)
// =============================================================================

import { useState, useEffect, useCallback } from "react";

export function useTheme() {
  const [activeTheme, setActiveThemeState] = useState<AssetTheme>(getActiveTheme());
  const [allThemes, setAllThemes] = useState<AssetTheme[]>(getAllThemes());

  // Refresh state from storage
  const refresh = useCallback(() => {
    setActiveThemeState(getActiveTheme());
    setAllThemes(getAllThemes());
  }, []);

  // Switch active theme
  const switchTheme = useCallback((themeId: string) => {
    if (setActiveTheme(themeId)) {
      refresh();
    }
  }, [refresh]);

  // Listen for storage changes (cross-tab sync)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY) {
        refresh();
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [refresh]);

  return {
    activeTheme,
    allThemes,
    switchTheme,
    refresh,
    createTheme: (theme: AssetTheme) => {
      createTheme(theme);
      refresh();
    },
    updateTheme: (themeId: string, updates: Partial<AssetTheme>) => {
      updateTheme(themeId, updates);
      refresh();
    },
    deleteTheme: (themeId: string) => {
      if (deleteTheme(themeId)) {
        refresh();
      }
    },
    duplicateTheme: (sourceId: string, newId: string, newName: string) => {
      const newTheme = duplicateTheme(sourceId, newId, newName);
      refresh();
      return newTheme;
    },
  };
}
