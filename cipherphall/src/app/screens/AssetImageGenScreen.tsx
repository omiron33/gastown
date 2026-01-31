// src/app/screens/AssetImageGenScreen.tsx
// Asset Image Generation - Codex-driven standee factory with GPT-5.2 thinking

import { useState, useCallback, useMemo, useEffect, useRef, ReactNode } from "react";
import { invoke, convertFileSrc } from "@tauri-apps/api/tauri";
import GLBViewer from "../components/GLBViewer";
import { loadImageGenBackend, saveImageGenBackend, loadNsfwLevel, saveNsfwLevel, ImageGenBackend, NsfwLevel, ENABLE_NSFW } from "../imageTo3d/backend";

// =============================================================================
// JSON Tree Viewer Component (with inline editing)
// =============================================================================

interface JsonTreeProps {
  data: unknown;
  name?: string;
  defaultExpanded?: boolean;
  level?: number;
  path?: string[];
  onUpdate?: (path: string[], value: unknown) => void;
  editable?: boolean;
}

function JsonTreeNode({
  data,
  name,
  defaultExpanded = true,
  level = 0,
  path = [],
  onUpdate,
  editable = false,
}: JsonTreeProps) {
  const [expanded, setExpanded] = useState(defaultExpanded && level < 2);
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState("");

  const isObject = data !== null && typeof data === "object";
  const isArray = Array.isArray(data);
  const isEmpty = isObject && Object.keys(data as object).length === 0;

  const toggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExpanded(!expanded);
  };

  const startEdit = (e: React.MouseEvent) => {
    if (!editable || isObject) return;
    e.stopPropagation();
    setEditValue(data === null ? "" : String(data));
    setEditing(true);
  };

  const commitEdit = () => {
    if (onUpdate && path.length > 0) {
      // Try to preserve type
      let newValue: unknown = editValue;
      if (editValue === "" || editValue.toLowerCase() === "null") {
        newValue = null;
      } else if (editValue === "true") {
        newValue = true;
      } else if (editValue === "false") {
        newValue = false;
      } else if (!isNaN(Number(editValue)) && editValue.trim() !== "") {
        newValue = Number(editValue);
      }
      onUpdate(path, newValue);
    }
    setEditing(false);
  };

  const cancelEdit = () => {
    setEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commitEdit();
    } else if (e.key === "Escape") {
      cancelEdit();
    }
  };

  // Ellipsis preview for collapsed objects
  const getEllipsisPreview = (obj: object): string => {
    const entries = Object.entries(obj);
    if (entries.length === 0) return "";

    const preview = entries
      .slice(0, 2)
      .map(([k, v]) => {
        if (v === null) return `${k}: null`;
        if (typeof v === "string") return `${k}: "${v.slice(0, 20)}${v.length > 20 ? "..." : ""}"`;
        if (typeof v === "object") return `${k}: {...}`;
        return `${k}: ${v}`;
      })
      .join(", ");

    return entries.length > 2 ? `${preview}, ...` : preview;
  };

  const renderValue = (value: unknown): ReactNode => {
    if (editing) {
      return (
        <input
          type="text"
          className="json-tree__input"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={commitEdit}
          autoFocus
          onClick={(e) => e.stopPropagation()}
        />
      );
    }

    const valueElement = (() => {
      if (value === null) return <span className="json-tree__null">null</span>;
      if (typeof value === "boolean") return <span className="json-tree__boolean">{value.toString()}</span>;
      if (typeof value === "number") return <span className="json-tree__number">{value}</span>;
      if (typeof value === "string") {
        if (value.length > 80) {
          return <span className="json-tree__string json-tree__string--long">"{value}"</span>;
        }
        return <span className="json-tree__string">"{value}"</span>;
      }
      return <span>{String(value)}</span>;
    })();

    if (editable && !isObject) {
      return (
        <span className="json-tree__editable" onClick={startEdit} title="Click to edit">
          {valueElement}
        </span>
      );
    }

    return valueElement;
  };

  if (!isObject) {
    return (
      <div className="json-tree__leaf" style={{ paddingLeft: level * 16 }}>
        {name && <span className="json-tree__key">{name}: </span>}
        {renderValue(data)}
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="json-tree__leaf" style={{ paddingLeft: level * 16 }}>
        {name && <span className="json-tree__key">{name}: </span>}
        <span className="json-tree__bracket">{isArray ? "[]" : "{}"}</span>
      </div>
    );
  }

  const entries = Object.entries(data as object);

  return (
    <div className="json-tree__node">
      <div
        className="json-tree__header"
        style={{ paddingLeft: level * 16 }}
        onClick={toggleExpand}
      >
        <span className={`json-tree__toggle ${expanded ? "expanded" : ""}`}>
          {expanded ? "−" : "+"}
        </span>
        {name && <span className="json-tree__key">{name}: </span>}
        <span className="json-tree__bracket">{isArray ? "[" : "{"}</span>
        {!expanded && (
          <span className="json-tree__ellipsis" title="Click to expand">
            {getEllipsisPreview(data as object)}
          </span>
        )}
        {!expanded && <span className="json-tree__bracket">{isArray ? "]" : "}"}</span>}
      </div>
      {expanded && (
        <>
          <div className="json-tree__children">
            {entries.map(([key, value]) => (
              <JsonTreeNode
                key={key}
                name={isArray ? `[${key}]` : key}
                data={value}
                level={level + 1}
                path={[...path, key]}
                onUpdate={onUpdate}
                editable={editable}
                defaultExpanded={level < 1}
              />
            ))}
          </div>
          <div className="json-tree__close" style={{ paddingLeft: level * 16 }}>
            <span className="json-tree__bracket">{isArray ? "]" : "}"}</span>
          </div>
        </>
      )}
    </div>
  );
}

interface JsonTreeViewerProps {
  data: unknown;
  editable?: boolean;
  onUpdate?: (path: string[], value: unknown) => void;
}

function JsonTreeViewer({ data, editable = false, onUpdate }: JsonTreeViewerProps) {
  return (
    <div className="json-tree">
      <JsonTreeNode
        data={data}
        defaultExpanded={true}
        editable={editable}
        onUpdate={onUpdate}
        path={[]}
      />
    </div>
  );
}

