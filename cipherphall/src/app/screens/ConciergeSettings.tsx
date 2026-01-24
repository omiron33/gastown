/**
 * ConciergeSettings.tsx
 *
 * In-game UI for customizing the Concierge persona.
 * Allows players to adjust traits, select titles, preview voice samples,
 * and see their relationship history.
 *
 * Phase 4 of the Concierge Persona System.
 */

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import type {
  ConciergePersona,
  FactionId,
  PersonaTraits,
  BriefingStyle,
  PersonaPreferences,
} from '../../types/persona';
import { FACTION_CONSTRAINTS } from '../../types/persona';
import {
  getActivePersona,
  loadFactionPersona,
  setActivePersona,
  adjustTrait,
  customizeIdentity,
  updatePreferences,
  getAvailablePersonas,
} from '../../lib/persona/personaLoader';
import {
  FACTION_TITLES,
  FACTION_INFO,
  clampTraitToFaction,
  getTraitBoundText,
} from '../../lib/persona/factionConstraints';
import { getEventMemories } from '../../lib/persona/memoryTracker';
import { buildConciergePrompt } from '../../lib/persona/promptBuilder';

// =============================================================================
// Types
// =============================================================================

interface ConciergeSettingsProps {
  onClose?: () => void;
  onSave?: (persona: ConciergePersona, preferences: PersonaPreferences) => void;
}

type SettingsTab = 'persona' | 'voice' | 'history';

// =============================================================================
// Styles
// =============================================================================

const styles = {
  container: {
    position: 'fixed' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    display: 'flex',
    flexDirection: 'column' as const,
    fontFamily: "'JetBrains Mono', monospace",
    color: '#e0e0e0',
    zIndex: 2000,
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 24px',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  title: {
    margin: 0,
    fontSize: 18,
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  closeBtn: {
    backgroundColor: 'transparent',
    border: '1px solid rgba(255, 255, 255, 0.3)',
    color: '#fff',
    padding: '8px 16px',
    borderRadius: 4,
    cursor: 'pointer',
    fontSize: 13,
  },
  tabs: {
    display: 'flex',
    gap: 0,
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  tab: {
    padding: '12px 24px',
    backgroundColor: 'transparent',
    border: 'none',
    color: '#888',
    cursor: 'pointer',
    fontSize: 13,
    textTransform: 'uppercase' as const,
    letterSpacing: 1,
    borderBottom: '2px solid transparent',
    transition: 'all 0.15s ease',
  },
  tabActive: {
    color: '#00ffff',
    borderBottomColor: '#00ffff',
  },
  content: {
    flex: 1,
    overflowY: 'auto' as const,
    padding: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 600,
    color: '#00ffff',
    marginBottom: 16,
    textTransform: 'uppercase' as const,
    letterSpacing: 1,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: 16,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 16,
  },
  cardSelected: {
    borderColor: '#00ffff',
    backgroundColor: 'rgba(0, 255, 255, 0.05)',
  },
  label: {
    fontSize: 12,
    color: '#888',
    marginBottom: 8,
    display: 'block',
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    color: '#fff',
    fontSize: 14,
    fontFamily: "'JetBrains Mono', monospace",
  },
  slider: {
    width: '100%',
    marginTop: 8,
    accentColor: '#00ffff',
  },
  sliderLabels: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: 10,
    color: '#666',
    marginTop: 4,
  },
  select: {
    width: '100%',
    padding: '10px 12px',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    color: '#fff',
    fontSize: 14,
    fontFamily: "'JetBrains Mono', monospace",
    cursor: 'pointer',
  },
  preview: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 16,
    marginTop: 16,
    fontStyle: 'italic',
    color: '#aaa',
    lineHeight: 1.6,
    whiteSpace: 'pre-wrap' as const,
  },
  memoryItem: {
    padding: '12px 16px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderLeft: '3px solid',
    marginBottom: 8,
    borderRadius: '0 4px 4px 0',
  },
  memoryPositive: {
    borderLeftColor: '#69db7c',
  },
  memoryNegative: {
    borderLeftColor: '#ff6b6b',
  },
  memoryNeutral: {
    borderLeftColor: '#888',
  },
  factionBadge: {
    display: 'inline-block',
    padding: '4px 12px',
    borderRadius: 4,
    fontSize: 11,
    fontWeight: 600,
    textTransform: 'uppercase' as const,
    letterSpacing: 1,
  },
  traitRow: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: 16,
    gap: 16,
  },
  traitLabel: {
    width: 100,
    fontSize: 13,
    color: '#ccc',
  },
  traitValue: {
    width: 40,
    textAlign: 'center' as const,
    fontSize: 14,
    fontWeight: 600,
    color: '#00ffff',
  },
  traitBound: {
    fontSize: 10,
    color: '#666',
    marginLeft: 8,
  },
  btnPrimary: {
    backgroundColor: '#00ffff',
    color: '#000',
    border: 'none',
    padding: '12px 24px',
    borderRadius: 4,
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 600,
    fontFamily: "'JetBrains Mono', monospace",
  },
  btnSecondary: {
    backgroundColor: 'transparent',
    color: '#00ffff',
    border: '1px solid #00ffff',
    padding: '12px 24px',
    borderRadius: 4,
    cursor: 'pointer',
    fontSize: 14,
    fontFamily: "'JetBrains Mono', monospace",
  },
};

