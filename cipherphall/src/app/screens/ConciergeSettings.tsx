// src/app/screens/ConciergeSettings.tsx
// Settings screen for configuring the Concierge persona system
// Uses admin-screen class patterns consistent with AdminOpsScreen

import React, { useState, useEffect, useCallback, useMemo } from "react";
import type {
  FactionId,
  PersonaTraits,
  ConciergePersona,
  PersonaPreferences,
} from "../../types/persona";
import { FACTION_CONSTRAINTS } from "../../types/persona";
import {
  FACTION_TITLES,
  FACTION_INFO,
  clampTraitToFaction,
  getTraitBoundText,
} from "../../lib/persona/factionConstraints";
import {
  loadPersona,
  getActivePersona,
  setActivePersona,
  customizeIdentity,
  adjustTrait,
  updatePreferences,
} from "../../lib/persona/personaLoader";
import {
  getMemories,
  type MemoryRecord,
} from "../../lib/persona/memoryTracker";

// =============================================================================
// Constants
// =============================================================================

const PRESET_PERSONAS: { id: string; faction: FactionId; label: string }[] = [
  { id: "uprising-rebel", faction: "uprising", label: "Uprising Rebel" },
  { id: "syndicate-fixer", faction: "syndicate", label: "Syndicate Fixer" },
  { id: "corporate-handler", faction: "corporate", label: "Corporate Handler" },
  { id: "solo-construct", faction: "solo", label: "Solo Construct" },
];

const TRAIT_NAMES: (keyof PersonaTraits)[] = [
  "formality",
  "warmth",
  "directness",
  "humor",
  "competence",
  "loyalty",
];

const TRAIT_LABELS: Record<
  keyof PersonaTraits,
  { label: string; low: string; high: string }
> = {
  formality: { label: "Formality", low: "Casual", high: "Formal" },
  warmth: { label: "Warmth", low: "Cold", high: "Warm" },
  directness: { label: "Directness", low: "Diplomatic", high: "Blunt" },
  humor: { label: "Humor", low: "Serious", high: "Quippy" },
  competence: { label: "Competence", low: "Uncertain", high: "Confident" },
  loyalty: { label: "Loyalty", low: "Mercenary", high: "Devoted" },
};

// =============================================================================
// Helper Components
// =============================================================================

interface FactionChipProps {
  faction: FactionId;
}

function FactionChip({ faction }: FactionChipProps) {
  const info = FACTION_INFO[faction];
  return (
    <div
      className="admin-status-chip"
      data-status="ok"
      style={{ borderColor: info.color, color: info.color }}
    >
      <span
        className="admin-status-chip__dot"
        style={{ background: info.color }}
      />
      <span>{info.name}</span>
    </div>
  );
}

interface PresetCardProps {
  id: string;
  faction: FactionId;
  label: string;
  selected: boolean;
  onSelect: () => void;
}

function PresetCard({
  id,
  faction,
  label,
  selected,
  onSelect,
}: PresetCardProps) {
  const info = FACTION_INFO[faction];
  return (
    <div
      className={`admin-card concierge-preset-card ${
        selected ? "admin-card--selected" : ""
      }`}
      onClick={onSelect}
      style={{ borderColor: selected ? info.color : undefined, cursor: "pointer" }}
    >
      <div
        className="concierge-preset-card__indicator"
        style={{ background: info.color }}
      />
      <div className="concierge-preset-card__content">
        <div className="concierge-preset-card__name">{label}</div>
        <div className="concierge-preset-card__faction">{info.name}</div>
        <div className="concierge-preset-card__flavor">{info.traitFlavor}</div>
      </div>
    </div>
  );
}

interface TraitSliderProps {
  trait: keyof PersonaTraits;
  value: number;
  faction: FactionId;
  onChange: (value: number) => void;
}

function TraitSlider({ trait, value, faction, onChange }: TraitSliderProps) {
  const info = TRAIT_LABELS[trait];
  const constraints = FACTION_CONSTRAINTS[faction];
  const bound = constraints[trait];
  const boundText = getTraitBoundText(faction, trait);

  // Calculate effective min/max considering faction constraints
  const effectiveMin = bound?.min ?? 1;
  const effectiveMax = bound?.max ?? 10;

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = parseInt(e.target.value, 10);
      const clamped = clampTraitToFaction(faction, trait, newValue);
      onChange(clamped);
    },
    [faction, trait, onChange]
  );

  return (
    <div className="concierge-trait-slider">
      <div className="concierge-trait-slider__header">
        <label className="concierge-trait-slider__label">{info.label}</label>
        <span className="concierge-trait-slider__value">{value}</span>
        {boundText && (
          <span className="concierge-trait-slider__bound">({boundText})</span>
        )}
      </div>
      <div className="concierge-trait-slider__track">
        <span className="concierge-trait-slider__low">{info.low}</span>
        <input
          type="range"
          min={effectiveMin}
          max={effectiveMax}
          step="1"
          value={value}
          onChange={handleChange}
          className="concierge-trait-slider__input"
        />
        <span className="concierge-trait-slider__high">{info.high}</span>
      </div>
      {/* Faction bounds indicator bar */}
      <div className="concierge-trait-slider__bounds-bar">
        <div
          className="concierge-trait-slider__bounds-fill"
          style={{
            left: `${((effectiveMin - 1) / 9) * 100}%`,
            right: `${((10 - effectiveMax) / 9) * 100}%`,
          }}
        />
      </div>
    </div>
  );
}

