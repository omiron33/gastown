/**
 * Cipherphall Theme for Asset Forge
 *
 * Cyberpunk aesthetic with magenta/cyan neon accents,
 * dark purple backgrounds, and futuristic cityscape stage.
 */

import type { AssetForgeTheme } from "./types";

export const cipherphallTheme: AssetForgeTheme = {
  id: "cipherphall",
  name: "Cipherphall",
  description: "Cyberpunk aesthetic with magenta/cyan neon accents for the Cipherphall RPG",

  cssPrefix: "intake",

  fontFamily: '"Space Grotesk", "Segoe UI", sans-serif',
  monoFontFamily: '"IBM Plex Mono", monospace',
  borderRadius: "8px",

  colors: {
    // Backgrounds - deep purple/black
    bgPrimary: "#0a0612",
    bgSecondary: "#120a1a",
    bgTertiary: "#1a0a2e",
    bgOverlay: "rgba(10, 6, 18, 0.85)",

    // Accents - magenta/purple
    accentPrimary: "#a855f7",    // Purple
    accentSecondary: "#ec4899",  // Pink
    accentTertiary: "#8a2be2",   // Blue-violet

    // Neon colors
    neonPrimary: "#ff00ff",      // Magenta
    neonSecondary: "#00d4ff",    // Cyan
    neonTertiary: "#8a2be2",     // Purple

    // Text
    textPrimary: "#e8f0f2",
    textSecondary: "rgba(232, 240, 242, 0.6)",
    textAccent: "#00d4ff",

    // Status
    success: "#00ff88",
    warning: "#ffaa00",
    error: "#e94560",
    info: "#00d4ff",

    // Borders
    borderPrimary: "rgba(138, 43, 226, 0.5)",
    borderSecondary: "rgba(138, 43, 226, 0.3)",
    borderGlow: "rgba(255, 0, 255, 0.6)",
  },

  gradients: {
    // Screen background with radial glows
    screenBg: `
      radial-gradient(ellipse at 50% 0%, rgba(138, 43, 226, 0.15) 0%, transparent 50%),
      radial-gradient(ellipse at 100% 50%, rgba(0, 212, 255, 0.1) 0%, transparent 40%),
      radial-gradient(ellipse at 0% 100%, rgba(233, 69, 96, 0.1) 0%, transparent 40%),
      linear-gradient(180deg, #0a0612 0%, #120a1a 50%, #0d0a14 100%)
    `,

    panelBg: "rgba(8, 5, 15, 0.6)",
    cardBg: `
      radial-gradient(ellipse at 50% 100%, rgba(138, 43, 226, 0.15) 0%, transparent 60%),
      rgba(10, 8, 20, 0.8)
    `,

    // Buttons
    buttonPrimary: "linear-gradient(135deg, #a855f7 0%, #ec4899 100%)",
    buttonPrimaryHover: "linear-gradient(135deg, #c084fc 0%, #f472b6 100%)",
    buttonSecondary: "rgba(255, 255, 255, 0.05)",

    // Effects
    glowPrimary: "0 0 15px rgba(168, 85, 247, 0.4), 0 0 30px rgba(236, 72, 153, 0.2)",
    glowSecondary: "0 0 20px rgba(0, 212, 255, 0.3)",
    horizon: "radial-gradient(ellipse at 50% 45%, rgba(255, 0, 255, 0.25) 0%, transparent 40%)",
  },

  stage: {
    // Cyberpunk cityscape background
    backgroundGradient: `
      linear-gradient(180deg, transparent 45%, #0a0515 45%, #0a0515 100%),
      linear-gradient(180deg, #050208 0%, #0a0515 40%, #120a20 100%)
    `,

    // Building silhouettes
    cityscapeSilhouette: `
      linear-gradient(90deg,
        transparent 0%, transparent 5%,
        #0d0818 5%, #0d0818 8%,
        transparent 8%, transparent 12%,
        #0a0612 12%, #0a0612 15%,
        transparent 15%, transparent 20%,
        #0d0818 20%, #0d0818 22%,
        transparent 22%, transparent 28%,
        #0a0612 28%, #0a0612 32%,
        transparent 32%, transparent 38%,
        #0d0818 38%, #0d0818 42%,
        transparent 42%, transparent 48%,
        #0a0612 48%, #0a0612 52%,
        transparent 52%, transparent 58%,
        #0d0818 58%, #0d0818 62%,
        transparent 62%, transparent 68%,
        #0a0612 68%, #0a0612 72%,
        transparent 72%, transparent 78%,
        #0d0818 78%, #0d0818 82%,
        transparent 82%, transparent 88%,
        #0a0612 88%, #0a0612 92%,
        transparent 92%, transparent 100%
      )
    `,

    horizonGlow: `
      radial-gradient(ellipse at 50% 45%, rgba(255, 0, 255, 0.25) 0%, transparent 40%),
      radial-gradient(ellipse at 30% 50%, rgba(0, 212, 255, 0.15) 0%, transparent 30%),
      radial-gradient(ellipse at 70% 50%, rgba(138, 43, 226, 0.2) 0%, transparent 30%)
    `,

    // Grid floor
    gridColor1: "rgba(255, 0, 255, 0.08)",
    gridColor2: "rgba(0, 212, 255, 0.1)",
    gridOpacity: 0.7,

    // Platform
    platformColor: "rgba(255, 0, 255, 0.25)",
    platformGlow: `
      0 0 40px rgba(255, 0, 255, 0.4),
      0 0 80px rgba(138, 43, 226, 0.25),
      0 0 120px rgba(0, 212, 255, 0.15)
    `,
    platformAnimation: "platformPulse 3s ease-in-out infinite",
  },

  branding: {
    appName: "Asset Forge",
    appSubtitle: "Image -> 3D Intake",
    eyebrow: "Cipherphall",
    logoIcon: "◈",
  },

  categories: [
    {
      id: "npc",
      label: "NPC",
      pluralLabel: "NPCs",
      folder: "npcs",
      defaultCollider: "capsule",
      icon: "👤",
    },
    {
      id: "prop",
      label: "Prop",
      pluralLabel: "Props",
      folder: "props",
      defaultCollider: "box",
      icon: "📦",
    },
    {
      id: "building",
      label: "Building",
      pluralLabel: "Buildings",
      folder: "buildings",
      defaultCollider: "box",
      icon: "🏢",
    },
    {
      id: "ice",
      label: "ICE",
      pluralLabel: "ICE",
      folder: "ice",
      defaultCollider: "capsule",
      icon: "🤖",
    },
    {
      id: "environment",
      label: "Environment",
      pluralLabel: "Environment",
      folder: "environment",
      defaultCollider: "box",
      icon: "🌆",
    },
    {
      id: "marker",
      label: "Marker",
      pluralLabel: "Markers",
      folder: "markers",
      defaultCollider: "none",
      icon: "📍",
    },
  ],

  promptTemplates: [
    {
      id: "npc-kenney",
      label: "Kenney NPC",
      category: "npc",
      placeholder: "cyberpunk street vendor with neon visor",
      prefix: `Create a stylized, low-poly 3D character concept in the style of Kenney game assets.

Requirements:
- Clean, simple geometry look
- Flat or very lightly shaded colors (no gradients, no painterly texture)
- Bright, readable color palette
- Cartoon-proportioned but anatomically clear
- Clearly separated body parts (head, torso, arms, legs)
- No tiny details, no cloth wrinkles, no noise
- Smooth surfaces suitable for mesh reconstruction
- Game-ready proportions

Pose & framing:
- Full body visible
- Neutral idle pose (arms slightly away from body)
- Front-facing
- Symmetrical stance
- Centered in frame
- Plain neutral background (solid gray or white)
- Even, studio-style lighting (no dramatic shadows)

Style constraints:
- Looks like it belongs in a Kenney asset pack
- Simple shapes over realism
- Readable silhouette at small size
- No photorealism
- No anime style
- No painterly or illustrative style

Character description:
`,
      suffix: `

The result should look like a clean, game-ready 3D character render that could be easily converted into a low-poly mesh.`,
    },
    {
      id: "prop-kenney",
      label: "Kenney Prop",
      category: "prop",
      placeholder: "cyberpunk terminal with holographic display",
      prefix: `Create a stylized, low-poly 3D prop in the style of Kenney game assets.

Requirements:
- Clean, simple geometry
- Flat colors, minimal shading
- Game-ready design
- Clear silhouette
- Plain neutral background
- Even lighting

Prop description:
`,
    },
    {
      id: "building-kenney",
      label: "Kenney Building",
      category: "building",
      placeholder: "neon-lit nightclub facade",
      prefix: `Create a stylized, low-poly 3D building/structure in the style of Kenney game assets.

Requirements:
- Clean architectural forms
- Simple geometry
- Cyberpunk aesthetic
- Game-ready design
- Plain neutral background

Building description:
`,
    },
  ],

  filters: {
    categories: [
      { value: "all", label: "All Categories" },
      { value: "npc", label: "NPCs" },
      { value: "prop", label: "Props" },
      { value: "building", label: "Buildings" },
      { value: "ice", label: "ICE" },
    ],
    statuses: [
      { value: "all", label: "All Status" },
      { value: "has_mesh", label: "Has Mesh" },
      { value: "pending_mesh", label: "Pending Mesh" },
      { value: "approved", label: "Approved" },
      { value: "integrated", label: "Integrated" },
    ],
  },

  statusLabels: {
    generating: "Generating...",
    ready: "Ready",
    failed: "Failed",
    pending: "Pending",
    approved: "Approved",
    integrated: "Integrated",
    hasMesh: "Mesh",
    hasImage: "Image",
  },
};

export default cipherphallTheme;