// =============================================================================
// Trait Slider Component
// =============================================================================

interface TraitSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  faction: FactionId;
  traitName: keyof PersonaTraits;
  lowLabel: string;
  highLabel: string;
}

function TraitSlider({
  label,
  value,
  onChange,
  faction,
  traitName,
  lowLabel,
  highLabel,
}: TraitSliderProps) {
  const boundText = getTraitBoundText(faction, traitName);
  const constraint = FACTION_CONSTRAINTS[faction][traitName];
  const min = constraint?.min ?? 1;
  const max = constraint?.max ?? 10;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = parseInt(e.target.value, 10);
    const clamped = clampTraitToFaction(faction, traitName, newValue);
    onChange(clamped);
  };

  return (
    <div style={styles.traitRow}>
      <div style={styles.traitLabel}>
        {label}
        {boundText && <span style={styles.traitBound}>({boundText})</span>}
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={handleChange}
        style={{ ...styles.slider, flex: 1 }}
      />
      <div style={styles.traitValue}>{value}</div>
      <div style={{ ...styles.sliderLabels, width: 120, marginTop: 0 }}>
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
    </div>
  );
}

// =============================================================================
// Voice Preview Component
// =============================================================================

interface VoicePreviewProps {
  persona: ConciergePersona;
  preferences: PersonaPreferences;
}

function VoicePreview({ persona, preferences }: VoicePreviewProps) {
  const [previewType, setPreviewType] = useState<'greeting' | 'status' | 'badnews'>('greeting');

  const preview = useMemo(() => {
    switch (previewType) {
      case 'greeting':
        return generateGreetingPreview(persona);
      case 'status':
        return generateStatusPreview(persona, preferences);
      case 'badnews':
        return generateBadNewsPreview(persona);
      default:
        return '';
    }
  }, [persona, preferences, previewType]);

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        {(['greeting', 'status', 'badnews'] as const).map((type) => (
          <button
            key={type}
            onClick={() => setPreviewType(type)}
            style={{
              ...styles.btnSecondary,
              padding: '8px 16px',
              fontSize: 12,
              backgroundColor: previewType === type ? 'rgba(0, 255, 255, 0.1)' : 'transparent',
            }}
          >
            {type === 'greeting' ? 'Greeting' : type === 'status' ? 'Status Update' : 'Bad News'}
          </button>
        ))}
      </div>
      <div style={styles.preview}>{preview}</div>
    </div>
  );
}

function generateGreetingPreview(persona: ConciergePersona): string {
  const greeting = persona.voice.greetings[0] ?? 'Hey';
  const signoff = persona.voice.signoffs[0] ?? '';

  if (persona.traits.warmth >= 7) {
    return `${greeting}. Good to see you back. How you holding up?\n\n${signoff}`;
  } else if (persona.traits.formality >= 7) {
    return `${greeting}. I trust you are well. Ready to proceed when you are.\n\n${signoff}`;
  } else {
    return `${greeting}. Got updates when you're ready.\n\n${signoff}`;
  }
}

