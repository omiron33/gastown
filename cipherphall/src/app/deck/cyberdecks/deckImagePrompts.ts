/**
 * Deck Image Generation Prompts
 *
 * Prompts for generating cyberdeck FRAME/OVERLAY artwork for each of the 9 deck variants.
 * These images are UI frames with a BLACK CENTER CUTOUT where the terminal UI will be inserted.
 * Target viewport: 2560x1440 (90% = 2304x1296), terminal area ~80% of frame.
 */

import { DeckVariant, CyberdeckTier, CyberdeckClass } from "./types";

// =============================================================================
// Types
// =============================================================================

export interface DeckImagePrompt {
  variant: DeckVariant;
  tier: CyberdeckTier;
  class: CyberdeckClass;
  name: string;
  shortName: string;
  basePrompt: string;
  styleKeywords: string[];
  colorPalette: string[];
  themeElements: string[];
}

export interface DeckImageSettings {
  size: "1024x1024" | "1536x1024" | "1024x1536";
  quality: "auto" | "high" | "medium";
  count: number;
}

// =============================================================================
// Style Prefix - FRAME/OVERLAY with center cutout
// =============================================================================

export const DECK_IMAGE_STYLE_PREFIX = `Create a CHIBI CYBERTECH NEON CYBERPUNK UI FRAME/BEZEL design for a hacking terminal overlay.

ART STYLE:
- Chibi-inspired proportions: cute, chunky, exaggerated features
- Neon cyberpunk aesthetic with vibrant glowing accents
- Stylized and slightly cartoonish, not photorealistic
- Think "adorable hacker gear" meets "neon-soaked night city"
- Soft rounded edges mixed with sharp cyber details
- Saturated neon colors against dark backgrounds

CRITICAL REQUIREMENTS:
- This is a FRAME/BEZEL that surrounds a terminal screen, NOT a full device
- The CENTER must be a SOLID BLACK RECTANGLE (this is where the terminal UI will be inserted)
- The black center rectangle should take up approximately 70-80% of the image area
- The frame/bezel surrounds this black center on all sides
- Widescreen 16:9 aspect ratio composition
- The frame should look like the physical edge/housing of a cute high-tech cyberdeck

FRAME DESIGN:
- Chunky, rounded bezel with chibi-style proportions
- Bright neon accent lighting (cyan, magenta, electric blue, hot pink, lime green)
- Cute LED indicators, tiny status lights, small antenna nubs
- Stylized vents, ports, and decorative elements
- The frame should feel like a beloved piece of hacker gear
- Mix of dark materials with VIBRANT neon glow effects
- No text or readable labels - pure visual design
- The glow and effects should emanate from the FRAME, not the black center

COMPOSITION:
- Black rectangle in center (terminal screen area)
- Decorative cyberdeck bezel/frame around all edges
- Corner details with extra chibi charm, edge lighting, status indicators
`;

// =============================================================================
// Tier 1: Streetdecks - Basic frames, compact bezels
// =============================================================================

const SHADOW_DECK: DeckImagePrompt = {
  variant: DeckVariant.ShadowDeck,
  tier: CyberdeckTier.Streetdeck,
  class: CyberdeckClass.Decker,
  name: "Shadow Deck",
  shortName: "shadow",
  basePrompt: `A cute stealth hacking terminal frame designed for covert operations.

CHIBI FRAME STYLE:
- Chunky matte black frame with adorable minimal design
- Rounded, slightly pudgy bezel with sleek silhouette
- Subtle cyan neon edge glow peeking through gaps
- Tiny cute status LEDs along bottom edge (softly glowing)
- Wispy smoke/shadow effects emanating from chibi frame corners
- Stealth aesthetic but still visibly cute and chunky
- Small hidden sensor bumps along top edge
- Ghost-like, ethereal cyan glow around the frame edges`,
  styleKeywords: ["stealth", "covert", "shadow", "chibi", "neon-cyan", "cute-minimal"],
  colorPalette: ["neon cyan", "matte black", "dark charcoal", "electric blue glow"],
  themeElements: ["shadow wisps", "cute ghost icons", "tiny LEDs", "rounded vents"],
};

