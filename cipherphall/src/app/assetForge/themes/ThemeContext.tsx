/**
 * Asset Forge Theme Context
 *
 * Provides theme configuration throughout the Asset Forge component tree.
 */

import React, { createContext, useContext, useEffect, useMemo, useState, useCallback, ReactNode } from "react";
import type { AssetForgeTheme, AssetCategory, PromptTemplate, ThemeContextValue } from "./types";
import { applyThemeToDocument, removeThemeFromDocument } from "./cssVariables";
import { cipherphallTheme } from "./cipherphall";

// ============================================================================
// Context
// ============================================================================

const ThemeContext = createContext<ThemeContextValue | null>(null);

// ============================================================================
// Provider Props
// ============================================================================

export interface ThemeProviderProps {
  children: ReactNode;
  theme?: AssetForgeTheme;
  applyToDocument?: boolean;
}

// ============================================================================
// Provider Component
// ============================================================================

export function AssetForgeThemeProvider({
  children,
  theme: initialTheme = cipherphallTheme,
  applyToDocument = true,
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<AssetForgeTheme>(initialTheme);

  // Apply CSS variables when theme changes
  useEffect(() => {
    if (applyToDocument) {
      applyThemeToDocument(theme);

      return () => {
        removeThemeFromDocument(theme);
      };
    }
  }, [theme, applyToDocument]);

  // Helper: Get category by ID
  const getCategoryById = useCallback(
    (id: string): AssetCategory | undefined => {
      return theme.categories.find((cat) => cat.id === id);
    },
    [theme.categories]
  );

  // Helper: Get prompt template for category
  const getPromptTemplate = useCallback(
    (categoryId: string): PromptTemplate | undefined => {
      return theme.promptTemplates.find((pt) => pt.category === categoryId);
    },
    [theme.promptTemplates]
  );

  // Helper: Get CSS variable value
  const getCssVar = useCallback(
    (name: string): string => {
      const fullName = `--${theme.cssPrefix}-${name}`;
      return getComputedStyle(document.documentElement).getPropertyValue(fullName).trim();
    },
    [theme.cssPrefix]
  );

  // Context value
  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme,
      getCategoryById,
      getPromptTemplate,
      getCssVar,
    }),
    [theme, getCategoryById, getPromptTemplate, getCssVar]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// ============================================================================
// Hook
// ============================================================================

export function useAssetForgeTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useAssetForgeTheme must be used within an AssetForgeThemeProvider");
  }
  return context;
}

// ============================================================================
// Utility Hooks
// ============================================================================

/**
 * Get the current theme's branding
 */
export function useThemeBranding() {
  const { theme } = useAssetForgeTheme();
  return theme.branding;
}

/**
 * Get the current theme's categories
 */
export function useThemeCategories() {
  const { theme } = useAssetForgeTheme();
  return theme.categories;
}

/**
 * Get the current theme's filters
 */
export function useThemeFilters() {
  const { theme } = useAssetForgeTheme();
  return theme.filters;
}

/**
 * Get the current theme's colors
 */
export function useThemeColors() {
  const { theme } = useAssetForgeTheme();
  return theme.colors;
}

/**
 * Get a prompt template with the user's input merged in
 */
export function usePromptBuilder(categoryId: string) {
  const { getPromptTemplate } = useAssetForgeTheme();

  return useCallback(
    (userPrompt: string): string => {
      const template = getPromptTemplate(categoryId);
      if (!template) {
        return userPrompt;
      }

      let fullPrompt = template.prefix + userPrompt;
      if (template.suffix) {
        fullPrompt += template.suffix;
      }
      return fullPrompt;
    },
    [categoryId, getPromptTemplate]
  );
}

// ============================================================================
// Re-exports
// ============================================================================

export { cipherphallTheme };
export type { AssetForgeTheme, ThemeContextValue };
