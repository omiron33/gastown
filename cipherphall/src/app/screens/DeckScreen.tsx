// src/app/screens/DeckScreen.tsx
// The Deck admin screen - Cyberdeck Browser & Image Generator

import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  CyberdeckRenderer,
  useDeckProgressionStore,
  CyberdeckClass,
  CyberdeckTier,
  DeckVariant,
  getTierDisplayName,
  getClassDisplayName,
  DECK_IMAGE_PROMPTS,
  buildDeckImagePrompt,
  DeckImagePrompt,
  DECK_IMAGE_STYLE_PREFIX,
} from "../deck/cyberdecks";
import { generateImage } from "../imageTo3d/openai";
import { ImageGenerationSettings } from "../imageTo3d/types";
import { applyBackendToSettings, loadImageGenBackend, saveImageGenBackend, ImageGenBackend } from "../imageTo3d/backend";
import { useDeckImageStore, DeckImage } from "../deck/useDeckImageStore";

// =============================================================================
// Types
// =============================================================================

type TabId = "browser" | "images";

/** Placeholder for generating images */
interface GeneratingPlaceholder {
  id: string;
  variant: DeckVariant;
}

/** Custom prompt override for a variant */
interface CustomPromptOverride {
  basePrompt: string;
  colorPalette: string[];
  themeElements: string[];
  useStylePrefix: boolean;
}

// =============================================================================
// Animated Lock Icon Component - Cyberpunk Neon Style
// =============================================================================

interface CyberpunkLockProps {
  locked: boolean;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}

function CyberpunkLock({ locked, onClick, disabled, className = "" }: CyberpunkLockProps) {
  const [animating, setAnimating] = useState(false);

  const handleClick = () => {
    if (disabled) return;
    setAnimating(true);
    setTimeout(() => {
      onClick();
      setTimeout(() => setAnimating(false), 300);
    }, 200);
  };

  return (
    <button
      className={`cyberpunk-lock ${locked ? "locked" : "unlocked"} ${animating ? "animating" : ""} ${className}`}
      onClick={handleClick}
      disabled={disabled}
      title={locked ? "Click to unlock" : "Click to lock"}
    >
      <div className="lock-glow-ring" />
      <div className="lock-glow-ring ring-2" />
      <svg
        viewBox="0 0 24 24"
        className="lock-icon"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Lock body */}
        <rect
          className="lock-body"
          x="5"
          y="11"
          width="14"
          height="10"
          rx="2"
          strokeWidth="1.5"
        />
        {/* Keyhole */}
        <circle className="lock-keyhole" cx="12" cy="16" r="1.5" />
        <path className="lock-keyhole-slot" d="M12 16.5V19" strokeWidth="1.5" strokeLinecap="round" />
        {/* Shackle - animates open/closed */}
        <path
          className="lock-shackle"
          d={locked
            ? "M8 11V7a4 4 0 1 1 8 0v4"
            : "M8 11V7a4 4 0 0 1 4-4h0a4 4 0 0 1 4 4"
          }
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <div className="lock-particles">
        {[...Array(6)].map((_, i) => (
          <span key={i} className={`particle p${i + 1}`} />
        ))}
      </div>
    </button>
  );
}

// =============================================================================
// Component
// =============================================================================

function DeckScreen() {
  const [activeTab, setActiveTab] = useState<TabId>("images");

  // Initialize with Decker class if not set
  const selectedClass = useDeckProgressionStore((state) => state.selectedClass);
  const unlockedTier = useDeckProgressionStore((state) => state.unlockedTier);
  const selectClass = useDeckProgressionStore((state) => state.selectClass);
  const jackIn = useDeckProgressionStore((state) => state.jackIn);
  const jackStatus = useDeckProgressionStore((state) => state.jackStatus);

  useEffect(() => {
    if (selectedClass === null) {
      selectClass(CyberdeckClass.Decker);
    }
  }, [selectedClass, selectClass]);

  useEffect(() => {
    if (jackStatus === "offline" && selectedClass !== null) {
      jackIn();
    }
  }, [jackStatus, jackIn, selectedClass]);

  const tierName = getTierDisplayName(unlockedTier);
  const className = selectedClass ? getClassDisplayName(selectedClass) : "None";

  return (
    <div className="admin-screen admin-screen--deck deck-screen">
      <div className="deck-screen__tabs">
        <button
          className={`deck-screen__tab ${activeTab === "browser" ? "active" : ""}`}
          onClick={() => setActiveTab("browser")}
        >
          Deck Browser
        </button>
        <button
          className={`deck-screen__tab ${activeTab === "images" ? "active" : ""}`}
          onClick={() => setActiveTab("images")}
        >
          Deck Images
        </button>
      </div>

      {activeTab === "browser" && (
        <DeckBrowserTab tierName={tierName} className={className} />
      )}

      {activeTab === "images" && <DeckImagesTab />}
    </div>
  );
}