const TRADE_DECK: DeckImagePrompt = {
  variant: DeckVariant.TradeDeck,
  tier: CyberdeckTier.Streetdeck,
  class: CyberdeckClass.Fixer,
  name: "Trade Deck",
  shortName: "trade",
  basePrompt: `A cute rugged trader's terminal frame built for economic operations.

CHIBI FRAME STYLE:
- Chunky brass/copper accented frame with adorable character
- Rounded industrial design, well-loved appearance
- Warm amber/gold NEON LED strips along frame edges
- Cute credit chip slots visible on left edge of frame
- Tiny transaction port indicators with orange glow on right
- Stylized worn metal texture with charming patina
- Small price ticker display strips along top bezel
- Chunky construction, reinforced rounded corners`,
  styleKeywords: ["trade", "chibi-industrial", "brass", "neon-amber", "cute-rugged"],
  colorPalette: ["neon amber", "brass", "copper", "warm orange glow", "gold neon"],
  themeElements: ["cute credit slots", "tiny trade ports", "neon tickers", "rounded edges"],
};

const GRID_DECK: DeckImagePrompt = {
  variant: DeckVariant.GridDeck,
  tier: CyberdeckTier.Streetdeck,
  class: CyberdeckClass.Architect,
  name: "Grid Deck",
  shortName: "grid",
  basePrompt: `A cute defensive terminal frame for grid manipulation and construct control.

CHIBI FRAME STYLE:
- Chunky, fortress-like frame with rounded edges
- Adorably armored bezel appearance
- Bright red/magenta NEON defensive grid pattern lines
- Cute shield iconography embossed in corners
- Thick, protective but rounded frame edges
- Tiny tactical status indicators with neon glow along bottom
- Stylized hexagonal vent patterns on sides
- Glowing power conduits visible through frame sections`,
  styleKeywords: ["defensive", "chibi-fortress", "neon-red", "cute-armored", "tactical"],
  colorPalette: ["neon red", "hot magenta", "gunmetal", "orange neon accent"],
  themeElements: ["cute shield icons", "hex vents", "chunky armor", "neon power lines"],
};

// =============================================================================
// Tier 2: Rig Consoles - Larger frames, more features
// =============================================================================

const BREACH_CONSOLE: DeckImagePrompt = {
  variant: DeckVariant.BreachConsole,
  tier: CyberdeckTier.RigConsole,
  class: CyberdeckClass.Decker,
  name: "Breach Console",
  shortName: "breach",
  basePrompt: `An advanced cute infiltration console frame for parallel stealth operations.

CHIBI FRAME STYLE:
- Larger, chunky sophisticated frame than Tier 1
- Multiple adorable phantom operation indicator lights
- Deep blacks with BRIGHT NEON cyan accents throughout
- Cute ghost protocol status panel on top bezel
- Parallel data stream visualizers with neon flow along sides
- Stylized syndicate faction markings on corners
- Multi-layer chunky frame depth effect
- Tiny trace masking field emitters with cyan glow on edges`,
  styleKeywords: ["infiltration", "chibi-phantom", "neon-cyan", "sophisticated-cute", "syndicate"],
  colorPalette: ["bright neon cyan", "void black", "electric blue neon", "ghost white glow"],
  themeElements: ["cute phantom lights", "breach vectors", "faction marks", "glowing emitters"],
};