function generateStatusPreview(persona: ConciergePersona, preferences: PersonaPreferences): string {
  const style = preferences.briefingStyle ?? 'conversational';

  if (style === 'minimal') {
    return `Status:
- Pipeline: 3 complete, 1 pending
- Fleet: idle
- Uncommitted: 2 files`;
  }

  if (style === 'tactical') {
    return `Status:
- **Shipped:** asset-a, asset-b, asset-c
- **Pending:** hex-world rebuild
- **Fleet:** idle
- **Uncommitted:** 2 files

Priority?`;
  }

  if (style === 'narrative') {
    const greeting = persona.voice.greetings[0] ?? 'Boss';
    return `${greeting}, it's been busy while you were gone.

The pipeline pushed through three assets — clean runs, no drama. There's still the hex-world rebuild sitting in the queue, but that one needs your call.

Fleet's quiet. Two files uncommitted in the working tree.

Where do you want to start?`;
  }

  // conversational (default)
  const greeting = persona.voice.greetings[0] ?? 'Hey';
  return `${greeting}, you're back. Here's where we're at:

- **Pipeline's working** — three assets shipped, queue's clear
- **Uncommitted work** — hex world, some HUD stuff
- **Fleet's quiet** — no convoys running

What do you want to hit first?`;
}

function generateBadNewsPreview(persona: ConciergePersona): string {
  if (persona.traits.directness >= 8) {
    return `Build failed. Three tests broken. The hex pathfinding change broke the combat system.

Fix it or roll back. Your call.`;
  } else if (persona.traits.directness <= 3) {
    return `So, I've been looking at the latest build results, and there's something we should probably talk about.

The hex pathfinding changes... they had some downstream effects. A few tests aren't passing. Nothing catastrophic, but we'll need to address it.

I can walk you through the details when you're ready.`;
  } else {
    return `Got a problem. The build failed — three tests are broken after the hex pathfinding change.

Looks like the combat system depends on some behavior we changed. Need to either fix the tests or reconsider the approach.

What do you want to do?`;
  }
}

// =============================================================================
// Main Component
// =============================================================================

