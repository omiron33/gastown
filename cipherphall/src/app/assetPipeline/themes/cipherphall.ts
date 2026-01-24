/**
 * Cipherphall Theme
 *
 * Neuromancer/Shadowrun-inspired cyberpunk aesthetic with:
 * - Low-poly stylized art (Kenney/Quaternius influence)
 * - Full metahuman race system (humans, elves, orks, dwarves, trolls)
 * - Subtle tech-magic (glowing runes, holographic sigils)
 * - Hub + 3 districts (industrial, corporate, slums)
 */

import type { AssetTheme, RaceDefinition, VisualStyle, ThemeDistrict } from "../types";

// =============================================================================
// Race Definitions
// =============================================================================

export const CIPHERPHALL_RACES: RaceDefinition[] = [
  {
    id: "human",
    name: "Human",
    description: "Standard human proportions with varied skin tones",
    physicalTraits: `Human with standard proportions. Varied skin tone (any realistic human skin color).
Normal human height and build. No unusual features beyond standard human variation.`,
    scaleModifier: 1.0,
  },
  {
    id: "elf",
    name: "Elf",
    description: "Slender build with pointed ears and angular features",
    physicalTraits: `Elf metahuman: slender, elegant build. Distinctly pointed ears extending 2-3 inches past head.
Angular, sharp facial features with high cheekbones. Slightly taller and thinner than human average.
Pale to fair skin tones common, though varied. Graceful, fluid posture.`,
    scaleModifier: 1.05,
  },
  {
    id: "ork",
    name: "Ork",
    description: "Stocky/muscular build with tusks and broad features",
    physicalTraits: `Ork metahuman: stocky, muscular build with broad shoulders.
Prominent lower tusks extending from the jaw (2-4 inches visible).
Broad facial features with strong brow ridge. Skin tones ranging from greenish-grey to dark olive.
Shorter and broader than humans. Powerful, imposing posture.`,
    scaleModifier: 0.95,
  },
  {
    id: "dwarf",
    name: "Dwarf",
    description: "Short and broad with thick limbs and strong jaw",
    physicalTraits: `Dwarf metahuman: short stature (4-4.5 feet tall) but broad and sturdy build.
Thick, powerful limbs. Strong, square jaw with possible short beard.
Proportionally larger hands. Stocky torso with dense musculature.
Varied skin tones. Grounded, stable posture.`,
    scaleModifier: 0.7,
  },
  {
    id: "troll",
    name: "Troll",
    description: "Large with horns and grey/blue skin tones",
    physicalTraits: `Troll metahuman: very large stature (8-9 feet tall), heavily built.
Distinctive horns curving from forehead (ram-like or swept back).
Dermal deposits creating rough, armored skin patches. Grey to blue-grey skin tones.
Powerful, hulking build with long arms. Imposing, heavy presence.`,
    scaleModifier: 1.5,
  },
];

// =============================================================================
// Visual Styles
// =============================================================================

const KENNEY_BASE_STYLE: VisualStyle = {
  id: "kenney-base",
  name: "Kenney Low-Poly",
  stylePrefix: `Create a stylized, low-poly 3D game asset in the style of Kenney asset packs.

Requirements:
- Clean, simple geometry (faceted/low-poly aesthetic)
- Flat or very lightly shaded colors (no gradients, no painterly texture)
- Bright, readable color palette
- Game-ready proportions
- No tiny details, no cloth wrinkles, no noise
- Smooth surfaces suitable for mesh reconstruction
- Plain neutral background (solid gray or white)
- Even, studio-style lighting (no dramatic shadows)

Style constraints:
- Looks like it belongs in a Kenney asset pack
- Simple shapes over realism
- Readable silhouette at small size
- No photorealism, no anime style, no painterly style

`,
  colorPalette: "Bright, saturated colors with good contrast",
  lightingNotes: "Even, studio lighting with minimal shadows",
};

const CYBERPUNK_STYLE: VisualStyle = {
  id: "cyberpunk-quaternius",
  name: "Cyberpunk Quaternius",
  stylePrefix: `Create a stylized, low-poly 3D game asset in the cyberpunk style of Quaternius game kits.

Requirements:
- Low-poly with slightly more detail than Kenney style
- Cyberpunk aesthetic: neon accents, tech panels, holographic elements
- Color palette with cyan, magenta, purple accents on dark bases
- Angular, tech-influenced geometric shapes
- Clean surfaces with glowing trim/edge lighting effects
- Plain neutral background (solid dark gray)
- Studio lighting with subtle rim highlights

Style constraints:
- Cyberpunk industrial aesthetic
- Neon glow effects on edges/trim
- Tech panel details and circuit patterns
- No photorealism, no anime style

`,
  colorPalette: "Dark bases with cyan/magenta/purple neon accents",
  lightingNotes: "Studio lighting with rim highlights and glow effects",
};