interface MemoryItemProps {
  memory: MemoryRecord;
}

function MemoryItem({ memory }: MemoryItemProps) {
  const formatDate = (date: Date) => {
    const d = new Date(date);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="concierge-memory-item" data-type={memory.type}>
      <div className="concierge-memory-item__type">{memory.type}</div>
      <div className="concierge-memory-item__content">{memory.content}</div>
      <div className="concierge-memory-item__meta">
        <span className="concierge-memory-item__weight">
          Weight: {memory.weight.toFixed(1)}
        </span>
        <span className="concierge-memory-item__date">
          {formatDate(memory.createdAt)}
        </span>
      </div>
    </div>
  );
}

// =============================================================================
// Voice Preview Generator
// =============================================================================

function generateSampleBriefing(persona: ConciergePersona): string {
  const greeting =
    persona.voice.greetings[
      Math.floor(Math.random() * persona.voice.greetings.length)
    ];
  const signoff =
    persona.voice.signoffs[
      Math.floor(Math.random() * persona.voice.signoffs.length)
    ];
  const vocab = persona.voice.vocabulary.slice(0, 3).join(", ");

  // Generate trait-appropriate content
  let content: string;
  const { traits } = persona;

  if (traits.warmth >= 7 && traits.formality <= 4) {
    content = `Three things on the board right now:

- **Fleet's running hot** - two convoys dropped, one's still grinding through
- **That ${vocab.split(",")[0]} issue** - fixed it while you were out
- **Incoming job** - looks like a quick one, your call`;
  } else if (traits.formality >= 7) {
    content = `Current status report:

- **Fleet operations**: Two convoys completed successfully, one in progress
- **System maintenance**: The ${vocab.split(",")[0]} issue has been resolved
- **Pending assignment**: A new contract awaits your review`;
  } else if (traits.directness >= 8) {
    content = `Status:
- **Done**: Two convoys shipped
- **Active**: One still running
- **Fixed**: That ${vocab.split(",")[0]} thing
- **Waiting**: New job, need your go`;
  } else {
    content = `Here's where we stand:

- **Convoy status** - two complete, one active
- **Maintenance** - handled the ${vocab.split(",")[0]} situation
- **New opportunity** - contract came in, ready when you are`;
  }

  return `${greeting}.

${content}

${signoff}`;
}

// =============================================================================
// Main Component
// =============================================================================