// =============================================================================
// Deck Browser Tab
// =============================================================================

function DeckBrowserTab({
  tierName,
  className,
}: {
  tierName: string;
  className: string;
}) {
  return (
    <div className="deck-browser">
      <div className="deck-browser__header">
        <h1>Cyberdeck Browser</h1>
        <p>
          Current: <strong>{tierName}</strong> / <strong>{className}</strong>
        </p>
        <p className="deck-browser__hint">
          Use the admin panel in the deck to switch between all 9 variants
        </p>
      </div>
      <div className="deck-browser__viewport">
        <CyberdeckRenderer showAdminPanel={true}>
          <div className="deck-browser__placeholder-content">
            <div className="placeholder-terminal">
              <div className="placeholder-line">&gt; deck browser active</div>
              <div className="placeholder-line">
                &gt; select class and tier above
              </div>
              <div className="placeholder-line">&gt; 9 variants available:</div>
              <div className="placeholder-line">
                {"  "}T1: ShadowDeck, TradeDeck, GridDeck
              </div>
              <div className="placeholder-line">
                {"  "}T2: BreachConsole, SmugglerConsole, ConstructConsole
              </div>
              <div className="placeholder-line">
                {"  "}T3: PhantomTerminal, SyndicateTerminal, AegisTerminal
              </div>
              <div className="placeholder-line blink">_</div>
            </div>
          </div>
        </CyberdeckRenderer>
      </div>
    </div>
  );
}

// =============================================================================
// Deck Images Tab - Catalog View
// =============================================================================