const TECH_MAGIC_STYLE: VisualStyle = {
  id: "tech-magic",
  name: "Tech-Magic Hybrid",
  stylePrefix: `Create a stylized, low-poly 3D game asset that blends technology and subtle magic.

Requirements:
- Low-poly cyberpunk base aesthetic
- Magic elements look like advanced tech (holographic runes, circuit-pattern sigils)
- Glowing elements in cyan/teal for tech, purple/magenta for magic
- Geometric sacred geometry patterns integrated into tech design
- Clean surfaces with emissive glow areas
- Plain neutral background (solid dark gray)
- Studio lighting with ethereal glow effects

Style constraints:
- Magic should feel like "protocols you don't understand"
- Runes look like circuit traces that happen to form glyphs
- Holographic/particle effects for mystical elements
- No traditional fantasy (no wooden staffs, no robes, no crystals)

`,
  colorPalette: "Dark tech base with teal (tech) and purple (magic) glows",
  lightingNotes: "Studio lighting with ethereal glow and holographic effects",
};

// =============================================================================
// District Definitions
// =============================================================================

export const CIPHERPHALL_DISTRICTS: ThemeDistrict[] = [
  {
    id: "hub",
    name: "Latchpoint Yard",
    description: "Central hub and player home base. Mix of all races and backgrounds.",
    visualMood: "Neutral zone aesthetic. Mix of clean and worn surfaces. Central landmark architecture.",
    dominantRaces: ["human", "elf", "ork", "dwarf"],
  },
  {
    id: "industrial",
    name: "Industrial District",
    description: "Heavy industry, warehouses, factories. Working class area.",
    visualMood: "Industrial grime. Heavy machinery. Smoke stacks. Exposed pipes and ducts. Orange/yellow hazard lighting.",
    dominantRaces: ["ork", "dwarf", "human", "troll"],
  },
  {
    id: "corporate",
    name: "Corporate District",
    description: "Gleaming towers, corporate HQs, high security.",
    visualMood: "Clean, sterile surfaces. Glass and chrome. Blue/white accent lighting. Surveillance aesthetic.",
    dominantRaces: ["human", "elf"],
  },
  {
    id: "slums",
    name: "Slums District",
    description: "Makeshift structures, black market, underworld.",
    visualMood: "Makeshift repairs. Neon signs on rusted surfaces. Cramped alleyways. Red/pink lighting accents.",
    dominantRaces: ["ork", "troll", "human", "dwarf"],
  },
];

// =============================================================================
// Prompt Templates
// =============================================================================

const NPC_POSE_TEMPLATE = `
Pose & framing (for characters):
- Full body visible, head to toe
- Neutral idle pose with arms slightly away from body
- Front-facing or slight 3/4 turn
- Symmetrical stance
- Centered in frame with padding
- Standing on simple ground plane
`;

const BUILDING_FRAMING_TEMPLATE = `
Framing (for buildings):
- Full structure visible
- Isometric or 3/4 view angle (from above)
- Show front facade and one side
- Ground plane visible at base
- Centered in frame
- Show architectural details clearly
`;

const PROP_FRAMING_TEMPLATE = `
Framing (for props/objects):
- Full object visible
- Slight angle to show depth/dimension
- Centered in frame
- Consistent scale (show relative size if possible)
- Simple shadow on ground plane
`;

const CREATURE_FRAMING_TEMPLATE = `
Pose & framing (for creatures/animals):
- Full body visible from head to tail/feet
- Natural standing pose on all legs (if quadruped)
- Profile or slight 3/4 view to show body shape
- Centered in frame with padding
- Standing on simple ground plane
- Show proportions accurately (not anthropomorphized unless specified)
- Natural animal anatomy and posture
`;

// =============================================================================
// Category Defaults
// =============================================================================

