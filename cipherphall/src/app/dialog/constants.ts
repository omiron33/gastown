// src/app/dialog/constants.ts
// Constants and presets for the dialog system

import type { EmotionType, DialogTree, NpcData, PresentationMode } from "./types";

// ============================================================================
// Typewriter Settings
// ============================================================================

export const TYPEWRITER_SPEEDS = {
  slow: 50,
  normal: 30,
  fast: 15,
  instant: 0,
} as const;

export const DEFAULT_TYPEWRITER_SPEED = TYPEWRITER_SPEEDS.normal;

// ============================================================================
// Skill Check Settings
// ============================================================================

export const SKILL_CHECK_THRESHOLDS = {
  trivial: 3,
  easy: 5,
  medium: 8,
  hard: 12,
  veryHard: 15,
  legendary: 20,
} as const;

export const CRITICAL_ROLL_RANGE = 3; // Roll within 3 of max for crit success, min for crit fail

// ============================================================================
// Emotion to Portrait Mappings
// ============================================================================

export const EMOTION_PORTRAITS: Record<EmotionType, string> = {
  neutral: "neutral",
  happy: "happy",
  sad: "sad",
  angry: "angry",
  scared: "scared",
  surprised: "surprised",
  suspicious: "suspicious",
  impressed: "impressed",
  disgusted: "disgusted",
  thoughtful: "thoughtful",
};

// ============================================================================
// Emotion Colors (for UI accents)
// ============================================================================

export const EMOTION_COLORS: Record<EmotionType, string> = {
  neutral: "#60a5fa",
  happy: "#4ade80",
  sad: "#818cf8",
  angry: "#ef4444",
  scared: "#fbbf24",
  surprised: "#f472b6",
  suspicious: "#fb923c",
  impressed: "#22d3ee",
  disgusted: "#84cc16",
  thoughtful: "#a78bfa",
};

// ============================================================================
// Presentation Mode Settings
// ============================================================================

export const PRESENTATION_MODE_SETTINGS: Record<
  PresentationMode,
  { overlay: boolean; pauseGame: boolean; cameraFocus: boolean }
> = {
  overlay: {
    overlay: true,
    pauseGame: true,
    cameraFocus: true,
  },
  terminal: {
    overlay: false,
    pauseGame: true,
    cameraFocus: false,
  },
  bubble: {
    overlay: false,
    pauseGame: false,
    cameraFocus: true,
  },
  hologram: {
    overlay: true,
    pauseGame: true,
    cameraFocus: true,
  },
};

// ============================================================================
// Keyboard Shortcuts
// ============================================================================

export const DIALOG_KEYBINDINGS = {
  selectChoice1: "1",
  selectChoice2: "2",
  selectChoice3: "3",
  selectChoice4: "4",
  skipTypewriter: " ", // Space
  skipTypewriterAlt: "Enter",
  closeDialog: "Escape",
  nextChoice: "ArrowDown",
  prevChoice: "ArrowUp",
  confirmChoice: "Enter",
} as const;

// ============================================================================
// Default State
// ============================================================================

export const DEFAULT_DIALOG_STATE = {
  activeDialog: null,
  currentNode: null,
  speakingNpc: null,
  availableChoices: [],
  isTyping: false,
  displayedText: "",
  typingProgress: 0,
  selectedChoiceIndex: 0,
  pendingSkillCheck: null,
  lastSkillCheckResult: null,
  dialogHistory: [],
  seenDialogs: new Set<string>(),
  presentationMode: "overlay" as PresentationMode,
  isLoading: false,
  error: null,
};

// ============================================================================
// Sample NPC Data
// ============================================================================

export const SAMPLE_NPCS: Record<string, NpcData> = {
  npc_fixer_vex: {
    id: "npc_fixer_vex",
    name: "Vex",
    title: "The Fixer",
    portraitPath: "/portraits/vex.png",
    defaultEmotion: "neutral",
    voiceType: "gruff",
    dialogTrees: ["fixer_first_meeting", "fixer_jobs", "fixer_gossip"],
    greetingBark: "Got work if you want it.",
    faction: "fixers",
  },
  npc_doc_chen: {
    id: "npc_doc_chen",
    name: "Dr. Chen",
    title: "Street Doc",
    portraitPath: "/portraits/chen.png",
    defaultEmotion: "thoughtful",
    voiceType: "calm",
    dialogTrees: ["doc_clinic", "doc_upgrades"],
    greetingBark: "Need patching up?",
    faction: "medical",
  },
  npc_merchant_kai: {
    id: "npc_merchant_kai",
    name: "Kai",
    title: "Tech Vendor",
    portraitPath: "/portraits/kai.png",
    defaultEmotion: "happy",
    voiceType: "energetic",
    dialogTrees: ["vendor_shop", "vendor_deals"],
    greetingBark: "Best gear in the sector!",
    faction: "merchants",
  },
};

