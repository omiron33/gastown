---
title: Dialog System
formula: dialog-system
type: plan
version: 1
convoy:
  name: "Dialog System"
phases:
  - id: phase-1
  - id: phase-2
  - id: phase-3
  - id: phase-4
  - id: phase-5
  - id: phase-6
  - id: phase-7
  - id: phase-8
  - id: phase-9
  - id: phase-10
---

# Dialog System

> Status: Planned

## Overview

Build a branching dialog system for NPC conversations with skill checks, reputation effects, and quest integration. Dialogs drive story progression, reveal lore, and give players meaningful choices that affect the world.

## Vision

Conversations feel impactful and immersive:
- **Branching choices** lead to different outcomes
- **Skill checks** reward character builds (high Perception unlocks insights)
- **Reputation matters** - factions remember your choices
- **Diegetic presentation** - dialogs appear on in-world terminals or holographic displays
- **Voice line ready** - structured for future TTS/voice acting
- **Quest integration** - dialogs can start, advance, or complete quests

---

## Technical Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         Dialog System                                    │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  DialogContext (React Context)                                  │    │
│  │                                                                 │    │
│  │  State:                                                         │    │
│  │    activeDialog: DialogTree | null                              │    │
│  │    currentNode: DialogNode                                      │    │
│  │    dialogHistory: DialogHistoryEntry[]                          │    │
│  │    speakingNpc: NpcData | null                                  │    │
│  │    availableChoices: DialogChoice[]                             │    │
│  │    isTyping: boolean (typewriter effect)                        │    │
│  │                                                                 │    │
│  │  Actions:                                                       │    │
│  │    startDialog(dialogId, npcId) → void                          │    │
│  │    selectChoice(choiceId) → void                                │    │
│  │    skipTypewriter() → void                                      │    │
│  │    endDialog() → void                                           │    │
│  └─────────────────────────────────────────────────────────────────┘    │
│                                    │                                    │
│                                    ▼                                    │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  Dialog Data (JSON/Database)                                    │    │
│  │                                                                 │    │
│  │  DialogTree {                                                   │    │
│  │    id: string                                                   │    │
│  │    npcId: string                                                │    │
│  │    startNode: string                                            │    │
│  │    nodes: Map<string, DialogNode>                               │    │
│  │    conditions: DialogCondition[]  // global prerequisites       │    │
│  │  }                                                              │    │
│  │                                                                 │    │
│  │  DialogNode {                                                   │    │
│  │    id: string                                                   │    │
│  │    speaker: "npc" | "player" | "narrator"                       │    │
│  │    text: string                                                 │    │
│  │    voiceLineId?: string                                         │    │
│  │    emotion?: "neutral" | "angry" | "happy" | "sad" | "scared"   │    │
│  │    choices: DialogChoice[]                                      │    │
│  │    onEnter?: DialogAction[]  // side effects                    │    │
│  │    onExit?: DialogAction[]                                      │    │
│  │  }                                                              │    │
│  │                                                                 │    │
│  │  DialogChoice {                                                 │    │
│  │    id: string                                                   │    │
│  │    text: string                                                 │    │
│  │    nextNode: string | null  // null = end dialog                │    │
│  │    condition?: DialogCondition                                  │    │
│  │    skillCheck?: SkillCheck                                      │    │
│  │    effects?: DialogEffect[]                                     │    │
│  │    isHidden?: boolean  // hide if condition fails               │    │
│  │    isDisabled?: boolean  // show grayed out                     │    │
│  │  }                                                              │    │
│  └─────────────────────────────────────────────────────────────────┘    │
│                                    │                                    │
│                                    ▼                                    │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  UI Components                                                  │    │
│  │                                                                 │    │
│  │  <DialogOverlay />        // Full dialog UI                     │    │
│  │    <NpcPortrait />        // Speaker image + name               │    │
│  │    <DialogText />         // Typewriter text display            │    │
│  │    <ChoiceList />         // Player response options            │    │
│  │      <ChoiceButton />     // Individual choice with indicators  │    │
│  │    <SkillCheckResult />   // Success/fail animation             │    │
│  │                                                                 │    │
│  │  <DialogBubble />         // In-world 3D speech bubble          │    │
│  │  <DialogTerminal />       // Diegetic terminal display          │    │
│  └─────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
```

### Data Types

```typescript
// src/app/dialog/types.ts

type DialogCondition = {
  type: "quest_state" | "reputation" | "stat" | "item" | "flag";
  target: string;  // quest id, faction id, stat name, etc.
  operator: "eq" | "neq" | "gt" | "lt" | "gte" | "lte" | "has";
  value: string | number | boolean;
};

