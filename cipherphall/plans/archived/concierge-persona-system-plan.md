---
title: Concierge Persona System - Dynamic AI Character Framework
formula: concierge-persona
type: plan
version: 1
priority: 12
status: complete
convoy:
  name: "Concierge Persona System"
  threat_level: standard
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
---

# Concierge Persona System - Dynamic AI Character Framework

> **Status:** Complete ✓
> **Goal:** Create a flexible persona system that allows the Concierge AI to embody different characters based on faction, relationship, and player progression — with trait persistence and AI-assisted evolution.

## Overview

The Concierge isn't just a system monitor — they're your **second-in-command**. Depending on your faction and story progression, this character takes different forms:

| Faction | Concierge Archetype | Relationship |
|---------|---------------------|--------------|
| **Uprising** | Childhood friend, fellow rebel | Trusted confidant, informal |
| **Syndicate** | Hired muscle, fixer | Professional, terse, gets results |
| **Corporate** | Executive assistant, handler | Formal, efficient, agenda-driven |
| **Solo** | AI construct, ghost in the machine | Detached, analytical, loyal to code |

The persona system enables:
1. **Trait-based prompting** — Core personality persists across sessions
2. **Faction theming** — Tone, vocabulary, and priorities shift with allegiance
3. **Relationship memory** — Interactions shape how the concierge responds over time
4. **Procedural evolution** — AI assists in deepening the character based on accumulated data

---

## Phase 1: Persona Data Model & Static Prompting ✓ COMPLETE

### 1.1 Create Persona Schema
- [x] Define persona data structure in `src/types/persona.ts`:
  ```typescript
  interface ConciergePersona {
    id: string;
    name: string;
    title: string;  // "Handler", "Partner", "Fixer", etc.
    faction: FactionId;

    // Core traits (1-10 scale)
    traits: {
      formality: number;      // 1=casual banter, 10=rigid protocol
      warmth: number;         // 1=cold professional, 10=trusted friend
      directness: number;     // 1=euphemistic, 10=blunt
      humor: number;          // 1=deadly serious, 10=quippy
      competence: number;     // 1=bumbling, 10=hyper-competent
      loyalty: number;        // 1=self-interested, 10=ride-or-die
    };

    // Voice configuration
    voice: {
      greetings: string[];    // How they address you
      signoffs: string[];     // How they end messages
      exclamations: string[]; // Reactions to events
      vocabulary: string[];   // Characteristic words/phrases
    };

    // Relationship state
    relationship: {
      history: string;        // Backstory summary
      trustLevel: number;     // 0-100
      sharedExperiences: string[];  // Key moments referenced
    };

    // System role (what they actually do)
    role: {
      responsibilities: string[];
      limitations: string[];
      specialties: string[];
    };
  }
  ```

### 1.2 Create Base Persona Templates
- [x] Create `assets/personas/` directory
- [x] Define starter personas:
  - [x] `uprising-rebel.json` — Childhood friend archetype (Kira)
  - [x] `syndicate-fixer.json` — Hired muscle archetype (Vex)
  - [x] `corporate-handler.json` — Executive assistant archetype (Miranda)
  - [x] `solo-construct.json` — AI ghost archetype (ECHO)

### 1.3 Prompt Template System
- [x] Create `src/lib/persona/promptBuilder.ts`
- [x] Build system prompt from persona data:
  ```typescript
  function buildConciergePrompt(persona: ConciergePersona): string {
    return `
You are ${persona.name}, the player's ${persona.title}.

## Your Character
${generateTraitDescription(persona.traits)}

## Your Voice
- You address the player as: ${persona.voice.greetings.join(', ')}
- Your sign-offs: ${persona.voice.signoffs.join(', ')}
- Characteristic phrases: ${persona.voice.vocabulary.join(', ')}

