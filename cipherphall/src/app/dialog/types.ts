// src/app/dialog/types.ts
// Type definitions for the branching dialog system

// ============================================================================
// Core Dialog Types
// ============================================================================

export type DialogTree = {
  id: string;
  npcId: string;
  title: string;
  startNode: string;
  nodes: Record<string, DialogNode>;
  conditions?: DialogCondition[]; // Global prerequisites
  priority?: number; // For routing (higher = checked first)
  tags?: string[];
};

export type DialogNode = {
  id: string;
  speaker: SpeakerType;
  text: string;
  voiceLineId?: string;
  emotion?: EmotionType;
  choices: DialogChoice[];
  onEnter?: DialogAction[];
  onExit?: DialogAction[];
  autoAdvance?: number; // Auto-advance to next node after ms (for narrator)
};

export type DialogChoice = {
  id: string;
  text: string;
  nextNode: string | null; // null = end dialog
  condition?: DialogCondition;
  skillCheck?: SkillCheck;
  effects?: DialogEffect[];
  failNode?: string; // Node to go to if skill check fails
  isHidden?: boolean; // Hide if condition fails (vs grayed out)
  isDisabled?: boolean; // Show grayed out
  disabledReason?: string;
};

// ============================================================================
// Speaker & Emotion Types
// ============================================================================

export type SpeakerType = "npc" | "player" | "narrator" | "system";

export type EmotionType =
  | "neutral"
  | "happy"
  | "sad"
  | "angry"
  | "scared"
  | "surprised"
  | "suspicious"
  | "impressed"
  | "disgusted"
  | "thoughtful";

// ============================================================================
// Condition Types
// ============================================================================

export type DialogCondition = {
  type: ConditionType;
  target: string; // quest id, faction id, stat name, item id, flag name
  operator: ConditionOperator;
  value: string | number | boolean;
};

export type ConditionType =
  | "quest_state" // Check quest status or stage
  | "quest_complete" // Check if quest is completed
  | "reputation" // Check faction reputation
  | "stat" // Check player stat value
  | "item" // Check if player has item
  | "flag" // Check global flag
  | "dialog_seen" // Check if dialog has been seen
  | "level" // Check player level
  | "class" // Check player class archetype
  | "time_of_day"; // Check game time

export type ConditionOperator =
  | "eq" // equals
  | "neq" // not equals
  | "gt" // greater than
  | "lt" // less than
  | "gte" // greater than or equal
  | "lte" // less than or equal
  | "has" // has item/flag
  | "not_has"; // doesn't have

// ============================================================================
// Skill Check Types
// ============================================================================

export type SkillCheck = {
  stat: StatType;
  difficulty: number;
  showDifficulty: boolean; // "[Perception 8]" vs "[Perception]"
  criticalSuccess?: string; // Node to go on crit (optional)
  criticalFail?: string; // Node to go on crit fail (optional)
};

export type StatType =
  | "perception"
  | "control"
  | "flow"
  | "nerve"
  | "reputation"
  | "hackPower";

export type SkillCheckResult =
  | "success"
  | "fail"
  | "critical_success"
  | "critical_fail";

// ============================================================================
// Effect Types
// ============================================================================

export type DialogEffect = {
  type: EffectType;
  action: EffectAction;
  target: string;
  value?: string | number;
};

export type EffectType =
  | "reputation" // Modify faction reputation
  | "quest" // Start/advance/complete quest
  | "item" // Give/take item
  | "flag" // Set/clear global flag
  | "stat" // Modify stat (rare)
  | "xp" // Grant XP
  | "creds"; // Give/take credits

export type EffectAction =
  | "add"
  | "remove"
  | "set"
  | "advance" // For quest stages
  | "start"
  | "complete"
  | "fail";

// ============================================================================
// Dialog Action Types (events/side effects)
// ============================================================================

export type DialogAction = {
  type: DialogActionType;
  payload?: unknown;
};

export type DialogActionType =
  | "play_sound"
  | "show_image"
  | "trigger_event"
  | "wait"
  | "camera_focus"
  | "spawn_particles"
  | "trigger_glitch";

// ============================================================================
// Dialog History
// ============================================================================

export type DialogHistoryEntry = {
  dialogId: string;
  nodeId: string;
  choiceId?: string;
  timestamp: number;
  skillCheckResult?: SkillCheckResult;
  npcId: string;
};

// ============================================================================
// NPC Data
// ============================================================================

export type NpcData = {
  id: string;
  name: string;
  title?: string;
  portraitPath?: string;
  defaultEmotion: EmotionType;
  voiceType?: string;
  dialogTrees: string[]; // IDs of available dialog trees
  greetingBark?: string; // Short greeting when passing
  faction?: string;
};

// ============================================================================
// Dialog State
// ============================================================================

export type DialogState = {
  // Active dialog
  activeDialog: DialogTree | null;
  currentNode: DialogNode | null;
  speakingNpc: NpcData | null;

  // Available choices (filtered by conditions)
  availableChoices: DialogChoice[];

  // UI state
  isTyping: boolean;
  displayedText: string;
  typingProgress: number;
  selectedChoiceIndex: number;

  // Skill check state
  pendingSkillCheck: SkillCheck | null;
  lastSkillCheckResult: {
    check: SkillCheck;
    roll: number;
    result: SkillCheckResult;
    statValue: number;
  } | null;

  // History
  dialogHistory: DialogHistoryEntry[];
  seenDialogs: Set<string>;

  // Presentation
  presentationMode: PresentationMode;

  // Loading
  isLoading: boolean;
  error: string | null;
};

export type PresentationMode = "overlay" | "terminal" | "bubble" | "hologram";

// ============================================================================
// Dialog Events (for external systems)
// ============================================================================

export type DialogEvent =
  | { type: "dialog_start"; dialogId: string; npcId: string }
  | { type: "dialog_end"; dialogId: string; npcId: string }
  | { type: "node_enter"; nodeId: string; speaker: SpeakerType }
  | { type: "choice_select"; choiceId: string; nodeId: string }
  | { type: "skill_check"; stat: StatType; difficulty: number; result: SkillCheckResult }
  | { type: "effect_apply"; effect: DialogEffect };

export type DialogEventListener = (event: DialogEvent) => void;