const CATEGORY_DEFAULTS = {
  building: {
    triangleBudget: 20000,
    textureBudget: 2048,
    defaultPivot: "base" as const,
    defaultCollider: "box" as const,
  },
  prop: {
    triangleBudget: 8000,
    textureBudget: 1024,
    defaultPivot: "base" as const,
    defaultCollider: "box" as const,
  },
  npc: {
    triangleBudget: 12000,
    textureBudget: 2048,
    defaultPivot: "base" as const,
    defaultCollider: "capsule" as const,
  },
  ice: {
    triangleBudget: 10000,
    textureBudget: 1024,
    defaultPivot: "center" as const,
    defaultCollider: "box" as const,
  },
  environment: {
    triangleBudget: 5000,
    textureBudget: 1024,
    defaultPivot: "base" as const,
    defaultCollider: "box" as const,
  },
  marker: {
    triangleBudget: 2000,
    textureBudget: 512,
    defaultPivot: "center" as const,
    defaultCollider: "box" as const,
  },
};

// =============================================================================
// Complete Theme
// =============================================================================

export const CIPHERPHALL_THEME: AssetTheme = {
  id: "cipherphall",
  name: "Cipherphall",
  description: "Neuromancer/Shadowrun-inspired cyberpunk with metahuman races and tech-magic",

  visualStyles: {
    default: KENNEY_BASE_STYLE,
    building: CYBERPUNK_STYLE,
    prop: CYBERPUNK_STYLE,
    npc: KENNEY_BASE_STYLE,
    ice: TECH_MAGIC_STYLE,
    environment: CYBERPUNK_STYLE,
  },

  races: CIPHERPHALL_RACES,

  categoryDefaults: CATEGORY_DEFAULTS,

  promptTemplates: {
    npcPose: NPC_POSE_TEMPLATE,
    creatureFraming: CREATURE_FRAMING_TEMPLATE,
    buildingFraming: BUILDING_FRAMING_TEMPLATE,
    propFraming: PROP_FRAMING_TEMPLATE,
  },

  districts: CIPHERPHALL_DISTRICTS,

  createdAt: "2026-01-12T00:00:00.000Z",
  updatedAt: "2026-01-12T00:00:00.000Z",
  version: "1.0.0",
};

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Get the visual style for a specific category
 */
export function getStyleForCategory(
  theme: AssetTheme,
  category: keyof AssetTheme["visualStyles"]
): VisualStyle {
  return theme.visualStyles[category] ?? theme.visualStyles.default;
}

/**
 * Get race definition by ID
 */
export function getRaceById(theme: AssetTheme, raceId: string): RaceDefinition | undefined {
  return theme.races.find((r) => r.id === raceId);
}

/**
 * Get district definition by ID
 */
export function getDistrictById(theme: AssetTheme, districtId: string): ThemeDistrict | undefined {
  return theme.districts.find((d) => d.id === districtId);
}

/**
 * Keywords that indicate a creature/animal rather than humanoid NPC
 */
const CREATURE_KEYWORDS = [
  "animal", "creature", "beast", "quadruped", "four-legged", "four legs",
  "unicorn", "horse", "dog", "cat", "wolf", "dragon", "bird", "serpent",
  "snake", "lizard", "insect", "spider", "crab", "fish", "whale", "shark",
  "bear", "lion", "tiger", "elephant", "deer", "fox", "rabbit", "rat",
  "drone", "bot", "mech", "vehicle", "car", "bike", "motorcycle",
  "pet", "mount", "steed", "familiar"
];

/**
 * Detect if an NPC prompt describes a creature vs humanoid
 */
export function isCreatureNpc(basePrompt: string, subcategory?: string): boolean {
  // Check subcategory first
  if (subcategory) {
    const sub = subcategory.toLowerCase();
    if (sub.includes("creature") || sub.includes("animal") || sub.includes("beast") || sub.includes("pet") || sub.includes("mount")) {
      return true;
    }
  }

  // Check prompt for creature keywords
  const promptLower = basePrompt.toLowerCase();
  return CREATURE_KEYWORDS.some(keyword => promptLower.includes(keyword));
}

/**
 * Build a complete prompt for an asset with full game context
 */
