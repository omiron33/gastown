/**
 * CSS Variables Generator for Asset Forge Themes
 *
 * Converts theme objects into CSS custom properties that can be
 * injected into the document root or a specific element.
 */

import type { AssetForgeTheme } from "./types";

/**
 * Generate CSS custom properties from a theme
 */
export function generateCssVariables(theme: AssetForgeTheme): Record<string, string> {
  const prefix = `--${theme.cssPrefix}`;

  return {
    // Colors
    [`${prefix}-bg-primary`]: theme.colors.bgPrimary,
    [`${prefix}-bg-secondary`]: theme.colors.bgSecondary,
    [`${prefix}-bg-tertiary`]: theme.colors.bgTertiary,
    [`${prefix}-bg-overlay`]: theme.colors.bgOverlay,

    [`${prefix}-accent-primary`]: theme.colors.accentPrimary,
    [`${prefix}-accent-secondary`]: theme.colors.accentSecondary,
    [`${prefix}-accent-tertiary`]: theme.colors.accentTertiary,

    [`${prefix}-neon-primary`]: theme.colors.neonPrimary,
    [`${prefix}-neon-secondary`]: theme.colors.neonSecondary,
    [`${prefix}-neon-tertiary`]: theme.colors.neonTertiary,

    [`${prefix}-text-primary`]: theme.colors.textPrimary,
    [`${prefix}-text-secondary`]: theme.colors.textSecondary,
    [`${prefix}-text-accent`]: theme.colors.textAccent,

    [`${prefix}-success`]: theme.colors.success,
    [`${prefix}-warning`]: theme.colors.warning,
    [`${prefix}-error`]: theme.colors.error,
    [`${prefix}-info`]: theme.colors.info,

    [`${prefix}-border-primary`]: theme.colors.borderPrimary,
    [`${prefix}-border-secondary`]: theme.colors.borderSecondary,
    [`${prefix}-border-glow`]: theme.colors.borderGlow,

    // Gradients (as full values)
    [`${prefix}-gradient-screen`]: theme.gradients.screenBg,
    [`${prefix}-gradient-panel`]: theme.gradients.panelBg,
    [`${prefix}-gradient-card`]: theme.gradients.cardBg,
    [`${prefix}-gradient-btn-primary`]: theme.gradients.buttonPrimary,
    [`${prefix}-gradient-btn-primary-hover`]: theme.gradients.buttonPrimaryHover,
    [`${prefix}-gradient-btn-secondary`]: theme.gradients.buttonSecondary,
    [`${prefix}-glow-primary`]: theme.gradients.glowPrimary,
    [`${prefix}-glow-secondary`]: theme.gradients.glowSecondary,

    // Stage environment
    [`${prefix}-stage-bg`]: theme.stage.backgroundGradient,
    [`${prefix}-stage-horizon`]: theme.stage.horizonGlow,
    [`${prefix}-stage-grid-color1`]: theme.stage.gridColor1,
    [`${prefix}-stage-grid-color2`]: theme.stage.gridColor2,
    [`${prefix}-stage-grid-opacity`]: String(theme.stage.gridOpacity),
    [`${prefix}-stage-platform-color`]: theme.stage.platformColor,
    [`${prefix}-stage-platform-glow`]: theme.stage.platformGlow,

    // Typography
    [`${prefix}-font-family`]: theme.fontFamily || '"Space Grotesk", sans-serif',
    [`${prefix}-font-mono`]: theme.monoFontFamily || '"IBM Plex Mono", monospace',
    [`${prefix}-border-radius`]: theme.borderRadius || "8px",
  };
}

/**
 * Convert CSS variables object to a CSS string
 */
export function cssVariablesToString(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([key, value]) => `  ${key}: ${value.replace(/\s+/g, " ").trim()};`)
    .join("\n");
}

/**
 * Generate a complete CSS block with variables
 */
export function generateThemeCss(theme: AssetForgeTheme, selector = ":root"): string {
  const vars = generateCssVariables(theme);
  const cssVars = cssVariablesToString(vars);

  // Add keyframe animations if the theme has them
  let animations = "";
  if (theme.stage.platformAnimation) {
    const animName = theme.stage.platformAnimation.split(" ")[0];
    if (animName === "platformPulse") {
      animations = `
@keyframes platformPulse {
  0%, 100% { opacity: 0.8; }
  50% { opacity: 1; }
}
`;
    }
  }

  return `${selector} {
${cssVars}
}
${animations}`;
}

/**
 * Apply theme CSS variables to the document
 */
export function applyThemeToDocument(theme: AssetForgeTheme): void {
  const vars = generateCssVariables(theme);

  Object.entries(vars).forEach(([key, value]) => {
    document.documentElement.style.setProperty(key, value.replace(/\s+/g, " ").trim());
  });
}

/**
 * Apply theme CSS variables to a specific element
 */
export function applyThemeToElement(theme: AssetForgeTheme, element: HTMLElement): void {
  const vars = generateCssVariables(theme);

  Object.entries(vars).forEach(([key, value]) => {
    element.style.setProperty(key, value.replace(/\s+/g, " ").trim());
  });
}

/**
 * Remove theme CSS variables from the document
 */
export function removeThemeFromDocument(theme: AssetForgeTheme): void {
  const vars = generateCssVariables(theme);

  Object.keys(vars).forEach((key) => {
    document.documentElement.style.removeProperty(key);
  });
}