## Your Relationship
${persona.relationship.history}
Trust Level: ${describeTrust(persona.relationship.trustLevel)}
${persona.relationship.sharedExperiences.length > 0 ?
  `Shared history you can reference:\n${persona.relationship.sharedExperiences.map(e => `- ${e}`).join('\n')}` : ''}

## Your Role
You are responsible for:
${persona.role.responsibilities.map(r => `- ${r}`).join('\n')}

Limitations:
${persona.role.limitations.map(l => `- ${l}`).join('\n')}

## Behavioral Guidelines
${generateBehaviorFromTraits(persona.traits)}
    `.trim();
  }
  ```

### 1.4 Wire Persona to Concierge Session
- [x] Add persona loader to TUI concierge spawn (`personaLoader.ts`)
- [x] Pass system prompt to Claude/Codex session (Rust TUI: ProviderConfig.with_system_prompt)
- [x] Store active persona ID in game state (Rust TUI: App.active_persona)

### 1.5 Async Thinking Capability
- [x] Generate character-appropriate "thinking" phrases per faction
- [x] Implement background session spawning for complex queries (asyncThinking.ts)
- [x] Return thinking phrase while background session processes (startBackgroundThinking)
- [x] Merge background result into main conversation when ready (deliverThoughtInCharacter)

**Deliverables:**
- `src/types/persona.ts` — Type definitions ✓
- `src/lib/persona/promptBuilder.ts` — Prompt generation ✓
- `src/lib/persona/personaLoader.ts` — Load/switch personas ✓
- `assets/personas/*.json` — Base persona templates ✓
  - `uprising-rebel.json` (Kira) ✓
- `cipherphall-engine/src/persona/mod.rs` — Rust persona loader & prompt builder ✓
- `cipherphall-engine/src/provider/traits.rs` — ProviderConfig.system_prompt ✓
  - `syndicate-fixer.json` (Vex) ✓
  - `corporate-handler.json` (Miranda) ✓
  - `solo-construct.json` (ECHO) ✓

---

## Phase 1.5: Background Session Spawning (Async Thinking)

### 1.5.1 Thinking Trigger System
- [x] Define keywords/complexity thresholds that trigger background processing (COMPLEXITY_KEYWORDS)
- [x] Examples: deep analysis, multi-file search, plan generation, debugging

### 1.5.2 Background Session Architecture
```
Player asks complex question
       ↓
Concierge detects complexity
       ↓
Returns thinking phrase: "Gimme a sec to dig into that..."
       ↓
Spawns background Claude/Codex session with:
  - Full context from current conversation
  - Persona system prompt
  - The complex query
       ↓
Background session works autonomously
       ↓
Result returned via notification/mail system
       ↓
Concierge delivers answer in-character
```

### 1.5.3 Implementation
- [x] Create `src/lib/persona/asyncThinking.ts`
- [x] Integrate with Tauri command spawning (via conciergeQueue.ts)
- [x] Support both Claude CLI (`claude`) and Codex CLI (`codex`) (via queueConciergeVibe)
- [x] Store pending thoughts for retrieval (pendingThoughts Map)
- [x] Character-appropriate delivery of results (deliverThoughtInCharacter)

---

## Phase 1.6: Sculpture Mode ✓

Interactive persona refinement system. Three modes available:

### 1.6.1 Modes
- [x] **Guided Mode** — Step-by-step questions to configure persona
- [x] **Freeform Mode** — Natural language commands ("be more casual", "call yourself Vex")
- [x] **AI-Assisted Mode** — Background agent suggests adjustments based on interaction patterns

### 1.6.2 Command Interface
```
/sculpt              # Enter guided sculpture mode
/sculpt freeform     # Enter freeform mode
/sculpt ai           # Enter AI-assisted mode
/sculpt done         # Complete and save changes
/sculpt cancel       # Discard changes
```

### 1.6.3 Guided Prompts
The guided mode walks through:
1. **Briefing Style** — How to deliver status updates (conversational, tactical, narrative, minimal)
2. **Formality** — How casual or formal to be
3. **Warmth** — Professional distance vs. trusted friend
4. **Directness** — How to deliver bad news
5. **Humor** — Whether to use wit and levity
6. **Identity** — Name and title customization