// ============================================================================
// Sample Dialog Trees
// ============================================================================

export const SAMPLE_DIALOGS: Record<string, DialogTree> = {
  fixer_first_meeting: {
    id: "fixer_first_meeting",
    npcId: "npc_fixer_vex",
    title: "First Meeting with Vex",
    startNode: "greeting",
    priority: 100,
    conditions: [
      { type: "flag", target: "met_fixer", operator: "not_has", value: true },
    ],
    nodes: {
      greeting: {
        id: "greeting",
        speaker: "npc",
        text: "Fresh meat. You look like you just crawled out of the clone vats. What brings you to my corner of the Net?",
        emotion: "neutral",
        choices: [
          {
            id: "direct",
            text: "I need work. Heard you're the one to talk to.",
            nextNode: "impressed",
          },
          {
            id: "cautious",
            text: "Who's asking?",
            nextNode: "annoyed",
          },
          {
            id: "perception_check",
            text: "[Perception 6] I notice you're running three separate security feeds. Expecting trouble?",
            nextNode: "impressed_perception",
            failNode: "perception_fail",
            skillCheck: {
              stat: "perception",
              difficulty: 6,
              showDifficulty: true,
            },
          },
        ],
      },
      impressed: {
        id: "impressed",
        speaker: "npc",
        text: "Straight to business. I like that. Yeah, I've got jobs. Question is, are you worth my time?",
        emotion: "happy",
        choices: [
          {
            id: "accept",
            text: "Try me.",
            nextNode: "first_job",
            effects: [
              { type: "flag", action: "set", target: "met_fixer", value: 1 },
              { type: "quest", action: "start", target: "onboard-clear-daemon" },
            ],
          },
        ],
      },
      annoyed: {
        id: "annoyed",
        speaker: "npc",
        text: "Everyone in this sector knows who I am. The question is... who are you?",
        emotion: "suspicious",
        choices: [
          {
            id: "introduce",
            text: "Someone looking to make creds. Name's not important yet.",
            nextNode: "impressed",
          },
          {
            id: "leave",
            text: "Nobody. Forget I asked.",
            nextNode: null,
          },
        ],
      },
      impressed_perception: {
        id: "impressed_perception",
        speaker: "npc",
        text: "Sharp eyes. Yeah, there's been some heat lately. Corp enforcers sniffing around. You've got potential, kid.",
        emotion: "impressed",
        choices: [
          {
            id: "accept_impressed",
            text: "Sounds like you could use someone with my skills.",
            nextNode: "first_job",
            effects: [
              { type: "flag", action: "set", target: "met_fixer", value: 1 },
              { type: "quest", action: "start", target: "onboard-clear-daemon" },
              { type: "reputation", action: "add", target: "fixers", value: 5 },
            ],
          },
        ],
      },
      perception_fail: {
        id: "perception_fail",
        speaker: "npc",
        text: "What are you staring at? Those feeds are standard security. Everyone's got 'em.",
        emotion: "suspicious",
        choices: [
          {
            id: "backtrack",
            text: "Right, of course. Anyway, I'm looking for work.",
            nextNode: "impressed",
          },
        ],
      },
      first_job: {
        id: "first_job",
        speaker: "npc",
        text: "Alright, I've got something simple. Proves you're not all talk. Check your deck - I'm sending the details now. Don't disappoint me.",
        emotion: "neutral",
        choices: [
          {
            id: "end",
            text: "Consider it done.",
            nextNode: null,
          },
        ],
      },
    },
  },
};

// ============================================================================
// Flag Descriptions (for debugging/editor)
// ============================================================================

export const FLAG_DESCRIPTIONS: Record<string, string> = {
  met_fixer: "Player has met Vex the Fixer",
  first_job_complete: "Completed first job for Vex",
  knows_corp_threat: "Player knows about corporate threat",
  clinic_unlocked: "Player has access to the clinic",
  streetdeck_owned: "Player owns a streetdeck",
};