export function ConciergeSettings({ onClose, onSave }: ConciergeSettingsProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('persona');
  const [persona, setPersona] = useState<ConciergePersona | null>(null);
  const [preferences, setPreferences] = useState<PersonaPreferences>({
    preferredResponseLength: 'moderate',
    humorReception: 'neutral',
    formalityPreference: 'current',
    briefingStyle: 'conversational',
  });
  const [customName, setCustomName] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [memories, setMemories] = useState<ReturnType<typeof getEventMemories>>([]);
  const [hasChanges, setHasChanges] = useState(false);

  // Load initial state
  useEffect(() => {
    const active = getActivePersona();
    if (active) {
      setPersona({ ...active.persona });
      setPreferences({ ...active.preferences });
      setCustomName(active.persona.name);
      setCustomTitle(active.persona.title);
    }
    setMemories(getEventMemories(20));
  }, []);

  // Trait change handler
  const handleTraitChange = useCallback(
    (traitName: keyof PersonaTraits, value: number) => {
      if (!persona) return;
      setPersona((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          traits: { ...prev.traits, [traitName]: value },
        };
      });
      setHasChanges(true);
    },
    [persona]
  );

  // Preference change handler
  const handlePreferenceChange = useCallback(
    (key: keyof PersonaPreferences, value: string) => {
      setPreferences((prev) => ({ ...prev, [key]: value }));
      setHasChanges(true);
    },
    []
  );

  // Identity change handler
  const handleIdentityChange = useCallback((name?: string, title?: string) => {
    if (name !== undefined) setCustomName(name);
    if (title !== undefined) setCustomTitle(title);
    setHasChanges(true);
  }, []);

  // Save handler
  const handleSave = useCallback(() => {
    if (!persona) return;

    // Apply changes to active persona
    const active = getActivePersona();
    if (active) {
      // Update traits
      Object.entries(persona.traits).forEach(([key, value]) => {
        const traitKey = key as keyof PersonaTraits;
        const delta = value - active.persona.traits[traitKey];
        if (delta !== 0) {
          adjustTrait(traitKey, delta);
        }
      });

      // Update identity
      if (customName !== active.persona.name || customTitle !== active.persona.title) {
        customizeIdentity(customName, customTitle);
      }

      // Update preferences
      updatePreferences(preferences);
    }

    setHasChanges(false);
    onSave?.(persona, preferences);
  }, [persona, preferences, customName, customTitle, onSave]);

  // Faction select handler
  const handleFactionSelect = useCallback(async (factionId: FactionId) => {
    try {
      const newPersona = await loadFactionPersona(factionId);
      await setActivePersona(newPersona.id);
      setPersona({ ...newPersona });
      setCustomName(newPersona.name);
      setCustomTitle(newPersona.title);
      setHasChanges(true);
    } catch (e) {
      console.error('Failed to load faction persona:', e);
    }
  }, []);

  if (!persona) {
    return (
      <div style={styles.container}>
        <div style={{ ...styles.content, textAlign: 'center', paddingTop: 100 }}>
          <p>Loading persona...</p>
        </div>
      </div>
    );
  }

  const factionInfo = FACTION_INFO[persona.faction];
  const availableTitles = FACTION_TITLES[persona.faction];

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <h2 style={styles.title}>
          <span style={{ color: factionInfo.color }}>{"<"}</span>
          Concierge Settings
          <span style={{ color: factionInfo.color }}>{">"}</span>
        </h2>
        <div style={{ display: 'flex', gap: 12 }}>
          {hasChanges && (
            <button style={styles.btnPrimary} onClick={handleSave}>
              Save Changes
            </button>
          )}
          {onClose && (
            <button style={styles.closeBtn} onClick={onClose}>
              Close
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={styles.tabs}>
        {(['persona', 'voice', 'history'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              ...styles.tab,
              ...(activeTab === tab ? styles.tabActive : {}),
            }}
          >
            {tab === 'persona' ? 'Persona & Traits' : tab === 'voice' ? 'Voice & Style' : 'History'}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={styles.content}>
        {/* Persona Tab */}
        {activeTab === 'persona' && (
          <>
            {/* Faction Selection */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>Faction</h3>
              <div style={styles.grid}>
                {(Object.keys(FACTION_INFO) as FactionId[]).map((factionId) => {
                  const info = FACTION_INFO[factionId];
                  const isSelected = persona.faction === factionId;
                  return (
                    <div
                      key={factionId}
                      onClick={() => handleFactionSelect(factionId)}
                      style={{
                        ...styles.card,
                        ...(isSelected ? styles.cardSelected : {}),
                        cursor: 'pointer',
                        borderLeftWidth: 4,
                        borderLeftColor: info.color,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                        <span
                          style={{
                            ...styles.factionBadge,
                            backgroundColor: `${info.color}20`,
                            color: info.color,
                          }}
                        >
                          {info.name}
                        </span>
                        {isSelected && (
                          <span style={{ color: '#00ffff', fontSize: 12 }}>ACTIVE</span>
                        )}
                      </div>
                      <p style={{ margin: 0, fontSize: 13, color: '#888', lineHeight: 1.5 }}>
                        {info.description}
                      </p>
                      <p style={{ margin: '8px 0 0', fontSize: 11, color: '#666' }}>
                        Traits: {info.traitFlavor}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Identity */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>Identity</h3>
              <div style={{ display: 'flex', gap: 16, maxWidth: 600 }}>
                <div style={{ flex: 1 }}>
                  <label style={styles.label}>Name</label>
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => handleIdentityChange(e.target.value, undefined)}
                    style={styles.input}
                    placeholder="Enter name..."
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={styles.label}>Title</label>
                  <select
                    value={customTitle}
                    onChange={(e) => handleIdentityChange(undefined, e.target.value)}
                    style={styles.select}
                  >
                    {availableTitles.map((title) => (
                      <option key={title} value={title}>
                        {title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Traits */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>Personality Traits</h3>
              <div style={{ maxWidth: 700 }}>
                <TraitSlider
                  label="Formality"
                  value={persona.traits.formality}
                  onChange={(v) => handleTraitChange('formality', v)}
                  faction={persona.faction}
                  traitName="formality"
                  lowLabel="Casual"
                  highLabel="Formal"
                />
                <TraitSlider
                  label="Warmth"
                  value={persona.traits.warmth}
                  onChange={(v) => handleTraitChange('warmth', v)}
                  faction={persona.faction}
                  traitName="warmth"
                  lowLabel="Cold"
                  highLabel="Warm"
                />
                <TraitSlider
                  label="Directness"
                  value={persona.traits.directness}
                  onChange={(v) => handleTraitChange('directness', v)}
                  faction={persona.faction}
                  traitName="directness"
                  lowLabel="Diplomatic"
                  highLabel="Blunt"
                />
                <TraitSlider
                  label="Humor"
                  value={persona.traits.humor}
                  onChange={(v) => handleTraitChange('humor', v)}
                  faction={persona.faction}
                  traitName="humor"
                  lowLabel="Serious"
                  highLabel="Quippy"
                />
                <TraitSlider
                  label="Competence"
                  value={persona.traits.competence}
                  onChange={(v) => handleTraitChange('competence', v)}
                  faction={persona.faction}
                  traitName="competence"
                  lowLabel="Uncertain"
                  highLabel="Expert"
                />
                <TraitSlider
                  label="Loyalty"
                  value={persona.traits.loyalty}
                  onChange={(v) => handleTraitChange('loyalty', v)}
                  faction={persona.faction}
                  traitName="loyalty"
                  lowLabel="Mercenary"
                  highLabel="Devoted"
                />
              </div>
            </div>
          </>
        )}

        {/* Voice Tab */}
        {activeTab === 'voice' && (
          <>
            {/* Briefing Style */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>Briefing Style</h3>
              <div style={styles.grid}>
                {(['conversational', 'tactical', 'narrative', 'minimal'] as BriefingStyle[]).map((style) => {
                  const isSelected = preferences.briefingStyle === style;
                  const descriptions: Record<BriefingStyle, string> = {
                    conversational: 'Natural speech with bullet highlights. Scannable but personal.',
                    tactical: 'Pure bullets, minimal personality. Fast and clean.',
                    narrative: 'Story-like delivery. More context, more relationship.',
                    minimal: 'Data only. No greetings, no personality.',
                  };
                  return (
                    <div
                      key={style}
                      onClick={() => handlePreferenceChange('briefingStyle', style)}
                      style={{
                        ...styles.card,
                        ...(isSelected ? styles.cardSelected : {}),
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8, textTransform: 'capitalize' }}>
                        {style}
                      </div>
                      <p style={{ margin: 0, fontSize: 12, color: '#888' }}>{descriptions[style]}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Response Length */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>Response Length</h3>
              <div style={{ display: 'flex', gap: 12 }}>
                {(['brief', 'moderate', 'detailed'] as const).map((length) => {
                  const isSelected = preferences.preferredResponseLength === length;
                  return (
                    <button
                      key={length}
                      onClick={() => handlePreferenceChange('preferredResponseLength', length)}
                      style={{
                        ...(isSelected ? styles.btnPrimary : styles.btnSecondary),
                        textTransform: 'capitalize',
                      }}
                    >
                      {length}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Voice Sample Preview */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>Voice Sample Preview</h3>
              <p style={{ fontSize: 12, color: '#666', marginBottom: 16 }}>
                Preview how {customName} would deliver different types of messages with current settings.
              </p>
              <VoicePreview persona={{ ...persona, name: customName }} preferences={preferences} />
            </div>
          </>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <>
            {/* Relationship */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>Relationship</h3>
              <div style={styles.card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div>
                    <span style={{ fontSize: 12, color: '#888' }}>Trust Level</span>
                    <div
                      style={{
                        fontSize: 32,
                        fontWeight: 700,
                        color: persona.relationship.trustLevel >= 70 ? '#69db7c' : persona.relationship.trustLevel >= 40 ? '#ffd43b' : '#ff6b6b',
                      }}
                    >
                      {persona.relationship.trustLevel}%
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: 12, color: '#888' }}>Shared Experiences</span>
                    <div style={{ fontSize: 24, fontWeight: 600, color: '#00ffff' }}>
                      {persona.relationship.sharedExperiences.length}
                    </div>
                  </div>
                </div>
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 16 }}>
                  <span style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 8 }}>History</span>
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: '#ccc' }}>
                    {persona.relationship.history}
                  </p>
                </div>
              </div>
            </div>

            {/* Shared Experiences */}
            {persona.relationship.sharedExperiences.length > 0 && (
              <div style={styles.section}>
                <h3 style={styles.sectionTitle}>Shared Experiences</h3>
                {persona.relationship.sharedExperiences.map((exp, i) => (
                  <div
                    key={i}
                    style={{
                      ...styles.memoryItem,
                      ...styles.memoryPositive,
                    }}
                  >
                    {exp}
                  </div>
                ))}
              </div>
            )}

            {/* Recent Events */}
            <div style={styles.section}>
              <h3 style={styles.sectionTitle}>Recent Events</h3>
              {memories.length === 0 ? (
                <p style={{ color: '#666', fontSize: 13 }}>No events recorded yet.</p>
              ) : (
                memories.map((memory) => {
                  const impact = memory.metadata.impact as string;
                  const impactStyle =
                    impact === 'positive'
                      ? styles.memoryPositive
                      : impact === 'negative'
                      ? styles.memoryNegative
                      : styles.memoryNeutral;
                  return (
                    <div key={memory.id} style={{ ...styles.memoryItem, ...impactStyle }}>
                      <div style={{ fontSize: 13, marginBottom: 4 }}>{memory.content}</div>
                      <div style={{ fontSize: 10, color: '#666' }}>
                        {memory.createdAt.toLocaleDateString()} - {memory.metadata.eventType as string}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ConciergeSettings;