export function buildAssetPrompt(
  theme: AssetTheme,
  options: {
    category: keyof AssetTheme["visualStyles"];
    basePrompt: string;
    raceId?: string;
    districtId?: string;
    subcategory?: string;
    // Additional context for richer prompts
    displayName?: string;
    notes?: string;
    linkedPoiIds?: string[];
    tags?: string[];
  }
): string {
  const style = getStyleForCategory(theme, options.category);
  const parts: string[] = [style.stylePrefix];

  // Add framing template based on category
  if (options.category === "npc") {
    // Detect if this is a creature or humanoid NPC
    if (isCreatureNpc(options.basePrompt, options.subcategory)) {
      parts.push(theme.promptTemplates.creatureFraming || CREATURE_FRAMING_TEMPLATE);
    } else {
      parts.push(theme.promptTemplates.npcPose);
    }
  } else if (options.category === "building") {
    parts.push(theme.promptTemplates.buildingFraming);
  } else {
    parts.push(theme.promptTemplates.propFraming);
  }

  // Add race traits for NPCs (only for humanoid NPCs)
  if (options.raceId && !isCreatureNpc(options.basePrompt, options.subcategory)) {
    const race = getRaceById(theme, options.raceId);
    if (race) {
      parts.push(`\nRace: ${race.name}\n${race.physicalTraits}\n`);
    }
  }

  // Add district mood if specified
  if (options.districtId) {
    const district = getDistrictById(theme, options.districtId);
    if (district?.visualMood) {
      parts.push(`\nDistrict aesthetic: ${district.visualMood}\n`);
    }
  }

  // Build enhanced asset description with game context
  const descriptionParts: string[] = [];

  if (options.displayName) {
    descriptionParts.push(`Asset: ${options.displayName}`);
  }

  // Add category-specific game context
  const gameContext = getGameContextForCategory(options.category, options.subcategory, options.linkedPoiIds);
  if (gameContext) {
    descriptionParts.push(`Role: ${gameContext}`);
  }

  // Add the base prompt
  descriptionParts.push(`Description: ${options.basePrompt}`);

  // Add notes if they provide useful context
  if (options.notes && !options.notes.toLowerCase().includes("existing asset")) {
    descriptionParts.push(`Context: ${options.notes}`);
  }

  parts.push(`\nAsset Details:\n${descriptionParts.join("\n")}`);

  // Add style suffix if present
  if (style.styleSuffix) {
    parts.push(style.styleSuffix);
  }

  return parts.join("\n");
}

/**
 * Get game-specific context based on asset category and usage
 */
function getGameContextForCategory(
  category: string,
  subcategory?: string,
  linkedPoiIds?: string[]
): string {
  const contextParts: string[] = [];

  // Add category-specific context
  switch (category) {
    case "building":
      contextParts.push("This is a building in a cyberpunk city district");
      if (subcategory === "landmark") {
        contextParts.push("serving as a major landmark visible from across the area");
      } else if (subcategory === "service") {
        contextParts.push("where players can access services");
      } else if (subcategory === "residential") {
        contextParts.push("used for housing district residents");
      } else if (subcategory === "industrial") {
        contextParts.push("used for manufacturing or processing");
      }
      break;

    case "npc":
      contextParts.push("This is a character in a cyberpunk RPG");
      if (subcategory === "vendor") {
        contextParts.push("who operates a shop or provides trading services to the player");
      } else if (subcategory === "quest") {
        contextParts.push("who gives quests or missions to the player");
      } else if (subcategory === "ambient") {
        contextParts.push("who populates the world as a background character");
      } else if (subcategory === "contact") {
        contextParts.push("who serves as a key story contact for the player");
      }
      break;

    case "prop":
      contextParts.push("This is an environmental prop in a cyberpunk setting");
      if (subcategory === "terminal") {
        contextParts.push("that the player can interact with for hacking or information");
      } else if (subcategory === "decoration") {
        contextParts.push("used to add visual interest and atmosphere");
      } else if (subcategory === "interactive") {
        contextParts.push("that the player can interact with during gameplay");
      }
      break;

    case "ice":
      contextParts.push("This is an ICE (Intrusion Countermeasures Electronics) entity - a hostile security program visualized as a physical threat in cyberspace combat");
      break;

    case "environment":
      contextParts.push("This is an environmental element that adds atmosphere to the cyberpunk city");
      break;

    case "marker":
      contextParts.push("This is a waypoint or navigation marker in the game world");
      break;
  }

  // Add POI-specific context
  if (linkedPoiIds && linkedPoiIds.length > 0) {
    const poiContext = linkedPoiIds.map(poi => {
      if (poi.includes("portal")) return "has an interior the player can enter";
      if (poi.includes("terminal")) return "contains a hackable terminal";
      if (poi.includes("vendor")) return "offers items for purchase";
      if (poi.includes("quest")) return "is involved in player quests";
      return null;
    }).filter(Boolean);

    if (poiContext.length > 0) {
      contextParts.push(`Gameplay: ${poiContext.join(", ")}`);
    }
  }

  return contextParts.join(". ");
}

export default CIPHERPHALL_THEME;