function DeckImagesTab() {
  // Persistent image store (PostgreSQL via Tauri)
  const {
    images,
    archivedImages,
    isLoading,
    showArchived,
    addImages,
    toggleLock,
    toggleSelect,
    toggleSelectAll,
    clearSelection,
    archiveImage,
    restoreImage,
    bulkArchive,
    toggleShowArchived,
  } = useDeckImageStore();

  const [generating, setGenerating] = useState<GeneratingPlaceholder[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<DeckVariant>(
    DeckVariant.ShadowDeck
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const OPENAI_SIZE_OPTIONS = ["1024x1024", "1536x1024", "1024x1536", "auto"] as const;
  const COMFYUI_SIZE_OPTIONS = ["1024x1024", "1536x1024", "1024x1536"] as const;
  const formatSizeLabel = (size: ImageGenerationSettings["size"]) => {
    if (size === "auto") return "Auto";
    if (size === "1536x1024") return "1536×1024 (Wide)";
    if (size === "1024x1536") return "1024×1536 (Tall)";
    return size.replace("x", "×");
  };
  const [settings, setSettings] = useState<ImageGenerationSettings>(() =>
    applyBackendToSettings(
      {
        model: "gpt-image-1.5",
        size: "1024x1024",
        quality: "high",
        background: "opaque",
        outputFormat: "png",
      },
      loadImageGenBackend()
    )
  );
  const sizeOptions =
    settings.backend === "comfyui" ? COMFYUI_SIZE_OPTIONS : OPENAI_SIZE_OPTIONS;

  useEffect(() => {
    if (!(sizeOptions as readonly string[]).includes(settings.size)) {
      setSettings((prev) => ({
        ...prev,
        size: sizeOptions[0],
      }));
    }
  }, [settings.size, sizeOptions]);

  useEffect(() => {
    saveImageGenBackend(settings.backend);
  }, [settings.backend]);

  // Custom prompt overrides per variant
  const [customPrompts, setCustomPrompts] = useState<Partial<Record<DeckVariant, CustomPromptOverride>>>({});
  const [showPromptModal, setShowPromptModal] = useState(false);

  const allVariants = Object.values(DECK_IMAGE_PROMPTS);
  const selectedPrompt = DECK_IMAGE_PROMPTS[selectedVariant];
  const customPrompt = customPrompts[selectedVariant];

  // Images for current variant
  const currentImages = useMemo(
    () => images.filter((img) => img.variant === selectedVariant),
    [images, selectedVariant]
  );

  // Current generating placeholders
  const currentGenerating = useMemo(
    () => generating.filter((g) => g.variant === selectedVariant),
    [generating, selectedVariant]
  );

  // Selected images (for bulk operations)
  const selectedImages = useMemo(
    () => currentImages.filter((img) => img.selected),
    [currentImages]
  );

  // Count images per variant for sidebar badges
  const imageCountByVariant = useMemo(() => {
    const counts: Record<DeckVariant, number> = {} as Record<DeckVariant, number>;
    Object.values(DeckVariant).forEach((v) => {
      counts[v] = images.filter((img) => img.variant === v).length;
    });
    return counts;
  }, [images]);

  // Archived images for current variant
  const currentArchivedImages = useMemo(
    () => archivedImages.filter((img) => img.variant === selectedVariant),
    [archivedImages, selectedVariant]
  );

  // Build prompt using custom overrides if present
  const buildPromptWithOverrides = useCallback((variant: DeckVariant): string => {
    const basePromptData = DECK_IMAGE_PROMPTS[variant];
    const custom = customPrompts[variant];

    if (!custom) {
      return buildDeckImagePrompt(variant);
    }

    const colorStr = custom.colorPalette.join(", ");
    const elementsStr = custom.themeElements.join(", ");
    const tierName = basePromptData.tier === CyberdeckTier.Streetdeck
      ? "Tier 1 Streetdeck"
      : basePromptData.tier === CyberdeckTier.RigConsole
      ? "Tier 2 Rig Console"
      : "Tier 3 Mayor Terminal";

    const prefix = custom.useStylePrefix ? DECK_IMAGE_STYLE_PREFIX : "";

    return `${prefix}

Deck Type: ${basePromptData.name} (${tierName} / ${basePromptData.class} class)

${custom.basePrompt}

Color Palette for frame accents: ${colorStr}
Key visual elements on frame: ${elementsStr}

REMEMBER: The center of the image must be a SOLID BLACK RECTANGLE (no details, no glow, just black) - this is where the terminal UI will be composited. All the decorative elements go on the FRAME/BEZEL surrounding this black center.`;
  }, [customPrompts]);

  // Save custom prompt for current variant
  const handleSaveCustomPrompt = useCallback((override: CustomPromptOverride) => {
    setCustomPrompts((prev) => ({
      ...prev,
      [selectedVariant]: override,
    }));
    setShowPromptModal(false);
  }, [selectedVariant]);

  // Reset to default prompt
  const handleResetPrompt = useCallback(() => {
    setCustomPrompts((prev) => {
      const next = { ...prev };
      delete next[selectedVariant];
      return next;
    });
    setShowPromptModal(false);
  }, [selectedVariant]);

  // Generate 4 new images (appends, doesn't replace)
  const handleGenerate = useCallback(async () => {
    if (isGenerating) return;

    setIsGenerating(true);
    const prompt = buildPromptWithOverrides(selectedVariant);
    const batchId = Date.now();

    // Add 4 generating placeholders
    const placeholders: GeneratingPlaceholder[] = Array.from({ length: 4 }, (_, i) => ({
      id: `gen-${batchId}-${i}`,
      variant: selectedVariant,
    }));
    setGenerating((prev) => [...prev, ...placeholders]);

    try {
      const result = await generateImage("", prompt, settings, { n: 4 });

      if (result.imageCandidates && result.imageCandidates.length > 0) {
        const newImages = result.imageCandidates.map((candidate, i) => ({
          id: `deck-${selectedVariant}-${batchId}-${i}`,
          variant: selectedVariant,
          imageBase64: candidate.imageBase64,
          locked: false,
          createdAt: new Date().toISOString(),
          cost: result.cost ? result.cost.usdCost / result.imageCandidates!.length : undefined,
        }));

        // Add to persistent store
        await addImages(newImages);
      }
    } catch (error) {
      console.error("Image generation failed:", error);
    } finally {
      // Remove placeholders
      setGenerating((prev) => prev.filter((g) => !placeholders.some((p) => p.id === g.id)));
      setIsGenerating(false);
    }
  }, [selectedVariant, settings, isGenerating, addImages, buildPromptWithOverrides]);

  // Handlers that delegate to the store
  const handleToggleLock = useCallback((imageId: string) => {
    toggleLock(imageId);
  }, [toggleLock]);

  const handleToggleSelect = useCallback((imageId: string) => {
    toggleSelect(imageId);
  }, [toggleSelect]);

  const handleArchive = useCallback((imageId: string) => {
    archiveImage(imageId);
  }, [archiveImage]);

  const handleBulkArchive = useCallback(() => {
    bulkArchive(selectedVariant);
  }, [bulkArchive, selectedVariant]);

  const handleRestore = useCallback((imageId: string) => {
    restoreImage(imageId);
  }, [restoreImage]);

  const handleSelectAll = useCallback(() => {
    const allSelected = currentImages.every((img) => img.selected);
    toggleSelectAll(selectedVariant, !allSelected);
  }, [currentImages, selectedVariant, toggleSelectAll]);

  const handleClearSelection = useCallback(() => {
    clearSelection(selectedVariant);
  }, [clearSelection, selectedVariant]);

  // Group variants by tier
  const tier1Variants = allVariants.filter((p) => p.tier === CyberdeckTier.Streetdeck);
  const tier2Variants = allVariants.filter((p) => p.tier === CyberdeckTier.RigConsole);
  const tier3Variants = allVariants.filter((p) => p.tier === CyberdeckTier.MayorTerminal);

  const renderVariantButton = (prompt: DeckImagePrompt) => (
    <button
      key={prompt.variant}
      className={`deck-images__variant-btn ${
        selectedVariant === prompt.variant ? "active" : ""
      }`}
      onClick={() => setSelectedVariant(prompt.variant)}
    >
      <span className="variant-name">{prompt.name}</span>
      <span className="variant-class">{prompt.class}</span>
      {imageCountByVariant[prompt.variant] > 0 && (
        <span className="variant-count">{imageCountByVariant[prompt.variant]}</span>
      )}
    </button>
  );

  const hasSelection = selectedImages.length > 0;
  const unlockedSelected = selectedImages.filter((img) => !img.locked).length;

  return (
    <div className="deck-images">
      <div className="deck-images__sidebar">
        <h2>Deck Variants</h2>
        <div className="deck-images__variant-list">
          <div className="deck-images__tier-section">
            <h3 className="deck-images__tier-header">Tier 1 — Streetdecks</h3>
            {tier1Variants.map(renderVariantButton)}
          </div>
          <div className="deck-images__tier-section">
            <h3 className="deck-images__tier-header">Tier 2 — Rig Consoles</h3>
            {tier2Variants.map(renderVariantButton)}
          </div>
          <div className="deck-images__tier-section">
            <h3 className="deck-images__tier-header">Tier 3 — Mayor Terminals</h3>
            {tier3Variants.map(renderVariantButton)}
          </div>
        </div>
      </div>

      <div className="deck-images__main">
        <div className="deck-images__header">
          <div className="deck-images__title">
            <h1>{selectedPrompt.name}</h1>
            <p className="deck-images__subtitle">
              Tier {selectedPrompt.tier === CyberdeckTier.Streetdeck ? "1 Streetdeck" : selectedPrompt.tier === CyberdeckTier.RigConsole ? "2 Rig Console" : "3 Mayor Terminal"}
              {" / "}
              {selectedPrompt.class}
              <span className="image-count">
                {currentImages.length} image{currentImages.length !== 1 ? "s" : ""}
              </span>
            </p>
          </div>
          <div className="deck-images__controls">
            <button
              className={`deck-images__archive-toggle ${showArchived ? "active" : ""}`}
              onClick={toggleShowArchived}
              title={showArchived ? "Hide archived images" : "Show archived images"}
            >
              📦 {showArchived ? "Hide Archive" : "Show Archive"}
              {archivedImages.filter((img) => img.variant === selectedVariant).length > 0 && (
                <span className="archive-count">
                  {archivedImages.filter((img) => img.variant === selectedVariant).length}
                </span>
              )}
            </button>
            <select
              value={settings.backend}
              onChange={(e) =>
                setSettings((s) =>
                  applyBackendToSettings(
                    s,
                    e.target.value as ImageGenBackend
                  )
                )
              }
              title="Image generation backend"
            >
              <option value="openai">OpenAI (gpt-image-1.5)</option>
              <option value="comfyui">Local (ComfyUI)</option>
              <option value="gemini">Gemini (gemini-3-pro)</option>
            </select>
            <select
              value={settings.size}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  size: e.target.value as ImageGenerationSettings["size"],
                }))
              }
            >
              {sizeOptions.map((size) => (
                <option key={size} value={size}>
                  {formatSizeLabel(size)}
                </option>
              ))}
            </select>
            <select
              value={settings.quality}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  quality: e.target.value as ImageGenerationSettings["quality"],
                }))
              }
            >
              <option value="high">High Quality</option>
              <option value="medium">Medium</option>
              <option value="auto">Auto</option>
            </select>
            <button
              className={`deck-images__edit-prompt-btn ${customPrompt ? "has-custom" : ""}`}
              onClick={() => setShowPromptModal(true)}
              title={customPrompt ? "Custom prompt active - Click to edit" : "Edit prompt"}
            >
              {customPrompt ? "Custom" : "Edit Prompt"}
            </button>
            <button
              className="deck-images__generate-btn"
              onClick={handleGenerate}
              disabled={isGenerating}
            >
              <span className="btn-glow" />
              {isGenerating ? "Generating..." : "Generate +4"}
            </button>
          </div>
        </div>

        {/* Prompt Editing Modal */}
        {showPromptModal && (
          <PromptEditModal
            variant={selectedVariant}
            basePrompt={selectedPrompt}
            customPrompt={customPrompt}
            onSave={handleSaveCustomPrompt}
            onReset={handleResetPrompt}
            onClose={() => setShowPromptModal(false)}
          />
        )}

        {/* Bulk Operations Toolbar */}
        <div className={`deck-images__bulk-toolbar ${hasSelection ? "visible" : ""}`}>
          <div className="bulk-info">
            <span className="selection-count">{selectedImages.length} selected</span>
            {unlockedSelected < selectedImages.length && (
              <span className="locked-warning">
                ({selectedImages.length - unlockedSelected} locked)
              </span>
            )}
          </div>
          <div className="bulk-actions">
            <button onClick={handleSelectAll} className="bulk-btn">
              {currentImages.every((img) => img.selected) ? "Deselect All" : "Select All"}
            </button>
            <button onClick={handleClearSelection} className="bulk-btn">
              Clear
            </button>
            <button
              onClick={handleBulkArchive}
              className="bulk-btn bulk-btn--danger"
              disabled={unlockedSelected === 0}
            >
              Archive {unlockedSelected > 0 ? `(${unlockedSelected})` : ""}
            </button>
            <button
              onClick={handleGenerate}
              className="bulk-btn bulk-btn--primary"
              disabled={isGenerating}
            >
              Regen +4
            </button>
          </div>
        </div>

        <div className="deck-images__prompt-preview">
          <h3>Prompt Preview</h3>
          <div className="prompt-text">{selectedPrompt.basePrompt}</div>
          <div className="prompt-meta">
            <span>Colors: {selectedPrompt.colorPalette.join(", ")}</span>
            <span>Elements: {selectedPrompt.themeElements.join(", ")}</span>
          </div>
        </div>

        <div className="deck-images__catalog">
          {isLoading ? (
            <div className="deck-images__empty">
              <div className="generating-animation">
                <div className="gen-ring" />
                <div className="gen-ring ring-2" />
              </div>
              <p>Loading saved images...</p>
            </div>
          ) : currentImages.length === 0 && currentGenerating.length === 0 ? (
            <div className="deck-images__empty">
              <p>No images generated yet for {selectedPrompt.name}</p>
              <p>Click "Generate +4" to create deck artwork</p>
            </div>
          ) : (
            <>
              {/* Generating placeholders */}
              {currentGenerating.map((placeholder) => (
                <div key={placeholder.id} className="deck-image-card deck-image-card--generating">
                  <div className="deck-image-card__preview">
                    <div className="generating-animation">
                      <div className="gen-ring" />
                      <div className="gen-ring ring-2" />
                      <div className="gen-ring ring-3" />
                      <span>Generating...</span>
                    </div>
                  </div>
                </div>
              ))}
              {/* Individual image cards */}
              {currentImages.map((image) => (
                <DeckImageCard
                  key={image.id}
                  image={image}
                  onToggleLock={() => handleToggleLock(image.id)}
                  onToggleSelect={() => handleToggleSelect(image.id)}
                  onArchive={() => handleArchive(image.id)}
                />
              ))}
            </>
          )}
        </div>

        {/* Archived images section */}
        {showArchived && currentArchivedImages.length > 0 && (
          <div className="deck-images__archived-section">
            <h3 className="deck-images__archived-header">
              📦 Archived Images ({currentArchivedImages.length})
            </h3>
            <div className="deck-images__catalog deck-images__catalog--archived">
              {currentArchivedImages.map((image) => (
                <DeckImageCard
                  key={image.id}
                  image={image}
                  isArchived
                  onToggleLock={() => {}}
                  onToggleSelect={() => {}}
                  onRestore={() => handleRestore(image.id)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// Individual Deck Image Card
// =============================================================================

interface DeckImageCardProps {
  image: DeckImage;
  onToggleLock: () => void;
  onToggleSelect: () => void;
  onArchive?: () => void;
  onRestore?: () => void;
  isArchived?: boolean;
}

function DeckImageCard({
  image,
  onToggleLock,
  onToggleSelect,
  onArchive,
  onRestore,
  isArchived = false,
}: DeckImageCardProps) {
  return (
    <div
      className={`deck-image-card ${image.selected ? "selected" : ""} ${image.locked ? "locked" : ""} ${isArchived ? "archived" : ""}`}
    >
      {/* Selection checkbox (not shown for archived) */}
      {!isArchived && (
        <button
          className="deck-image-card__select"
          onClick={onToggleSelect}
          title={image.selected ? "Deselect" : "Select"}
        >
          <span className={`checkbox ${image.selected ? "checked" : ""}`} />
        </button>
      )}

      {/* Image preview */}
      <div className="deck-image-card__preview" onClick={isArchived ? undefined : onToggleSelect}>
        <img
          src={`data:image/png;base64,${image.imageBase64}`}
          alt={`${image.variant} artwork`}
          loading="lazy"
        />
        {image.locked && (
          <div className="locked-overlay">
            <span className="locked-icon">🔒</span>
          </div>
        )}
        {isArchived && (
          <div className="archived-overlay">
            <span className="archived-icon">📦</span>
          </div>
        )}
      </div>

      {/* Card actions */}
      <div className="deck-image-card__actions">
        {isArchived ? (
          <button
            className="action-restore"
            onClick={onRestore}
            title="Restore from archive"
          >
            ↩
          </button>
        ) : (
          <>
            <CyberpunkLock
              locked={image.locked}
              onClick={onToggleLock}
              className="action-lock"
            />
            <button
              className="action-archive"
              onClick={onArchive}
              disabled={image.locked}
              title={image.locked ? "Unlock to archive" : "Archive"}
            >
              📦
            </button>
          </>
        )}
      </div>

      {/* Card meta */}
      <div className="deck-image-card__meta">
        {image.cost && <span className="cost">${image.cost.toFixed(3)}</span>}
        <span className="date">
          {new Date(image.createdAt).toLocaleTimeString()}
        </span>
      </div>
    </div>
  );
}

// =============================================================================
// Prompt Edit Modal
// =============================================================================

interface PromptEditModalProps {
  variant: DeckVariant;
  basePrompt: DeckImagePrompt;
  customPrompt?: CustomPromptOverride;
  onSave: (override: CustomPromptOverride) => void;
  onReset: () => void;
  onClose: () => void;
}

function PromptEditModal({
  variant,
  basePrompt,
  customPrompt,
  onSave,
  onReset,
  onClose,
}: PromptEditModalProps) {
  // Initialize from custom prompt or defaults
  const [promptText, setPromptText] = useState(
    customPrompt?.basePrompt ?? basePrompt.basePrompt
  );
  const [colorPalette, setColorPalette] = useState(
    customPrompt?.colorPalette.join(", ") ?? basePrompt.colorPalette.join(", ")
  );
  const [themeElements, setThemeElements] = useState(
    customPrompt?.themeElements.join(", ") ?? basePrompt.themeElements.join(", ")
  );
  const [useStylePrefix, setUseStylePrefix] = useState(
    customPrompt?.useStylePrefix ?? true
  );
  const [showStylePrefix, setShowStylePrefix] = useState(false);

  const handleSave = () => {
    onSave({
      basePrompt: promptText,
      colorPalette: colorPalette.split(",").map((s) => s.trim()).filter(Boolean),
      themeElements: themeElements.split(",").map((s) => s.trim()).filter(Boolean),
      useStylePrefix,
    });
  };

  const handleResetToDefault = () => {
    setPromptText(basePrompt.basePrompt);
    setColorPalette(basePrompt.colorPalette.join(", "));
    setThemeElements(basePrompt.themeElements.join(", "));
    setUseStylePrefix(true);
  };

  return (
    <div className="prompt-modal-overlay" onClick={onClose}>
      <div className="prompt-modal" onClick={(e) => e.stopPropagation()}>
        <div className="prompt-modal__header">
          <h2>Edit Prompt: {basePrompt.name}</h2>
          <button className="prompt-modal__close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="prompt-modal__content">
          {/* Style Prefix Toggle */}
          <div className="prompt-modal__field">
            <div className="prompt-modal__field-header">
              <label>
                <input
                  type="checkbox"
                  checked={useStylePrefix}
                  onChange={(e) => setUseStylePrefix(e.target.checked)}
                />
                Include Style Prefix (chibi cybertech neon requirements)
              </label>
              <button
                className="prompt-modal__toggle-btn"
                onClick={() => setShowStylePrefix(!showStylePrefix)}
              >
                {showStylePrefix ? "Hide" : "Show"} Prefix
              </button>
            </div>
            {showStylePrefix && (
              <div className="prompt-modal__prefix-preview">
                {DECK_IMAGE_STYLE_PREFIX}
              </div>
            )}
          </div>

          {/* Base Prompt */}
          <div className="prompt-modal__field">
            <label>Variant Prompt</label>
            <textarea
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              rows={12}
              placeholder="Enter the variant-specific prompt..."
            />
          </div>

          {/* Color Palette */}
          <div className="prompt-modal__field">
            <label>Color Palette (comma-separated)</label>
            <input
              type="text"
              value={colorPalette}
              onChange={(e) => setColorPalette(e.target.value)}
              placeholder="neon cyan, matte black, electric blue..."
            />
          </div>

          {/* Theme Elements */}
          <div className="prompt-modal__field">
            <label>Theme Elements (comma-separated)</label>
            <input
              type="text"
              value={themeElements}
              onChange={(e) => setThemeElements(e.target.value)}
              placeholder="shadow wisps, cute ghost icons, tiny LEDs..."
            />
          </div>
        </div>

        <div className="prompt-modal__footer">
          <button className="prompt-modal__btn prompt-modal__btn--secondary" onClick={handleResetToDefault}>
            Reset to Default
          </button>
          {customPrompt && (
            <button className="prompt-modal__btn prompt-modal__btn--danger" onClick={onReset}>
              Clear Custom
            </button>
          )}
          <div className="prompt-modal__footer-spacer" />
          <button className="prompt-modal__btn prompt-modal__btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="prompt-modal__btn prompt-modal__btn--primary" onClick={handleSave}>
            Save & Use
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeckScreen;