const SMUGGLER_CONSOLE: DeckImagePrompt = {
  variant: DeckVariant.SmugglerConsole,
  tier: CyberdeckTier.RigConsole,
  class: CyberdeckClass.Fixer,
  name: "Smuggler Console",
  shortName: "smuggler",
  basePrompt: `A cute logistics powerhouse console frame for trade empire management.

CHIBI FRAME STYLE:
- Expanded chunky frame with adorable status displays
- Rich NEON gold and amber accent lighting throughout
- Cute supply route indicator panels along top
- Multiple tiny transaction terminal ports on sides
- Iron Hand faction stylized markings
- Contract status LEDs with warm neon glow along bottom
- Luxurious but adorably functional appearance
- Integrated cargo scanner displays with orange glow on corners`,
  styleKeywords: ["logistics", "chibi-empire", "neon-gold", "luxurious-cute", "iron-hand"],
  colorPalette: ["neon gold", "neon amber", "bronze", "warm orange glow", "hot pink accent"],
  themeElements: ["cute route displays", "neon contract LEDs", "faction styling", "tiny scanners"],
};

const CONSTRUCT_CONSOLE: DeckImagePrompt = {
  variant: DeckVariant.ConstructConsole,
  tier: CyberdeckTier.RigConsole,
  class: CyberdeckClass.Architect,
  name: "Construct Console",
  shortName: "construct",
  basePrompt: `A cute grid-shaping console frame for construct army deployment.

CHIBI FRAME STYLE:
- Chunky heavy-duty industrial frame with rounded corners
- Adorable construct army status displays along top
- Grid topology indicators with neon glow on side bezels
- Multiple cute construct deployment bay lights
- Deep red with NEON orange/magenta accents
- Circuit faction aesthetic with chibi styling
- Reinforced power distribution visibly glowing
- Cute defense network status array on bottom`,
  styleKeywords: ["construct", "chibi-industrial", "neon-red", "deployment-cute", "circuit"],
  colorPalette: ["neon red", "neon orange", "steel gray", "neon lime green", "magenta"],
  themeElements: ["cute construct bays", "neon grid topology", "glowing power", "defense array"],
};

// =============================================================================
// Tier 3: Mayor Terminals - Massive frames, ultimate power
// =============================================================================

const PHANTOM_TERMINAL: DeckImagePrompt = {
  variant: DeckVariant.PhantomTerminal,
  tier: CyberdeckTier.MayorTerminal,
  class: CyberdeckClass.Decker,
  name: "Phantom Terminal",
  shortName: "phantom",
  basePrompt: `An adorable overseer-class terminal frame for total information control.

CHIBI FRAME STYLE:
- Massive, chunky throne-like terminal frame
- Cascading NEON data waterfall effects along sides
- Cute trace immunity indicators with bright glow
- Shadow network status with cyan neon across top bezel
- Ethereal, transcendent BRIGHT NEON cyan glow everywhere
- Adorable overseer crown/authority iconography
- Town-wide runner grid displays with neon on corners
- Deep archive access ports with ghostly glow along bottom
- The chunky frame seems to phase in and out with neon trails`,
  styleKeywords: ["overseer", "chibi-phantom", "neon-transcendent", "ethereal-cute", "throne"],
  colorPalette: ["bright neon cyan", "void black", "ghost white neon", "electric blue", "magenta accents"],
  themeElements: ["neon data waterfalls", "cute crown icons", "phase effects", "glowing archive ports"],
};

const SYNDICATE_TERMINAL: DeckImagePrompt = {
  variant: DeckVariant.SyndicateTerminal,
  tier: CyberdeckTier.MayorTerminal,
  class: CyberdeckClass.Fixer,
  name: "Syndicate Terminal",
  shortName: "syndicate",
  basePrompt: `An adorable overseer-class terminal frame for total economic control.

CHIBI FRAME STYLE:
- Opulent, chunky powerful terminal frame
- Market manipulation displays with NEON gold along top
- Territory control holographics with warm neon on sides
- Cute supply empire status indicators
- Ultimate wealth aesthetic - NEON gold and amber everywhere
- Adorable overseer authority crown markings
- Contract empire management arrays with warm glow
- Trade flow mastery panels with neon on corners
- Chunky frame drips with power and cute wealth`,
  styleKeywords: ["overseer", "chibi-syndicate", "neon-gold", "opulent-cute", "empire"],
  colorPalette: ["neon gold", "neon amber", "rich bronze", "neon purple", "hot pink"],
  themeElements: ["neon market displays", "cute territory maps", "crown marks", "glowing wealth"],
};

