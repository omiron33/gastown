/**
 * Asset Forge Themes Module
 *
 * Export all theme-related types, utilities, and implementations.
 */

// Types
export type {
  AssetForgeTheme,
  ThemeColors,
  ThemeGradients,
  StageEnvironment,
  AssetCategory,
  PromptTemplate,
  ThemeBranding,
  StatusLabels,
  FilterOption,
  ThemeFilters,
  ThemeContextValue,
} from "./types";

export { DEFAULT_STATUS_LABELS, DEFAULT_FILTERS } from "./types";

// CSS Variables utilities
export {
  generateCssVariables,
  cssVariablesToString,
  generateThemeCss,
  applyThemeToDocument,
  applyThemeToElement,
  removeThemeFromDocument,
} from "./cssVariables";

// Context and hooks
export {
  AssetForgeThemeProvider,
  useAssetForgeTheme,
  useThemeBranding,
  useThemeCategories,
  useThemeFilters,
  useThemeColors,
  usePromptBuilder,
} from "./ThemeContext";

// Theme implementations
export { cipherphallTheme } from "./cipherphall";