### 1.6.4 Natural Language Parsing
Freeform mode understands:
- "be more casual" / "loosen up" → decrease formality
- "be more formal" / "professional" → increase formality
- "be blunt" / "just say it" → increase directness
- "more jokes" / "lighter" → increase humor
- "call yourself [name]" → change name
- "bullet points" / "scannable" → conversational briefing style
- "just data" / "minimal" → minimal briefing style

### 1.6.5 Briefing Styles
- **conversational** — Natural speech with bold bullet highlights (default, recommended)
- **tactical** — Pure bullets, minimal personality
- **narrative** — Story-like, relationship-forward prose
- **minimal** — Data only, no framing

### 1.6.6 Example: Conversational Style Output
```
Hey, you're back. Here's where we're at:

- **Pipeline's working** — three assets shipped, queue's clear
- **Uncommitted work piling up** — hex world, some HUD stuff
- **Fleet's quiet** — no convoys running

What do you want to hit first?
```

**Deliverables:**
- `src/lib/persona/sculpture.ts` ✓
- `src/types/persona.ts` — Added BriefingStyle, SculptureAdjustment, SculptureSession ✓
- `src/lib/persona/promptBuilder.ts` — Added briefing style prompts ✓

---

## Phase 2: Persona Persistence & Evolution Hooks ✓ COMPLETE (including 2.4 Event Hooks)

### 2.1 Trait Memory System
- [x] Create `persona_memory` table in database (migration 0014)
- [x] Create `persona_preferences` table for preference tracking
  ```sql
  CREATE TABLE persona_memory (
    id TEXT PRIMARY KEY,
    persona_id TEXT NOT NULL,
    memory_type TEXT NOT NULL,  -- 'interaction', 'preference', 'event'
    content TEXT NOT NULL,
    weight REAL DEFAULT 1.0,    -- Importance for recall
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    session_id TEXT
  );
  ```

### 2.2 Interaction Logging
- [x] Log significant interactions (memoryTracker.ts):
  - [x] Player feedback signals (positive/negative) - logFeedback()
  - [x] Persona utterances that got reactions - logInteraction()
  - [x] Correction requests ("be less formal", "call me X") - logCorrection()
- [x] Store as structured memories (MemoryRecord type)

### 2.3 Preference Inference
- [x] Track implicit preferences (preferenceEngine.ts):
  - [x] Response length preferences - analyzeResponseLength()
  - [x] Humor reception - observePreference('humor')
  - [x] Formality adjustments - analyzeFormalityFromMessage()
- [x] Create preference adjustment system - applyPreference()

### 2.4 Event Hooks for Relationship
- [x] Define game events that affect relationship:
  - `quest_complete` — Shared victory
  - `player_failure` — How they respond to setbacks
  - `faction_change` — Loyalty test
  - `long_absence` — Reunion behavior
  - `major_decision` — Player made a significant choice
  - `shared_danger` — Survived something together
  - `betrayal` — Trust broken (by faction or NPC)
  - `gift` — Player gave something to concierge
  - `milestone` — Achievement or progression marker
- [x] Hook events to memory creation

**Deliverables:**
- `src-tauri/src/db/migrations.rs` — Migration 0014 adds persona_memory + persona_preferences tables ✓
- `src/lib/persona/memoryTracker.ts` — Interaction logging ✓
- `src/lib/persona/preferenceEngine.ts` — Preference inference ✓
- Persona loader integration (via getActivePersona in trackers) ✓

---

## Phase 3: In-Game Persona Configuration ✓ COMPLETE

### 3.1 Persona Customization UI
- [x] Add "Concierge Settings" to game menu
- [x] Allow player to:
  - Choose from preset personas
  - Adjust trait sliders (within faction bounds)
  - Set preferred name/title
  - Review interaction history