function ConciergeSettingsContent() {
  const [activePersonaId, setActivePersonaId] = useState<string | null>(null);
  const [persona, setPersona] = useState<ConciergePersona | null>(null);
  const [traits, setTraits] = useState<PersonaTraits | null>(null);
  const [customName, setCustomName] = useState("");
  const [selectedTitle, setSelectedTitle] = useState("");
  const [memories, setMemories] = useState<MemoryRecord[]>([]);
  const [voicePreview, setVoicePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Load initial persona state
  useEffect(() => {
    const active = getActivePersona();
    if (active) {
      setActivePersonaId(active.personaId);
      setPersona(active.persona);
      setTraits({ ...active.persona.traits });
      setCustomName(active.persona.name);
      setSelectedTitle(active.persona.title);
    } else {
      // Default to syndicate-fixer if no active persona
      loadPreset("syndicate-fixer");
    }
    setLoading(false);
  }, []);

  // Load memories when persona changes
  useEffect(() => {
    if (persona) {
      getMemories(undefined, 10).then(setMemories);
    }
  }, [persona]);

  const loadPreset = async (personaId: string) => {
    setLoading(true);
    try {
      const loaded = await loadPersona(personaId);
      await setActivePersona(personaId);
      setActivePersonaId(personaId);
      setPersona(loaded);
      setTraits({ ...loaded.traits });
      setCustomName(loaded.name);
      setSelectedTitle(loaded.title);
      setVoicePreview(null);
    } catch (e) {
      console.error("Failed to load persona:", e);
    }
    setLoading(false);
  };

  const handleTraitChange = useCallback(
    (trait: keyof PersonaTraits, value: number) => {
      if (!persona || !traits) return;

      const newTraits = { ...traits, [trait]: value };
      setTraits(newTraits);

      // Update the active persona
      const delta = value - persona.traits[trait];
      if (delta !== 0) {
        adjustTrait(trait, delta);
      }
    },
    [persona, traits]
  );

  const handleNameChange = useCallback(
    (name: string) => {
      setCustomName(name);
      if (persona) {
        customizeIdentity(name, undefined);
      }
    },
    [persona]
  );

  const handleTitleChange = useCallback(
    (title: string) => {
      setSelectedTitle(title);
      if (persona) {
        customizeIdentity(undefined, title);
      }
    },
    [persona]
  );

  const handleVoicePreview = useCallback(() => {
    if (persona && traits) {
      // Create a temporary persona with current traits for preview
      const previewPersona: ConciergePersona = {
        ...persona,
        traits: { ...traits },
        name: customName || persona.name,
        title: selectedTitle || persona.title,
      };
      const sample = generateSampleBriefing(previewPersona);
      setVoicePreview(sample);
    }
  }, [persona, traits, customName, selectedTitle]);

  // Render preview text with markdown bold parsed to HTML
  const renderPreviewText = useMemo(() => {
    if (!voicePreview) return null;
    return voicePreview.split("\n").map((line, i) => (
      <p
        key={i}
        dangerouslySetInnerHTML={{
          __html: line.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>"),
        }}
      />
    ));
  }, [voicePreview]);

  if (loading) {
    return (
      <div className="admin-screen admin-screen--concierge">
        <div className="admin-screen__loading">Loading persona system...</div>
      </div>
    );
  }

  const currentFaction = persona?.faction ?? "syndicate";
  const titles = FACTION_TITLES[currentFaction];

  return (
    <>
      <header className="admin-screen__header">
        <div className="admin-screen__title">
          <span className="admin-screen__eyebrow">Cipherphall Systems</span>
          <h1>Concierge Settings</h1>
        </div>
        <div className="admin-screen__status">
          {persona && <FactionChip faction={persona.faction} />}
        </div>
      </header>

      <div className="admin-screen__main">
        <div className="admin-screen__content">
          {/* Preset Personas Section */}
          <div className="admin-screen__section">
            <h2>Preset Personas</h2>
            <div className="admin-grid admin-grid--4col concierge-presets">
              {PRESET_PERSONAS.map((preset) => (
                <PresetCard
                  key={preset.id}
                  id={preset.id}
                  faction={preset.faction}
                  label={preset.label}
                  selected={activePersonaId === preset.id}
                  onSelect={() => loadPreset(preset.id)}
                />
              ))}
            </div>
          </div>

          {/* Trait Sliders Section */}
          {persona && traits && (
            <div className="admin-screen__section">
              <h2>Trait Sliders</h2>
              <h3>
                Adjust traits within faction bounds.{" "}
                {FACTION_INFO[persona.faction].traitFlavor}
              </h3>
              <div className="concierge-traits">
                {TRAIT_NAMES.map((trait) => (
                  <TraitSlider
                    key={trait}
                    trait={trait}
                    value={traits[trait]}
                    faction={persona.faction}
                    onChange={(value) => handleTraitChange(trait, value)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Identity Section */}
          {persona && (
            <div className="admin-screen__section">
              <h2>Identity</h2>
              <div className="concierge-identity">
                <div className="concierge-identity__field">
                  <label htmlFor="concierge-name">Custom Name</label>
                  <input
                    id="concierge-name"
                    type="text"
                    value={customName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder={persona.name}
                    className="concierge-identity__input"
                  />
                </div>
                <div className="concierge-identity__field">
                  <label htmlFor="concierge-title">Title</label>
                  <select
                    id="concierge-title"
                    value={selectedTitle}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    className="concierge-identity__select"
                  >
                    {titles.map((title) => (
                      <option key={title} value={title}>
                        {title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Voice Preview Section */}
          {persona && (
            <div className="admin-screen__section">
              <h2>Voice Preview</h2>
              <h3>
                See how your concierge will sound with current settings.
              </h3>
              <button
                className="concierge-preview-btn"
                onClick={handleVoicePreview}
              >
                Generate Sample Briefing
              </button>
              {voicePreview && (
                <div className="concierge-preview">
                  <div className="concierge-preview__speaker">
                    {customName || persona.name}, {selectedTitle || persona.title}
                  </div>
                  <div className="concierge-preview__content">
                    {renderPreviewText}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar - Interaction History */}
        <div className="admin-screen__sidebar">
          <h3>Interaction History</h3>
          {memories.length > 0 ? (
            <div className="concierge-memories">
              {memories.map((memory) => (
                <MemoryItem key={memory.id} memory={memory} />
              ))}
            </div>
          ) : (
            <div className="concierge-memories--empty">
              No interactions recorded yet. Start using your concierge to build
              a history.
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function ConciergeSettings() {
  return (
    <div className="admin-screen admin-screen--concierge">
      <ConciergeSettingsContent />
    </div>
  );
}

export default ConciergeSettings;