type SkillCheck = {
  stat: "perception" | "control" | "flow" | "nerve" | "reputation";
  difficulty: number;  // target value to beat
  showDifficulty: boolean;  // "[Perception 8]" vs "[Perception]"
  criticalSuccess?: string;  // node to go to on crit
  criticalFail?: string;     // node to go to on crit fail
};

type DialogEffect = {
  type: "reputation" | "quest" | "item" | "flag" | "stat";
  action: "add" | "remove" | "set" | "advance";
  target: string;
  value?: string | number;
};

type DialogAction = {
  type: "play_sound" | "show_image" | "trigger_event" | "wait";
  payload: unknown;
};

type DialogHistoryEntry = {
  nodeId: string;
  choiceId?: string;
  timestamp: number;
  skillCheckResult?: "success" | "fail" | "crit_success" | "crit_fail";
};
```

---

## Outcomes

- [ ] Dialog trees with branching nodes and choices
- [ ] Skill checks that use player stats (Perception, Control, etc.)
- [ ] Reputation effects from dialog choices
- [ ] Quest integration (start, advance, complete via dialog)
- [ ] Typewriter text effect with skip option
- [ ] NPC portraits and emotion states
- [ ] Choice indicators (skill check difficulty, locked options)
- [ ] Dialog history for replay/review
- [ ] Diegetic presentation options (terminal, hologram, overlay)
- [ ] Keyboard navigation (1-4 for choices, Space to skip)

---

## Execution Phases

### Phase 1 – Data Model & Types 🟥

**Goal:** Define all TypeScript types and dialog data structure.

- [ ] Create `src/app/dialog/types.ts`:
  - DialogTree, DialogNode, DialogChoice types
  - DialogCondition, SkillCheck, DialogEffect types
  - DialogAction, DialogHistoryEntry types
  - Speaker types and emotion enums
- [ ] Create `src/app/dialog/constants.ts`:
  - Default typewriter speed
  - Skill check thresholds
  - Emotion-to-portrait mappings
- [ ] Design JSON schema for dialog files:
  - Validate structure
  - Support IDE autocomplete
- [ ] Create sample dialog tree (NPC: Fixer):
  - 5+ nodes with branching
  - Include skill check example
  - Include reputation effect
- [ ] Add dialog types to Tauri IPC if needed

**Acceptance Criteria:**
- Types compile without errors
- Sample dialog is valid JSON
- Schema validates correctly

### Phase 2 – Dialog Context & State 🟥

**Goal:** Create React context for dialog state management.

- [ ] Create `src/app/dialog/DialogContext.tsx`:
  - DialogProvider component
  - useDialog() hook
  - State management with useReducer
- [ ] Implement core actions:
  - `startDialog(dialogId, npcId)` - load and begin
  - `selectChoice(choiceId)` - process choice, move to next node
  - `endDialog()` - cleanup and close
  - `skipTypewriter()` - show full text immediately
- [ ] Implement condition evaluation:
  - Check quest states
  - Check player stats
  - Check reputation levels
  - Check inventory items
  - Check global flags
- [ ] Implement skill check resolution:
  - Roll against player stat
  - Determine success/fail/crit
  - Route to appropriate node
- [ ] Implement effect application:
  - Modify reputation
  - Advance quests
  - Grant/remove items
  - Set flags
- [ ] Add dialog history tracking

**Acceptance Criteria:**
- Can start and navigate dialog
- Conditions filter choices correctly
- Skill checks resolve properly
- Effects apply to game state

### Phase 3 – Dialog UI Components 🟥

**Goal:** Build the visual dialog interface.

- [ ] Create `src/app/dialog/components/DialogOverlay.tsx`:
  - Full-screen semi-transparent overlay
  - Centered dialog box
  - Close button / escape to exit
- [ ] Create `src/app/dialog/components/NpcPortrait.tsx`:
  - NPC image display
  - Name and title
  - Emotion-based expression changes
  - Fallback silhouette for missing art
- [ ] Create `src/app/dialog/components/DialogText.tsx`:
  - Typewriter text animation
  - Click/space to skip
  - Speaker name header
  - Narrator styling (italic, different color)
- [ ] Create `src/app/dialog/components/ChoiceList.tsx`:
  - List of available choices
  - Keyboard shortcuts (1, 2, 3, 4)
  - Scroll if many choices
- [ ] Create `src/app/dialog/components/ChoiceButton.tsx`:
  - Choice text display
  - Skill check indicator: `[Perception 8]`
  - Locked indicator with reason
  - Hover/focus states
  - Success probability hint (optional)
- [ ] Create `src/app/dialog/components/SkillCheckResult.tsx`:
  - Success/fail animation
  - Dice roll visualization (optional)
  - Stat value display

**Acceptance Criteria:**
- Dialog displays correctly
- Typewriter effect works
- Choices are clickable and keyboard-navigable
- Skill check UI clear and readable

### Phase 4 – Styling & Polish 🟥

**Goal:** Make dialogs feel cyberpunk and immersive.

- [ ] Design dialog box styling:
  - Dark background with neon border
  - Scanline overlay (subtle)
  - Glowing accent colors by emotion
- [ ] Style choice buttons:
  - Hover glow effect
  - Selected state
  - Disabled/locked appearance
  - Skill check color coding (green=easy, red=hard)
- [ ] Add transition animations:
  - Dialog open/close fade
  - Choice selection feedback
  - Node transition effect
- [ ] Style NPC portraits:
  - Frame/border design
  - Emotion indicator
  - Glitch effect for holograms
- [ ] Add sound effect hooks:
  - Typewriter tick
  - Choice hover
  - Choice select
  - Skill check roll
  - Success/fail stings
- [ ] Implement narrator mode styling:
  - Different background
  - Italic text
  - No portrait

**Acceptance Criteria:**
- Dialogs look cyberpunk-themed
- Animations feel responsive
- Audio hooks ready for integration

### Phase 5 – Quest & Reputation Integration 🟥

**Goal:** Connect dialogs to game progression systems.

- [ ] Integrate with quest system:
  - Dialog can check quest state
  - Dialog can advance quest stages
  - Dialog can start new quests
  - Dialog can complete quests
- [ ] Integrate with reputation system:
  - Check faction standing for conditions
  - Apply reputation changes from choices
  - Show reputation change notifications
- [ ] Integrate with inventory:
  - Check for required items
  - Grant items via dialog
  - Remove items (give to NPC)
- [ ] Integrate with player stats:
  - Read stats for skill checks
  - (Future: modify stats via dialog)
- [ ] Add global flag system:
  - Persistent boolean flags
  - "Player met Fixer" type tracking
  - Cross-dialog state
- [ ] Create dialog triggers in world:
  - NPC interaction starts dialog
  - POI interaction starts dialog
  - Quest-triggered dialogs

**Acceptance Criteria:**
- Dialogs can check/modify quest state
- Reputation changes work
- Items can be given/received
- World objects trigger dialogs

### Phase 6 – Diegetic Presentation Modes 🟥

**Goal:** Display dialogs in-world, not just overlay.

- [ ] Create `src/app/dialog/components/DialogTerminal.tsx`:
  - Render dialog in terminal-style UI
  - Fits existing terminal aesthetic
  - Used for remote communications
- [ ] Create `src/app/dialog/components/DialogBubble.tsx`:
  - 3D speech bubble above NPC
  - Billboard facing camera
  - Compact text display
  - "Continue" indicator
- [ ] Create `src/app/dialog/components/DialogHologram.tsx`:
  - Holographic projection effect
  - Used for calls/remote NPCs
  - Glitch/distortion effects
- [ ] Add presentation mode selection:
  - Per-dialog setting
  - Per-NPC default
  - Context-aware auto-selection
- [ ] Implement camera behavior:
  - Focus on NPC during dialog
  - Slight zoom in
  - Return to normal on end

**Acceptance Criteria:**
- Dialog works in overlay, terminal, bubble, and hologram modes
- Each mode fits its context
- Camera enhances immersion

### Phase 7 – Dialog Editor (Admin) 🟥

**Goal:** Visual tool for creating/editing dialogs.

- [ ] Create `src/app/screens/AdminDialogScreen.tsx`:
  - List of all dialogs
  - Create new dialog button
  - Edit existing dialog
  - Test/preview dialog
- [ ] Create dialog node graph view:
  - Visual node connections
  - Drag to reorder
  - Click to edit node
- [ ] Create node editor panel:
  - Text input with preview
  - Speaker selection
  - Emotion dropdown
  - Voice line ID field
- [ ] Create choice editor:
  - Add/remove choices
  - Condition builder UI
  - Skill check configuration
  - Effect builder UI
- [ ] Add validation:
  - Check for orphan nodes
  - Verify all conditions reference valid targets
  - Ensure no infinite loops
- [ ] Add import/export:
  - Export as JSON
  - Import from JSON
  - Bulk operations

**Acceptance Criteria:**
- Can create dialogs visually
- Can test dialogs in preview
- Validation catches errors
- Import/export works

### Phase 8 – NPC Dialog Routing 🟥

**Goal:** NPCs have contextual dialog based on state.

- [ ] Create NPC dialog router:
  - Multiple dialog trees per NPC
  - Priority-based selection
  - Fallback to generic greeting
- [ ] Implement dialog conditions:
  - Quest-specific dialogs
  - First-meeting vs. returning
  - Reputation-gated dialogs
  - Time-of-day dialogs
- [ ] Create greeting system:
  - Short barks for passing NPCs
  - Full dialog on interaction
  - Cooldowns between greetings
- [ ] Add dialog memory:
  - Track past conversations
  - NPCs reference previous choices
  - "Last time you said..."
- [ ] Create NPC schedule integration:
  - Different dialogs by location
  - "I'm busy right now" responses
  - Appointment-based availability

**Acceptance Criteria:**
- NPCs have contextual responses
- Past choices affect future dialogs
- NPCs feel responsive to game state

### Phase 9 – Persistence & History 🟥

**Goal:** Save dialog state and provide replay.

- [ ] Persist dialog flags to database:
  - Player-NPC relationship data
  - Completed dialog trees
  - Choice history
- [ ] Create dialog log UI:
  - View past conversations
  - Searchable by NPC
  - Timestamp display
- [ ] Implement "Last conversation" recall:
  - Quick summary of last interaction
  - Useful for quest continuity
- [ ] Add skip-seen option:
  - Fast-forward through repeated dialog
  - Configurable in settings
- [ ] Create conversation summary generation:
  - AI-generated summaries (optional)
  - Key decision highlights

**Acceptance Criteria:**
- Dialog state persists across sessions
- Can review past conversations
- Repeated dialogs can be skipped

### Phase 10 – Polish & Testing 🟥

**Goal:** Final polish and comprehensive testing.

- [ ] Test all dialog flows:
  - Every branch reachable
  - All conditions evaluated correctly
  - All effects applied
- [ ] Test edge cases:
  - Rapid clicking
  - Escape during transition
  - Missing NPC/dialog data
- [ ] Performance testing:
  - Large dialog trees
  - Many conditions
  - History with 100+ entries
- [ ] Accessibility:
  - Screen reader support
  - Keyboard-only navigation
  - High contrast mode
- [ ] Localization preparation:
  - Text extraction
  - String ID system
  - RTL layout support
- [ ] Documentation:
  - Dialog authoring guide
  - Condition reference
  - Effect reference

**Acceptance Criteria:**
- All dialogs function correctly
- No performance issues
- Accessible to all players
- Documentation complete

---

## Sample Dialog Structure

```json
{
  "id": "fixer_first_meeting",
  "npcId": "npc_fixer_vex",
  "startNode": "greeting",
  "nodes": {
    "greeting": {
      "speaker": "npc",
      "text": "Fresh meat. You look like you just crawled out of the clone vats. What brings you to my corner of the Net?",
      "emotion": "neutral",
      "choices": [
        {
          "id": "direct",
          "text": "I need work. Heard you're the one to talk to.",
          "nextNode": "impressed"
        },
        {
          "id": "cautious",
          "text": "Who's asking?",
          "nextNode": "annoyed"
        },
        {
          "id": "perception_check",
          "text": "[Perception 6] I notice you're running three separate security feeds. Expecting trouble?",
          "skillCheck": { "stat": "perception", "difficulty": 6, "showDifficulty": true },
          "nextNode": "impressed_perception",
          "failNode": "perception_fail"
        }
      ]
    },
    "impressed": {
      "speaker": "npc",
      "text": "Straight to business. I like that. Yeah, I've got jobs. Question is, are you worth my time?",
      "emotion": "happy",
      "choices": [
        {
          "id": "accept",
          "text": "Try me.",
          "nextNode": "first_job",
          "effects": [
            { "type": "quest", "action": "advance", "target": "Q001", "value": "met_fixer" }
          ]
        }
      ]
    }
  }
}
```

---

## Dependencies

| Dependency | Type | Notes |
|------------|------|-------|
| Quest System | Existing | For quest state checks/advances |
| Player Stats | Existing | For skill checks |
| NPC Data | Existing | For portraits, names |
| POI System | Existing | For interaction triggers |
| Audio System | Future | For sound effects |

---

## Task Backlog (Future)

- [ ] Voice line integration (TTS or recorded)
- [ ] Animated NPC portraits (lip sync)
- [ ] Cinematic camera cuts during key moments
- [ ] Dialog achievements/collectibles
- [ ] Relationship meters per NPC
- [ ] Persuasion/intimidation skill trees
- [ ] Group conversations (multiple NPCs)
- [ ] Timed responses (pressure choices)

---

## Parallel / Unblock Options

- **Phase 3 (UI)** can use mock data before Phase 2 backend
- **Phase 4 (Styling)** independent of logic
- **Phase 6 (Diegetic)** can start with one mode
- **Phase 7 (Editor)** can develop alongside testing
- **Phase 9 (Persistence)** can use localStorage initially

---

## Notes & Blockers

- 2026-01-14: Plan created
- NPC portraits needed (can use placeholders initially)
- Consider whether dialogs pause gameplay or allow movement
- Voice lines are future work but structure should support them
