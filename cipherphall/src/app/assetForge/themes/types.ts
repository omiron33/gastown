/**
 * Asset Forge Theme System
 *
 * This module defines the theming interface for the Asset Forge tool.
 * Themes control visual styling, categories, prompts, and branding.
 */

// ============================================================================
// Color Definitions
// ============================================================================

export interface ThemeColors {
  // Background colors
  bgPrimary: string;        // Main background
  bgSecondary: string;      // Secondary panels
  bgTertiary: string;       // Cards, inputs
  bgOverlay: string;        // Modal overlays

  // Accent colors
  accentPrimary: string;    // Primary accent (buttons, highlights)
  accentSecondary: string;  // Secondary accent
  accentTertiary: string;   // Tertiary accent

  // Neon/glow colors
  neonPrimary: string;      // Primary neon color
  neonSecondary: string;    // Secondary neon
  neonTertiary: string;     // Tertiary neon

  // Text colors
  textPrimary: string;      // Main text
  textSecondary: string;    // Muted text
  textAccent: string;       // Accented text

  // Status colors
  success: string;
  warning: string;
  error: string;
  info: string;

  // Border colors
  borderPrimary: string;
  borderSecondary: string;
  borderGlow: string;
}

// ============================================================================
// Gradient Definitions
// ============================================================================

export interface ThemeGradients {
  // Background gradients
  screenBg: string;         // Main screen background
  panelBg: string;          // Panel backgrounds
  cardBg: string;           // Card backgrounds

  // Button gradients
  buttonPrimary: string;
  buttonPrimaryHover: string;
  buttonSecondary: string;

  // Effect gradients
  glowPrimary: string;
  glowSecondary: string;
  horizon: string;          // Horizon line effect
}

// ============================================================================
// Stage Environment (3D Viewer Background)
// ============================================================================

export interface StageEnvironment {
  // Background layers
  backgroundGradient: string;
  cityscapeSilhouette?: string;  // Optional cityscape CSS
  horizonGlow: string;

  // Floor grid
  gridColor1: string;
  gridColor2: string;
  gridOpacity: number;

  // Platform glow
  platformColor: string;
  platformGlow: string;
  platformAnimation?: string;
}

// ============================================================================
// Asset Categories
// ============================================================================

export interface AssetCategory {
  id: string;
  label: string;
  pluralLabel: string;
  folder: string;           // Export folder name
  defaultCollider: "box" | "capsule" | "sphere" | "none";
  icon?: string;            // Optional icon/emoji
}

// ============================================================================
// Prompt Templates
// ============================================================================

export interface PromptTemplate {
  id: string;
  label: string;
  category: string;         // Category ID
  prefix: string;           // Prepended to user prompt
  suffix?: string;          // Appended to user prompt
  placeholder: string;      // Input placeholder text
}

// ============================================================================
// Branding
// ============================================================================

export interface ThemeBranding {
  appName: string;          // e.g., "Cipherphall Asset Forge"
  appSubtitle: string;      // e.g., "Image -> 3D Intake"
  eyebrow?: string;         // Small text above title
  logoIcon?: string;        // Icon/emoji for logo
}

// ============================================================================
// Status Labels
// ============================================================================

export interface StatusLabels {
  generating: string;
  ready: string;
  failed: string;
  pending: string;
  approved: string;
  integrated: string;
  hasMesh: string;
  hasImage: string;
}

// ============================================================================
// Filter Options
// ============================================================================

export interface FilterOption {
  value: string;
  label: string;
}

export interface ThemeFilters {
  categories: FilterOption[];
  statuses: FilterOption[];
}

// ============================================================================
// Complete Theme Definition
// ============================================================================

export interface AssetForgeTheme {
  id: string;
  name: string;
  description?: string;

  // Visual styling
  colors: ThemeColors;
  gradients: ThemeGradients;
  stage: StageEnvironment;

  // Content
  branding: ThemeBranding;
  categories: AssetCategory[];
  promptTemplates: PromptTemplate[];
  filters: ThemeFilters;
  statusLabels: StatusLabels;

  // Optional style overrides
  fontFamily?: string;
  monoFontFamily?: string;
  borderRadius?: string;

  // CSS class prefix for scoped styles
  cssPrefix: string;
}

// ============================================================================
// Theme Context
// ============================================================================

export interface ThemeContextValue {
  theme: AssetForgeTheme;
  setTheme: (theme: AssetForgeTheme) => void;

  // Helper methods
  getCategoryById: (id: string) => AssetCategory | undefined;
  getPromptTemplate: (categoryId: string) => PromptTemplate | undefined;
  getCssVar: (name: string) => string;
}

// ============================================================================
// Default/Fallback Values
// ============================================================================

export const DEFAULT_STATUS_LABELS: StatusLabels = {
  generating: "Generating...",
  ready: "Ready",
  failed: "Failed",
  pending: "Pending",
  approved: "Approved",
  integrated: "Integrated",
  hasMesh: "Mesh",
  hasImage: "Image",
};

export const DEFAULT_FILTERS: ThemeFilters = {
  categories: [
    { value: "all", label: "All Categories" },
  ],
  statuses: [
    { value: "all", label: "All Status" },
    { value: "has_mesh", label: "Has Mesh" },
    { value: "pending_mesh", label: "Pending Mesh" },
    { value: "approved", label: "Approved" },
    { value: "integrated", label: "Integrated" },
  ],
};