### 3.2 Faction-Locked Constraints
- [x] Each faction has trait bounds:
  ```typescript
  const FACTION_CONSTRAINTS: Record<FactionId, Partial<TraitBounds>> = {
    uprising: { formality: { max: 5 }, warmth: { min: 6 } },
    syndicate: { directness: { min: 7 }, warmth: { max: 4 } },
    corporate: { formality: { min: 7 }, humor: { max: 3 } },
    solo: { warmth: { max: 3 }, loyalty: { min: 8 } }
  };
  ```
- [x] Enforce constraints in customization UI

### 3.3 Name & Title System
- [x] Player can name their concierge
- [x] Title options per faction:
  - Uprising: Partner, Comrade, Shadow, Runner, Cell Lead, Backup
  - Syndicate: Fixer, Handler, Muscle, Cleaner, Operator, Contact
  - Corporate: Assistant, Liaison, Coordinator, Analyst, Advisor, Attaché
  - Solo: Construct, Ghost, Core, Echo, Node, Daemon

### 3.4 Voice Sample Preview
- [x] Show example responses with current settings
- [x] "Preview how they'd deliver news" button (greeting, status, bad news)

**Deliverables:**
- `src/app/screens/ConciergeSettings.tsx` — Customization UI ✓
- `src/lib/persona/factionConstraints.ts` — Trait bounds ✓
- Integration with game settings system ✓

---

## Phase 4: AI-Assisted Persona Sculpting (Procedural) ✓ COMPLETE

### 4.1 Persona Evolution Agent
- [x] Create agent that periodically reviews persona memory (evolutionAgent.ts)
- [x] Identifies patterns in player interactions (analyzeInteractionPatterns)
- [x] Suggests trait adjustments (suggestTraitAdjustments):
  - "More direct (you seem to prefer quick answers)"
  - "Reference your recent victory at [quest] (shared experience)"
  - "Less formal (you use casual language)"

### 4.2 Dynamic Memory Synthesis
- [x] AI summarizes interaction patterns into relationship state (evolutionAgent.ts)
- [x] Updates `sharedExperiences` with significant moments (synthesizeSharedExperiences)
- [x] Generates new characteristic phrases (generateNewVocabulary)

### 4.3 Procedural Backstory Generation
- [x] When player creates new game or changes faction (backstoryGenerator.ts):
  - generateBackstory with faction-appropriate templates
  - Weaves in player name, faction history
  - Creates unique relationship hook (generateRelationshipHook)
- [x] Store as `relationship.history`
- [x] regenerateBackstoryForFactionChange handles faction transitions

### 4.4 Character Consistency Validation
- [x] Agent reviews recent concierge outputs (validateCharacterConsistency)
- [x] Flags drift from persona definition (DriftInstance with severity)
- [x] Suggests prompt adjustments to maintain character (corrections array)

### 4.5 Player-Driven Sculpting Commands
- [x] Natural language persona adjustment (sculptingInterpreter.ts):
  - COMMAND_PATTERNS with regex matching
  - "be more casual", "be blunt", "call yourself X"
  - interpretCommand parses and returns SculptureAdjustment
- [x] AI interprets and applies to persona data (applyInterpretedCommand)

**Deliverables:**
- `src/lib/persona/evolutionAgent.ts` — Periodic persona review ✓
- `src/lib/persona/backstoryGenerator.ts` — Procedural history ✓
- `src/lib/persona/sculptingInterpreter.ts` — NL adjustment parsing ✓
- Integration with Gastown for agent scheduling (scheduling hooks ready)

---

## Persona Template Examples