// Parse prompt text into structured JSON for tree view
function parsePromptToStructure(prompt: string): object {
  // Try to parse as JSON first
  try {
    const parsed = JSON.parse(prompt);
    return parsed;
  } catch {
    // Not JSON, structure it manually
  }

  // Parse the prompt text into logical sections
  const structure: Record<string, unknown> = {};

  // Split by common section patterns
  const lines = prompt.split("\n").filter(l => l.trim());
  let currentSection = "main";
  let currentContent: string[] = [];

  for (const line of lines) {
    // Check for section headers (all caps, ends with colon, or markdown headers)
    const sectionMatch = line.match(/^(?:#{1,3}\s*)?([A-Z][A-Z\s]+):?\s*$/);
    const labelMatch = line.match(/^([A-Za-z\s]+):\s*(.+)$/);

    if (sectionMatch) {
      // Save previous section
      if (currentContent.length > 0) {
        structure[currentSection] = currentContent.length === 1 ? currentContent[0] : currentContent;
      }
      currentSection = sectionMatch[1].trim().toLowerCase().replace(/\s+/g, "_");
      currentContent = [];
    } else if (labelMatch) {
      // Key: Value pairs
      const key = labelMatch[1].trim().toLowerCase().replace(/\s+/g, "_");
      const value = labelMatch[2].trim();

      // Check if value is a list
      if (value.includes(",")) {
        structure[key] = value.split(",").map(s => s.trim());
      } else {
        structure[key] = value;
      }
    } else if (line.startsWith("-") || line.startsWith("•")) {
      // Bullet points
      currentContent.push(line.replace(/^[-•]\s*/, "").trim());
    } else {
      currentContent.push(line.trim());
    }
  }

  // Save last section
  if (currentContent.length > 0) {
    structure[currentSection] = currentContent.length === 1 ? currentContent[0] : currentContent;
  }

  // If we only got a "main" section with one item, return the raw text
  if (Object.keys(structure).length === 1 && structure.main) {
    return { prompt_text: prompt };
  }

  return structure;
}

// =============================================================================
// Types
// =============================================================================

interface CharacterSpec {
  id: string;
  name: string;
  archetype: string;
  description: string;
  accentColors: string[];
  props: string[];
  clothing: string;
  hair: string;
  pose: string;
  expression: string;
  assetType?: "character" | "building";
  isMock?: boolean;
}

type AssetType = "character" | "building";
type AssetTypeFilter = "all" | AssetType;

const normalizeAssetType = (value?: string): AssetType => (value === "building" ? "building" : "character");
const isBuildingAsset = (character: CharacterSpec): boolean =>
  normalizeAssetType(character.assetType) === "building";

// =============================================================================
// Structured Image Prompt - 20 Attributes
// =============================================================================

/**
 * Primary attributes (required, non-null)
 */
interface PromptPrimaryAttributes {
  /** Main subject description - the core character/entity */
  subject: string;
  /** Art style specification */
  style: string;
  /** Character pose/stance */
  pose: string;
  /** Shot framing (full_body, portrait, three_quarter) */
  framing: string;
  /** Background specification */
  background: string;
}

/**
 * Secondary attributes (optional, GPT-5.2 decides if needed)
 */
interface PromptSecondaryAttributes {
  /** Facial expression */
  expression?: string | null;
  /** Lighting style and direction */
  lighting?: string | null;
  /** Color palette and accent colors */
  colors?: string | null;
  /** Clothing and outfit details */
  clothing?: string | null;
  /** Hair style and color */
  hair?: string | null;
  /** Props, equipment, accessories */
  props?: string | null;
  /** Visual effects (glow, particles, energy) */
  effects?: string | null;
  /** Overall mood/atmosphere */
  mood?: string | null;
  /** Camera perspective/angle */
  perspective?: string | null;
  /** Level of detail (high, medium, stylized) */
  detail_level?: string | null;
  /** Silhouette characteristics for clean cutout */
  silhouette?: string | null;
  /** Texture style (smooth, cel-shaded, painted) */
  texture?: string | null;
  /** Compositional notes */
  composition?: string | null;
  /** What to emphasize visually */
  emphasis?: string | null;
  /** Negative prompt - what to avoid */
  negative?: string | null;
}

/**
 * Complete structured image generation prompt
 */
interface StructuredImagePrompt extends PromptPrimaryAttributes, PromptSecondaryAttributes {
  /** Schema version for compatibility */
  _version: "1.0";
  /** Character ID reference */
  _character_id: string;
  /** Generation timestamp */
  _generated_at: string;
}

// Validation helpers
const PRIMARY_KEYS: (keyof PromptPrimaryAttributes)[] = [
  "subject", "style", "pose", "framing", "background"
];

const SECONDARY_KEYS: (keyof PromptSecondaryAttributes)[] = [
  "expression", "lighting", "colors", "clothing", "hair",
  "props", "effects", "mood", "perspective", "detail_level",
  "silhouette", "texture", "composition", "emphasis", "negative"
];

const ALL_PROMPT_KEYS = [...PRIMARY_KEYS, ...SECONDARY_KEYS];

function validateStructuredPrompt(data: unknown): StructuredImagePrompt | null {
  if (!data || typeof data !== "object") return null;

  const obj = data as Record<string, unknown>;

  // Check version
  if (obj._version !== "1.0") return null;

  // Check all primary keys are present and non-null strings
  for (const key of PRIMARY_KEYS) {
    if (typeof obj[key] !== "string" || !obj[key]) {
      console.error(`Missing or invalid primary key: ${key}`);
      return null;
    }
  }

  // Secondary keys can be null/undefined or strings
  for (const key of SECONDARY_KEYS) {
    const val = obj[key];
    if (val !== null && val !== undefined && typeof val !== "string") {
      console.error(`Invalid secondary key type: ${key}`);
      return null;
    }
  }

  return obj as unknown as StructuredImagePrompt;
}

// Art direction anchors from assets/config/art-style.toml (v2 per-asset-type)
// Shared preamble is prepended to all types; type-specific rules follow.
// To customize for a different game theme, update art-style.toml and these constants.

const SHARED_ART_PREAMBLE = 'SHADING: Deep cel-shading with at minimum 3 value levels per surface (highlight, mid, deep shadow). Crisp shadow edges, no soft gradients or airbrush feel. Neon emissive glow strictly contained within silhouette — bright core, controlled falloff, no bloom bleed. AVOID: No soft watercolor style, no storybook illustration feel, no pastel shading, no flat even lighting, no thin wispy lines, no photorealism. No bloom spill, no text/logos/watermarks.';

const ART_DIRECTION: Record<string, { standee: string; sticker: string }> = {
  character: {
    standee: [
      SHARED_ART_PREAMBLE,
      'ART STYLE — CRITICAL: Thick bold ink outlines (2–3px weight at print scale). Heavy linework defining every shape — clothing folds, buckle edges, pouch flaps, boot treads, device panels. High-contrast anime cel-shading with deep shadows in clothing creases and under layered garments; dramatic rim lighting separating dark layers from light. Sharp angular shape language — no soft edges, no rounded blob shapes. Crisp hard-edged highlights on metal and plastic surfaces. Style reference: detailed anime gacha character art, Arknights/Girls\' Frontline chibi quality, NOT soft storybook illustration, NOT flat vector art, NOT watercolor.',
      'GEAR DENSITY — CRITICAL: Visible tactical details — buckles, individual pouch flaps with snap closures, seam lines on suits, structured shoulder panels, reinforced toe caps, wrist comms. Every accessory individually articulated, not smoothed into blobs.',
      'COMPOSITION: Single character only. Full body visible head-to-toe, centered with padding. No background, no environment, no floor, no fog, no particles outside silhouette, no extra characters, no cropped body parts.',
    ].join(' '),
    sticker: [
      SHARED_ART_PREAMBLE,
      'FRAME STYLE — CRITICAL: Bold industrial cyberpunk hex frame with visible panel construction, rivets, circuit trace patterns, and neon edge lighting. Frame should have depth and layering — not a flat outline. Interior gradient or energy field in the center void area.',
      'NAMEPLATE — CRITICAL: Character name must be clearly legible at small sizes. Use bold, wide sci-fi font with neon glow or chrome treatment. Nameplate integrated into the bottom edge of the hex frame.',
      'QUALITY: High detail, crisp edges, production-ready game token asset. No blur, no artifacts, no misshapen hexagons.',
    ].join(' '),
  },
  building: {
    standee: [
      SHARED_ART_PREAMBLE,
      'MATERIALS: dark gunmetal + graphite panels, brushed metal trims, tempered glass, rubber seals, exposed cables, vents, bolts, small greebles. Add tech props appropriate to building type (holographic sign, service terminal, canisters, antenna, utility conduit).',
      'COLOR PALETTE: neutral dark body + neon cyan/teal primary glow + neon magenta secondary accents, occasional small warning yellow/green indicators. Keep glow localized (thin emissive strips, screen UI, small LEDs).',
      'COMPOSITION: centered die-cut silhouette with thick white border, slight shadow inside cut edge only. Keep center clear of clutter. Major silhouette instantly identifiable. No environment background, no watermark, no labels.',
      'NEGATIVE: no characters, no vehicles, no full city scene, no photorealism, no messy perspective distortion, no heavy motion blur.',
    ].join(' '),
    sticker: [
      SHARED_ART_PREAMBLE,
      'FRAME STYLE: Industrial cyberpunk hex frame with heavier construction than character stickers — thicker borders, more rivets, conduit-style edge details. Building silhouette or icon in center void.',
      'NAMEPLATE: Building name in blocky industrial font, chrome or backlit treatment. Integrated into bottom hex edge.',
      'QUALITY: High detail, crisp edges, production-ready game token. No blur, no artifacts, no misshapen hexagons.',
    ].join(' '),
  },
};

/** Get art direction for a given asset type and generation mode. Falls back to character if type unknown. */
function getArtDirection(assetType: string, mode: 'standee' | 'sticker'): string {
  const entry = ART_DIRECTION[assetType] ?? ART_DIRECTION['character'];
  return entry?.[mode] ?? '';
}

function structuredPromptToText(prompt: StructuredImagePrompt, assetType: string = "character"): string {
  const lines: string[] = [];

  // Primary attributes first
  lines.push(prompt.subject);
  lines.push(`Style: ${prompt.style}`);
  lines.push(`Pose: ${prompt.pose}`);
  lines.push(`Framing: ${prompt.framing}`);
  lines.push(`Background: ${prompt.background}`);

  // Add non-null secondary attributes
  if (prompt.expression) lines.push(`Expression: ${prompt.expression}`);
  if (prompt.lighting) lines.push(`Lighting: ${prompt.lighting}`);
  if (prompt.colors) lines.push(`Colors: ${prompt.colors}`);
  if (prompt.clothing) lines.push(`Clothing: ${prompt.clothing}`);
  if (prompt.hair) lines.push(`Hair: ${prompt.hair}`);
  if (prompt.props) lines.push(`Props: ${prompt.props}`);
  if (prompt.effects) lines.push(`Effects: ${prompt.effects}`);
  if (prompt.mood) lines.push(`Mood: ${prompt.mood}`);
  if (prompt.perspective) lines.push(`Perspective: ${prompt.perspective}`);
  if (prompt.detail_level) lines.push(`Detail: ${prompt.detail_level}`);
  if (prompt.silhouette) lines.push(`Silhouette: ${prompt.silhouette}`);
  if (prompt.texture) lines.push(`Texture: ${prompt.texture}`);
  if (prompt.composition) lines.push(`Composition: ${prompt.composition}`);
  if (prompt.emphasis) lines.push(`Emphasis: ${prompt.emphasis}`);

  // Negative at the end
  if (prompt.negative) lines.push(`Avoid: ${prompt.negative}`);

  // Append art direction anchors for visual consistency
  lines.push(getArtDirection(assetType, 'standee'));

  return lines.join(". ");
}

interface StructuredStickerPrompt {
  _version: "1.0";
  _character_id: string;
  _generated_at: string;
  nameplate_text: string;
  theme: string;
  palette: string;
  font_style: string;
  font_treatment: string;
  frame_style: string;
  background: string;
  gender_presentation: string;
  variation: string;
  motifs?: string | null;
  nameplate_style?: string | null;
  effects?: string | null;
  composition?: string | null;
  negative?: string | null;
}

const STICKER_REQUIRED_KEYS: Array<keyof StructuredStickerPrompt> = [
  "_version",
  "nameplate_text",
  "theme",
  "palette",
  "font_style",
  "font_treatment",
  "frame_style",
  "background",
  "gender_presentation",
  "variation",
];

function validateStickerPrompt(data: unknown): StructuredStickerPrompt | null {
  if (!data || typeof data !== "object") return null;
  const obj = data as Record<string, unknown>;
  if (obj._version !== "1.0") return null;
  for (const key of STICKER_REQUIRED_KEYS) {
    if (typeof obj[key] !== "string" || !obj[key]) {
      console.error(`Missing or invalid sticker key: ${key}`);
      return null;
    }
  }
  const optionalKeys: Array<keyof StructuredStickerPrompt> = [
    "motifs",
    "nameplate_style",
    "effects",
    "composition",
    "negative",
  ];
  for (const key of optionalKeys) {
    const val = obj[key];
    if (val !== null && val !== undefined && typeof val !== "string") {
      console.error(`Invalid sticker key type: ${key}`);
      return null;
    }
  }
  return obj as unknown as StructuredStickerPrompt;
}

function stickerPromptToText(prompt: StructuredStickerPrompt, assetType: string = "character"): string {
  const lines: string[] = [];
  lines.push(`Hexagon badge sticker (strict 6-sided) for ${prompt.nameplate_text}`);
  lines.push(`Theme: ${prompt.theme}`);
  lines.push(`Palette: ${prompt.palette}`);
  lines.push(`Frame: ${prompt.frame_style}`);
  if (prompt.nameplate_style) lines.push(`Nameplate: ${prompt.nameplate_style}`);
  lines.push(`Font: ${prompt.font_style} with ${prompt.font_treatment}`);
  lines.push(`Background: ${prompt.background}`);
  lines.push(`Gender presentation: ${prompt.gender_presentation}`);
  lines.push(`Variation: ${prompt.variation}`);
  lines.push(
    "Shape constraint: strict regular hexagon only (6 sides), no octagon, no rounded badge, no circle, no shield"
  );
  lines.push(
    "Orientation: pointy-top hexagon, single vertex at 12 and 6 o'clock (point at bottom), aligned to vertical axis; no flat top/bottom"
  );
  lines.push("Keep all art inside the hex frame with a clean margin");
  if (prompt.motifs) lines.push(`Motifs: ${prompt.motifs}`);
  if (prompt.effects) lines.push(`Effects: ${prompt.effects}`);
  if (prompt.composition) lines.push(`Composition: ${prompt.composition}`);
  if (prompt.negative) {
    lines.push(
      `Avoid: ${prompt.negative}; also avoid octagon, rounded corners, extra edges, circle, shield, flat-top hex, mis-rotation`
    );
  } else {
    lines.push(
      "Avoid: octagon, rounded corners, extra edges, circle, shield, flat-top hex, mis-rotation"
    );
  }

  // Append art direction anchors for visual consistency
  lines.push(getArtDirection(assetType, 'sticker'));

  return lines.join(". ");
}

interface BatchConfig {
  version: string;
  description: string;
  defaults: {
    size: string;
    background: string;
    style: string;
  };
  characters: CharacterSpec[];
}

const SELECTED_STORAGE_KEY = "standee_selected_character_id";
const RESULTS_STORAGE_KEY = "standee_gen_results";
const RESULTS_CACHE_VERSION = 2; // Increment to invalidate stale localStorage cache
const JOB_QUEUE_STORAGE_KEY = "standee_job_queue";
const JOB_QUEUE_CACHE_VERSION = 2; // Increment to invalidate stale job queue cache

const loadSelectedCharacterId = (batch: BatchConfig): string | null => {
  if (typeof window === "undefined") return batch.characters[0]?.id ?? null;
  try {
    const saved = localStorage.getItem(SELECTED_STORAGE_KEY);
    if (saved && batch.characters.some((c) => c.id === saved)) {
      return saved;
    }
  } catch {
    // ignore
  }
  return batch.characters[0]?.id ?? null;
};

interface GenerationResult {
  characterId: string;
  success: boolean;
  prompt?: string;
  imagePath?: string;
  imageMissing?: boolean;
  imageModel?: string;
  imageTier?: string;
  stickerPath?: string;
  stickerHexPath?: string;
  stickerPrompt?: string;
  stickerError?: string;
  stickerModel?: string;
  stickerTier?: string;
  stickerVariantTag?: string;
  stickerSourcePath?: string;
  error?: string;
  timestamp: string;
}

interface GenerationStatus {
  characterId: string;
  stage: "idle" | "orchestrating" | "generating" | "sticker" | "meshing" | "complete" | "error";
  prompt?: string;
  error?: string;
}

// =============================================================================
// ComfyUI Queue System Types
// =============================================================================

type QueueJobType = "image" | "sticker" | "variant";

interface QueueJob {
  id: string;
  characterId: string;
  characterName: string;
  type: QueueJobType;
  status: "pending" | "queued" | "generating" | "complete" | "error";
  progress: number;
  queuePosition: number | null;
  elapsed: number;
  startTime: number;
  promptId?: string;
  error?: string;
  rawPrompt?: string;
  promptText?: string;
  imagePath?: string;
  backendOverride?: ImageGenBackend;
}

const COMFYUI_WS_URL = "ws://100.116.109.96:8188/ws";
const COMFYUI_BASE_URL = "http://100.116.109.96:8188";

// Generate unique client ID for this session
const generateClientId = () => `cipherphall-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

interface StandeeMeshEntry {
  id: string;
  imagePath: string;
  meshPath: string;
  createdAt: string;
  isDefault: boolean;
}

interface StandeeMeshIndex {
  characterId: string;
  defaultMeshId?: string | null;
  entries: StandeeMeshEntry[];
}

type PipelineStep = "image" | "stickers" | "variants" | "mesh";

interface PipelineConfirmState {
  step: PipelineStep;
}

const PIPELINE_STEP_LABELS: Record<PipelineStep, string> = {
  image: "Image",
  stickers: "Stickers",
  variants: "Variants",
  mesh: "Mesh",
};

const PIPELINE_FLOW_LABELS: Record<PipelineStep, string[]> = {
  image: ["Prompt", "Image"],
  stickers: ["Prompt", "Image", "Stickers"],
  variants: ["Prompt", "Image", "Stickers", "Variants"],
  mesh: ["Prompt", "Image", "Stickers", "Variants", "Mesh"],
};

// =============================================================================
// Prompt History (Database persistence via Tauri)
// =============================================================================

interface PromptHistoryEntry {
  id: string;
  characterId: string;
  characterName: string;
  prompt: string;
  createdAt: string; // renamed from timestamp to match backend
  wasEdited: boolean;
  imagePath?: string;
}

interface CommandResult<T> {
  ok: boolean;
  data?: T;
  error?: { code: string; message: string; detail?: string };
}

interface StickerAssetEntry {
  sticker_path: string;
  sticker_hex_path?: string | null;
  image_path?: string | null;
  tier?: string | null;
  variant_tag?: string | null;
  model?: string | null;
  source_sticker_path?: string | null;
  generated_at?: string | null;
}

interface DefaultStickerRecord {
  characterId: string;
  stickerPath: string;
  stickerHexPath?: string | null;
  imagePath?: string | null;
  updatedAt: string;
}

interface DefaultImageRecord {
  characterId: string;
  imagePath: string;
  updatedAt: string;
}

const formatErrorWithCode = (message: string, code: string | number) =>
  `${message} (code: ${code})`;

const normalizePath = (path?: string | null): string => (path ? path.replace(/\\/g, "/") : "");

const resolveMeshPathForImage = (imagePath: string): string => {
  const normalized = imagePath.replace(/\\/g, "/");
  const marker = "/assets/standees/";
  const idx = normalized.indexOf(marker);
  if (idx === -1) {
    return normalized.replace(/\.[^/.]+$/, ".glb");
  }
  const root = normalized.slice(0, idx);
  const rest = normalized.slice(idx + marker.length);
  const parts = rest.split("/");
  const characterId = parts[0] ?? "unknown";
  const filename = parts[parts.length - 1] ?? "standee";
  const base = filename.replace(/\.[^/.]+$/, "");
  return `${root}/assets/exported/glb/standees/${characterId}/${base}.glb`;
};

const normalizeImageKey = (path?: string | null): string => {
  if (!path) return "";
  const normalized = path.replace(/\\/g, "/");
  const parts = normalized.split("/");
  return parts[parts.length - 1] || normalized;
};

const stickerEntryKey = (entry: GenerationResult): string =>
  entry.stickerHexPath || entry.stickerPath || entry.timestamp;

const isLocalModel = (model?: string) =>
  Boolean(model && (model.startsWith("flux") || model === "comfyui"));

const isLowTierSticker = (entry: GenerationResult) =>
  entry.stickerTier === "mini" ||
  entry.stickerTier === "local" ||
  entry.stickerModel === "gpt-image-1-mini" ||
  isLocalModel(entry.stickerModel);

async function loadPromptHistory(characterId?: string): Promise<PromptHistoryEntry[]> {
  try {
    const result = await invoke<CommandResult<PromptHistoryEntry[]>>("list_standee_prompts", {
      characterId,
      limit: 100,
    });
    return result.ok && result.data ? result.data : [];
  } catch (e) {
    console.error("[standee-prompts] Failed to load prompt history:", e);
    return [];
  }
}

async function addToPromptHistory(
  entry: Omit<PromptHistoryEntry, "id" | "createdAt">
): Promise<PromptHistoryEntry> {
  const newEntry: PromptHistoryEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };

  try {
    await invoke<CommandResult<boolean>>("insert_standee_prompt", {
      record: newEntry,
    });
  } catch (e) {
    console.error("[standee-prompts] Failed to save prompt to database:", e);
  }

  return newEntry;
}

// =============================================================================
// Default Batch (matches prompts/standees/batch.json)
// =============================================================================

const DEFAULT_BATCH: BatchConfig = {
  version: "1.0",
  description: "Standee batch for Cipherphall Card Hunter migration",
  defaults: {
    size: "1024x1024",
    background: "transparent",
    style: "chibi-cyberpunk",
  },
  characters: [
    {
      id: "neon-medic",
      name: "Neon Medic",
      archetype: "street medic netrunner",
      description: "A compassionate street doc who patches up runners between jobs. Quick hands, quicker reflexes.",
      accentColors: ["cyan", "lime"],
      props: ["glowing injector tool", "small holo tablet displaying vitals"],
      clothing: "white medical coat with neon trim, tactical boots",
      hair: "short silver-white, swept back",
      pose: "standing ready, one hand raised with injector",
      expression: "focused, determined",
    },
    {
      id: "chrome-fixer",
      name: "Chrome Fixer",
      archetype: "corporate fixer turned independent",
      description: "An ex-corpo dealmaker who knows where the bodies are buried. Impeccable suit, chrome arm.",
      accentColors: ["gold", "deep purple"],
      props: ["holographic business card", "chrome cybernetic left arm with gold inlays"],
      clothing: "tailored black suit with purple pinstripes, mirrored shades",
      hair: "slicked back black, corporate cut",
      pose: "confident stance, arms slightly spread",
      expression: "smug, calculating",
    },
    {
      id: "ghost-decker",
      name: "Ghost Decker",
      archetype: "elite netrunner hacker",
      description: "A legendary hacker who exists more in cyberspace than meatspace. Pale, wired, dangerous.",
      accentColors: ["electric blue", "hot pink"],
      props: ["neural interface cables trailing from temples", "floating holographic code fragments"],
      clothing: "black hoodie with circuit patterns, fingerless gloves with LED traces",
      hair: "long white with pink tips, partially covering one eye",
      pose: "slight hunch forward, fingers poised as if typing",
      expression: "intense, distant gaze",
    },
    {
      id: "street-samurai",
      name: "Street Samurai",
      archetype: "cybernetic enforcer",
      description: "A walking weapon with more chrome than flesh. Loyal to those who pay, lethal to those who don't.",
      accentColors: ["crimson", "silver"],
      props: ["retractable monofilament blade from wrist", "targeting monocle over right eye"],
      clothing: "armored longcoat, tactical vest underneath, combat boots",
      hair: "military buzzcut, small metal implants visible on scalp",
      pose: "combat ready, blade partially extended",
      expression: "cold, professional",
    },
    {
      id: "drone-rigger",
      name: "Drone Rigger",
      archetype: "vehicle and drone specialist",
      description: "A tech wizard who sees through a dozen mechanical eyes at once. The swarm is her body.",
      accentColors: ["orange", "gunmetal gray"],
      props: ["small hovering recon drone at shoulder", "wrist-mounted drone control interface with holographic display"],
      clothing: "utility jumpsuit with many pockets, tool belt, welding goggles on forehead",
      hair: "messy auburn ponytail, grease smudges",
      pose: "one hand raised commanding drone, other on hip",
      expression: "focused, slight smirk of control",
    },
    {
      id: "tech-shaman",
      name: "Tech Shaman",
      archetype: "techno-mystic street wizard",
      description: "Where others see code, she sees spirits. Bridges the gap between silicon and soul.",
      accentColors: ["teal", "burnt orange"],
      props: ["glowing AR spirit mask hovering nearby", "staff made of salvaged tech with pulsing runes"],
      clothing: "layered robes over tech bodysuit, tribal circuits painted on skin",
      hair: "long dreads with fiber optic strands woven in, glowing tips",
      pose: "ceremonial stance, one hand raised invoking",
      expression: "serene, eyes glowing faintly",
    },
    {
      id: "corpo-assassin",
      name: "Corpo Assassin",
      archetype: "corporate wetwork specialist",
      description: "A ghost in designer clothing. By the time you see her, it's already too late.",
      accentColors: ["midnight blue", "platinum"],
      props: ["silenced compact pistol held low", "AR contact lenses with targeting data visible"],
      clothing: "sleek form-fitting stealth suit, elegant heels that make no sound",
      hair: "short platinum bob, razor sharp edges",
      pose: "elegant but lethal stance, weapon ready",
      expression: "ice cold, emotionless",
    },
    {
      id: "junkyard-prophet",
      name: "Junkyard Prophet",
      archetype: "scavenger tech inventor",
      description: "Builds miracles from garbage. Sees potential where others see trash. Smells like solder and dreams.",
      accentColors: ["rust orange", "acid green"],
      props: ["cobbled-together gadget sparking in hand", "backpack overflowing with scrap tech"],
      clothing: "patched coveralls, mismatched gloves, goggles with multiple lenses",
      hair: "wild grey-streaked hair standing up, static charged",
      pose: "hunched over invention, excited gesture",
      expression: "manic glee, wide eyes",
    },
    {
      id: "neko-gal",
      name: "Neko Gal",
      archetype: "cyberpunk crazy cat lady",
      description: "Playful techno cat fanatic with a hovering feline drone companion and neon paw tech.",
      accentColors: ["neon green", "hot pink"],
      props: ["neon wristband cat hologram", "cat drone companion hovering near shoulder"],
      clothing: "cropped techwear jacket with LED cat patterns, holographic skirt, neon-trim boots",
      hair: "messy bob with neon green tips",
      pose: "one arm raised projecting a holographic cat, playful stance",
      expression: "mischievous grin, wide excited eyes",
    },
    {
      id: "rook-vance",
      name: "Rook Vance",
      archetype: "grizzled street fixer",
      description: "A grizzled human male fixer in his late-50s. Salt-and-pepper hair, heavy stubble, weathered face, tired eyes. Cyberpunk street wear, worn and utilitarian. Confident posture with a slight smirk. Visible cybernetic forearm implant, industrial and functional.",
      accentColors: ["gunmetal gray", "amber"],
      props: ["holo-slate data pad in hand", "industrial cybernetic forearm with exposed servos"],
      clothing: "worn utilitarian jacket, tactical cargo pants, scuffed boots",
      hair: "salt-and-pepper, cropped short, heavy stubble",
      pose: "composed stance, holo-slate in hand",
      expression: "slight smirk, tired but sharp eyes",
    },
    {
      id: "tech-clinic",
      name: "Tech Clinic",
      archetype: "clinic",
      description: "A compact neon-lit clinic for patching up runners and tuning cyberware.",
      accentColors: ["cyan", "magenta"],
      props: [],
      clothing: "n/a",
      hair: "n/a",
      pose: "n/a",
      expression: "n/a",
      assetType: "building",
    },
  ],
};

const STICKER_SIZE = "1024x1024";
const OPENAI_SIZE_OPTIONS = ["1024x1024", "1024x1536", "1536x1024", "auto"] as const;
const COMFYUI_SIZE_OPTIONS = ["512x512", "1024x1024", "1024x1536", "1536x1024", "2048x2048"] as const;
const STICKER_TEST_COUNTS = [1, 2, 3, 4, 5, 6, 7, 8];
const STICKER_TEST_MODEL = "gpt-image-1.5";
const STICKER_TEST_QUALITY = "low";
const STICKER_FINAL_MODEL = "gpt-image-1.5";
const STICKER_FINAL_QUALITY = "high";
const STICKER_BASE_COUNT = 1;
const formatSizeLabel = (size: string) => (size === "auto" ? "Auto" : size.replace("x", "×"));

const MOCK_DEFAULT_IDS = new Set<string>([]);

// =============================================================================
// Component
// =============================================================================

function AssetImageGenScreen() {
  // State
  const [batch, setBatch] = useState<BatchConfig>(DEFAULT_BATCH);
  // Auto-select first character on mount
  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(
    DEFAULT_BATCH.characters[0]?.id ?? null
  );
  const [assetTypeFilter, setAssetTypeFilter] = useState<AssetTypeFilter>("character");
  const [generationStatuses, setGenerationStatuses] = useState<Map<string, GenerationStatus>>(new Map());
  const [batchMode, setBatchMode] = useState(false);
  const [batchSelection, setBatchSelection] = useState<Set<string>>(new Set());
  const [meshBatchMode, setMeshBatchMode] = useState<"remote" | "local">("remote");
  const [imageBackend, setImageBackend] = useState<ImageGenBackend>(() => loadImageGenBackend());
  const [hqMode, setHqMode] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("image_gen_hq_mode") === "true";
  });
  const [openaiQuality, setOpenaiQuality] = useState<"low" | "medium" | "high">(() => {
    if (typeof window === "undefined") return "high";
    return (localStorage.getItem("openai_quality") as "low" | "medium" | "high") || "high";
  });
  const [nsfwLevel, setNsfwLevel] = useState<NsfwLevel>(() => loadNsfwLevel());
  // Initialize results from localStorage for persistence across tab changes
  // Uses versioning to invalidate stale cache that may have corrupted paths
  const [results, setResults] = useState<GenerationResult[]>(() => {
    try {
      const saved = localStorage.getItem(RESULTS_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      // Check cache version - clear if outdated
      if (parsed._cacheVersion !== RESULTS_CACHE_VERSION) {
        console.log("[AssetImageGen] Clearing stale localStorage cache (version mismatch)");
        localStorage.removeItem(RESULTS_STORAGE_KEY);
        return [];
      }
      return parsed.data ?? [];
    } catch {
      return [];
    }
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPromptEditor, setShowPromptEditor] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<CharacterSpec | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [codexAvailable, setCodexAvailable] = useState<boolean | null>(null);
  const [newCharacterPrompt, setNewCharacterPrompt] = useState("");
  const [newAssetType, setNewAssetType] = useState<AssetType>("character");
  const [newBuildingName, setNewBuildingName] = useState("");
  const [newBuildingType, setNewBuildingType] = useState("");
  const [newBuildingDescription, setNewBuildingDescription] = useState("");
  const [isCreatingCharacter, setIsCreatingCharacter] = useState(false);
  const [showCreateCharacterModal, setShowCreateCharacterModal] = useState(false);
  const [createCharacterError, setCreateCharacterError] = useState<string | null>(null);
  const createCharacterInFlight = useRef(false);
  const [meshToast, setMeshToast] = useState<{
    id: number;
    title: string;
    detail: string;
    tone: "critical" | "info";
  } | null>(null);

  useEffect(() => {
    saveImageGenBackend(imageBackend);
  }, [imageBackend]);

  useEffect(() => {
    saveNsfwLevel(nsfwLevel);
  }, [nsfwLevel]);

  // Prompt history state
  const [promptHistory, setPromptHistory] = useState<PromptHistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showPromptDetail, setShowPromptDetail] = useState(false);
  const [editedPrompts, setEditedPrompts] = useState<Map<string, string>>(new Map());

  // Track selected image per character for the card selector
  const [selectedImageIndex, setSelectedImageIndex] = useState<Map<string, number>>(new Map());

  // Track per-image meshes (index per character)
  const [meshIndexByCharacter, setMeshIndexByCharacter] = useState<Map<string, StandeeMeshIndex>>(new Map());
  const [defaultStickerByCharacter, setDefaultStickerByCharacter] = useState<
    Map<string, DefaultStickerRecord>
  >(new Map());
  const [defaultImageByCharacter, setDefaultImageByCharacter] = useState<
    Map<string, DefaultImageRecord>
  >(new Map());
  // Sticker layout: frame-only (empty center) vs portrait-center (character image in center)
  const [stickerLayout, setStickerLayout] = useState<"frame-only" | "portrait-center">(() => {
    if (typeof window === "undefined") return "frame-only";
    return (localStorage.getItem("sticker_layout") as "frame-only" | "portrait-center") || "frame-only";
  });

  // Track preview mode per character (image | sticker | mesh)
  const [previewModeByCharacter, setPreviewModeByCharacter] = useState<
    Map<string, "image" | "sticker" | "mesh">
  >(new Map());

  const [stickerTestCount, setStickerTestCount] = useState<number>(1);
  const [imageGenCount, setImageGenCount] = useState<number>(1);
  const [showStickerGallery, setShowStickerGallery] = useState(false);
  const [stickerGalleryImagePath, setStickerGalleryImagePath] = useState<string | null>(null);
  const [pipelineConfirm, setPipelineConfirm] = useState<PipelineConfirmState | null>(null);
  const [requestInFlight, setRequestInFlight] = useState(false);
  const [deleteModal, setDeleteModal] = useState<{
    kind: "image" | "sticker" | "mesh";
    target: GenerationResult;
    downgradeOptions?: Array<"silver" | "none">;
  } | null>(null);

  // Queue-based generation system
  // Initialize job queue from localStorage for persistence across tab changes
  const [jobQueue, setJobQueue] = useState<QueueJob[]>(() => {
    try {
      const saved = localStorage.getItem(JOB_QUEUE_STORAGE_KEY);
      if (!saved) return [];

      const parsed = JSON.parse(saved);
      if (parsed._cacheVersion !== JOB_QUEUE_CACHE_VERSION) {
        localStorage.removeItem(JOB_QUEUE_STORAGE_KEY);
        return [];
      }

      // Filter out stale jobs on reload
      const now = Date.now();
      const STALE_ACTIVE_MS = 5 * 60 * 1000; // 5 min — active jobs older than this are dead
      const activeJobs = (parsed.jobs || []).filter((job: QueueJob) => {
        const age = now - job.startTime;
        if (job.status === "complete" || job.status === "error") {
          return age < 10000; // Keep for 10 seconds
        }
        // Kill stuck pending/queued/generating jobs older than 5 minutes
        return age < STALE_ACTIVE_MS;
      });

      return activeJobs;
    } catch (err) {
      console.error("[AssetImageGenScreen] Failed to load job queue from localStorage:", err);
      return [];
    }
  });
  const wsMapRef = useRef<Map<string, WebSocket>>(new Map());
  const timerMapRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const sessionClientId = useRef<string>(generateClientId());
  const hasReconnectedRef = useRef(false);

  const showMeshToast = useCallback((title: string, detail: string, tone: "critical" | "info" = "critical") => {
    setMeshToast({
      id: Date.now(),
      title,
      detail,
      tone,
    });
  }, []);

  useEffect(() => {
    if (!meshToast) {
      return;
    }
    const toastId = meshToast.id;
    const timerId = window.setTimeout(() => {
      setMeshToast((current) => (current?.id === toastId ? null : current));
    }, 6000);
    return () => {
      window.clearTimeout(timerId);
    };
  }, [meshToast]);

  // Persist job queue to localStorage for tab change survival
  useEffect(() => {
    try {
      const cacheData = {
        _cacheVersion: JOB_QUEUE_CACHE_VERSION,
        jobs: jobQueue,
      };
      localStorage.setItem(JOB_QUEUE_STORAGE_KEY, JSON.stringify(cacheData));
    } catch (err) {
      console.error("[AssetImageGenScreen] Failed to persist job queue:", err);
    }
  }, [jobQueue]);

  // Load history on mount
  useEffect(() => {
    loadPromptHistory().then(setPromptHistory);
  }, []);

  // NOTE: Intentionally NOT cleaning up WebSockets/timers on unmount
  // This allows jobs to continue running when user switches tabs
  // WebSockets and timers are cleaned up when jobs complete (see removeJobAfterDelay)

  // Update job in queue
  const updateJob = useCallback((jobId: string, updates: Partial<QueueJob>) => {
    setJobQueue((prev) =>
      prev.map((job) => (job.id === jobId ? { ...job, ...updates } : job))
    );
  }, []);

  // Remove completed/error jobs after delay
  const removeJobAfterDelay = useCallback((jobId: string, delayMs: number = 5000) => {
    setTimeout(() => {
      setJobQueue((prev) => prev.filter((job) => job.id !== jobId));

      // Clean up WebSocket and timer for this job
      const ws = wsMapRef.current.get(jobId);
      if (ws) {
        ws.close();
        wsMapRef.current.delete(jobId);
      }
      const timer = timerMapRef.current.get(jobId);
      if (timer) {
        clearInterval(timer);
        timerMapRef.current.delete(jobId);
      }
    }, delayMs);
  }, []);

  // ComfyUI WebSocket connection for a specific job
  const connectComfyWebSocketForJob = useCallback((jobId: string, clientId: string) => {
    const wsUrl = `${COMFYUI_WS_URL}?clientId=${clientId}`;
    const ws = new WebSocket(wsUrl);
    wsMapRef.current.set(jobId, ws);

    // Start elapsed timer for this job
    const timer = setInterval(() => {
      setJobQueue((prev) =>
        prev.map((job) =>
          job.id === jobId && job.status !== "complete" && job.status !== "error"
            ? { ...job, elapsed: Math.floor((Date.now() - job.startTime) / 1000) }
            : job
        )
      );
    }, 1000);
    timerMapRef.current.set(jobId, timer);

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "status") {
          const queueRemaining = data.data?.status?.exec_info?.queue_remaining;
          if (queueRemaining !== undefined) {
            updateJob(jobId, {
              queuePosition: queueRemaining,
              status: queueRemaining > 0 ? "queued" : "generating",
            });
          }
        }

        if (data.type === "progress") {
          const progress = Math.min(95, (data.data.value / data.data.max) * 100);
          updateJob(jobId, { progress, status: "generating" });
        }

        if (data.type === "executed") {
          updateJob(jobId, { progress: 100, status: "complete" });
        }
      } catch (e) {
        console.error("WebSocket parse error:", e);
      }
    };

    ws.onerror = () => {
      // WebSocket error is not fatal - the actual invoke call handles success/failure
      // Just log a warning, don't mark job as error (the image may still complete via polling)
      console.warn(`[WebSocket] Connection error for job ${jobId} - progress updates unavailable`);
    };

    ws.onclose = () => {
      // Cleanup timer when WebSocket closes
      const timer = timerMapRef.current.get(jobId);
      if (timer) {
        clearInterval(timer);
        timerMapRef.current.delete(jobId);
      }
      wsMapRef.current.delete(jobId);
    };

    return ws;
  }, [updateJob]);

  // Disconnect WebSocket for a specific job
  const disconnectJobWebSocket = useCallback((jobId: string) => {
    const ws = wsMapRef.current.get(jobId);
    if (ws) {
      ws.close();
      wsMapRef.current.delete(jobId);
    }
    const timer = timerMapRef.current.get(jobId);
    if (timer) {
      clearInterval(timer);
      timerMapRef.current.delete(jobId);
    }
  }, []);

  // Poll ComfyUI history for completion (fallback from WebSocket)
  const pollForCompletion = useCallback(async (
    promptId: string,
    timeoutSeconds: number = 600
  ): Promise<{ outputs?: Record<string, { images?: Array<{ filename: string; subfolder?: string; type?: string }> }>; error?: string } | null> => {
    const start = Date.now();
    while (Date.now() - start < timeoutSeconds * 1000) {
      try {
        const res = await fetch(`${COMFYUI_BASE_URL}/history/${promptId}`);
        const data = await res.json();
        const entry = data?.[promptId];

        if (entry?.status?.status_str === "error") {
          return { error: entry?.status?.status_message ?? "Unknown error" };
        }
        if (entry?.error) {
          return { error: entry.error };
        }
        if (entry?.outputs && Object.keys(entry.outputs).length > 0) {
          return { outputs: entry.outputs };
        }
      } catch (e) {
        console.error("Poll error:", e);
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    return null;
  }, []);

  // Get active jobs count for UI feedback
  const activeJobsCount = useMemo(() =>
    jobQueue.filter((j) => j.status === "pending" || j.status === "queued" || j.status === "generating").length,
    [jobQueue]
  );

  // Check if any jobs are running for a specific character
  const hasActiveJobsForCharacter = useCallback((characterId: string) =>
    jobQueue.some(
      (j) => j.characterId === characterId &&
        (j.status === "pending" || j.status === "queued" || j.status === "generating")
    ),
    [jobQueue]
  );

  // Reconnect WebSockets for active jobs on mount (after navigating back to this tab)
  useEffect(() => {
    if (hasReconnectedRef.current) return;
    hasReconnectedRef.current = true;

    // Reconnect WebSockets for any active jobs (pending/queued/generating)
    const activeJobs = jobQueue.filter(
      (job) => job.status === "pending" || job.status === "queued" || job.status === "generating"
    );

    if (activeJobs.length > 0) {
      console.log(`[AssetImageGenScreen] Reconnecting ${activeJobs.length} active jobs after tab change`);
      activeJobs.forEach((job) => {
        // Only reconnect if WebSocket doesn't already exist
        if (!wsMapRef.current.has(job.id)) {
          connectComfyWebSocketForJob(job.id, sessionClientId.current);
        }
      });
    }
  }, [jobQueue, connectComfyWebSocketForJob]);

  const loadCharactersFromDb = useCallback(async () => {
    try {
      const result = await invoke<CommandResult<CharacterSpec[]>>("list_standee_characters");
      const records = result.ok && result.data ? result.data : [];
      const normalizedRecords = records.map((record) => ({
        ...record,
        assetType: normalizeAssetType(record.assetType),
      }));

      if (normalizedRecords.length === 0) {
        const seedRecords = DEFAULT_BATCH.characters.map((char) => ({
          ...char,
          assetType: normalizeAssetType(char.assetType),
          isMock: MOCK_DEFAULT_IDS.has(char.id),
        }));
        await invoke<CommandResult<number>>("seed_standee_characters", {
          records: seedRecords,
        });
        const seeded = await invoke<CommandResult<CharacterSpec[]>>("list_standee_characters");
        if (seeded.ok && seeded.data && seeded.data.length > 0) {
          const seededNormalized = seeded.data.map((record) => ({
            ...record,
            assetType: normalizeAssetType(record.assetType),
          }));
          setBatch((prev) => ({ ...prev, characters: seededNormalized }));
          setSelectedCharacterId(
            loadSelectedCharacterId({ ...DEFAULT_BATCH, characters: seededNormalized })
          );
          return;
        }
      }

      if (normalizedRecords.length > 0) {
        const defaultIds = new Set(DEFAULT_BATCH.characters.map((c) => c.id));
        const existingIds = new Set(normalizedRecords.map((c) => c.id));
        const missingDefaults = DEFAULT_BATCH.characters.filter((c) => !existingIds.has(c.id));
        const needsMockFlag = normalizedRecords.filter((c) => MOCK_DEFAULT_IDS.has(c.id) && !c.isMock);
        const needsUnmockFlag = normalizedRecords.filter(
          (c) => defaultIds.has(c.id) && !MOCK_DEFAULT_IDS.has(c.id) && c.isMock
        );

        if (missingDefaults.length > 0 || needsMockFlag.length > 0 || needsUnmockFlag.length > 0) {
          const mockRecords = [
            ...missingDefaults.map((char) => ({
              ...char,
              assetType: normalizeAssetType(char.assetType),
              isMock: MOCK_DEFAULT_IDS.has(char.id),
            })),
            ...needsMockFlag.map((char) => ({ ...char, isMock: true })),
            ...needsUnmockFlag.map((char) => ({ ...char, isMock: false })),
          ];
          await invoke<CommandResult<number>>("upsert_standee_characters_bulk", {
            input: { records: mockRecords },
          });
          const refreshed = await invoke<CommandResult<CharacterSpec[]>>("list_standee_characters");
          if (refreshed.ok && refreshed.data && refreshed.data.length > 0) {
            const refreshedNormalized = refreshed.data.map((record) => ({
              ...record,
              assetType: normalizeAssetType(record.assetType),
            }));
            setBatch((prev) => ({ ...prev, characters: refreshedNormalized }));
            setSelectedCharacterId(
              loadSelectedCharacterId({ ...DEFAULT_BATCH, characters: refreshedNormalized })
            );
            return;
          }
        }
        setBatch((prev) => ({ ...prev, characters: normalizedRecords }));
        setSelectedCharacterId(
          loadSelectedCharacterId({ ...DEFAULT_BATCH, characters: normalizedRecords })
        );
      }
    } catch (e) {
      console.error("[standee-characters] Failed to load characters:", e);
    }
  }, []);

  const refreshMeshPaths = useCallback(async () => {
    const meshMap = new Map<string, StandeeMeshIndex>();
    for (const char of batch.characters) {
      try {
        const result = await invoke<CommandResult<StandeeMeshIndex>>("get_standee_mesh_index", {
          characterId: char.id,
        });
        if (result.ok && result.data) {
          meshMap.set(char.id, result.data);
        }
      } catch {
        // ignore missing index
      }
    }
    setMeshIndexByCharacter(meshMap);
  }, [batch.characters]);

  const refreshDefaultSticker = useCallback(async (characterId: string) => {
    try {
      const result = await invoke<CommandResult<DefaultStickerRecord | null>>(
        "get_default_standee_sticker",
        { characterId }
      );
      if (result.ok) {
        setDefaultStickerByCharacter((prev) => {
          const next = new Map(prev);
          if (result.data) {
            next.set(characterId, result.data);
          } else {
            next.delete(characterId);
          }
          return next;
        });
      }
    } catch {
      // ignore missing default
    }
  }, []);

  const refreshDefaultImage = useCallback(async (characterId: string) => {
    try {
      const result = await invoke<CommandResult<DefaultImageRecord | null>>(
        "get_default_standee_image",
        { characterId }
      );
      if (result.ok) {
        setDefaultImageByCharacter((prev) => {
          const next = new Map(prev);
          if (result.data) {
            next.set(characterId, result.data);
          } else {
            next.delete(characterId);
          }
          return next;
        });
      }
    } catch {
      // ignore missing default
    }
  }, []);

  const checkMeshExists = useCallback(
    async (characterId: string, imagePath?: string | null): Promise<boolean> => {
      const index = meshIndexByCharacter.get(characterId);
      if (!index) return false;
      if (imagePath) {
        return index.entries.some((entry) => entry.imagePath === imagePath);
      }
      return index.entries.length > 0;
    },
    [meshIndexByCharacter]
  );

  useEffect(() => {
    loadCharactersFromDb();
  }, [loadCharactersFromDb]);

  // Check for existing GLB meshes for all characters
  useEffect(() => {
    refreshMeshPaths();
  }, [refreshMeshPaths]);

  useEffect(() => {
    if (!selectedCharacterId) return;
    refreshDefaultSticker(selectedCharacterId);
    refreshDefaultImage(selectedCharacterId);
  }, [refreshDefaultSticker, refreshDefaultImage, selectedCharacterId]);

  // Seed results from existing on-disk assets (mesh_index entries with no matching results)
  // This catches characters generated outside the UI (e.g. via scripts or agents)
  useEffect(() => {
    if (meshIndexByCharacter.size === 0) return;
    const seeded: GenerationResult[] = [];
    for (const [characterId, index] of meshIndexByCharacter.entries()) {
      for (const entry of index.entries) {
        if (!entry.imagePath) continue;
        // Check if this image already has a result
        const hasResult = results.some(
          (r) => r.characterId === characterId && r.imagePath === entry.imagePath
        );
        if (!hasResult) {
          seeded.push({
            characterId,
            success: true,
            imagePath: entry.imagePath,
            imageModel: "external",
            timestamp: entry.createdAt || new Date().toISOString(),
          });
        }
      }
    }
    if (seeded.length > 0) {
      console.log(`[AssetImageGen] Seeded ${seeded.length} results from on-disk mesh index`);
      setResults((prev) => [...seeded, ...prev]);
    }
  }, [meshIndexByCharacter]); // eslint-disable-line react-hooks/exhaustive-deps

  // Persist results to localStorage for tab change survival (with version for cache invalidation)
  useEffect(() => {
    try {
      const cacheData = {
        _cacheVersion: RESULTS_CACHE_VERSION,
        data: results,
      };
      localStorage.setItem(RESULTS_STORAGE_KEY, JSON.stringify(cacheData));
    } catch (e) {
      console.warn("Failed to persist results:", e);
    }
  }, [results]);

  // Persist selected character
  useEffect(() => {
    if (!selectedCharacterId) return;
    try {
      localStorage.setItem(SELECTED_STORAGE_KEY, selectedCharacterId);
    } catch {
      // ignore
    }
  }, [selectedCharacterId]);

  const visibleCharacters = useMemo(() => {
    if (assetTypeFilter === "all") return batch.characters;
    return batch.characters.filter(
      (character) => normalizeAssetType(character.assetType) === assetTypeFilter
    );
  }, [assetTypeFilter, batch.characters]);

  useEffect(() => {
    setBatchSelection(new Set());
  }, [assetTypeFilter]);

  // Ensure selected character remains valid after batch updates
  useEffect(() => {
    if (visibleCharacters.length === 0) {
      if (selectedCharacterId !== null) {
        setSelectedCharacterId(null);
      }
      return;
    }
    if (selectedCharacterId && visibleCharacters.some((c) => c.id === selectedCharacterId)) {
      return;
    }
    setSelectedCharacterId(visibleCharacters[0].id);
  }, [selectedCharacterId, visibleCharacters]);

  const selectedCharacter = useMemo(
    () => batch.characters.find((c) => c.id === selectedCharacterId) ?? null,
    [batch.characters, selectedCharacterId]
  );
  const selectedIsBuilding = selectedCharacter ? isBuildingAsset(selectedCharacter) : false;
  const allowStickers = !selectedIsBuilding;
  const selectedSizeValue = batch.defaults.size;
  const sizeOptions = useMemo(
    () => (imageBackend === "comfyui" ? COMFYUI_SIZE_OPTIONS : OPENAI_SIZE_OPTIONS),
    [imageBackend]
  );

  useEffect(() => {
    if (!(sizeOptions as readonly string[]).includes(batch.defaults.size)) {
      setBatch((prev) => ({
        ...prev,
        defaults: { ...prev.defaults, size: sizeOptions[0] },
      }));
    }
  }, [batch.defaults.size, sizeOptions]);

  const getRenderableResults = useCallback(
    (characterId: string) =>
      results.filter(
        (r) =>
          r.characterId === characterId &&
          ((r.imagePath && !r.imageMissing) || r.stickerPath || r.stickerHexPath)
      ),
    [results]
  );

  const getSelectedImagePath = useCallback(
    (characterId: string): string | null => {
      const characterResults = getRenderableResults(characterId);
      const currentIndex = selectedImageIndex.get(characterId) ?? 0;
      const selected = characterResults[currentIndex];
      if (selected?.imagePath && !selected.imageMissing) {
        return selected.imagePath;
      }
      const fallback = characterResults.find((r) => r.imagePath && !r.imageMissing);
      return fallback?.imagePath ?? null;
    },
    [getRenderableResults, selectedImageIndex]
  );

  useEffect(() => {
    if (!selectedCharacter) return;
    if (isBuildingAsset(selectedCharacter)) {
      const mode = previewModeByCharacter.get(selectedCharacter.id);
      if (mode === "sticker") {
        setPreviewModeByCharacter((prev) => {
          const next = new Map(prev);
          next.set(selectedCharacter.id, "image");
          return next;
        });
      }
      return;
    }
    const mode = previewModeByCharacter.get(selectedCharacter.id) ?? "image";
    if (mode !== "sticker") return;

    const characterResults = getRenderableResults(selectedCharacter.id);
    const currentIndex = selectedImageIndex.get(selectedCharacter.id) ?? 0;
    const current = characterResults[currentIndex];
    const selectedImagePath = getSelectedImagePath(selectedCharacter.id);
    const stickerEntries = characterResults.filter(
      (entry) =>
        entry.imagePath === selectedImagePath &&
        (entry.stickerHexPath || entry.stickerPath)
    );

    if (stickerEntries.length === 0) return;
    if (current && (current.stickerHexPath || current.stickerPath)) return;

    const target = stickerEntries[0];
    const targetIndex = characterResults.findIndex((entry) => entry.timestamp === target.timestamp);
    if (targetIndex >= 0 && targetIndex !== currentIndex) {
      setSelectedImageIndex((prev) => {
        const next = new Map(prev);
        next.set(selectedCharacter.id, targetIndex);
        return next;
      });
    }
  }, [
    getRenderableResults,
    getSelectedImagePath,
    previewModeByCharacter,
    results,
    selectedCharacter,
    selectedImageIndex,
  ]);


  // Check Codex availability on mount
  useEffect(() => {
    checkCodexAvailability();
  }, []);


  const checkCodexAvailability = async () => {
    try {
      const result = await invoke<{
        ok: boolean;
        data?: { available: boolean; version?: string };
        error?: { message: string };
      }>("check_codex_available");

      if (result.ok && result.data) {
        setCodexAvailable(result.data.available);
        if (result.data.available) {
          addLog(`Codex CLI available${result.data.version ? ` (${result.data.version})` : ""}`);
        } else {
          addLog("Codex CLI not found at expected paths");
        }
      } else {
        setCodexAvailable(false);
        addLog(`Codex check failed: ${result.error?.message || "Unknown error"}`);
      }
    } catch (err) {
      setCodexAvailable(false);
      addLog(`Codex check error: ${err}`);
    }
  };

  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev.slice(-49), `[${timestamp}] ${message}`]);
  }, []);

  const latestPromptFromHistory = useCallback(
    (characterId: string) => {
      const entries = promptHistory
        .filter((entry) => entry.characterId === characterId)
        .sort((a, b) => (a.createdAt > b.createdAt ? -1 : 1));
      return entries[0] ?? null;
    },
    [promptHistory]
  );

  useEffect(() => {
    if (!selectedCharacter) return;
    const characterId = selectedCharacter.id;
    if (editedPrompts.has(characterId)) {
      return;
    }
    const historyEntry = latestPromptFromHistory(characterId);
    if (!historyEntry?.prompt) {
      return;
    }
    setGenerationStatuses((prev) => {
      const next = new Map(prev);
      const prevStatus = next.get(characterId);
      if (prevStatus?.prompt === historyEntry.prompt) {
        return prev;
      }
      next.set(characterId, {
        characterId,
        stage: prevStatus?.stage ?? "idle",
        prompt: historyEntry.prompt,
        error: prevStatus?.error,
      });
      return next;
    });
  }, [editedPrompts, latestPromptFromHistory, selectedCharacter]);

  const promptToText = useCallback(
    (rawPrompt: string) => {
      try {
        const parsed = JSON.parse(rawPrompt);
        const structuredPrompt = validateStructuredPrompt(parsed);
        if (structuredPrompt) {
          return structuredPromptToText(structuredPrompt);
        }
        return rawPrompt;
      } catch {
        return rawPrompt;
      }
    },
    []
  );

  const buildBuildingPrompt = useCallback((character: CharacterSpec) => {
    const name = character.name?.trim() || "Unnamed";
    const buildingType = character.archetype?.trim() || "building";
    const subjectLine = `${buildingType} "${name}"`;
    const description = character.description?.trim();
    const sizeLabel = formatSizeLabel(batch.defaults.size).toUpperCase();
    const lines = [
      "Create a \"Card Hunter\"-style tabletop standee BUILDING asset in a chibi cyberpunk universe.",
      `SUBJECT: ${subjectLine}.`,
      description ? `DETAIL: ${description}.` : "",
      "PERSPECTIVE: 3/4 tabletop diorama view (slight top-down), NOT strict isometric. The base must be a clean, flat, solid platform (plinth) with a crisp bottom edge; everything above the base can have irregular/hand-built shapes and asymmetry.",
      "STYLE: chibi game asset cutout, clean bold outline, subtle soft shading, high-contrast readability at small size, crisp edges, glossy highlights on metal and glass, neon glow accents. Visual language should match chibi cyberpunk NPC cutouts: oversized readable shapes, simplified but premium detail, \"toy diorama\" feel, studio-lit, no harsh shadows.",
      "MATERIALS: dark gunmetal + graphite panels, brushed metal trims, tempered glass, rubber seals, exposed cables, vents, bolts, small greebles. Add a few tech props appropriate to the building type (e.g., holographic sign, service terminal, canisters, antenna, utility conduit).",
      "COLOR PALETTE: neutral dark body + neon cyan/teal primary glow + neon magenta secondary accents, occasional small warning yellow/green indicators. Keep the glow localized (thin emissive strips, screen UI, small LEDs) so it reads cleanly.",
      `SIGNAGE: include a readable, simple sign with the building name "${name}" in a compact sci-fi font; optional small icon badge (gear/shield/chip). No extra text.`,
      "COMPOSITION: centered die-cut silhouette with a thick white border, slight shadow inside the cut edge only (not a scene shadow). Keep the center clear of clutter; major silhouette should be instantly identifiable.",
      "BACKGROUND: transparent preferred; otherwise flat dark neutral (no environment). No watermark, no labels.",
      `OUTPUT: ${sizeLabel} PNG, high detail, production-ready game asset.`,
      "NEGATIVE: no characters, no vehicles, no full city scene, no photorealism, no messy perspective distortion, no heavy motion blur.",
    ].filter(Boolean);

    // Append building-specific art direction
    lines.push(getArtDirection('building', 'standee'));

    return lines.join(" ");
  }, [batch.defaults.size]);

  const getExistingPrompt = useCallback(
    (characterId: string): string | null => {
      return (
        editedPrompts.get(characterId) ||
        generationStatuses.get(characterId)?.prompt ||
        latestPromptFromHistory(characterId)?.prompt ||
        null
      );
    },
    [editedPrompts, generationStatuses, latestPromptFromHistory]
  );

  const stickerPromptToTextFromRaw = useCallback((rawPrompt: string): string | null => {
    try {
      const parsed = JSON.parse(rawPrompt);
      const structuredPrompt = validateStickerPrompt(parsed);
      if (structuredPrompt) {
        return stickerPromptToText(structuredPrompt);
      }
    } catch {
      // ignore
    }
    return null;
  }, []);

  const getLatestImagePath = useCallback(
    async (characterId: string) => {
      try {
        const result = await invoke<CommandResult<string | null>>("get_latest_standee_image", {
          characterId,
        });
        return result.ok ? result.data ?? null : null;
      } catch {
        return null;
      }
    },
    []
  );

  const resolvePrompt = useCallback(
    async (character: CharacterSpec) => {
      const characterId = character.id;
      const editedPrompt = editedPrompts.get(characterId);
      if (editedPrompt) {
        return { rawPrompt: editedPrompt, promptText: promptToText(editedPrompt) };
      }

      const historyEntry = latestPromptFromHistory(characterId);
      if (historyEntry?.prompt) {
        return { rawPrompt: historyEntry.prompt, promptText: promptToText(historyEntry.prompt) };
      }

      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        next.set(characterId, { characterId, stage: "orchestrating" });
        return next;
      });

      addLog(`Orchestrating prompt for ${character.name}${nsfwLevel !== "sfw" ? ` (${nsfwLevel.toUpperCase()})` : ""}...`);
      if (isBuildingAsset(character)) {
        const rawPrompt = buildBuildingPrompt(character);
        return { rawPrompt, promptText: promptToText(rawPrompt) };
      }

      const orchestrateResult = await invoke<{
        ok: boolean;
        data?: { prompt: string; character_id: string };
        error?: { code: string; message: string; detail?: string };
      }>("orchestrate_standee_prompt", {
        character: JSON.stringify(character),
        styleDefaults: JSON.stringify(batch.defaults),
        nsfwLevel,
      });

      if (!orchestrateResult.ok || !orchestrateResult.data?.prompt) {
        const errMsg = orchestrateResult.error?.message || "Prompt orchestration failed";
        const errCode = orchestrateResult.error?.code || "UNKNOWN";
        if (orchestrateResult.error?.detail) {
          addLog(`Prompt detail: ${orchestrateResult.error.detail.slice(0, 500)}`);
        }
        throw new Error(formatErrorWithCode(errMsg, errCode));
      }

      const rawPrompt = orchestrateResult.data.prompt;
      return { rawPrompt, promptText: promptToText(rawPrompt) };
    },
    [addLog, batch.defaults, buildBuildingPrompt, editedPrompts, latestPromptFromHistory, nsfwLevel, promptToText]
  );

  const resolveStickerPrompt = useCallback(
    async (character: CharacterSpec, imagePath: string) => {
      const characterId = character.id;
      addLog(`Orchestrating sticker prompt for ${character.name}${nsfwLevel !== "sfw" ? ` (${nsfwLevel.toUpperCase()})` : ""}...`);

      const orchestrateResult = await invoke<{
        ok: boolean;
        data?: { prompt: string; character_id: string };
        error?: { code: string; message: string; detail?: string };
      }>("orchestrate_sticker_prompt", {
        character: JSON.stringify(character),
        imagePath,
        styleDefaults: JSON.stringify(batch.defaults),
        nsfwLevel,
        stickerLayout,
      });

      if (!orchestrateResult.ok || !orchestrateResult.data?.prompt) {
        const errMsg = orchestrateResult.error?.message || "Sticker prompt orchestration failed";
        const errCode = orchestrateResult.error?.code || "UNKNOWN";
        if (orchestrateResult.error?.detail) {
          addLog(`Sticker prompt detail: ${orchestrateResult.error.detail.slice(0, 500)}`);
        }
        throw new Error(formatErrorWithCode(errMsg, errCode));
      }

      const rawPrompt = orchestrateResult.data.prompt;
      const promptText = stickerPromptToTextFromRaw(rawPrompt);
      if (!promptText) {
        throw new Error("Sticker prompt validation failed");
      }
      return { rawPrompt, promptText };
    },
    [addLog, batch.defaults, nsfwLevel, stickerLayout, stickerPromptToTextFromRaw]
  );

  const runStickerBatch = useCallback(
    async (options: {
      character: CharacterSpec;
      imagePath: string;
      count: number;
      model: string;
      quality: string;
      variantPrefix: string;
      backend: ImageGenBackend;
    }): Promise<{ entries: GenerationResult[]; rawPrompt: string }> => {
      const { character, imagePath, count, model, quality, variantPrefix, backend } = options;
      const characterId = character.id;

      const stickerPromptResult = await resolveStickerPrompt(character, imagePath);
      const stickerPromptText = stickerPromptResult.promptText;
      if (!stickerPromptText) {
        throw new Error("Sticker prompt is undefined - cannot generate sticker");
      }

      const batchTag = Date.now().toString(36);
      const newEntries: GenerationResult[] = [];

      for (let i = 0; i < count; i += 1) {
        const variantTag = `${variantPrefix}${batchTag}-${i + 1}`;
        addLog(`Sticker ${i + 1}/${count} (${variantTag})...`);
        const stickerResult = await invoke<CommandResult<{
          sticker_path: string;
          sticker_hex_path?: string | null;
          meta_path: string;
          prompt_path: string;
          model?: string;
          tier?: string;
          variant_tag?: string | null;
          source_sticker_path?: string | null;
        }>>("generate_sticker_image", {
          characterId,
          imagePath,
          prompt: stickerPromptText,
          size: STICKER_SIZE,
          backend,
          model,
          quality,
          variantTag,
        });

        if (!stickerResult.ok || !stickerResult.data?.sticker_path) {
          const errMsg = stickerResult.error?.message || "Sticker generation failed";
          const errCode = stickerResult.error?.code || "UNKNOWN";
          if (stickerResult.error?.detail) {
            addLog(`Sticker detail: ${stickerResult.error.detail.slice(0, 500)}`);
          }
          throw new Error(formatErrorWithCode(errMsg, errCode));
        }

        newEntries.push({
          characterId,
          success: true,
          imagePath,
          imageMissing: true,
          stickerPath: stickerResult.data?.sticker_path,
          stickerHexPath: stickerResult.data?.sticker_hex_path ?? undefined,
          stickerPrompt: stickerPromptResult.rawPrompt,
          stickerModel: stickerResult.data?.model,
          stickerTier: stickerResult.data?.tier,
          stickerVariantTag: stickerResult.data?.variant_tag ?? variantTag,
          stickerSourcePath: stickerResult.data?.source_sticker_path ?? undefined,
          timestamp: new Date().toISOString(),
        });
      }

      return { entries: newEntries, rawPrompt: stickerPromptResult.rawPrompt };
    },
    [addLog, resolveStickerPrompt]
  );

  const recordPromptHistory = useCallback(
    async (entry: Omit<PromptHistoryEntry, "id" | "createdAt">) => {
      const historyEntry = await addToPromptHistory(entry);
      loadPromptHistory().then(setPromptHistory);
      return historyEntry;
    },
    [setPromptHistory]
  );

  const orchestrateNewPrompt = useCallback(
    async (character: CharacterSpec, saveHistory: boolean) => {
      const characterId = character.id;
      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        next.set(characterId, { characterId, stage: "orchestrating" });
        return next;
      });

      addLog(`Orchestrating prompt for ${character.name}${nsfwLevel !== "sfw" ? ` (${nsfwLevel.toUpperCase()})` : ""}...`);
      if (isBuildingAsset(character)) {
        const rawPrompt = buildBuildingPrompt(character);
        const promptText = promptToText(rawPrompt);

        if (saveHistory) {
          await recordPromptHistory({
            characterId,
            characterName: character.name,
            prompt: rawPrompt,
            wasEdited: false,
          });
        }

        setGenerationStatuses((prev) => {
          const next = new Map(prev);
          const prevStatus = next.get(characterId);
          next.set(characterId, {
            characterId,
            stage: prevStatus?.stage ?? "idle",
            prompt: rawPrompt,
            error: prevStatus?.error,
          });
          return next;
        });

        return { rawPrompt, promptText };
      }

      const orchestrateResult = await invoke<{
        ok: boolean;
        data?: { prompt: string; character_id: string };
        error?: { code: string; message: string; detail?: string };
      }>("orchestrate_standee_prompt", {
        character: JSON.stringify(character),
        styleDefaults: JSON.stringify(batch.defaults),
        nsfwLevel,
      });

      if (!orchestrateResult.ok || !orchestrateResult.data?.prompt) {
        const errMsg = orchestrateResult.error?.message || "Prompt orchestration failed";
        const errCode = orchestrateResult.error?.code || "UNKNOWN";
        if (orchestrateResult.error?.detail) {
          addLog(`Prompt detail: ${orchestrateResult.error.detail.slice(0, 500)}`);
        }
        throw new Error(formatErrorWithCode(errMsg, errCode));
      }

      const rawPrompt = orchestrateResult.data.prompt;
      const promptText = promptToText(rawPrompt);

      if (saveHistory) {
        await recordPromptHistory({
          characterId,
          characterName: character.name,
          prompt: rawPrompt,
          wasEdited: false,
        });
      }

      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        const prevStatus = next.get(characterId);
        next.set(characterId, {
          characterId,
          stage: prevStatus?.stage ?? "idle",
          prompt: rawPrompt,
          error: prevStatus?.error,
        });
        return next;
      });

      return { rawPrompt, promptText };
    },
    [addLog, batch.defaults, buildBuildingPrompt, nsfwLevel, promptToText, recordPromptHistory]
  );

  const ensurePromptForCharacter = useCallback(
    async (character: CharacterSpec, forceNew: boolean) => {
      const existing = !forceNew ? getExistingPrompt(character.id) : null;
      if (existing) {
        return { rawPrompt: existing, promptText: promptToText(existing), wasExisting: true };
      }
      const orchestrated = await orchestrateNewPrompt(character, false);
      return { ...orchestrated, wasExisting: false };
    },
    [getExistingPrompt, orchestrateNewPrompt, promptToText]
  );

  const generateImageFromPrompt = useCallback(
    async (character: CharacterSpec, rawPrompt: string, promptText: string, backendOverride?: ImageGenBackend) => {
      const characterId = character.id;
      const size = batch.defaults.size;
      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        next.set(characterId, { characterId, stage: "generating", prompt: rawPrompt });
        return next;
      });

      addLog(
        `Generating image for ${character.name} via ${
          (backendOverride ?? imageBackend) === "comfyui" ? "ComfyUI" : "OpenAI"
        }...`
      );

      const generateResult = await invoke<{
        ok: boolean;
        data?: { image_path: string; meta_path: string; prompt_path: string; model: string; tier: string };
        error?: { code: string; message: string; detail?: string };
      }>("generate_standee_image", {
        characterId,
        prompt: promptText,
        size,
        backend: backendOverride ?? imageBackend,
        nsfwLevel,
        hqMode,
        openaiQuality: (backendOverride ?? imageBackend) === "openai" ? openaiQuality : undefined,
      });

      if (!generateResult.ok || !generateResult.data?.image_path) {
        const errMsg = generateResult.error?.message || "Image generation failed";
        const errCode = generateResult.error?.code || "UNKNOWN";
        if (generateResult.error?.detail) {
          addLog(`Image detail: ${generateResult.error.detail.slice(0, 500)}`);
        }
        throw new Error(formatErrorWithCode(errMsg, errCode));
      }

      await recordPromptHistory({
        characterId,
        characterName: character.name,
        prompt: rawPrompt,
        wasEdited: editedPrompts.has(characterId),
        imagePath: generateResult.data.image_path,
      });

      setEditedPrompts((prev) => {
        const next = new Map(prev);
        next.delete(characterId);
        return next;
      });

      const generationTimestamp = new Date().toISOString();
      setResults((prev) => [
        {
          characterId,
          success: true,
          prompt: rawPrompt,
          imagePath: generateResult.data!.image_path,
          imageModel: generateResult.data?.model,
          imageTier: generateResult.data?.tier,
          timestamp: generationTimestamp,
        },
        ...prev,
      ]);

      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        next.set(characterId, { characterId, stage: "complete", prompt: rawPrompt });
        return next;
      });

      return generateResult.data.image_path;
    },
    [addLog, batch.defaults.size, editedPrompts, imageBackend, recordPromptHistory]
  );

  // Queue-based image generation (non-blocking)
  const queueImageGeneration = useCallback(
    async (character: CharacterSpec, rawPrompt: string, promptText: string, backendOverride?: ImageGenBackend) => {
      const characterId = character.id;
      const backend = backendOverride ?? imageBackend;
      const isComfyUI = backend === "comfyui";
      const jobId = `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const clientId = `${sessionClientId.current}-${jobId}`;

      // Create job entry
      const newJob: QueueJob = {
        id: jobId,
        characterId,
        characterName: character.name,
        type: "image",
        status: "pending",
        progress: 0,
        queuePosition: null,
        elapsed: 0,
        startTime: Date.now(),
        rawPrompt,
        promptText,
        backendOverride: backend,
      };

      setJobQueue((prev) => [...prev, newJob]);
      addLog(`[Queue] Added image job for ${character.name} (${jobId})`);

      // Start elapsed timer for ALL backends (not just ComfyUI)
      const elapsedTimer = setInterval(() => {
        setJobQueue((prev) =>
          prev.map((job) =>
            job.id === jobId && job.status !== "complete" && job.status !== "error"
              ? { ...job, elapsed: Math.floor((Date.now() - job.startTime) / 1000) }
              : job
          )
        );
      }, 1000);
      timerMapRef.current.set(jobId, elapsedTimer);

      // Start WebSocket connection for ComfyUI progress tracking
      if (isComfyUI) {
        connectComfyWebSocketForJob(jobId, clientId);
      }

      // Run generation asynchronously (don't await - fire and forget)
      (async () => {
        try {
          updateJob(jobId, { status: "generating" });
          addLog(`[Queue] Job ${jobId} started generating (backend: ${backend})`);

          const generateResult = await invoke<{
            ok: boolean;
            data?: { image_path: string; meta_path: string; prompt_path: string; model: string; tier: string };
            error?: { code: string; message: string; detail?: string };
          }>("generate_standee_image", {
            characterId,
            prompt: promptText,
            size: batch.defaults.size,
            backend,
            nsfwLevel,
            hqMode,
          });

          if (!generateResult.ok || !generateResult.data?.image_path) {
            const errMsg = generateResult.error?.message || "Image generation failed";
            updateJob(jobId, { status: "error", error: errMsg });
            addLog(`[Queue] Job ${jobId} failed: ${errMsg}`);
            removeJobAfterDelay(jobId, 10000);
            return;
          }

          // Success - update job and add result
          const imagePath = generateResult.data.image_path;
          addLog(`[Queue] Job ${jobId} invoke returned success, updating status to complete`);
          updateJob(jobId, { status: "complete", progress: 100, imagePath });
          addLog(`[Queue] Job ${jobId} complete: ${imagePath}`);

          // Save to history and results
          await recordPromptHistory({
            characterId,
            characterName: character.name,
            prompt: rawPrompt,
            wasEdited: editedPrompts.has(characterId),
            imagePath: generateResult.data.image_path,
          });

          setEditedPrompts((prev) => {
            const next = new Map(prev);
            next.delete(characterId);
            return next;
          });

          setResults((prev) => [
            {
              characterId,
              success: true,
              prompt: rawPrompt,
              imagePath: generateResult.data!.image_path,
              imageModel: generateResult.data?.model,
              imageTier: generateResult.data?.tier,
              timestamp: new Date().toISOString(),
            },
            ...prev,
          ]);

          setGenerationStatuses((prev) => {
            const next = new Map(prev);
            next.set(characterId, { characterId, stage: "complete", prompt: rawPrompt });
            return next;
          });

          removeJobAfterDelay(jobId, 3000);
        } catch (error) {
          const errMsg = error instanceof Error ? error.message : String(error);
          updateJob(jobId, { status: "error", error: errMsg });
          addLog(`[Queue] Job ${jobId} error: ${errMsg}`);
          removeJobAfterDelay(jobId, 10000);
        } finally {
          if (isComfyUI) {
            disconnectJobWebSocket(jobId);
          }
        }
      })();

      return jobId;
    },
    [
      addLog,
      batch.defaults.size,
      connectComfyWebSocketForJob,
      disconnectJobWebSocket,
      editedPrompts,
      imageBackend,
      nsfwLevel,
      recordPromptHistory,
      removeJobAfterDelay,
      updateJob,
    ]
  );

  // Queue-based sticker generation (non-blocking)
  const queueStickerGeneration = useCallback(
    async (
      character: CharacterSpec,
      imagePath: string,
      stickerPromptText: string,
      rawPrompt: string,
      options: { model: string; quality: string; variantPrefix: string; backend: ImageGenBackend; nsfwLevel?: NsfwLevel }
    ) => {
      const characterId = character.id;
      const { model, quality, variantPrefix, backend, nsfwLevel: optNsfwLevel } = options;
      const jobId = `sticker-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const variantTag = `${variantPrefix}${Date.now().toString(36)}`;

      // Create job entry
      const newJob: QueueJob = {
        id: jobId,
        characterId,
        characterName: character.name,
        type: "sticker",
        status: "pending",
        progress: 0,
        queuePosition: null,
        elapsed: 0,
        startTime: Date.now(),
        rawPrompt,
        promptText: stickerPromptText,
        backendOverride: backend,
      };

      setJobQueue((prev) => [...prev, newJob]);
      addLog(`[Queue] Added sticker job for ${character.name} (${jobId})`);

      // Run generation asynchronously (don't await - fire and forget)
      (async () => {
        try {
          updateJob(jobId, { status: "generating" });

          const stickerResult = await invoke<CommandResult<{
            sticker_path: string;
            sticker_hex_path?: string | null;
            meta_path: string;
            prompt_path: string;
            model?: string;
            tier?: string;
            variant_tag?: string | null;
            source_sticker_path?: string | null;
          }>>("generate_sticker_image", {
            characterId,
            imagePath,
            prompt: stickerPromptText,
            size: STICKER_SIZE,
            backend,
            model,
            quality,
            variantTag,
            nsfwLevel: optNsfwLevel,
          });

          if (!stickerResult.ok || !stickerResult.data?.sticker_path) {
            const errMsg = stickerResult.error?.message || "Sticker generation failed";
            updateJob(jobId, { status: "error", error: errMsg });
            addLog(`[Queue] Sticker job ${jobId} failed: ${errMsg}`);
            removeJobAfterDelay(jobId, 10000);
            return;
          }

          // Success - update job
          updateJob(jobId, { status: "complete", progress: 100 });
          addLog(`[Queue] Sticker job ${jobId} complete: ${stickerResult.data.sticker_path}`);

          // Add to results
          const newEntry: GenerationResult = {
            characterId,
            success: true,
            imagePath,
            imageMissing: true,
            stickerPath: stickerResult.data.sticker_path,
            stickerHexPath: stickerResult.data.sticker_hex_path ?? undefined,
            stickerPrompt: rawPrompt,
            stickerModel: stickerResult.data.model,
            stickerTier: stickerResult.data.tier,
            stickerVariantTag: stickerResult.data.variant_tag ?? variantTag,
            stickerSourcePath: stickerResult.data.source_sticker_path ?? undefined,
            timestamp: new Date().toISOString(),
          };

          setResults((prev) => [newEntry, ...prev]);
          removeJobAfterDelay(jobId, 3000);
        } catch (error) {
          const errMsg = error instanceof Error ? error.message : String(error);
          updateJob(jobId, { status: "error", error: errMsg });
          addLog(`[Queue] Sticker job ${jobId} error: ${errMsg}`);
          removeJobAfterDelay(jobId, 10000);
        }
      })();

      return jobId;
    },
    [addLog, removeJobAfterDelay, updateJob]
  );

  // Queue multiple stickers (non-blocking batch)
  const queueStickerBatch = useCallback(
    async (
      character: CharacterSpec,
      imagePath: string,
      count: number,
      options: { model: string; quality: string; variantPrefix: string; backend: ImageGenBackend; nsfwLevel?: NsfwLevel }
    ) => {
      // Get prompt first (this is quick)
      const stickerPromptResult = await resolveStickerPrompt(character, imagePath);
      const stickerPromptText = stickerPromptResult.promptText;
      if (!stickerPromptText) {
        throw new Error("Sticker prompt is undefined - cannot generate sticker");
      }

      // Queue all stickers in parallel
      const jobIds: string[] = [];
      for (let i = 0; i < count; i++) {
        const jobId = await queueStickerGeneration(
          character,
          imagePath,
          stickerPromptText,
          stickerPromptResult.rawPrompt,
          { ...options, variantPrefix: `${options.variantPrefix}${i + 1}-` }
        );
        jobIds.push(jobId);
      }

      return jobIds;
    },
    [queueStickerGeneration, resolveStickerPrompt]
  );

  const generateBaseStickersForImage = useCallback(
    async (character: CharacterSpec, imagePath: string, backendOverride?: ImageGenBackend) => {
      if (isBuildingAsset(character)) {
        return;
      }
      const characterId = character.id;
      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        const prevStatus = next.get(characterId);
        next.set(characterId, { characterId, stage: "sticker", prompt: prevStatus?.prompt });
        return next;
      });

      addLog(`Queuing ${STICKER_BASE_COUNT} base stickers (non-blocking)...`);
      // Queue stickers - they'll run async and results arrive via queue callbacks
      await queueStickerBatch(character, imagePath, STICKER_BASE_COUNT, {
        model: STICKER_TEST_MODEL,
        quality: openaiQuality,
        variantPrefix: "base",
        backend: backendOverride ?? imageBackend,
        nsfwLevel,
      });

      setPreviewModeByCharacter((prev) => {
        const next = new Map(prev);
        next.set(characterId, "sticker");
        return next;
      });

      // Mark complete immediately - stickers will arrive asynchronously
      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        const prevStatus = next.get(characterId);
        next.set(characterId, { characterId, stage: "complete", prompt: prevStatus?.prompt });
        return next;
      });
    },
    [addLog, imageBackend, nsfwLevel, queueStickerBatch, openaiQuality]
  );

  const generateVariantStickersForImage = useCallback(
    async (character: CharacterSpec, imagePath: string, backendOverride?: ImageGenBackend) => {
      if (isBuildingAsset(character)) {
        return;
      }
      const characterId = character.id;
      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        const prevStatus = next.get(characterId);
        next.set(characterId, { characterId, stage: "sticker", prompt: prevStatus?.prompt });
        return next;
      });

      addLog(`Queuing ${stickerTestCount} sticker variants (non-blocking)...`);
      // Queue stickers - they'll run async and results arrive via queue callbacks
      await queueStickerBatch(character, imagePath, stickerTestCount, {
        model: STICKER_TEST_MODEL,
        quality: openaiQuality,
        variantPrefix: "v",
        backend: backendOverride ?? imageBackend,
        nsfwLevel,
      });

      setPreviewModeByCharacter((prev) => {
        const next = new Map(prev);
        next.set(characterId, "sticker");
        return next;
      });

      // Mark complete immediately - stickers will arrive asynchronously
      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        const prevStatus = next.get(characterId);
        next.set(characterId, { characterId, stage: "complete", prompt: prevStatus?.prompt });
        return next;
      });
    },
    [addLog, imageBackend, nsfwLevel, queueStickerBatch, stickerTestCount, openaiQuality]
  );

  const ensureImageForCharacter = useCallback(
    async (character: CharacterSpec) => {
      const characterId = character.id;
      const size = batch.defaults.size;
      const existingImage = await getLatestImagePath(characterId);
      if (existingImage) {
        addLog(`Found existing image for ${character.name}`);
        setGenerationStatuses((prev) => {
          const next = new Map(prev);
          const prevStatus = next.get(characterId);
          next.set(characterId, { characterId, stage: "complete", prompt: prevStatus?.prompt });
          return next;
        });
        return existingImage;
      }

      const { rawPrompt, promptText } = await resolvePrompt(character);

      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        next.set(characterId, { characterId, stage: "generating", prompt: rawPrompt });
        return next;
      });

      addLog(
        `Generating image for ${character.name} via ${imageBackend === "comfyui" ? "ComfyUI" : "OpenAI"}...`
      );
      const generateResult = await invoke<{
        ok: boolean;
        data?: { image_path: string; meta_path: string; prompt_path: string; model: string; tier: string };
        error?: { code: string; message: string; detail?: string };
      }>("generate_standee_image", {
        characterId,
        prompt: promptText,
        size,
        backend: imageBackend,
        nsfwLevel,
        hqMode,
      });

      if (!generateResult.ok || !generateResult.data?.image_path) {
        const errMsg = generateResult.error?.message || "Image generation failed";
        const errCode = generateResult.error?.code || "UNKNOWN";
        if (generateResult.error?.detail) {
          addLog(`Image detail: ${generateResult.error.detail.slice(0, 500)}`);
        }
        throw new Error(formatErrorWithCode(errMsg, errCode));
      }

      await addToPromptHistory({
        characterId,
        characterName: character.name,
        prompt: rawPrompt,
        wasEdited: editedPrompts.has(characterId),
        imagePath: generateResult.data.image_path,
      });
      loadPromptHistory().then(setPromptHistory);

      setResults((prev) => [
        {
          characterId,
          success: true,
          prompt: rawPrompt,
          imagePath: generateResult.data!.image_path,
          imageModel: generateResult.data?.model,
          imageTier: generateResult.data?.tier,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);

      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        next.set(characterId, { characterId, stage: "complete", prompt: rawPrompt });
        return next;
      });

      return generateResult.data.image_path;
    },
    [addLog, batch.defaults.size, editedPrompts, getLatestImagePath, imageBackend, resolvePrompt]
  );

  const getSelectedResult = useCallback(
    (characterId: string): GenerationResult | null => {
      const characterResults = getRenderableResults(characterId);
      const currentIndex = selectedImageIndex.get(characterId) ?? 0;
      return characterResults[currentIndex] ?? null;
    },
    [getRenderableResults, selectedImageIndex]
  );

  const mergeStickerEntries = useCallback(
    (prev: GenerationResult[], additions: GenerationResult[]) => {
      if (additions.length === 0) return prev;
      const existing = new Set(prev.map(stickerEntryKey));
      const merged = [...prev];
      for (const entry of additions) {
        const key = stickerEntryKey(entry);
        if (!existing.has(key)) {
          existing.add(key);
          merged.push(entry);
        }
      }
      return merged;
    },
    []
  );

  const scanStickerAssets = useCallback(async (characterId: string, imagePath?: string | null) => {
    try {
      const result = await invoke<CommandResult<StickerAssetEntry[]>>("list_standee_sticker_assets", {
        characterId,
      });
      if (!result.ok || !result.data) {
        return [];
      }
      const imageKey = normalizeImageKey(imagePath);
      const mapped = result.data.map((asset) => {
        const candidateImagePath = asset.image_path ?? imagePath ?? undefined;
        return {
          characterId,
          success: true,
          imagePath: candidateImagePath ?? undefined,
          imageMissing: true,
          stickerPath: asset.sticker_path,
          stickerHexPath: asset.sticker_hex_path ?? undefined,
          stickerModel: asset.model ?? undefined,
          stickerTier: asset.tier ?? undefined,
          stickerVariantTag: asset.variant_tag ?? undefined,
          stickerSourcePath: asset.source_sticker_path ?? undefined,
          timestamp: asset.generated_at ?? new Date().toISOString(),
        } satisfies GenerationResult;
      });
      if (!imagePath) {
        return mapped;
      }
      const filtered = mapped.filter((entry) => {
        const entryKey = normalizeImageKey(entry.imagePath);
        return entry.imagePath === imagePath || (entryKey && entryKey === imageKey);
      });
      return filtered.length > 0 ? filtered : mapped;
    } catch (error) {
      console.error("[standee-stickers] Failed to list sticker assets:", error);
      return [];
    }
  }, []);

  useEffect(() => {
    if (!selectedCharacter || !allowStickers) return;
    scanStickerAssets(selectedCharacter.id)
      .then((entries) => {
        if (entries.length > 0) {
          setResults((prev) => mergeStickerEntries(prev, entries));
        }
      })
      .catch((error) => {
        console.error("[standee-stickers] Failed to sync sticker assets:", error);
      });
  }, [allowStickers, mergeStickerEntries, scanStickerAssets, selectedCharacter]);

  // Generate standee for a single character
  const generateStandee = useCallback(
    async (character: CharacterSpec, promptOnly: boolean = false) => {
      if (!character) {
        return;
      }

      const characterId = character.id;
      addLog(`Starting generation for: ${character.name}`);
      let latestResultTimestamp: string | null = null;

      try {
        const existingImagePath = await getLatestImagePath(characterId);
        const needsImage = !existingImagePath;

        let prompt: string | undefined;
        let promptText: string | undefined;

        if (promptOnly || needsImage) {
          // Check if we have an existing prompt (from restore or previous generation)
          const existingPrompt =
            editedPrompts.get(characterId) || generationStatuses.get(characterId)?.prompt;

          if (existingPrompt) {
            // Use existing prompt - skip orchestration
            addLog(`Using existing prompt (skipping orchestration)`);
            addLog(`Existing prompt length: ${existingPrompt.length} chars`);
            prompt = existingPrompt;

            // Parse for text version
            try {
              const parsed = JSON.parse(existingPrompt);
              addLog(`Parsed prompt successfully`);
              const structuredPrompt = validateStructuredPrompt(parsed);
              if (structuredPrompt) {
                promptText = structuredPromptToText(structuredPrompt);
                addLog(`Converted to text: ${promptText.length} chars`);
              } else {
                addLog(`Validation failed, using raw prompt as text`);
                promptText = existingPrompt;
              }
            } catch (parseErr) {
              addLog(`JSON parse error: ${parseErr}, using raw prompt`);
              promptText = existingPrompt;
            }
          } else {
            // No existing prompt - orchestrate a new one
            setGenerationStatuses((prev) => {
              const next = new Map(prev);
              next.set(characterId, { characterId, stage: "orchestrating" });
              return next;
            });

            addLog(`Stage 1: Orchestrating prompt via GPT-5.2 thinking${nsfwLevel !== "sfw" ? ` (${nsfwLevel.toUpperCase()})` : ""}...`);

            let orchestrateResult;
            try {
              orchestrateResult = await invoke<{
                ok: boolean;
                data?: { prompt: string; character_id: string };
                error?: { code: string; message: string; detail?: string };
              }>("orchestrate_standee_prompt", {
                character: JSON.stringify(character),
                styleDefaults: JSON.stringify(batch.defaults),
                nsfwLevel,
              });
            } catch (invokeError) {
              addLog(`INVOKE ERROR: ${invokeError}`);
              throw invokeError;
            }

            addLog(`Orchestrate response: ok=${orchestrateResult.ok}`);

            if (!orchestrateResult.ok || !orchestrateResult.data?.prompt) {
              const errMsg = orchestrateResult.error?.message || "Prompt orchestration failed";
              const errDetail = orchestrateResult.error?.detail || "";
              addLog(`Orchestration error: ${errMsg}`);
              if (errDetail) addLog(`Detail: ${errDetail.slice(0, 1000)}`);
              throw new Error(`${errMsg}${errDetail ? `: ${errDetail.slice(0, 200)}` : ""}`);
            }

            const rawPrompt = orchestrateResult.data.prompt;
            addLog(`Raw prompt received (${rawPrompt.length} chars)`);

            // Parse and validate structured prompt
            let structuredPrompt: StructuredImagePrompt | null = null;

            try {
              const parsed = JSON.parse(rawPrompt);
              structuredPrompt = validateStructuredPrompt(parsed);

              if (structuredPrompt) {
                promptText = structuredPromptToText(structuredPrompt);
                const filledCount = ALL_PROMPT_KEYS.filter(
                  (k) => structuredPrompt![k as keyof StructuredImagePrompt]
                ).length;
                addLog(`Structured prompt valid: ${filledCount}/20 attributes filled`);
              } else {
                addLog(`Warning: Prompt validation failed, using raw JSON`);
                promptText = rawPrompt;
              }
            } catch (e) {
              addLog(`Warning: Not valid JSON, using as plain text`);
              promptText = rawPrompt;
            }

            prompt = rawPrompt;
          }
        }

        if (promptOnly) {
          // Prompt-only mode - save prompt and finish
          if (!prompt) {
            throw new Error("Prompt orchestration failed - no prompt available");
          }
          addLog(`Prompt generated for: ${character.name}`);

          const historyEntry = await addToPromptHistory({
            characterId,
            characterName: character.name,
            prompt,
            wasEdited: editedPrompts.has(characterId),
          });
          loadPromptHistory().then(setPromptHistory);
          addLog(`Prompt saved to history: ${historyEntry.id}`);

          setGenerationStatuses((prev) => {
            const next = new Map(prev);
            next.set(characterId, { characterId, stage: "complete", prompt });
            return next;
          });

          setResults((prev) => [
            {
              characterId,
              success: true,
              prompt,
              timestamp: new Date().toISOString(),
            },
            ...prev,
          ]);
          return;
        }

        let imagePath = existingImagePath ?? null;
        const statusPrompt = prompt ?? generationStatuses.get(characterId)?.prompt;
        let pendingImageEntry: GenerationResult | null = null;

        if (!imagePath) {
          setGenerationStatuses((prev) => {
            const next = new Map(prev);
            next.set(characterId, { characterId, stage: "generating", prompt });
            return next;
          });

          // Stage 2: Generate image using the text prompt
          addLog(`Stage 2: Generating image via ${imageBackend === "comfyui" ? "ComfyUI" : "OpenAI API"}...`);
          addLog(`Prompt text length: ${promptText?.length ?? "undefined"}`);
          addLog(`Prompt preview: ${promptText?.slice(0, 150) ?? "NO PROMPT"}...`);
          addLog(`Size: ${batch.defaults.size}`);

          if (!promptText) {
            throw new Error("promptText is undefined - cannot generate image");
          }

          const generateResult = await invoke<{
            ok: boolean;
            data?: { image_path: string; meta_path: string; prompt_path: string; model: string; tier: string };
            error?: { code: string; message: string; detail?: string };
          }>("generate_standee_image", {
            characterId,
            prompt: promptText, // Use the text version for image generation
            size: batch.defaults.size,
            backend: imageBackend,
            nsfwLevel,
            hqMode,
          });

          addLog(`Generate response: ok=${generateResult.ok}`);

          if (!generateResult.ok || !generateResult.data?.image_path) {
            const errMsg = generateResult.error?.message || "Image generation failed";
            const errDetail = generateResult.error?.detail || "";
            addLog(`Generation error: ${errMsg}`);
            if (errDetail) addLog(`Detail: ${errDetail.slice(0, 500)}`);
            throw new Error(`${errMsg}${errDetail ? `: ${errDetail.slice(0, 200)}` : ""}`);
          }

          imagePath = generateResult.data.image_path;
          addLog(`Image saved: ${imagePath}`);

          // Save to prompt history
          if (prompt) {
            const historyEntry = await addToPromptHistory({
              characterId,
              characterName: character.name,
              prompt,
              wasEdited: editedPrompts.has(characterId),
              imagePath,
            });
            loadPromptHistory().then(setPromptHistory);
            addLog(`Prompt saved to history: ${historyEntry.id}`);
          }

          // Clear any edited prompt for this character
          setEditedPrompts((prev) => {
            const next = new Map(prev);
            next.delete(characterId);
            return next;
          });
          const generationTimestamp = new Date().toISOString();
          latestResultTimestamp = generationTimestamp;
          pendingImageEntry = {
            characterId,
            success: true,
            prompt,
            imagePath,
            imageModel: generateResult.data?.model,
            imageTier: generateResult.data?.tier,
            timestamp: generationTimestamp,
          };
        } else {
          addLog(`Found existing image for ${character.name}, skipping image generation.`);
        }

        const existingImageEntry = results.find(
          (entry) =>
            entry.characterId === characterId &&
            entry.imagePath === imagePath &&
            !entry.imageMissing
        );
        if (!existingImageEntry && !pendingImageEntry) {
          const generationTimestamp = new Date().toISOString();
          latestResultTimestamp = generationTimestamp;
          pendingImageEntry = {
            characterId,
            success: true,
            prompt: statusPrompt,
            imagePath,
            timestamp: generationTimestamp,
          };
        } else if (existingImageEntry) {
          latestResultTimestamp = existingImageEntry.timestamp;
        }

        if (!isBuildingAsset(character)) {
          if (!imagePath) {
            throw new Error("No image path available for sticker generation");
          }

          const existingStickers = results.filter(
            (entry) =>
              entry.characterId === characterId &&
              entry.imagePath === imagePath &&
              (entry.stickerPath || entry.stickerHexPath)
          );

          if (existingStickers.length === 0) {
            setGenerationStatuses((prev) => {
              const next = new Map(prev);
              next.set(characterId, { characterId, stage: "sticker", prompt: statusPrompt });
              return next;
            });

            addLog(`Stage 3: Queuing ${STICKER_BASE_COUNT} base stickers (non-blocking)...`);
            // Queue stickers - they'll run async and add results via queue callbacks
            await queueStickerBatch(character, imagePath, STICKER_BASE_COUNT, {
              model: STICKER_TEST_MODEL,
              quality: STICKER_TEST_QUALITY,
              variantPrefix: "base",
              backend: imageBackend,
              nsfwLevel,
            });

            // Add pending image entry immediately (stickers arrive async)
            if (pendingImageEntry) {
              setResults((prev) => [pendingImageEntry!, ...prev]);
            }

            setPreviewModeByCharacter((prev) => {
              const next = new Map(prev);
              next.set(characterId, "sticker");
              return next;
            });
          } else {
            addLog(`Sticker(s) already exist for this image - skipping base sticker generation.`);
            if (pendingImageEntry) {
              setResults((prev) => [pendingImageEntry!, ...prev]);
            }
          }
        } else if (pendingImageEntry) {
          setResults((prev) => [pendingImageEntry!, ...prev]);
        }

        setGenerationStatuses((prev) => {
          const next = new Map(prev);
          next.set(characterId, { characterId, stage: "complete", prompt: statusPrompt });
          return next;
        });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      addLog(`Error generating ${character.name}: ${errorMessage}`);

      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        next.set(characterId, { characterId, stage: "error", error: errorMessage });
        return next;
      });

      setResults((prev) => {
        if (latestResultTimestamp) {
          let found = false;
          const updated = prev.map((entry) => {
            if (entry.timestamp === latestResultTimestamp) {
              found = true;
              return { ...entry, success: false, error: errorMessage, stickerError: errorMessage };
            }
            return entry;
          });
          if (found) {
            return updated;
          }
          return [
            {
              characterId,
              success: false,
              error: errorMessage,
              timestamp: latestResultTimestamp,
            },
            ...prev,
          ];
        }
        return [
          {
            characterId,
            success: false,
            error: errorMessage,
            timestamp: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    }
    },
    [
      addLog,
      addToPromptHistory,
      batch.defaults,
      editedPrompts,
      generationStatuses,
      getLatestImagePath,
      imageBackend,
      loadPromptHistory,
      nsfwLevel,
      queueStickerBatch,
      resolveStickerPrompt,
      results,
      setPromptHistory,
    ]
  );

  const getExistingImagePathForCharacter = useCallback(
    async (characterId: string) => {
      const selectedPath = getSelectedImagePath(characterId);
      if (selectedPath) return selectedPath;
      return getLatestImagePath(characterId);
    },
    [getLatestImagePath, getSelectedImagePath]
  );

  const handleGeneratePrompt = useCallback(async () => {
    if (!selectedCharacter || isGenerating || requestInFlight) {
      return;
    }
    setRequestInFlight(true);
    setIsGenerating(true);
    try {
      const result = await orchestrateNewPrompt(selectedCharacter, true);
      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        next.set(selectedCharacter.id, {
          characterId: selectedCharacter.id,
          stage: "complete",
          prompt: result.rawPrompt,
        });
        return next;
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      addLog(`Prompt generation error: ${message}`);
      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        next.set(selectedCharacter.id, {
          characterId: selectedCharacter.id,
          stage: "error",
          error: message,
        });
        return next;
      });
    } finally {
      setIsGenerating(false);
      setRequestInFlight(false);
    }
  }, [addLog, isGenerating, requestInFlight, orchestrateNewPrompt, selectedCharacter]);

  const generateMeshForImage = useCallback(
    async (character: CharacterSpec, imagePath: string) => {
      const characterId = character.id;
      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        const prevStatus = next.get(characterId);
        next.set(characterId, { characterId, stage: "meshing", prompt: prevStatus?.prompt });
        return next;
      });

      addLog(`Running ${meshBatchMode} mesh for ${character.name}...`);
      const batchResult = await invoke<CommandResult<{
        exit_code: number;
        stdout: string;
        stderr: string;
      }>>("run_standee_mesh_batch", {
        standeeIds: [],
        imagePaths: [imagePath],
        mode: meshBatchMode,
        parallel: 1,
      });

      if (!batchResult.ok) {
        const errMsg = batchResult.error?.message || "Mesh generation failed";
        const errCode = batchResult.error?.code || "UNKNOWN";
        throw new Error(formatErrorWithCode(errMsg, errCode));
      }
      if (batchResult.data?.exit_code !== undefined && batchResult.data.exit_code !== 0) {
        const errOutput = batchResult.data.stderr || batchResult.data.stdout || "Mesh generation failed";
        throw new Error(formatErrorWithCode(errOutput, batchResult.data.exit_code));
      }

      if (batchResult.data?.stdout) {
        addLog(batchResult.data.stdout.trim());
      }
      if (batchResult.data?.stderr) {
        addLog(batchResult.data.stderr.trim());
      }

      const meshPath = resolveMeshPathForImage(imagePath);
      const upsertResult = await invoke<CommandResult<StandeeMeshIndex>>("upsert_standee_mesh_entry", {
        characterId,
        imagePath,
        meshPath,
      });
      if (upsertResult.ok && upsertResult.data) {
        setMeshIndexByCharacter((prev) => {
          const next = new Map(prev);
          next.set(characterId, upsertResult.data!);
          return next;
        });
      }
      const meshReady = upsertResult.ok
        ? Boolean(upsertResult.data?.entries?.some((entry) => entry.imagePath === imagePath))
        : await checkMeshExists(characterId, imagePath);
      if (!meshReady) {
        throw new Error(formatErrorWithCode("Mesh did not appear after generation", "MISSING_GLB"));
      }

      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        const prevStatus = next.get(characterId);
        next.set(characterId, { characterId, stage: "complete", prompt: prevStatus?.prompt });
        return next;
      });
    },
    [addLog, checkMeshExists, meshBatchMode]
  );

  const handlePipelineOnlyStep = useCallback(
    async (step: PipelineStep, backendOverride?: ImageGenBackend, batchCount: number = 1) => {
      if (!selectedCharacter || isGenerating || requestInFlight) {
        return;
      }
      setRequestInFlight(true);
      setIsGenerating(true);
      const character = selectedCharacter;
      const characterId = character.id;
      try {
        if (step === "image") {
          const rawPrompt = getExistingPrompt(characterId);
          if (!rawPrompt) {
            throw new Error("No prompt available. Generate a prompt first.");
          }
          const promptText = promptToText(rawPrompt);

          // Generate batch of images
          for (let i = 0; i < batchCount; i++) {
            if (i > 0) {
              // Add small delay between batch requests
              await new Promise(resolve => setTimeout(resolve, 100));
            }
            await generateImageFromPrompt(character, rawPrompt, promptText, backendOverride);
          }
        } else if (step === "stickers") {
          const imagePath = await getExistingImagePathForCharacter(characterId);
          if (!imagePath) {
            throw new Error("No image available. Generate an image first.");
          }
          await generateBaseStickersForImage(character, imagePath, backendOverride);
        } else if (step === "variants") {
          const imagePath = await getExistingImagePathForCharacter(characterId);
          if (!imagePath) {
            throw new Error("No image available. Generate an image first.");
          }
          await generateVariantStickersForImage(character, imagePath, backendOverride);
        } else if (step === "mesh") {
          const imagePath = await getExistingImagePathForCharacter(characterId);
          if (!imagePath) {
            throw new Error("No image available. Generate an image first.");
          }
          await generateMeshForImage(character, imagePath);
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        addLog(`Pipeline ${step} error: ${message}`);
        setGenerationStatuses((prev) => {
          const next = new Map(prev);
          next.set(characterId, { characterId, stage: "error", error: message });
          return next;
        });
        if (step === "mesh") {
          showMeshToast("Mesh generation failed", message, "critical");
        }
      } finally {
        setIsGenerating(false);
        setRequestInFlight(false);
      }
    },
    [
      addLog,
      generateBaseStickersForImage,
      generateImageFromPrompt,
      generateMeshForImage,
      generateVariantStickersForImage,
      getExistingImagePathForCharacter,
      getExistingPrompt,
      isGenerating,
      requestInFlight,
      promptToText,
      selectedCharacter,
      showMeshToast,
    ]
  );

  // Non-blocking queued image generation handler
  const handleQueueImageGeneration = useCallback(
    async (backendOverride?: ImageGenBackend, batchCount: number = 1) => {
      if (!selectedCharacter) {
        return;
      }
      const character = selectedCharacter;
      const characterId = character.id;

      // Get existing prompt or auto-orchestrate one
      let rawPrompt = getExistingPrompt(characterId);
      if (!rawPrompt) {
        addLog("No prompt found — auto-orchestrating...");
        try {
          const orchestrated = await orchestrateNewPrompt(character, false);
          rawPrompt = orchestrated.rawPrompt;
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          addLog(`Prompt orchestration failed: ${message}`);
          return;
        }
      }
      const promptTextValue = promptToText(rawPrompt);

      // Queue multiple jobs if batch > 1
      for (let i = 0; i < batchCount; i++) {
        queueImageGeneration(character, rawPrompt, promptTextValue, backendOverride);
        if (i < batchCount - 1) {
          // Small delay between queuing to ensure unique IDs
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
      }
    },
    [addLog, getExistingPrompt, orchestrateNewPrompt, promptToText, queueImageGeneration, selectedCharacter]
  );

  const runPipelineToStep = useCallback(
    async (
      step: PipelineStep,
      backendOverride?: ImageGenBackend,
      forcePrompt: boolean = false,
      characterOverride?: CharacterSpec
    ) => {
      const character = characterOverride ?? selectedCharacter;
      if (!character || isGenerating || requestInFlight) {
        return;
      }
      setRequestInFlight(true);
      setIsGenerating(true);
      const characterId = character.id;
      try {
        const promptResult = await ensurePromptForCharacter(character, forcePrompt);
        const imagePath = await generateImageFromPrompt(
          character,
          promptResult.rawPrompt,
          promptResult.promptText,
          backendOverride
        );

        if (step === "image") {
          return;
        }

        await generateBaseStickersForImage(character, imagePath, backendOverride);
        if (step === "stickers") {
          return;
        }

        await generateVariantStickersForImage(character, imagePath, backendOverride);
        if (step === "variants") {
          return;
        }

        await generateMeshForImage(character, imagePath);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        addLog(`Pipeline ${step} error: ${message}`);
        setGenerationStatuses((prev) => {
          const next = new Map(prev);
          next.set(characterId, { characterId, stage: "error", error: message });
          return next;
        });
        if (step === "mesh") {
          showMeshToast("Mesh generation failed", message, "critical");
        }
      } finally {
        setIsGenerating(false);
        setRequestInFlight(false);
      }
    },
    [
      addLog,
      ensurePromptForCharacter,
      generateBaseStickersForImage,
      generateImageFromPrompt,
      generateMeshForImage,
      generateVariantStickersForImage,
      isGenerating,
      requestInFlight,
      selectedCharacter,
      showMeshToast,
    ]
  );

  const handleFullPipeline = useCallback(
    async (backendOverride?: ImageGenBackend, characterOverride?: CharacterSpec) => {
      await runPipelineToStep("mesh", backendOverride, true, characterOverride);
    },
    [runPipelineToStep]
  );

  const runBasePipelineForCharacter = useCallback(
    async (character: CharacterSpec, backendOverride?: ImageGenBackend) => {
      if (isGenerating || requestInFlight) {
        return;
      }
      setRequestInFlight(true);
      setIsGenerating(true);
      const characterId = character.id;
      try {
        const promptResult = await ensurePromptForCharacter(character, true);
        const imagePath = await generateImageFromPrompt(
          character,
          promptResult.rawPrompt,
          promptResult.promptText,
          backendOverride
        );
        await generateBaseStickersForImage(character, imagePath, backendOverride);
        await generateMeshForImage(character, imagePath);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        addLog(`Base pipeline error: ${message}`);
        setGenerationStatuses((prev) => {
          const next = new Map(prev);
          next.set(characterId, { characterId, stage: "error", error: message });
          return next;
        });
        showMeshToast("Pipeline failed", message, "critical");
      } finally {
        setIsGenerating(false);
        setRequestInFlight(false);
      }
    },
    [
      addLog,
      ensurePromptForCharacter,
      generateBaseStickersForImage,
      generateImageFromPrompt,
      generateMeshForImage,
      isGenerating,
      requestInFlight,
      showMeshToast,
    ]
  );

  const handleUpgradeSticker = useCallback(async (target?: GenerationResult) => {
    if (!selectedCharacter || isGenerating) {
      return;
    }
    const characterId = selectedCharacter.id;
    const selectedResult = target ?? getSelectedResult(characterId);
    const sourceStickerPath = selectedResult?.stickerPath || selectedResult?.stickerHexPath;
    if (!sourceStickerPath) {
      return;
    }
    setIsGenerating(true);
    try {
      const imagePath = selectedResult?.imagePath || getSelectedImagePath(characterId) || (await ensureImageForCharacter(selectedCharacter));
      if (!imagePath) {
        throw new Error("No image path available for sticker upgrade");
      }

      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        const prevStatus = next.get(characterId);
        next.set(characterId, { characterId, stage: "sticker", prompt: prevStatus?.prompt });
        return next;
      });

      let rawPrompt = selectedResult?.stickerPrompt;
      if (!rawPrompt) {
        const resolved = await resolveStickerPrompt(selectedCharacter, imagePath);
        rawPrompt = resolved.rawPrompt;
      }
      const basePromptText = rawPrompt ? stickerPromptToTextFromRaw(rawPrompt) ?? rawPrompt : "";
      const upgradePrompt = `${basePromptText}. Upgrade pass: use the input sticker as a base; refine typography, lighting, and material detail; enhance contrast and professional finish; keep pointy-top hex orientation and clear portrait window.`;
      const variantTag = `upgrade-${Date.now().toString(36)}`;

      const upgradeResult = await invoke<CommandResult<{
        sticker_path: string;
        sticker_hex_path?: string | null;
        meta_path: string;
        prompt_path: string;
        model?: string;
        tier?: string;
        variant_tag?: string | null;
        source_sticker_path?: string | null;
      }>>("upgrade_sticker_image", {
        characterId,
        imagePath,
        sourceStickerPath,
        prompt: upgradePrompt,
        size: STICKER_SIZE,
        variantTag,
      });

      if (!upgradeResult.ok || !upgradeResult.data?.sticker_path) {
        const errMsg = upgradeResult.error?.message || "Sticker upgrade failed";
        const errCode = upgradeResult.error?.code || "UNKNOWN";
        if (upgradeResult.error?.detail) {
          addLog(`Upgrade detail: ${upgradeResult.error.detail.slice(0, 500)}`);
        }
        throw new Error(formatErrorWithCode(errMsg, errCode));
      }

      const upgradedEntry: GenerationResult = {
        characterId,
        success: true,
        prompt: selectedResult?.prompt,
        imagePath,
        imageMissing: true,
        stickerPath: upgradeResult.data?.sticker_path,
        stickerHexPath: upgradeResult.data?.sticker_hex_path ?? undefined,
        stickerPrompt: rawPrompt,
        stickerModel: upgradeResult.data?.model,
        stickerTier: upgradeResult.data?.tier,
        stickerVariantTag: upgradeResult.data?.variant_tag ?? variantTag,
        stickerSourcePath: sourceStickerPath,
        timestamp: new Date().toISOString(),
      };

      setResults((prev) => [upgradedEntry, ...prev]);

      setPreviewModeByCharacter((prev) => {
        const next = new Map(prev);
        next.set(characterId, "sticker");
        return next;
      });

      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        const prevStatus = next.get(characterId);
        next.set(characterId, { characterId, stage: "complete", prompt: prevStatus?.prompt });
        return next;
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      addLog(`Sticker upgrade error: ${message}`);
      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        next.set(characterId, { characterId, stage: "error", error: message });
        return next;
      });
    } finally {
      setIsGenerating(false);
    }
  }, [
    addLog,
    ensureImageForCharacter,
    getSelectedImagePath,
    getSelectedResult,
    isGenerating,
    resolveStickerPrompt,
    selectedCharacter,
    stickerPromptToTextFromRaw,
  ]);

  const handleDeleteSticker = useCallback(async (target?: GenerationResult, downgrade?: "silver" | "none") => {
    if (!selectedCharacter || isGenerating) {
      return;
    }
    const characterId = selectedCharacter.id;
    const selectedResult = target ?? getSelectedResult(characterId);
    const imagePath = selectedResult?.imagePath;
    if (!imagePath) {
      return;
    }
    try {
      let stickerEntries = results.filter(
        (entry) =>
          entry.characterId === characterId &&
          entry.imagePath === imagePath &&
          (entry.stickerHexPath || entry.stickerPath)
      );
      if (stickerEntries.length === 0) {
        const diskEntries = await scanStickerAssets(characterId, imagePath);
        if (diskEntries.length > 0) {
          setResults((prev) => mergeStickerEntries(prev, diskEntries));
          stickerEntries = diskEntries;
        }
      }
      const isUpgrade =
        Boolean(selectedResult?.stickerSourcePath) ||
        Boolean(selectedResult?.stickerVariantTag?.startsWith("upgrade-"));
      const hasLowerTier = stickerEntries.some((entry) => isLowTierSticker(entry));

      if (downgrade === undefined) {
        const options: Array<"silver" | "none"> = [];
        if (isUpgrade && hasLowerTier) {
          options.push("silver");
        }
        options.push("none");
        setDeleteModal({ kind: "sticker", target: selectedResult, downgradeOptions: options });
        return;
      }

      if (downgrade === "none") {
        for (const entry of stickerEntries) {
          await invoke<CommandResult<boolean>>("delete_standee_sticker_asset", {
            characterId,
            imagePath: entry.imagePath ?? imagePath,
            tier: entry.stickerTier ?? null,
            variantTag: entry.stickerVariantTag ?? null,
          });
        }
      } else {
        const result = await invoke<CommandResult<boolean>>("delete_standee_sticker_asset", {
          characterId,
          imagePath,
          tier: selectedResult?.stickerTier ?? null,
          variantTag: selectedResult?.stickerVariantTag ?? null,
        });
        if (!result.ok) {
          throw new Error(result.error?.message || "Sticker delete failed");
        }
      }
      const diskEntriesAfter =
        downgrade === "silver" ? await scanStickerAssets(characterId, imagePath) : [];
      setResults((prev) => {
        if (selectedResult?.imageMissing) {
          const next = prev.filter((entry) => entry.timestamp !== selectedResult.timestamp);
          const currentIndex = selectedImageIndex.get(characterId) ?? 0;
          if (currentIndex > 0) {
            setSelectedImageIndex((prevIndex) => {
              const updated = new Map(prevIndex);
              updated.set(characterId, currentIndex - 1);
              return updated;
            });
          }
          return downgrade === "silver"
            ? mergeStickerEntries(next, diskEntriesAfter)
            : next;
        }
        const next = prev.filter((entry) => {
          if (!entry.stickerPath && !entry.stickerHexPath) {
            return true;
          }
          if (entry.imagePath !== imagePath) {
            return true;
          }
          if (downgrade === "none") {
            return false;
          }
          return entry.timestamp !== selectedResult?.timestamp;
        });
        return downgrade === "silver"
          ? mergeStickerEntries(next, diskEntriesAfter)
          : next;
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      addLog(`Sticker delete failed: ${message}`);
      showMeshToast("Delete sticker failed", message, "critical");
    }
  }, [
    addLog,
    getSelectedResult,
    isGenerating,
    mergeStickerEntries,
    results,
    scanStickerAssets,
    selectedCharacter,
    selectedImageIndex,
    showMeshToast,
  ]);

  const handleDeleteMesh = useCallback(async (target: GenerationResult) => {
    if (!selectedCharacter || isGenerating) {
      return;
    }
    const characterId = selectedCharacter.id;
    const imagePath = target.imagePath;
    if (!imagePath) {
      return;
    }
    try {
      const deleteResult = await invoke<CommandResult<StandeeMeshIndex>>("delete_standee_mesh_asset", {
        characterId,
        imagePath,
      });
      if (deleteResult.ok && deleteResult.data) {
        setMeshIndexByCharacter((prev) => {
          const next = new Map(prev);
          next.set(characterId, deleteResult.data!);
          return next;
        });
      }
    } catch (err) {
      showMeshToast(
        "Delete mesh failed",
        err instanceof Error ? err.message : String(err),
        "critical"
      );
    }
  }, [isGenerating, selectedCharacter, setMeshIndexByCharacter, showMeshToast]);

  const handleDeleteImage = useCallback(async (target: GenerationResult) => {
    if (!selectedCharacter || isGenerating) {
      return;
    }
    const characterId = selectedCharacter.id;
    try {
      const deleteResult = await invoke<CommandResult<StandeeMeshIndex>>("delete_standee_image_asset", {
        characterId,
        imagePath: target.imagePath!,
      });
      if (deleteResult.ok && deleteResult.data) {
        setMeshIndexByCharacter((prev) => {
          const next = new Map(prev);
          next.set(characterId, deleteResult.data!);
          return next;
        });
      }
      setResults((prev) => {
        const hasSticker = prev.some(
          (entry) =>
            entry.imagePath === target.imagePath &&
            (entry.stickerHexPath || entry.stickerPath)
        );
        if (hasSticker) {
          return prev.map((entry) =>
            entry.timestamp === target.timestamp ? { ...entry, imageMissing: true } : entry
          );
        }
        return prev.filter((r) => r.timestamp !== target.timestamp);
      });
      const currentIndex = selectedImageIndex.get(characterId) ?? 0;
      if (currentIndex > 0) {
        setSelectedImageIndex((prevIndex) => {
          const updated = new Map(prevIndex);
          updated.set(characterId, currentIndex - 1);
          return updated;
        });
      }
    } catch (err) {
      showMeshToast(
        "Delete failed",
        err instanceof Error ? err.message : String(err),
        "critical"
      );
    }
  }, [isGenerating, selectedCharacter, selectedImageIndex, setMeshIndexByCharacter, setResults, showMeshToast]);

  // Generate all characters
  const handleGenerateAll = useCallback(async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    addLog(`Starting batch generation for ${batch.characters.length} characters`);

    for (const character of batch.characters) {
      await generateStandee(character);
    }

    addLog("Batch generation complete");
    setIsGenerating(false);
  }, [batch.characters, isGenerating, generateStandee, addLog]);

  const handleGenerateMesh = useCallback(async () => {
    await handlePipelineOnlyStep("mesh");
  }, [handlePipelineOnlyStep]);

  const handleBatchPipeline = useCallback(async () => {
    if (isGenerating) return;
    const selectedIds = batchMode ? Array.from(batchSelection) : batch.characters.map((c) => c.id);
    if (selectedIds.length === 0) {
      addLog("No characters selected for batch.");
      return;
    }

    setIsGenerating(true);
    addLog(`Batch pipeline starting (${selectedIds.length} characters)...`);

    try {
      const imagePathsByCharacter = new Map<string, string>();
      for (const id of selectedIds) {
        const character = batch.characters.find((c) => c.id === id);
        if (!character) continue;
        const selectedImagePath = getSelectedImagePath(id);
        const imagePath = selectedImagePath || (await ensureImageForCharacter(character));
        if (imagePath) {
          imagePathsByCharacter.set(id, imagePath);
        }
      }

      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        for (const id of selectedIds) {
          const prevStatus = next.get(id);
          next.set(id, { characterId: id, stage: "meshing", prompt: prevStatus?.prompt });
        }
        return next;
      });

      addLog(`Running ${meshBatchMode} mesh batch...`);
      const batchResult = await invoke<CommandResult<{
        exit_code: number;
        stdout: string;
        stderr: string;
      }>>("run_standee_mesh_batch", {
        standeeIds: [],
        imagePaths: Array.from(imagePathsByCharacter.values()),
        mode: meshBatchMode,
        parallel: 4,
      });

      if (!batchResult.ok) {
        const errMsg = batchResult.error?.message || "Mesh batch failed";
        const errCode = batchResult.error?.code || "UNKNOWN";
        throw new Error(formatErrorWithCode(errMsg, errCode));
      }
      if (batchResult.data?.exit_code !== undefined && batchResult.data.exit_code !== 0) {
        const errOutput = batchResult.data.stderr || batchResult.data.stdout || "Mesh batch failed";
        throw new Error(formatErrorWithCode(errOutput, batchResult.data.exit_code));
      }

      if (batchResult.data?.stdout) {
        addLog(batchResult.data.stdout.trim());
      }
      if (batchResult.data?.stderr) {
        addLog(batchResult.data.stderr.trim());
      }

      const missingMeshes: string[] = [];
      for (const [id, imagePath] of imagePathsByCharacter.entries()) {
        const meshPath = resolveMeshPathForImage(imagePath);
        const upsertResult = await invoke<CommandResult<StandeeMeshIndex>>(
          "upsert_standee_mesh_entry",
          {
            characterId: id,
            imagePath,
            meshPath,
          }
        );
        if (upsertResult.ok && upsertResult.data) {
          setMeshIndexByCharacter((prev) => {
            const next = new Map(prev);
            next.set(id, upsertResult.data as StandeeMeshIndex);
            return next;
          });
        }
        const hasMesh = upsertResult.ok
          ? Boolean(upsertResult.data?.entries?.some((entry) => entry.imagePath === imagePath))
          : await checkMeshExists(id, imagePath);
        if (!hasMesh) {
          missingMeshes.push(id);
        }
      }
      if (missingMeshes.length > 0) {
        throw new Error(
          formatErrorWithCode(
            `Meshes missing after batch: ${missingMeshes.join(", ")}`,
            "MISSING_GLB"
          )
        );
      }

      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        for (const id of selectedIds) {
          const prevStatus = next.get(id);
          next.set(id, { characterId: id, stage: "complete", prompt: prevStatus?.prompt });
        }
        return next;
      });

      addLog("Batch pipeline complete.");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      addLog(`Batch pipeline error: ${message}`);
      showMeshToast("Batch mesh failed", message, "critical");
      setGenerationStatuses((prev) => {
        const next = new Map(prev);
        for (const id of selectedIds) {
          next.set(id, { characterId: id, stage: "error", error: message });
        }
        return next;
      });
    } finally {
      setIsGenerating(false);
    }
  }, [
    addLog,
    batch.characters,
    batchMode,
    batchSelection,
    checkMeshExists,
    ensureImageForCharacter,
    getSelectedImagePath,
    isGenerating,
    meshBatchMode,
    showMeshToast,
  ]);

  const slugifyCharacterId = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const ensureUniqueCharacterId = (baseId: string, existingIds: Set<string>) => {
    if (!existingIds.has(baseId)) return baseId;
    let counter = 2;
    while (existingIds.has(`${baseId}-${counter}`)) {
      counter += 1;
    }
    return `${baseId}-${counter}`;
  };

  const createCharacterProfile = useCallback(async (prompt: string): Promise<CharacterSpec> => {
    const result = await invoke<CommandResult<CharacterSpec>>(
      "generate_standee_character_profile",
      { prompt }
    );

    if (!result.ok || !result.data) {
      throw new Error(result.error?.message || "Failed to generate character profile.");
    }

    return result.data;
  }, []);

  const closeCreateCharacterModal = useCallback(() => {
    if (isCreatingCharacter) return;
    setShowCreateCharacterModal(false);
    setNewCharacterPrompt("");
    setNewAssetType(assetTypeFilter === "building" ? "building" : "character");
    setNewBuildingName("");
    setNewBuildingType("");
    setNewBuildingDescription("");
    setCreateCharacterError(null);
  }, [assetTypeFilter, isCreatingCharacter]);

  // Add new character from quick prompt
  const handleAddCharacter = useCallback(async () => {
    if (createCharacterInFlight.current || isCreatingCharacter) return;
    createCharacterInFlight.current = true;
    setIsCreatingCharacter(true);
    setCreateCharacterError(null);

    try {
      const existingIds = new Set(batch.characters.map((c) => c.id));
      let newCharacter: CharacterSpec;

      if (newAssetType === "building") {
        const name = newBuildingName.trim();
        const archetype = newBuildingType.trim() || "building";
        const description = newBuildingDescription.trim();
        if (!name) {
          throw new Error("Enter a building name first (e.g., \"Tech Clinic\").");
        }
        const baseSlug = slugifyCharacterId(name) || `building-${Date.now()}`;
        const baseId = `bld-${baseSlug}`;
        const newId = ensureUniqueCharacterId(baseId, existingIds);
        newCharacter = {
          id: newId,
          name,
          archetype,
          description,
          accentColors: [],
          props: [],
          clothing: "n/a",
          hair: "n/a",
          pose: "n/a",
          expression: "n/a",
          assetType: "building",
          isMock: false,
        };
        addLog(`Creating building asset: ${name}`);
      } else {
        const prompt = newCharacterPrompt.trim();
        if (!prompt) {
          throw new Error("Enter a quick character prompt first (e.g., \"crazy hobo\").");
        }
        addLog(`Generating character profile for "${prompt}"...`);
        const profile = await createCharacterProfile(prompt);
        const baseId =
          slugifyCharacterId(profile.name) ||
          slugifyCharacterId(prompt) ||
          `character-${Date.now()}`;
        const newId = ensureUniqueCharacterId(baseId, existingIds);
        newCharacter = {
          ...profile,
          id: newId,
          assetType: "character",
          isMock: false,
        };
      }

      const newId = newCharacter.id;
      const upsertResult = await invoke<CommandResult<CharacterSpec>>("upsert_standee_character", {
        record: newCharacter,
      });
      if (!upsertResult.ok) {
        throw new Error(upsertResult.error?.message || "Failed to save character.");
      }

      setBatch((prev) => {
        const filtered = prev.characters.filter((c) => c.id !== newId);
        return { ...prev, characters: [newCharacter, ...filtered] };
      });

      setAssetTypeFilter((prev) => (prev === "all" ? "all" : newAssetType));
      setSelectedCharacterId(newId);
      setNewCharacterPrompt("");
      setNewBuildingName("");
      setNewBuildingType("");
      setNewBuildingDescription("");
      setShowCreateCharacterModal(false);
      addLog(`Asset created: ${newCharacter.name}`);
      await runBasePipelineForCharacter(newCharacter, "comfyui");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setCreateCharacterError(message);
      addLog(`Asset creation failed: ${message}`);
    } finally {
      setIsCreatingCharacter(false);
      createCharacterInFlight.current = false;
    }
  }, [
    addLog,
    batch.characters,
    createCharacterProfile,
    isCreatingCharacter,
    newCharacterPrompt,
    newAssetType,
    newBuildingDescription,
    newBuildingName,
    newBuildingType,
    setAssetTypeFilter,
    runBasePipelineForCharacter,
  ]);

  // Save edited character
  const handleSaveCharacter = useCallback(
    async (updated: CharacterSpec) => {
      try {
        await invoke<CommandResult<CharacterSpec>>("upsert_standee_character", {
          record: updated,
        });
        await loadCharactersFromDb();
        addLog(`Asset updated: ${updated.name}`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        addLog(`Asset update failed: ${message}`);
      } finally {
        setShowPromptEditor(false);
        setEditingCharacter(null);
      }
    },
    [addLog, loadCharactersFromDb]
  );

  // Delete character
  const handleDeleteCharacter = useCallback(
    async (id: string) => {
      try {
        await invoke<CommandResult<boolean>>("delete_standee_character", { id });
        await loadCharactersFromDb();
        if (selectedCharacterId === id) {
          setSelectedCharacterId(null);
        }
        addLog(`Asset deleted: ${id}`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        addLog(`Asset delete failed: ${message}`);
      }
    },
    [selectedCharacterId, addLog, loadCharactersFromDb]
  );

  // Get status for a character
  const getStatus = (characterId: string): GenerationStatus => {
    return generationStatuses.get(characterId) || { characterId, stage: "idle" };
  };

  return (
    <div className="admin-screen asset-image-gen">
      {meshToast && (
        <div className="comm-toast-stack comm-toast-stack--top-right">
          <div className={`comm-toast ${meshToast.tone === "critical" ? "comm-toast--critical" : ""}`}>
            <div className="comm-toast__header">
              <span className="comm-toast__channel">⚠</span>
              <span className="comm-toast__sender">{meshToast.title}</span>
              <span className="comm-toast__time">now</span>
              <button
                className="comm-toast__close"
                onClick={() => setMeshToast(null)}
                aria-label="Dismiss"
              >
                ×
              </button>
            </div>
            <div className="comm-toast__content">{meshToast.detail}</div>
          </div>
        </div>
      )}
      {/* Header */}
      <header className="admin-screen__header">
        <div className="admin-screen__title">
          <p className="admin-screen__eyebrow">Codex Factory</p>
          <h1>Asset Image Gen</h1>
        </div>
        <div className="admin-screen__status">
          <div
            className="admin-status-chip"
            data-status={codexAvailable === null ? "pending" : codexAvailable ? "ok" : "error"}
          >
            <span className="admin-status-chip__dot" />
            {codexAvailable === null ? "Checking..." : codexAvailable ? "Codex Ready" : "Codex Not Found"}
          </div>
          <div className="admin-status-chip" data-status="ok">
            <span className="admin-status-chip__dot" />
            GPT-5.2 Thinking
          </div>
        </div>
      </header>

      <div className="asset-image-gen__layout">
        {/* Sidebar - Asset List */}
        <aside className="asset-image-gen__sidebar">
          <div className="asset-image-gen__sidebar-header">
            <h2>Assets</h2>
            <div className="asset-image-gen__sidebar-actions">
              <button
                className={`admin-btn admin-btn--sm ${batchMode ? "admin-btn--active" : ""}`}
                onClick={() => {
                  setBatchMode((prev) => !prev);
                  if (batchMode) {
                    setBatchSelection(new Set());
                  }
                }}
              >
                Batch
              </button>
              <button
                className="admin-btn admin-btn--primary"
                onClick={() => {
                  setCreateCharacterError(null);
                  setNewAssetType(assetTypeFilter === "building" ? "building" : "character");
                  setNewBuildingName("");
                  setNewBuildingType("");
                  setNewBuildingDescription("");
                  setShowCreateCharacterModal(true);
                }}
              >
                + Add
              </button>
            </div>
          </div>
          <div className="asset-image-gen__sidebar-filters">
            <button
              className={`asset-image-gen__filter-btn ${
                assetTypeFilter === "character" ? "active" : ""
              }`}
              onClick={() => setAssetTypeFilter("character")}
            >
              Characters
            </button>
            <button
              className={`asset-image-gen__filter-btn ${
                assetTypeFilter === "building" ? "active" : ""
              }`}
              onClick={() => setAssetTypeFilter("building")}
            >
              Buildings
            </button>
            <button
              className={`asset-image-gen__filter-btn ${assetTypeFilter === "all" ? "active" : ""}`}
              onClick={() => setAssetTypeFilter("all")}
            >
              All
            </button>
          </div>

          <div className="asset-image-gen__character-list">
            {visibleCharacters.map((char) => {
              const status = getStatus(char.id);
              const meshIndex = meshIndexByCharacter.get(char.id);
              const hasMesh = (meshIndex?.entries?.length ?? 0) > 0;
              const hasDefaultMesh = meshIndex?.entries?.some((entry) => entry.isDefault);
              const isMockBadge = !isBuildingAsset(char) && (char.isMock || MOCK_DEFAULT_IDS.has(char.id));
              const assetType = normalizeAssetType(char.assetType);
              return (
                <div
                  key={char.id}
                  className={`asset-image-gen__character-item ${
                    selectedCharacterId === char.id ? "selected" : ""
                  } ${status.stage !== "idle" ? `status-${status.stage}` : ""} ${hasMesh ? "has-mesh" : ""}`}
                  onClick={() => setSelectedCharacterId(char.id)}
                >
                  {batchMode && (
                    <label
                      className="asset-image-gen__batch-check"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={batchSelection.has(char.id)}
                        onChange={(e) => {
                          setBatchSelection((prev) => {
                            const next = new Set(prev);
                            if (e.target.checked) {
                              next.add(char.id);
                            } else {
                              next.delete(char.id);
                            }
                            return next;
                          });
                        }}
                      />
                    </label>
                  )}
                  <div className="asset-image-gen__character-info">
                    <span className="asset-image-gen__character-name">
                      {char.name}
                      {hasMesh && <span className="asset-image-gen__mesh-badge">3D</span>}
                      {hasDefaultMesh && <span className="asset-image-gen__mesh-badge default">Default</span>}
                      {isMockBadge && <span className="asset-image-gen__mock-badge">Mock</span>}
                      {assetType === "building" && (
                        <span className="asset-image-gen__type-badge">Building</span>
                      )}
                    </span>
                    <span className="asset-image-gen__character-archetype">{char.archetype}</span>
                  </div>
                  <div className="asset-image-gen__character-status">
                    {status.stage === "idle" && <span className="status-dot idle" />}
                    {status.stage === "orchestrating" && <span className="status-dot pulsing cyan" />}
                    {status.stage === "generating" && <span className="status-dot pulsing magenta" />}
                    {status.stage === "sticker" && <span className="status-dot pulsing magenta" />}
                    {status.stage === "meshing" && <span className="status-dot pulsing amber" />}
                    {status.stage === "complete" && <span className="status-dot complete" />}
                    {status.stage === "error" && <span className="status-dot error" />}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="asset-image-gen__sidebar-footer">
            <p className="asset-image-gen__count">
              {visibleCharacters.length} of {batch.characters.length} assets
            </p>
            {batchMode && (
              <div className="asset-image-gen__batch-controls">
                <div className="asset-image-gen__batch-actions">
                  <button
                    className="admin-btn admin-btn--sm"
                    onClick={() =>
                      setBatchSelection(new Set(visibleCharacters.map((c) => c.id)))
                    }
                  >
                    Select all
                  </button>
                  <button
                    className="admin-btn admin-btn--sm"
                    onClick={() => setBatchSelection(new Set())}
                  >
                    Clear
                  </button>
                </div>
                <div className="asset-image-gen__batch-actions">
                  <select
                    className="asset-image-gen__select asset-image-gen__select--sm"
                    value={meshBatchMode}
                    onChange={(e) =>
                      setMeshBatchMode(e.target.value as "remote" | "local")
                    }
                  >
                    <option value="remote">Remote batch</option>
                    <option value="local">Local batch</option>
                  </select>
                  <button
                    className="admin-btn admin-btn--primary admin-btn--sm"
                    onClick={handleBatchPipeline}
                    disabled={isGenerating || batchSelection.size === 0}
                  >
                    Run Batch
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Main Content - Preview focused layout */}
        <main className="asset-image-gen__main">
          {selectedCharacter ? (
            <div className="asset-image-gen__preview-layout">
              {/* Toolbar - Compact top bar */}
              <div className="asset-image-gen__info-panel">
                <div className="asset-image-gen__actions-row">
                  <div className="asset-image-gen__action-group">
                    <h2 style={{ margin: 0, fontSize: 16, color: '#00d4ff' }}>{selectedCharacter.name}</h2>
                    {getStatus(selectedCharacter.id).stage === "orchestrating" && (
                      <span className="asset-image-gen__status-badge orchestrating">Orchestrating...</span>
                    )}
                    {getStatus(selectedCharacter.id).stage === "generating" && (
                      <span className="asset-image-gen__status-badge generating">Generating...</span>
                    )}
                    {getStatus(selectedCharacter.id).stage === "sticker" && (
                      <span className="asset-image-gen__status-badge generating">Stickers...</span>
                    )}
                    {getStatus(selectedCharacter.id).stage === "meshing" && (
                      <span className="asset-image-gen__status-badge meshing">Meshing...</span>
                    )}
                    {getStatus(selectedCharacter.id).stage === "complete" && (
                      <span className="asset-image-gen__status-badge complete">Ready</span>
                    )}
                    {getStatus(selectedCharacter.id).stage === "error" && (
                      <span className="asset-image-gen__status-badge error">Error</span>
                    )}
                  </div>
                  <div className="asset-image-gen__action-group">
                    <select
                      className="asset-image-gen__select"
                      value={imageBackend}
                      onChange={(e) => setImageBackend(e.target.value as ImageGenBackend)}
                      title="Image generation backend"
                    >
                      <option value="openai">OpenAI</option>
                      <option value="comfyui">ComfyUI</option>
                      <option value="gemini">Gemini</option>
                    </select>
                    {imageBackend === "comfyui" && (
                      <button
                        className={`asset-image-gen__btn ${
                          hqMode
                            ? "bg-purple-600 shadow-[0_0_10px_rgba(147,51,234,0.5)] border-purple-500 text-black font-bold"
                            : "bg-black/40 border-border"
                        }`}
                        onClick={() => {
                          const newVal = !hqMode;
                          setHqMode(newVal);
                          localStorage.setItem("image_gen_hq_mode", String(newVal));
                        }}
                        title="HQ Mode: 50 steps, dpmpp_2m_sde sampler, Illustrious XL, hires fix"
                      >
                        {hqMode ? "HQ ✓" : "HQ"}
                      </button>
                    )}
                    {imageBackend === "openai" && (
                      <select
                        className="asset-image-gen__select"
                        value={openaiQuality}
                        onChange={(e) => {
                          const val = e.target.value as "low" | "medium" | "high";
                          setOpenaiQuality(val);
                          localStorage.setItem("openai_quality", val);
                        }}
                        title="OpenAI quality: low (~$0.01), medium (~$0.04), high (~$0.17) per image"
                      >
                        <option value="low">Low ($0.01)</option>
                        <option value="medium">Med ($0.04)</option>
                        <option value="high">High ($0.17)</option>
                      </select>
                    )}
                    <select
                      className="asset-image-gen__select"
                      value={selectedSizeValue}
                      onChange={(e) =>
                        setBatch((prev) => ({
                          ...prev,
                          defaults: { ...prev.defaults, size: e.target.value },
                        }))
                      }
                    >
                      {sizeOptions.map((size) => (
                        <option key={size} value={size}>
                          {formatSizeLabel(size)}
                        </option>
                      ))}
                    </select>
                    {ENABLE_NSFW && (
                    <select
                      className="asset-image-gen__select"
                      value={nsfwLevel}
                      onChange={(e) => setNsfwLevel(e.target.value as NsfwLevel)}
                      title="Content level: SFW (safe), NSFW (artful nude), XNSFW (explicit), XXNSFW (maximum degeneracy)"
                      style={{ width: "100px" }}
                    >
                      <option value="sfw">SFW</option>
                      <option value="nsfw">NSFW</option>
                      <option value="xnsfw">XNSFW</option>
                      <option value="xxnsfw">XXNSFW</option>
                    </select>
                    )}
                    <button
                      className="asset-image-gen__btn"
                      onClick={() => {
                        setEditingCharacter(selectedCharacter);
                        setShowPromptEditor(true);
                      }}
                    >
                      Edit
                    </button>
                  </div>
                  <div className="asset-image-gen__action-group asset-image-gen__action-group--generate">
                    <div className="asset-image-gen__generate-label">Generate</div>
                    <div className="asset-image-gen__generate-controls">
                      <button
                        className="asset-image-gen__btn"
                        onClick={handleGeneratePrompt}
                        disabled={isGenerating || requestInFlight || (!codexAvailable && !selectedIsBuilding)}
                      >
                        Prompt
                      </button>
                      <button
                        className="asset-image-gen__btn"
                        onClick={() => setPipelineConfirm({ step: "image" })}
                        disabled={isGenerating || requestInFlight}
                      >
                        Image
                      </button>
                      <select
                        className="asset-image-gen__select asset-image-gen__select--sm"
                        value={imageGenCount}
                        onChange={(e) => setImageGenCount(Number(e.target.value))}
                        title="Number of images to generate"
                        disabled={isGenerating || requestInFlight}
                      >
                        <option value={1}>1x</option>
                        <option value={2}>2x</option>
                        <option value={3}>3x</option>
                        <option value={4}>4x</option>
                      </select>
                      {allowStickers && (
                        <>
                          <button
                            className="asset-image-gen__btn"
                            onClick={() => setPipelineConfirm({ step: "stickers" })}
                            disabled={isGenerating || requestInFlight}
                          >
                            Stickers
                          </button>
                          <button
                            className="asset-image-gen__btn"
                            onClick={() => setPipelineConfirm({ step: "variants" })}
                            disabled={isGenerating || requestInFlight}
                          >
                            Variants
                          </button>
                          <select
                            className="asset-image-gen__select asset-image-gen__select--sm"
                            value={stickerTestCount}
                            onChange={(e) => setStickerTestCount(Number(e.target.value))}
                            title="Sticker variant count"
                          >
                            {STICKER_TEST_COUNTS.map((count) => (
                              <option key={count} value={count}>
                                {count}x
                              </option>
                            ))}
                          </select>
                          <select
                            className="asset-image-gen__select asset-image-gen__select--sm"
                            value={stickerLayout}
                            onChange={(e) => {
                              const val = e.target.value as "frame-only" | "portrait-center";
                              setStickerLayout(val);
                              localStorage.setItem("sticker_layout", val);
                            }}
                            title="Sticker layout: Frame Only (empty center) or Portrait Center (character image in center)"
                          >
                            <option value="frame-only">Frame Only</option>
                            <option value="portrait-center">Portrait</option>
                          </select>
                        </>
                      )}
                      <button
                        className="asset-image-gen__btn"
                        onClick={() => setPipelineConfirm({ step: "mesh" })}
                        disabled={isGenerating || requestInFlight}
                      >
                        Mesh
                      </button>
                      <button
                        className="asset-image-gen__btn asset-image-gen__btn--primary"
                        onClick={() => handleFullPipeline()}
                        disabled={isGenerating || requestInFlight}
                      >
                        Full Pipeline
                      </button>
                    </div>
                  </div>
                </div>
                {getStatus(selectedCharacter.id).error && (
                  <div className="asset-image-gen__error-banner">
                    {getStatus(selectedCharacter.id).error}
                  </div>
                )}

                {/* Queue Status Panel */}
                {jobQueue.length > 0 && (
                  <div className="asset-image-gen__queue-panel">
                    <div className="asset-image-gen__queue-header">
                      <span className="asset-image-gen__queue-title">
                        Generation Queue ({activeJobsCount} active)
                      </span>
                      {activeJobsCount > 0 && (
                        <span className="asset-image-gen__queue-indicator" />
                      )}
                    </div>
                    <div className="asset-image-gen__queue-list">
                      {jobQueue.map((job) => (
                        <div
                          key={job.id}
                          className={`asset-image-gen__queue-item asset-image-gen__queue-item--${job.status}`}
                        >
                          <div className="asset-image-gen__queue-item-info">
                            <span className="asset-image-gen__queue-item-name">
                              {job.characterName}
                            </span>
                            <span className="asset-image-gen__queue-item-type">
                              {job.type}
                            </span>
                            <span className="asset-image-gen__queue-item-status">
                              {job.status === "queued" && job.queuePosition !== null
                                ? `Queue #${job.queuePosition}`
                                : job.status === "generating"
                                ? `${Math.round(job.progress)}%`
                                : job.status === "complete"
                                ? "Done"
                                : job.status === "error"
                                ? "Error"
                                : "Pending"}
                            </span>
                            {job.elapsed > 0 && job.status !== "complete" && (
                              <span className="asset-image-gen__queue-item-elapsed">
                                {job.elapsed}s
                              </span>
                            )}
                          </div>
                          {(job.status === "generating" || job.status === "queued") && (
                            <div className="asset-image-gen__queue-progress">
                              <div
                                className="asset-image-gen__queue-progress-bar"
                                style={{ width: `${job.progress}%` }}
                              />
                            </div>
                          )}
                          {job.status === "error" && job.error && (
                            <div className="asset-image-gen__queue-item-error">
                              {job.error.slice(0, 60)}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Preview with Card Selector - 3 columns: preview | cards | data */}
              {(() => {
                const characterResults = getRenderableResults(selectedCharacter.id);
                const currentIndex = selectedImageIndex.get(selectedCharacter.id) ?? 0;
                const selectedResult = characterResults[currentIndex];
                const status = getStatus(selectedCharacter.id);
                const meshIndex = meshIndexByCharacter.get(selectedCharacter.id);
                const meshEntry =
                  selectedResult?.imagePath && meshIndex
                    ? meshIndex.entries.find((entry) => entry.imagePath === selectedResult.imagePath)
                    : undefined;
                const meshPath = meshEntry?.meshPath;
                const selectedImagePath = getSelectedImagePath(selectedCharacter.id) || selectedResult?.imagePath;
                const selectedImageKey = normalizeImageKey(selectedImagePath);
                const stickerEntriesForImage = allowStickers
                  ? characterResults.filter(
                      (entry) =>
                        (entry.stickerHexPath || entry.stickerPath) &&
                        (entry.imagePath === selectedImagePath ||
                          normalizeImageKey(entry.imagePath) === selectedImageKey)
                    )
                  : [];
                const stickerEntriesForCharacter = allowStickers
                  ? characterResults.filter((entry) => entry.stickerHexPath || entry.stickerPath)
                  : [];
                const stickerEntries = allowStickers
                  ? stickerEntriesForImage.length > 0
                    ? stickerEntriesForImage
                    : stickerEntriesForCharacter
                  : [];
                const isUpgradeEntry = (entry: GenerationResult) =>
                  Boolean(entry.stickerSourcePath) ||
                  Boolean(entry.stickerVariantTag?.startsWith("upgrade-"));
                const upgradedStickerEntries = stickerEntries.filter(isUpgradeEntry);
                const displayStickerEntries =
                  upgradedStickerEntries.length > 0 ? upgradedStickerEntries : stickerEntries;
                const defaultSticker = allowStickers
                  ? defaultStickerByCharacter.get(selectedCharacter.id)
                  : null;
                const defaultStickerPath = normalizePath(
                  defaultSticker?.stickerHexPath ?? defaultSticker?.stickerPath
                );
                const defaultStickerEntry = defaultStickerPath
                  ? displayStickerEntries.find(
                      (entry) =>
                        normalizePath(entry.stickerHexPath || entry.stickerPath) === defaultStickerPath
                    ) ?? null
                  : null;
                const selectedStickerEntry = allowStickers
                  ? defaultStickerEntry ??
                    (selectedResult &&
                    (selectedResult.stickerHexPath || selectedResult.stickerPath) &&
                    displayStickerEntries.some((entry) => entry.timestamp === selectedResult.timestamp)
                      ? selectedResult
                      : displayStickerEntries[0] ?? null)
                  : null;
                const stickerPath = selectedStickerEntry?.stickerHexPath || selectedStickerEntry?.stickerPath;
                const isDefaultSticker = Boolean(
                  defaultStickerPath && normalizePath(stickerPath) === defaultStickerPath
                );
                const hasSticker = allowStickers && Boolean(stickerPath);
                const hasImage = Boolean(selectedResult?.imagePath && !selectedResult?.imageMissing);
                const hasMesh = Boolean(meshPath);
                const showGenerationSpinner =
                  !hasImage &&
                  !hasSticker &&
                  (status.stage === "generating" ||
                    status.stage === "orchestrating" ||
                    (allowStickers && status.stage === "sticker"));
                const selectedStickerIsMiniLocal = Boolean(
                  selectedStickerEntry &&
                    (selectedStickerEntry.stickerTier === "mini" ||
                      selectedStickerEntry.stickerTier === "local" ||
                      selectedStickerEntry.stickerModel === "gpt-image-1-mini" ||
                      isLocalModel(selectedStickerEntry.stickerModel))
                );
                const imageCount = characterResults.filter(
                  (entry) => entry.imagePath && !entry.imageMissing
                ).length;
                const stickerCount = allowStickers
                  ? characterResults.filter((entry) => entry.stickerPath || entry.stickerHexPath).length
                  : 0;
                const imageResults = characterResults.filter(
                  (entry) => entry.imagePath && !(entry.stickerHexPath || entry.stickerPath)
                );
                const availableModes: Array<"mesh" | "image" | "sticker"> = [
                  ...(hasMesh ? ["mesh"] as const : []),
                  ...(hasImage ? ["image"] as const : []),
                  ...(hasSticker ? ["sticker"] as const : []),
                ];
                const preferredMode = hasMesh
                  ? "mesh"
                  : hasImage
                  ? "image"
                  : allowStickers
                  ? "sticker"
                  : "image";
                const selectedMode = previewModeByCharacter.get(selectedCharacter.id);
                const previewMode = selectedMode && availableModes.includes(selectedMode)
                  ? selectedMode
                  : preferredMode;
                const isDefaultMesh = Boolean(meshEntry?.isDefault);

                return (
                  <div className="asset-image-gen__preview-with-cards">
                    {/* Column 1: Large Preview Area - Show 3D mesh if exists, image as thumbnail */}
                    <div className="asset-image-gen__preview-area">
                      {availableModes.length > 1 && (
                        <div className="asset-image-gen__preview-toolbar">
                          <div className="asset-image-gen__preview-meta">
                            <span className="asset-image-gen__preview-tag">View</span>
                          </div>
                          <div className="asset-image-gen__mesh-actions">
                            <div className="asset-image-gen__preview-switch">
                              {availableModes.map((mode) => (
                                <button
                                  key={mode}
                                  className={`asset-image-gen__btn asset-image-gen__btn--compact ${
                                    previewMode === mode ? "asset-image-gen__btn--primary" : ""
                                  }`}
                                  onClick={() => {
                                    setPreviewModeByCharacter((prev) => {
                                      const next = new Map(prev);
                                      next.set(selectedCharacter.id, mode);
                                      return next;
                                    });
                                  }}
                                >
                                  {mode === "mesh" ? "Mesh" : mode === "sticker" ? "Sticker" : "Image"}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                      {previewMode === "mesh" && meshPath ? (
                        <>
                          <GLBViewer
                            src={convertFileSrc(meshPath)}
                            className="asset-image-gen__glb-viewer"
                          />
                          <div className="asset-image-gen__preview-meta">
                            3D Mesh: {meshPath}
                            {isDefaultMesh && (
                              <span className="asset-image-gen__mesh-badge default" style={{ marginLeft: 8 }}>
                                Default
                              </span>
                            )}
                          </div>
                          {!isDefaultMesh && meshEntry && (
                            <button
                              className="asset-image-gen__btn asset-image-gen__btn--primary"
                              onClick={async () => {
                                try {
                                  const result = await invoke<CommandResult<StandeeMeshIndex>>(
                                    "set_default_standee_mesh",
                                    {
                                      characterId: selectedCharacter.id,
                                      imagePath: meshEntry.imagePath,
                                    }
                                  );
                                  if (result.ok && result.data) {
                                    setMeshIndexByCharacter((prev) => {
                                      const next = new Map(prev);
                                      next.set(selectedCharacter.id, result.data!);
                                      return next;
                                    });
                                  }
                                } catch (err) {
                                  showMeshToast(
                                    "Default mesh failed",
                                    err instanceof Error ? err.message : String(err),
                                    "critical"
                                  );
                                }
                              }}
                            >
                              Set Default Mesh
                            </button>
                          )}
                          {meshEntry && (
                            <button
                              className="asset-image-gen__btn asset-image-gen__btn--danger"
                              onClick={() => {
                                setDeleteModal({
                                  kind: "mesh",
                                  target:
                                    selectedResult ?? {
                                      characterId: selectedCharacter.id,
                                      success: true,
                                      imagePath: meshEntry.imagePath,
                                      timestamp: new Date().toISOString(),
                                    },
                                });
                              }}
                            >
                              Delete Mesh
                            </button>
                          )}
                        </>
                      ) : previewMode === "sticker" ? (
                        <div className="asset-image-gen__sticker-preview">
                          {showGenerationSpinner && (
                            <div className="asset-image-gen__preview-loading asset-image-gen__preview-loading--overlay">
                              <div className="asset-image-gen__spinner" />
                              <span>
                                {status.stage === "orchestrating"
                                  ? "Crafting prompt with GPT-5.2..."
                                  : status.stage === "sticker"
                                  ? "Generating stickers..."
                                  : "Generating image..."}
                              </span>
                            </div>
                          )}
                          <div className="asset-image-gen__sticker-preview-grid">
                            {displayStickerEntries.length > 0 ? (
                              displayStickerEntries.map((entry) => {
                                const thumb = entry.stickerHexPath || entry.stickerPath || "";
                                const isSelected = entry.timestamp === selectedStickerEntry?.timestamp;
                                const isUpgrade =
                                  Boolean(entry.stickerSourcePath) ||
                                  Boolean(entry.stickerVariantTag?.startsWith("upgrade-"));
                                const isLocal = entry.stickerTier === "local" || isLocalModel(entry.stickerModel);
                                const tierLabel = isLocal ? "LOCAL" : isLowTierSticker(entry) ? "LOW" : "HIGH";
                                return (
                                  <button
                                    key={entry.timestamp}
                                    className={`asset-image-gen__sticker-preview-card ${isSelected ? "selected" : ""}`}
                                    type="button"
                                    onClick={() => {
                                      const targetIndex = characterResults.findIndex(
                                        (item) => item.timestamp === entry.timestamp
                                      );
                                      if (targetIndex >= 0) {
                                        setSelectedImageIndex((prev) => {
                                          const next = new Map(prev);
                                          next.set(selectedCharacter.id, targetIndex);
                                          return next;
                                        });
                                      }
                                    }}
                                  >
                                    <img src={convertFileSrc(thumb)} alt="Sticker thumbnail" />
                                    <div className="asset-image-gen__sticker-preview-meta">
                                      <span>{tierLabel}</span>
                                      {entry.stickerModel && <span>{entry.stickerModel}</span>}
                                      {isUpgrade && (
                                        <span
                                          className="asset-image-gen__badge asset-image-gen__badge--upgrade"
                                          title="Upgraded sticker"
                                          role="img"
                                          aria-label="Upgraded sticker"
                                        />
                                      )}
                                      <span>{entry.stickerVariantTag || "base"}</span>
                                    </div>
                                  </button>
                                );
                              })
                            ) : (
                              <div className="asset-image-gen__preview-empty">
                                <div className="asset-image-gen__preview-empty-icon">◇</div>
                                <p>No stickers yet</p>
                                <span>Use Stickers or Variants to generate stickers</span>
                              </div>
                            )}
                          </div>
                          <div className="asset-image-gen__sticker-preview-main">
                            {stickerPath ? (
                              <>
                                <img src={convertFileSrc(stickerPath)} alt={`${selectedCharacter.name} sticker`} />
                                <div className="asset-image-gen__preview-meta">
                                  Sticker preview
                                  {isDefaultSticker && (
                                    <span className="asset-image-gen__mesh-badge default" style={{ marginLeft: 8 }}>
                                      Default
                                    </span>
                                  )}
                                  {(selectedStickerEntry?.stickerSourcePath ||
                                    selectedStickerEntry?.stickerVariantTag?.startsWith("upgrade-")) && (
                                    <span
                                      className="asset-image-gen__badge asset-image-gen__badge--upgrade"
                                      title="Upgraded sticker"
                                      role="img"
                                      aria-label="Upgraded sticker"
                                      style={{ marginLeft: 8 }}
                                    />
                                  )}
                                  {selectedStickerEntry?.stickerVariantTag && ` • ${selectedStickerEntry.stickerVariantTag}`}
                                </div>
                                <div className="asset-image-gen__sticker-preview-actions">
                                  {!isDefaultSticker && (
                                    <button
                                      className="asset-image-gen__btn asset-image-gen__btn--primary"
                                      onClick={async () => {
                                        if (!selectedStickerEntry || !stickerPath) return;
                                        try {
                                          const result = await invoke<CommandResult<DefaultStickerRecord>>(
                                            "set_default_standee_sticker",
                                            {
                                              characterId: selectedCharacter.id,
                                              stickerPath:
                                                selectedStickerEntry.stickerPath ??
                                                selectedStickerEntry.stickerHexPath ??
                                                stickerPath,
                                              stickerHexPath: selectedStickerEntry.stickerHexPath ?? null,
                                              imagePath: selectedStickerEntry.imagePath ?? null,
                                            }
                                          );
                                          if (result.ok && result.data) {
                                            setDefaultStickerByCharacter((prev) => {
                                              const next = new Map(prev);
                                              next.set(selectedCharacter.id, result.data!);
                                              return next;
                                            });
                                          }
                                        } catch (err) {
                                          showMeshToast(
                                            "Default sticker failed",
                                            err instanceof Error ? err.message : String(err),
                                            "critical"
                                          );
                                        }
                                      }}
                                      disabled={isGenerating || !selectedStickerEntry}
                                    >
                                      Set Default Sticker
                                    </button>
                                  )}
                                  <button
                                    className="asset-image-gen__btn"
                                    onClick={() => handleUpgradeSticker(selectedStickerEntry ?? undefined)}
                                    disabled={isGenerating || !selectedStickerEntry || !selectedStickerIsMiniLocal}
                                    title={
                                      selectedStickerIsMiniLocal
                                        ? "Upgrade selected sticker"
                                        : "Select a low-quality sticker to upgrade"
                                    }
                                  >
                                    Upgrade Sticker
                                  </button>
                                  <button
                                    className="asset-image-gen__btn asset-image-gen__btn--danger"
                                    onClick={() => handleDeleteSticker(selectedStickerEntry ?? undefined)}
                                    disabled={isGenerating || !selectedStickerEntry}
                                  >
                                    Delete Sticker
                                  </button>
                                </div>
                              </>
                            ) : (
                              <div className="asset-image-gen__preview-empty">
                                <div className="asset-image-gen__preview-empty-icon">◇</div>
                                <p>No sticker selected</p>
                                <span>Select a sticker above</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ) : hasImage && selectedResult?.imagePath ? (
                        <>
                          <div className="asset-image-gen__preview-image">
                            <img src={convertFileSrc(selectedResult.imagePath)} alt={selectedCharacter.name} />
                            <div className="asset-image-gen__preview-meta">
                              Generated {new Date(selectedResult.timestamp).toLocaleTimeString()}
                              {characterResults.length > 1 && ` • ${currentIndex + 1} of ${characterResults.length}`}
                              {selectedResult.imageModel && ` • ${selectedResult.imageModel}`}
                              {selectedResult.imageTier && ` • ${selectedResult.imageTier.toUpperCase()}`}
                              {(() => {
                                const defaultImage = defaultImageByCharacter.get(selectedCharacter.id);
                                const isDefault = defaultImage?.imagePath === selectedResult.imagePath;
                                return isDefault ? (
                                  <span className="asset-image-gen__mesh-badge default" style={{ marginLeft: 8 }}>
                                    Default
                                  </span>
                                ) : null;
                              })()}
                            </div>
                          </div>
                          {(() => {
                            const defaultImage = defaultImageByCharacter.get(selectedCharacter.id);
                            const isDefault = defaultImage?.imagePath === selectedResult.imagePath;
                            return !isDefault ? (
                              <button
                                className="asset-image-gen__btn asset-image-gen__btn--primary"
                                onClick={async () => {
                                  try {
                                    const result = await invoke<CommandResult<DefaultImageRecord>>(
                                      "set_default_standee_image",
                                      {
                                        characterId: selectedCharacter.id,
                                        imagePath: selectedResult.imagePath,
                                      }
                                    );
                                    if (result.ok && result.data) {
                                      setDefaultImageByCharacter((prev) => {
                                        const next = new Map(prev);
                                        next.set(selectedCharacter.id, result.data!);
                                        return next;
                                      });
                                    }
                                  } catch (err) {
                                    console.error("Failed to set default image:", err);
                                  }
                                }}
                              >
                                Set Default Image
                              </button>
                            ) : null;
                          })()}
                        </>
                      ) : status.stage === "generating" ||
                        status.stage === "orchestrating" ||
                        status.stage === "sticker" ? (
                        <div className="asset-image-gen__preview-loading">
                          <div className="asset-image-gen__spinner" />
                          <span>
                            {status.stage === "orchestrating"
                              ? "Crafting prompt with GPT-5.2..."
                              : status.stage === "sticker"
                              ? "Generating stickers..."
                              : "Generating image..."}
                          </span>
                        </div>
                      ) : (
                        <div className="asset-image-gen__preview-empty">
                          <div className="asset-image-gen__preview-empty-icon">◇</div>
                          <p>No image generated yet</p>
                          <span>Use Image or Full Pipeline to generate assets</span>
                        </div>
                      )}
                    </div>

                    {/* Column 2: Card Grid */}
                    {imageResults.length > 0 ? (
                      <div className="asset-image-gen__card-grid">
                        {imageResults.map((result, idx) => {
                          const cardImageKey = normalizeImageKey(result.imagePath);
                          const cardStickerEntries = allowStickers
                            ? characterResults.filter(
                                (entry) =>
                                  (entry.stickerHexPath || entry.stickerPath) &&
                                  (entry.imagePath === result.imagePath ||
                                    normalizeImageKey(entry.imagePath) === cardImageKey)
                              )
                            : [];
                          const characterStickerEntries = allowStickers
                            ? characterResults.filter((entry) => entry.stickerHexPath || entry.stickerPath)
                            : [];
                          const fallbackStickerEntries = allowStickers
                            ? cardStickerEntries.length > 0
                              ? cardStickerEntries
                              : imageResults.length === 1
                              ? characterStickerEntries
                              : []
                            : [];
                          const hasSticker = allowStickers && fallbackStickerEntries.length > 0;
                          const stickerDeleteTarget = fallbackStickerEntries[0];
                          const showImage = Boolean(result.imagePath && !result.imageMissing);
                          const isSelectedCard = result.imagePath === selectedImagePath;
                          const isViewingStickers =
                            allowStickers && previewMode === "sticker" && result.imagePath === selectedImagePath;
                          const targetIndex = characterResults.findIndex(
                            (entry) => entry.timestamp === result.timestamp
                          );
                          return (
                            <div
                              key={result.timestamp}
                              className={`asset-image-gen__image-card ${isSelectedCard ? "selected" : ""}`}
                              onClick={() => {
                                if (targetIndex >= 0) {
                                  setSelectedImageIndex((prev) => {
                                    const next = new Map(prev);
                                    next.set(selectedCharacter.id, targetIndex);
                                    return next;
                                  });
                                }
                                setPreviewModeByCharacter((prev) => {
                                  const next = new Map(prev);
                                  next.set(selectedCharacter.id, "image");
                                  return next;
                                });
                              }}
                            >
                              {showImage && result.imagePath ? (
                                <img
                                  src={convertFileSrc(result.imagePath)}
                                  alt={`${selectedCharacter.name} #${idx + 1}`}
                                />
                              ) : (
                                <div className="asset-image-gen__image-card-placeholder">◇</div>
                              )}
                              {meshIndex?.entries?.some((entry) => entry.imagePath === result.imagePath) && (
                                <span className="asset-image-gen__mesh-badge" style={{ position: "absolute", top: 8, left: 8 }}>
                                  3D
                                </span>
                              )}
                              {hasSticker && (
                                <button
                                  className="asset-image-gen__sticker-button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (targetIndex >= 0) {
                                      setSelectedImageIndex((prev) => {
                                        const next = new Map(prev);
                                        next.set(selectedCharacter.id, targetIndex);
                                        return next;
                                      });
                                    }
                                    setPreviewModeByCharacter((prev) => {
                                      const next = new Map(prev);
                                      next.set(selectedCharacter.id, isViewingStickers ? "image" : "sticker");
                                      return next;
                                    });
                                  }}
                                  title={isViewingStickers ? "View image" : "View stickers for this image"}
                                >
                                  {isViewingStickers ? "View Image" : "View Stickers"}
                                </button>
                              )}
                              {allowStickers && (result.stickerTier || result.stickerModel) && (
                                <span className="asset-image-gen__mesh-badge" style={{ position: "absolute", top: 8, right: 8 }}>
                                  {result.stickerTier === "local" || isLocalModel(result.stickerModel)
                                    ? "LOCAL"
                                    : isLowTierSticker(result)
                                    ? "MINI"
                                    : "FINAL"}
                                </span>
                              )}
                              {(() => {
                                const hasDefaultMesh = meshIndex?.entries?.some(
                                  (entry) => entry.imagePath === result.imagePath && entry.isDefault
                                );
                                const defaultImage = defaultImageByCharacter.get(selectedCharacter.id);
                                const isDefaultImage = defaultImage?.imagePath === result.imagePath;
                                return (hasDefaultMesh || isDefaultImage) ? (
                                  <span className="asset-image-gen__mesh-badge default" style={{ position: "absolute", top: 32, right: 8 }}>
                                    Default
                                  </span>
                                ) : null;
                              })()}
                              <div className="asset-image-gen__image-card-time">
                                {new Date(result.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </div>
                              <button
                                className="asset-image-gen__image-card-delete"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (showImage && result.imagePath) {
                                    setDeleteModal({ kind: "image", target: result });
                                    return;
                                  }
                                  if (hasSticker && stickerDeleteTarget) {
                                    setDeleteModal({ kind: "sticker", target: stickerDeleteTarget });
                                  }
                                }}
                                title={showImage ? "Delete image" : "Delete sticker"}
                              >
                                ×
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="asset-image-gen__card-grid" style={{ minHeight: 200, alignContent: 'center', justifyContent: 'center' }}>
                        <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: '#64748b', fontSize: 12 }}>
                          No images yet
                        </div>
                      </div>
                    )}

                    {/* Column 3: Vertical Data */}
                    <div className="asset-image-gen__data-column">
                      {/* Prompt Section - at top */}
                      <div className="asset-image-gen__data-section asset-image-gen__prompt-inline">
                        <div className="asset-image-gen__prompt-header">
                          <h4>Prompt</h4>
                          {promptHistory.filter(h => h.characterId === selectedCharacter.id).length > 0 && (
                            <button
                              className="asset-image-gen__history-btn"
                              onClick={() => setShowHistory(true)}
                              title="View prompt history"
                            >
                              ⟲
                            </button>
                          )}
                        </div>
                        {(() => {
                          const currentPrompt = editedPrompts.get(selectedCharacter.id) || status.prompt;
                          if (status.stage === "orchestrating") {
                            return (
                              <div className="asset-image-gen__prompt-loading">
                                <div className="asset-image-gen__spinner asset-image-gen__spinner--sm" />
                                <span>Crafting prompt with GPT-5.2...</span>
                              </div>
                            );
                          }
                          if (currentPrompt) {
                            try {
                              const parsed = JSON.parse(currentPrompt);
                              // Show synopsis - subject + style + pose
                              const synopsis = [parsed.subject, parsed.style, parsed.pose].filter(Boolean).join(' • ');
                              return (
                                <div
                                  className="asset-image-gen__prompt-synopsis"
                                  onClick={() => setShowPromptDetail(true)}
                                  title="Click to view/edit full prompt"
                                >
                                  <span className="asset-image-gen__prompt-synopsis-text">
                                    {synopsis || currentPrompt.slice(0, 100)}
                                  </span>
                                  <span className="asset-image-gen__prompt-synopsis-expand">View Details →</span>
                                </div>
                              );
                            } catch {
                              return (
                                <div
                                  className="asset-image-gen__prompt-synopsis"
                                  onClick={() => setShowPromptDetail(true)}
                                  title="Click to view/edit full prompt"
                                >
                                  <span className="asset-image-gen__prompt-synopsis-text">
                                    {currentPrompt.slice(0, 100)}...
                                  </span>
                                  <span className="asset-image-gen__prompt-synopsis-expand">View Details →</span>
                                </div>
                              );
                            }
                          }
                          return (
                            <div className="asset-image-gen__prompt-cta">
                              <span>No prompt generated yet</span>
                              <button
                                className="asset-image-gen__btn"
                                onClick={handleGeneratePrompt}
                                disabled={isGenerating || (!codexAvailable && !selectedIsBuilding)}
                              >
                                Generate Prompt
                              </button>
                            </div>
                          );
                        })()}
                      </div>

                      <div className="asset-image-gen__data-section">
                        <h4>Asset Type</h4>
                        <div className="asset-image-gen__data-value">
                          {selectedIsBuilding ? "Building" : "Character"}
                        </div>
                      </div>

                      <div className="asset-image-gen__data-section">
                        <h4>Archetype</h4>
                        <div className="asset-image-gen__data-value">{selectedCharacter.archetype}</div>
                      </div>

                      <div className="asset-image-gen__data-section">
                        <h4>Description</h4>
                        <div className="asset-image-gen__data-value">{selectedCharacter.description}</div>
                      </div>

                      <div className="asset-image-gen__data-section">
                        <h4>Colors</h4>
                        <div className="asset-image-gen__data-tags">
                          {selectedCharacter.accentColors.map((color, i) => (
                            <span key={i} className="asset-image-gen__data-tag">{color}</span>
                          ))}
                        </div>
                      </div>

                      <div className="asset-image-gen__data-section">
                        <h4>Props</h4>
                        <div className="asset-image-gen__data-tags">
                          {selectedCharacter.props.map((prop, i) => (
                            <span key={i} className="asset-image-gen__data-tag">{prop}</span>
                          ))}
                        </div>
                      </div>

                      {!selectedIsBuilding && (
                        <>
                          <div className="asset-image-gen__data-section">
                            <h4>Pose</h4>
                            <div className="asset-image-gen__data-value">{selectedCharacter.pose}</div>
                          </div>

                          <div className="asset-image-gen__data-section">
                            <h4>Expression</h4>
                            <div className="asset-image-gen__data-value">{selectedCharacter.expression}</div>
                          </div>

                          <div className="asset-image-gen__data-section">
                            <h4>Clothing</h4>
                            <div className="asset-image-gen__data-value">{selectedCharacter.clothing}</div>
                          </div>

                          <div className="asset-image-gen__data-section">
                            <h4>Hair</h4>
                            <div className="asset-image-gen__data-value">{selectedCharacter.hair}</div>
                          </div>
                        </>
                      )}

                      {characterResults.length > 0 && (
                        <div className="asset-image-gen__data-section">
                          <h4>Generated</h4>
                          <div className="asset-image-gen__data-value">
                            {imageCount} image{imageCount !== 1 ? 's' : ''}
                            {allowStickers &&
                              stickerCount > 0 &&
                              ` • ${stickerCount} sticker${stickerCount !== 1 ? 's' : ''}`}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

            </div>
          ) : (
            <div className="asset-image-gen__empty-state">
              <div className="asset-image-gen__empty-icon">◇</div>
              <p>Select an asset</p>
              <span>Choose an asset from the list to view details and generate standees</span>
            </div>
          )}

          {/* Mini Log Footer */}
          {logs.length > 0 && (
            <div className="asset-image-gen__log-footer">
              <span className="asset-image-gen__log-latest">{logs[logs.length - 1]}</span>
            </div>
          )}
        </main>
      </div>

      {/* Prompt History Modal */}
      {showHistory && selectedCharacter && (
        <div className="asset-image-gen__modal-overlay" onClick={() => setShowHistory(false)}>
          <div className="asset-image-gen__modal asset-image-gen__modal--history" onClick={(e) => e.stopPropagation()}>
            <div className="asset-image-gen__modal-header">
              <h3>Prompt History</h3>
              <span className="asset-image-gen__modal-subtitle">{selectedCharacter.name}</span>
              <button className="asset-image-gen__modal-close" onClick={() => setShowHistory(false)}>×</button>
            </div>
            <div className="asset-image-gen__modal-content">
              <div className="asset-image-gen__history-grid">
                {promptHistory
                  .filter(h => h.characterId === selectedCharacter.id)
                  .slice(0, 12)
                  .map((entry) => {
                    let parsed: Record<string, string> | null = null;
                    try {
                      parsed = JSON.parse(entry.prompt);
                    } catch {
                      // Not JSON
                    }
                    return (
                      <div key={entry.id} className="asset-image-gen__history-card">
                        <div className="asset-image-gen__history-card-header">
                          <span className="asset-image-gen__history-card-date">
                            {new Date(entry.createdAt).toLocaleDateString()}
                          </span>
                          <span className="asset-image-gen__history-card-time">
                            {new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {entry.wasEdited && (
                            <span className="asset-image-gen__history-card-badge">edited</span>
                          )}
                        </div>
                        <div className="asset-image-gen__history-card-content">
                          {parsed ? (
                            <>
                              {parsed.subject && (
                                <p className="asset-image-gen__history-card-subject">{parsed.subject}</p>
                              )}
                              <div className="asset-image-gen__history-card-tags">
                                {parsed.style && <span className="tag tag--style">{parsed.style}</span>}
                                {parsed.pose && <span className="tag tag--pose">{parsed.pose}</span>}
                                {parsed.mood && <span className="tag tag--mood">{parsed.mood}</span>}
                              </div>
                            </>
                          ) : (
                            <p className="asset-image-gen__history-card-subject">{entry.prompt.slice(0, 120)}...</p>
                          )}
                        </div>
                        <button
                          className="asset-image-gen__history-card-restore"
                          onClick={() => {
                            setEditedPrompts((prev) => {
                              const next = new Map(prev);
                              next.set(selectedCharacter.id, entry.prompt);
                              return next;
                            });
                            setGenerationStatuses((prev) => {
                              const next = new Map(prev);
                              next.set(selectedCharacter.id, {
                                characterId: selectedCharacter.id,
                                stage: "complete",
                                prompt: entry.prompt,
                              });
                              return next;
                            });
                            addLog(`Restored prompt from ${new Date(entry.createdAt).toLocaleString()}`);
                            setShowHistory(false);
                          }}
                        >
                          Use This Prompt
                        </button>
                      </div>
                    );
                  })}
              </div>
              {promptHistory.filter(h => h.characterId === selectedCharacter.id).length === 0 && (
                <div className="asset-image-gen__history-empty">
                  <span>No prompt history yet</span>
                  <p>Generate prompts for this character to see them here</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sticker Gallery Modal */}
      {showStickerGallery && selectedCharacter && allowStickers && (
        <div className="asset-image-gen__modal-overlay" onClick={() => setShowStickerGallery(false)}>
          <div className="asset-image-gen__modal asset-image-gen__modal--stickers" onClick={(e) => e.stopPropagation()}>
            <div className="asset-image-gen__modal-header">
              <h3>Sticker Gallery</h3>
              <span className="asset-image-gen__modal-subtitle">{selectedCharacter.name}</span>
              <button
                className="asset-image-gen__modal-close"
                onClick={() => setShowStickerGallery(false)}
              >
                ×
              </button>
            </div>
            <div className="asset-image-gen__modal-content">
              <div className="asset-image-gen__sticker-grid">
                {results
                  .filter((entry) =>
                    entry.characterId === selectedCharacter.id &&
                    (entry.stickerHexPath || entry.stickerPath) &&
                    (!stickerGalleryImagePath || entry.imagePath === stickerGalleryImagePath)
                  )
                  .filter((entry) => {
                    const isUpgrade =
                      Boolean(entry.stickerSourcePath) ||
                      Boolean(entry.stickerVariantTag?.startsWith("upgrade-"));
                    const hasUpgrade = results.some(
                      (candidate) =>
                        candidate.characterId === selectedCharacter.id &&
                        candidate.imagePath === entry.imagePath &&
                        (candidate.stickerHexPath || candidate.stickerPath) &&
                        (Boolean(candidate.stickerSourcePath) ||
                          Boolean(candidate.stickerVariantTag?.startsWith("upgrade-")))
                    );
                    if (hasUpgrade && !isUpgrade) {
                      return false;
                    }
                    return true;
                  })
                  .sort((a, b) => (a.timestamp > b.timestamp ? -1 : 1))
                  .map((entry) => {
                    const stickerPath = entry.stickerHexPath || entry.stickerPath || "";
                    const isUpgrade =
                      Boolean(entry.stickerSourcePath) ||
                      Boolean(entry.stickerVariantTag?.startsWith("upgrade-"));
                    return (
                      <button
                        key={entry.timestamp}
                        className="asset-image-gen__sticker-card"
                        onClick={() => {
                          const idx = getRenderableResults(selectedCharacter.id).findIndex(
                            (result) => result.timestamp === entry.timestamp
                          );
                          if (idx >= 0) {
                            setSelectedImageIndex((prev) => {
                              const next = new Map(prev);
                              next.set(selectedCharacter.id, idx);
                              return next;
                            });
                          }
                          setPreviewModeByCharacter((prev) => {
                            const next = new Map(prev);
                            next.set(selectedCharacter.id, "sticker");
                            return next;
                          });
                          setShowStickerGallery(false);
                        }}
                        title={`Sticker ${entry.stickerVariantTag || ""}`.trim()}
                      >
                        <img src={convertFileSrc(stickerPath)} alt="Sticker preview" />
                        <div className="asset-image-gen__sticker-meta">
                          <span>
                            {entry.stickerTier === "local" || isLocalModel(entry.stickerModel)
                              ? "LOCAL"
                              : isLowTierSticker(entry)
                              ? "MINI"
                              : "FINAL"}
                          </span>
                          {isUpgrade && (
                            <span
                              className="asset-image-gen__badge asset-image-gen__badge--upgrade"
                              title="Upgraded sticker"
                              role="img"
                              aria-label="Upgraded sticker"
                            />
                          )}
                          <span>{entry.stickerVariantTag || "base"}</span>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pipeline Step Confirmation Modal */}
      {pipelineConfirm && selectedCharacter && (
        <div className="asset-image-gen__modal-overlay" onClick={() => setPipelineConfirm(null)}>
          <div className="asset-image-gen__modal asset-image-gen__modal--confirm" onClick={(e) => e.stopPropagation()}>
            <div className="asset-image-gen__modal-header">
              <h3>Generate {PIPELINE_STEP_LABELS[pipelineConfirm.step]}</h3>
              <button className="asset-image-gen__modal-close" onClick={() => setPipelineConfirm(null)}>
                ×
              </button>
            </div>
            <div className="asset-image-gen__modal-content">
              <p>
                Do you want to generate only{" "}
                <strong>{PIPELINE_STEP_LABELS[pipelineConfirm.step]}</strong> using existing assets,
                or run the pipeline up to{" "}
                <strong>{PIPELINE_STEP_LABELS[pipelineConfirm.step]}</strong>?
              </p>
              <div className="asset-image-gen__modal-subtitle">
                Pipeline: {PIPELINE_FLOW_LABELS[pipelineConfirm.step].join(" → ")}
              </div>
            </div>
            <div className="asset-image-gen__modal-footer">
              <button className="asset-image-gen__btn" onClick={() => setPipelineConfirm(null)}>
                Cancel
              </button>
              <button
                className="asset-image-gen__btn"
                onClick={async () => {
                  const step = pipelineConfirm.step;
                  const count = step === "image" ? imageGenCount : 1;
                  setPipelineConfirm(null);
                  // Use queue system for image generation (non-blocking)
                  if (step === "image") {
                    await handleQueueImageGeneration(imageBackend, count);
                  } else {
                    await handlePipelineOnlyStep(step, imageBackend, count);
                  }
                }}
              >
                Only {PIPELINE_STEP_LABELS[pipelineConfirm.step]}
                {pipelineConfirm.step === "image" && imageGenCount > 1 && ` (${imageGenCount}x)`}
              </button>
              <button
                className="asset-image-gen__btn asset-image-gen__btn--primary"
                onClick={async () => {
                  const step = pipelineConfirm.step;
                  setPipelineConfirm(null);
                  await runPipelineToStep(step, imageBackend, false);
                }}
              >
                Run to {PIPELINE_STEP_LABELS[pipelineConfirm.step]}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal && selectedCharacter && (
        <div className="asset-image-gen__modal-overlay" onClick={() => setDeleteModal(null)}>
          <div className="asset-image-gen__modal asset-image-gen__modal--confirm" onClick={(e) => e.stopPropagation()}>
            <div className="asset-image-gen__modal-header">
              <h3>
                {deleteModal.kind === "image"
                  ? "Delete Image"
                  : deleteModal.kind === "sticker"
                  ? "Delete Sticker"
                  : "Delete Mesh"}
              </h3>
              <button className="asset-image-gen__modal-close" onClick={() => setDeleteModal(null)}>
                ×
              </button>
            </div>
            <div className="asset-image-gen__modal-content">
              {deleteModal.kind === "image" && (
                <p>
                  This removes the image file. Any stickers for this image will remain available.
                </p>
              )}
              {deleteModal.kind === "sticker" && (
                <p>
                  Choose how far you want to downgrade.
                </p>
              )}
              {deleteModal.kind === "mesh" && (
                <p>
                  This removes the mesh for this image.
                </p>
              )}
            </div>
            <div className="asset-image-gen__modal-footer">
              <button className="asset-image-gen__btn" onClick={() => setDeleteModal(null)}>
                Cancel
              </button>
              {deleteModal.kind === "image" && (
                <button
                  className="asset-image-gen__btn asset-image-gen__btn--danger"
                  onClick={async () => {
                    const target = deleteModal.target;
                    setDeleteModal(null);
                    if (target.imagePath) {
                      await handleDeleteImage(target);
                    }
                  }}
                >
                  Delete Image
                </button>
              )}
              {deleteModal.kind === "sticker" && (
                <>
                  {deleteModal.downgradeOptions?.includes("silver") && (
                    <button
                      className="asset-image-gen__btn"
                      onClick={async () => {
                        const target = deleteModal.target;
                        setDeleteModal(null);
                        await handleDeleteSticker(target, "silver");
                      }}
                    >
                      Downgrade to Silver
                    </button>
                  )}
                  <button
                    className="asset-image-gen__btn asset-image-gen__btn--danger"
                    onClick={async () => {
                      const target = deleteModal.target;
                      setDeleteModal(null);
                      await handleDeleteSticker(target, "none");
                    }}
                  >
                    Remove Stickers
                  </button>
                </>
              )}
              {deleteModal.kind === "mesh" && (
                <button
                  className="asset-image-gen__btn asset-image-gen__btn--danger"
                  onClick={async () => {
                    const target = deleteModal.target;
                    setDeleteModal(null);
                    await handleDeleteMesh(target);
                  }}
                >
                  Delete Mesh
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Prompt Detail Modal */}
      {showPromptDetail && selectedCharacter && (
        <div className="asset-image-gen__modal-overlay" onClick={() => setShowPromptDetail(false)}>
          <div className="asset-image-gen__modal asset-image-gen__modal--prompt" onClick={(e) => e.stopPropagation()}>
            <div className="asset-image-gen__modal-header">
              <h3>Prompt Details - {selectedCharacter.name}</h3>
              <button className="asset-image-gen__modal-close" onClick={() => setShowPromptDetail(false)}>×</button>
            </div>
            <div className="asset-image-gen__modal-content">
              {(() => {
                const currentPrompt = editedPrompts.get(selectedCharacter.id) || generationStatuses.get(selectedCharacter.id)?.prompt;
                if (!currentPrompt) return <p>No prompt available</p>;
                return (
                  <PromptPreview
                    prompt={currentPrompt}
                    onPromptChange={(newPrompt) => {
                      setEditedPrompts(prev => {
                        const next = new Map(prev);
                        next.set(selectedCharacter.id, newPrompt);
                        return next;
                      });
                    }}
                  />
                );
              })()}
            </div>
            <div className="asset-image-gen__modal-footer">
              <button className="asset-image-gen__btn" onClick={() => setShowPromptDetail(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Character Editor Modal */}
      {showPromptEditor && editingCharacter && (
        <CharacterEditorModal
          character={editingCharacter}
          onSave={handleSaveCharacter}
          onCancel={() => {
            setShowPromptEditor(false);
            setEditingCharacter(null);
          }}
        />
      )}

      {/* Quick Create Character Modal */}
      {showCreateCharacterModal && (
        <div className="admin-modal-overlay" onClick={closeCreateCharacterModal}>
          <div
            className="admin-modal asset-image-gen__editor-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="admin-modal__title">Add Asset</h2>
            <div className="asset-image-gen__editor-form">
              <div className="asset-image-gen__create-toggle">
                <button
                  className={`asset-image-gen__filter-btn ${
                    newAssetType === "character" ? "active" : ""
                  }`}
                  onClick={() => setNewAssetType("character")}
                  disabled={isCreatingCharacter}
                >
                  Character
                </button>
                <button
                  className={`asset-image-gen__filter-btn ${
                    newAssetType === "building" ? "active" : ""
                  }`}
                  onClick={() => setNewAssetType("building")}
                  disabled={isCreatingCharacter}
                >
                  Building
                </button>
              </div>
              {newAssetType === "character" ? (
                <label>
                  Quick prompt
                  <input
                    type="text"
                    value={newCharacterPrompt}
                    onChange={(e) => setNewCharacterPrompt(e.target.value)}
                    placeholder='e.g. "crazy hobo"'
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleAddCharacter();
                      }
                    }}
                    disabled={isCreatingCharacter}
                  />
                </label>
              ) : (
                <>
                  <label>
                    Building name
                    <input
                      type="text"
                      value={newBuildingName}
                      onChange={(e) => setNewBuildingName(e.target.value)}
                      placeholder="e.g. Tech Clinic"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleAddCharacter();
                        }
                      }}
                      disabled={isCreatingCharacter}
                    />
                  </label>
                  <label>
                    Building type
                    <input
                      type="text"
                      value={newBuildingType}
                      onChange={(e) => setNewBuildingType(e.target.value)}
                      placeholder="e.g. clinic, market, data hub"
                      disabled={isCreatingCharacter}
                    />
                  </label>
                  <label>
                    Description
                    <textarea
                      value={newBuildingDescription}
                      onChange={(e) => setNewBuildingDescription(e.target.value)}
                      rows={3}
                      placeholder="Short description for the prompt (optional)"
                      disabled={isCreatingCharacter}
                    />
                  </label>
                </>
              )}
              {createCharacterError && (
                <p className="asset-image-gen__error">{createCharacterError}</p>
              )}
              <p className="asset-image-gen__hint">
                {newAssetType === "character"
                  ? "We’ll generate a full cyberpunk character profile automatically."
                  : "Building assets use the cyberpunk standee building prompt template."}
              </p>
              {isCreatingCharacter && (
                <div className="asset-image-gen__modal-loading">
                  <span className="asset-image-gen__spinner asset-image-gen__spinner--sm" />
                  <span>
                    {newAssetType === "character" ? "Generating character profile…" : "Creating building asset…"}
                  </span>
                </div>
              )}
            </div>
            <div className="admin-modal__actions">
              <button
                className="admin-btn"
                onClick={closeCreateCharacterModal}
                disabled={isCreatingCharacter}
              >
                Cancel
              </button>
              <button
                className="admin-btn admin-btn--primary"
                onClick={handleAddCharacter}
                disabled={
                  isCreatingCharacter ||
                  (newAssetType === "character" ? !newCharacterPrompt.trim() : !newBuildingName.trim())
                }
              >
                {isCreatingCharacter
                  ? "Working..."
                  : newAssetType === "character"
                    ? "Generate Character"
                    : "Create Building"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Prompt Preview Component
// =============================================================================

interface PromptPreviewProps {
  prompt: string;
  onPromptChange?: (newPrompt: string) => void;
}

function PromptPreview({ prompt, onPromptChange }: PromptPreviewProps) {
  const [viewMode, setViewMode] = useState<"tree" | "raw" | "text">("tree");
  const [localPrompt, setLocalPrompt] = useState(prompt);

  // Sync local state when prompt prop changes
  useEffect(() => {
    setLocalPrompt(prompt);
  }, [prompt]);

  const { parsed, structured, textVersion, isValid } = useMemo(() => {
    try {
      const parsed = JSON.parse(localPrompt);
      const structured = validateStructuredPrompt(parsed);
      const textVersion = structured ? structuredPromptToText(structured) : null;
      return { parsed, structured, textVersion, isValid: !!structured };
    } catch {
      return { parsed: null, structured: null, textVersion: null, isValid: false };
    }
  }, [localPrompt]);

  // Group attributes for better display
  const groupedData = useMemo(() => {
    if (!structured) return null;

    const primary: Record<string, string> = {};
    const secondary: Record<string, string | null> = {};
    const meta: Record<string, string> = {};

    // Meta fields
    if (structured._version) meta._version = structured._version;
    if (structured._character_id) meta._character_id = structured._character_id;
    if (structured._generated_at) meta._generated_at = structured._generated_at;

    // Primary fields
    PRIMARY_KEYS.forEach(key => {
      if (structured[key]) primary[key] = structured[key];
    });

    // Secondary fields (show null values too for visibility)
    SECONDARY_KEYS.forEach(key => {
      const val = structured[key as keyof StructuredImagePrompt];
      secondary[key] = val as string | null;
    });

    return { meta, primary, secondary };
  }, [structured]);

  const filledCount = structured
    ? ALL_PROMPT_KEYS.filter(k => structured[k as keyof StructuredImagePrompt]).length
    : 0;

  // Handle updates from tree editor
  const handleTreeUpdate = useCallback((section: "primary" | "secondary" | "meta") => {
    return (path: string[], value: unknown) => {
      if (!parsed) return;

      const key = path[0];
      const newParsed = { ...parsed, [key]: value };
      const newPrompt = JSON.stringify(newParsed);
      setLocalPrompt(newPrompt);
      onPromptChange?.(newPrompt);
    };
  }, [parsed, onPromptChange]);

  // Handle full prompt update (for grouped view, need to merge back)
  const handleGroupedUpdate = useCallback((section: "primary" | "secondary" | "meta", path: string[], value: unknown) => {
    if (!parsed) return;

    const key = path[0];
    const newParsed = { ...parsed, [key]: value };
    const newPrompt = JSON.stringify(newParsed);
    setLocalPrompt(newPrompt);
    onPromptChange?.(newPrompt);
  }, [parsed, onPromptChange]);

  const editable = !!onPromptChange;

  return (
    <div className="asset-image-gen__prompt-preview">
      <div className="asset-image-gen__prompt-header">
        <h3>
          Generated Prompt
          {isValid && (
            <span className="asset-image-gen__prompt-badge">
              {filledCount}/20 attributes
            </span>
          )}
          {editable && (
            <span className="asset-image-gen__prompt-badge asset-image-gen__prompt-badge--edit">
              editable
            </span>
          )}
        </h3>
        <div className="asset-image-gen__prompt-toggle">
          <button
            className={`admin-btn admin-btn--sm ${viewMode === "tree" ? "admin-btn--active" : ""}`}
            onClick={() => setViewMode("tree")}
          >
            Tree
          </button>
          <button
            className={`admin-btn admin-btn--sm ${viewMode === "text" ? "admin-btn--active" : ""}`}
            onClick={() => setViewMode("text")}
          >
            Text
          </button>
          <button
            className={`admin-btn admin-btn--sm ${viewMode === "raw" ? "admin-btn--active" : ""}`}
            onClick={() => setViewMode("raw")}
          >
            Raw
          </button>
        </div>
      </div>

      {viewMode === "tree" && groupedData ? (
        <div className="asset-image-gen__prompt-tree">
          <div className="asset-image-gen__prompt-section">
            <div className="asset-image-gen__prompt-section-header">Primary (Required)</div>
            <JsonTreeViewer
              data={groupedData.primary}
              editable={editable}
              onUpdate={(path, value) => handleGroupedUpdate("primary", path, value)}
            />
          </div>
          <div className="asset-image-gen__prompt-section">
            <div className="asset-image-gen__prompt-section-header">Secondary (Optional)</div>
            <JsonTreeViewer
              data={groupedData.secondary}
              editable={editable}
              onUpdate={(path, value) => handleGroupedUpdate("secondary", path, value)}
            />
          </div>
          <div className="asset-image-gen__prompt-section">
            <div className="asset-image-gen__prompt-section-header">Meta</div>
            <JsonTreeViewer data={groupedData.meta} editable={false} />
          </div>
        </div>
      ) : viewMode === "tree" ? (
        <div className="asset-image-gen__prompt-tree">
          <JsonTreeViewer
            data={parsed || parsePromptToStructure(localPrompt)}
            editable={editable}
            onUpdate={handleTreeUpdate("primary")}
          />
        </div>
      ) : viewMode === "text" && textVersion ? (
        <pre className="asset-image-gen__prompt-raw">{textVersion}</pre>
      ) : (
        <pre className="asset-image-gen__prompt-raw">{localPrompt}</pre>
      )}
    </div>
  );
}

// =============================================================================
// Character Editor Modal
// =============================================================================

interface CharacterEditorModalProps {
  character: CharacterSpec;
  onSave: (updated: CharacterSpec) => void;
  onCancel: () => void;
}

function CharacterEditorModal({ character, onSave, onCancel }: CharacterEditorModalProps) {
  const [form, setForm] = useState<CharacterSpec>({ ...character });
  const isBuilding = normalizeAssetType(form.assetType) === "building";

  const handleChange = (field: keyof CharacterSpec, value: string | string[]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleArrayChange = (field: "accentColors" | "props", value: string) => {
    const arr = value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    setForm((prev) => ({ ...prev, [field]: arr }));
  };

  return (
    <div className="admin-modal-overlay" onClick={onCancel}>
      <div className="admin-modal asset-image-gen__editor-modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="admin-modal__title">Edit Asset</h2>

        <div className="asset-image-gen__editor-form">
          <div className="asset-image-gen__editor-row">
            <label>
              Name
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleChange("name", e.target.value)}
              />
            </label>
            <label>
              ID
              <input type="text" value={form.id} disabled />
            </label>
          </div>
          <label>
            Asset Type
            <select
              value={normalizeAssetType(form.assetType)}
              onChange={(e) => handleChange("assetType", e.target.value)}
            >
              <option value="character">Character</option>
              <option value="building">Building</option>
            </select>
          </label>

          <label>
            Archetype
            <input
              type="text"
              value={form.archetype}
              onChange={(e) => handleChange("archetype", e.target.value)}
              placeholder="e.g. street medic netrunner"
            />
          </label>

          <label>
            Description
            <textarea
              value={form.description}
              onChange={(e) => handleChange("description", e.target.value)}
              rows={3}
            />
          </label>

          <label>
            Accent Colors (comma-separated)
            <input
              type="text"
              value={form.accentColors.join(", ")}
              onChange={(e) => handleArrayChange("accentColors", e.target.value)}
              placeholder="cyan, lime"
            />
          </label>

          <label>
            Props (comma-separated)
            <input
              type="text"
              value={form.props.join(", ")}
              onChange={(e) => handleArrayChange("props", e.target.value)}
              placeholder="glowing tool, holo tablet"
            />
          </label>

          {!isBuilding && (
            <>
              <label>
                Clothing
                <input
                  type="text"
                  value={form.clothing}
                  onChange={(e) => handleChange("clothing", e.target.value)}
                />
              </label>

              <label>
                Hair
                <input
                  type="text"
                  value={form.hair}
                  onChange={(e) => handleChange("hair", e.target.value)}
                />
              </label>

              <label>
                Pose
                <input
                  type="text"
                  value={form.pose}
                  onChange={(e) => handleChange("pose", e.target.value)}
                />
              </label>

              <label>
                Expression
                <input
                  type="text"
                  value={form.expression}
                  onChange={(e) => handleChange("expression", e.target.value)}
                />
              </label>
            </>
          )}
        </div>

        <div className="admin-modal__actions">
          <button className="admin-btn" onClick={onCancel}>
            Cancel
          </button>
          <button className="admin-btn admin-btn--primary" onClick={() => onSave(form)}>
            Save Asset
          </button>
        </div>
      </div>
    </div>
  );
}

export default AssetImageGenScreen;