const AEGIS_TERMINAL: DeckImagePrompt = {
  variant: DeckVariant.AegisTerminal,
  tier: CyberdeckTier.MayorTerminal,
  class: CyberdeckClass.Architect,
  name: "Aegis Terminal",
  shortName: "aegis",
  basePrompt: `An adorable overseer-class terminal frame for total grid control and transcendence.

CHIBI FRAME STYLE:
- Massive chunky fortress-command terminal frame
- Grid-wide topology control displays with NEON red on top
- Cute construct legion status arrays on sides
- Transcendence progress indicators with multicolor neon
- Ultimate defensive aesthetic but adorably chunky
- Adorable overseer citadel iconography
- Consciousness merge interface with ethereal glow
- Reality-bending visual distortions with neon trails on frame
- Chunky frame pulses with raw NEON digital power`,
  styleKeywords: ["overseer", "chibi-aegis", "neon-citadel", "transcendence-cute", "fortress"],
  colorPalette: ["neon red", "neon white", "hot magenta", "neon gold", "electric crimson"],
  themeElements: ["cute citadel icons", "neon construct legions", "glowing transcendence bars", "power pulses"],
};

// =============================================================================
// Registry
// =============================================================================

export const DECK_IMAGE_PROMPTS: Record<DeckVariant, DeckImagePrompt> = {
  [DeckVariant.ShadowDeck]: SHADOW_DECK,
  [DeckVariant.TradeDeck]: TRADE_DECK,
  [DeckVariant.GridDeck]: GRID_DECK,
  [DeckVariant.BreachConsole]: BREACH_CONSOLE,
  [DeckVariant.SmugglerConsole]: SMUGGLER_CONSOLE,
  [DeckVariant.ConstructConsole]: CONSTRUCT_CONSOLE,
  [DeckVariant.PhantomTerminal]: PHANTOM_TERMINAL,
  [DeckVariant.SyndicateTerminal]: SYNDICATE_TERMINAL,
  [DeckVariant.AegisTerminal]: AEGIS_TERMINAL,
};

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Build the full prompt for a deck variant frame image
 */
export function buildDeckImagePrompt(variant: DeckVariant): string {
  const prompt = DECK_IMAGE_PROMPTS[variant];
  if (!prompt) return "";

  const colorStr = prompt.colorPalette.join(", ");
  const elementsStr = prompt.themeElements.join(", ");

  const tierName = prompt.tier === CyberdeckTier.Streetdeck
    ? "Tier 1 Streetdeck"
    : prompt.tier === CyberdeckTier.RigConsole
    ? "Tier 2 Rig Console"
    : "Tier 3 Mayor Terminal";

  return `${DECK_IMAGE_STYLE_PREFIX}

Deck Type: ${prompt.name} (${tierName} / ${prompt.class} class)

${prompt.basePrompt}

Color Palette for frame accents: ${colorStr}
Key visual elements on frame: ${elementsStr}

REMEMBER: The center of the image must be a SOLID BLACK RECTANGLE (no details, no glow, just black) - this is where the terminal UI will be composited. All the decorative elements go on the FRAME/BEZEL surrounding this black center.`;
}

/**
 * Get all prompts for a specific tier
 */
export function getDeckPromptsByTier(tier: CyberdeckTier): DeckImagePrompt[] {
  return Object.values(DECK_IMAGE_PROMPTS).filter((p) => p.tier === tier);
}

/**
 * Get all prompts for a specific class
 */
export function getDeckPromptsByClass(deckClass: CyberdeckClass): DeckImagePrompt[] {
  return Object.values(DECK_IMAGE_PROMPTS).filter((p) => p.class === deckClass);
}

/**
 * Get default image generation settings for deck frames
 * Uses landscape ratio for widescreen monitors
 */
export function getDefaultDeckImageSettings(): DeckImageSettings {
  return {
    size: "1536x1024", // Landscape for widescreen viewport
    quality: "high",
    count: 4,
  };
}