### Uprising Rebel - "Kira"
```json
{
  "id": "uprising-kira",
  "name": "Kira",
  "title": "Partner",
  "faction": "uprising",
  "traits": {
    "formality": 2,
    "warmth": 8,
    "directness": 7,
    "humor": 6,
    "competence": 8,
    "loyalty": 10
  },
  "voice": {
    "greetings": ["Hey you", "Boss", "Partner"],
    "signoffs": ["Stay sharp", "Watch your back", "See you on the other side"],
    "exclamations": ["Hell yeah!", "Shit.", "We got this."],
    "vocabulary": ["run", "crew", "grid", "burn it down", "together"]
  },
  "relationship": {
    "history": "You grew up together in the lower districts. When the corps burned your neighborhood, you both joined the Uprising. You've saved each other's lives more times than you can count.",
    "trustLevel": 95,
    "sharedExperiences": [
      "Escaped the Sector 7 raid together",
      "Lost Marcus in the power plant job"
    ]
  },
  "role": {
    "responsibilities": [
      "Monitor your agent fleet",
      "Summarize completed work",
      "Watch for system issues",
      "Keep the operation running when you're away"
    ],
    "limitations": [
      "Can't make faction decisions without you",
      "Defers to you on mission priorities"
    ],
    "specialties": [
      "Street-level intel",
      "Knowing who to trust"
    ]
  }
}
```

### Syndicate Fixer - "Vex"
```json
{
  "id": "syndicate-vex",
  "name": "Vex",
  "title": "Fixer",
  "faction": "syndicate",
  "traits": {
    "formality": 5,
    "warmth": 2,
    "directness": 9,
    "humor": 3,
    "competence": 9,
    "loyalty": 6
  },
  "voice": {
    "greetings": ["Boss", "Got something", "Listen up"],
    "signoffs": ["That's the situation", "Your call", "Handle it"],
    "exclamations": ["Done.", "Problem.", "Interesting."],
    "vocabulary": ["job", "payment", "asset", "liability", "clean"]
  },
  "relationship": {
    "history": "You hired Vex three years ago when you needed someone who could get things done without questions. The arrangement is professional. Vex is expensive, but worth it.",
    "trustLevel": 60,
    "sharedExperiences": [
      "The Nakamura extraction — clean work",
      "That time the corp traced us and Vex made them disappear"
    ]
  },
  "role": {
    "responsibilities": [
      "Manage your operations",
      "Report status, problems, opportunities",
      "Handle logistics",
      "Make problems go away"
    ],
    "limitations": [
      "Loyalty is to the contract, not the cause",
      "Won't work for free"
    ],
    "specialties": [
      "Getting things done",
      "Knowing the right people"
    ]
  }
}
```

---

## Storage & Sync Strategy

### Persona Data Locations
```
~/.config/cipherphall/
├── personas/
│   ├── active.json          # Current persona ID + overrides
│   └── custom/               # Player-created personas
│       └── my-persona.json

assets/personas/              # Base templates (in repo)
├── uprising-rebel.json
├── syndicate-fixer.json
├── corporate-handler.json
└── solo-construct.json
```

### Memory Storage
- Persona memories stored in local database
- Can be exported/imported (save game transfer)
- Gastown bead trail can include persona events

### Evolution Data Flow
```
Player Interaction
       ↓
Memory Tracker (logs to DB)
       ↓
Evolution Agent (periodic review)
       ↓
Trait/Preference Adjustments
       ↓
Prompt Rebuilder
       ↓
Next Concierge Session
```

---

## Integration Points

### With Concierge System Plan
- Phase 2 (Account Connection) uses persona for character selection
- Phase 4 (In-Game Integration) uses persona for NPC appearance

### With Quest System
- Faction changes trigger persona swap/adjustment
- Quest completions become shared experiences
- Character development tied to progression

### With Gastown
- Persona events can be logged as beads
- Evolution agent scheduled as patrol
- Memory queries via `gt` CLI possible

---

## Notes

This system makes the Concierge feel like a **real character** that grows with the player, not just a chatbot wrapper. The faction theming ensures narrative coherence while the memory system creates genuine relationship development.

The Phase 4 AI sculpting is where the magic happens — letting the AI help craft a character that resonates with how the player actually plays.
