// src/app/dialog/DialogContext.tsx
// React context for dialog system state management

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useRef,
  useEffect,
  type ReactNode,
} from "react";
import type {
  DialogState,
  DialogTree,
  DialogNode,
  DialogChoice,
  DialogCondition,
  SkillCheck,
  SkillCheckResult,
  DialogEffect,
  DialogHistoryEntry,
  NpcData,
  PresentationMode,
  DialogEvent,
  DialogEventListener,
} from "./types";
import {
  DEFAULT_DIALOG_STATE,
  DEFAULT_TYPEWRITER_SPEED,
  CRITICAL_ROLL_RANGE,
  SAMPLE_DIALOGS,
  SAMPLE_NPCS,
} from "./constants";

// ============================================================================
// Actions
// ============================================================================

type DialogAction =
  | { type: "START_DIALOG"; dialog: DialogTree; npc: NpcData }
  | { type: "SET_NODE"; node: DialogNode; choices: DialogChoice[] }
  | { type: "SELECT_CHOICE"; choice: DialogChoice }
  | { type: "END_DIALOG" }
  | { type: "SET_TYPING"; isTyping: boolean; text?: string }
  | { type: "UPDATE_DISPLAYED_TEXT"; text: string; progress: number }
  | { type: "SET_SELECTED_INDEX"; index: number }
  | { type: "SET_SKILL_CHECK"; check: SkillCheck | null }
  | { type: "SET_SKILL_CHECK_RESULT"; result: { check: SkillCheck; roll: number; result: SkillCheckResult; statValue: number } | null }
  | { type: "ADD_HISTORY"; entry: DialogHistoryEntry }
  | { type: "MARK_DIALOG_SEEN"; dialogId: string }
  | { type: "SET_PRESENTATION_MODE"; mode: PresentationMode }
  | { type: "SET_LOADING"; isLoading: boolean }
  | { type: "SET_ERROR"; error: string | null }
  | { type: "LOAD_HISTORY"; history: DialogHistoryEntry[]; seen: string[] };

// ============================================================================
// Reducer
// ============================================================================

function dialogReducer(state: DialogState, action: DialogAction): DialogState {
  switch (action.type) {
    case "START_DIALOG":
      return {
        ...state,
        activeDialog: action.dialog,
        speakingNpc: action.npc,
        isLoading: false,
        error: null,
      };

    case "SET_NODE":
      return {
        ...state,
        currentNode: action.node,
        availableChoices: action.choices,
        selectedChoiceIndex: 0,
        isTyping: true,
        displayedText: "",
        typingProgress: 0,
      };

    case "SELECT_CHOICE":
      return {
        ...state,
        pendingSkillCheck: action.choice.skillCheck ?? null,
      };

    case "END_DIALOG":
      return {
        ...state,
        activeDialog: null,
        currentNode: null,
        speakingNpc: null,
        availableChoices: [],
        isTyping: false,
        displayedText: "",
        pendingSkillCheck: null,
        lastSkillCheckResult: null,
      };

    case "SET_TYPING":
      return {
        ...state,
        isTyping: action.isTyping,
        displayedText: action.text ?? state.displayedText,
      };

    case "UPDATE_DISPLAYED_TEXT":
      return {
        ...state,
        displayedText: action.text,
        typingProgress: action.progress,
      };

    case "SET_SELECTED_INDEX":
      return {
        ...state,
        selectedChoiceIndex: Math.max(
          0,
          Math.min(action.index, state.availableChoices.length - 1)
        ),
      };

    case "SET_SKILL_CHECK":
      return { ...state, pendingSkillCheck: action.check };

    case "SET_SKILL_CHECK_RESULT":
      return {
        ...state,
        lastSkillCheckResult: action.result,
        pendingSkillCheck: null,
      };

    case "ADD_HISTORY":
      return {
        ...state,
        dialogHistory: [...state.dialogHistory, action.entry],
      };

    case "MARK_DIALOG_SEEN": {
      const newSeen = new Set(state.seenDialogs);
      newSeen.add(action.dialogId);
      return { ...state, seenDialogs: newSeen };
    }

    case "SET_PRESENTATION_MODE":
      return { ...state, presentationMode: action.mode };

    case "SET_LOADING":
      return { ...state, isLoading: action.isLoading };

    case "SET_ERROR":
      return { ...state, error: action.error, isLoading: false };

    case "LOAD_HISTORY": {
      const seenSet = new Set(action.seen);
      return {
        ...state,
        dialogHistory: action.history,
        seenDialogs: seenSet,
      };
    }

    default:
      return state;
  }
}

// ============================================================================
// Context Value Type
// ============================================================================

type DialogContextValue = {
  // State
  state: DialogState;

  // Core actions
  startDialog: (dialogId: string, npcId: string) => Promise<boolean>;
  selectChoice: (choiceId: string) => void;
  endDialog: () => void;

  // Typewriter control
  skipTypewriter: () => void;

  // Choice navigation
  selectNextChoice: () => void;
  selectPrevChoice: () => void;
  confirmChoice: () => void;

  // Presentation
  setPresentationMode: (mode: PresentationMode) => void;

  // Event subscription
  subscribe: (listener: DialogEventListener) => () => void;

  // Condition checking (exposed for external use)
  checkCondition: (condition: DialogCondition) => boolean;

  // Helpers
  isDialogActive: boolean;
  canSelectChoice: (choice: DialogChoice) => boolean;
};

const DialogContext = createContext<DialogContextValue | null>(null);

// ============================================================================
// Provider Props
// ============================================================================

type DialogProviderProps = {
  children: ReactNode;
  // External systems integration
  getPlayerStats?: () => Record<string, number>;
  getQuestState?: (questId: string) => { status: string; stage?: string } | null;
  getReputation?: (factionId: string) => number;
  hasItem?: (itemId: string) => boolean;
  getFlag?: (flagId: string) => boolean;
  getPlayerLevel?: () => number;
  getPlayerClass?: () => string;
  getTimeOfDay?: () => number;
  // Effect handlers
  onEffect?: (effect: DialogEffect) => void;
};

// ============================================================================
// Provider Component
// ============================================================================

export function DialogProvider({
  children,
  getPlayerStats,
  getQuestState,
  getReputation,
  hasItem,
  getFlag,
  getPlayerLevel,
  getPlayerClass,
  getTimeOfDay,
  onEffect,
}: DialogProviderProps) {
  const [state, dispatch] = useReducer(dialogReducer, {
    ...DEFAULT_DIALOG_STATE,
    seenDialogs: new Set<string>(),
  } as DialogState);

  // Event listeners
  const listenersRef = useRef<Set<DialogEventListener>>(new Set());

  // Typewriter animation ref
  const typewriterRef = useRef<number | null>(null);

  // Emit event
  const emit = useCallback((event: DialogEvent) => {
    listenersRef.current.forEach((listener) => {
      try {
        listener(event);
      } catch (e) {
        console.error("Dialog event listener error:", e);
      }
    });
  }, []);

  // ========================================
  // Condition Checking
  // ========================================

  const checkCondition = useCallback(
    (condition: DialogCondition): boolean => {
      const { type, target, operator, value } = condition;

      let currentValue: string | number | boolean;

      switch (type) {
        case "stat":
          currentValue = getPlayerStats?.()?.[target] ?? 0;
          break;
        case "quest_state":
          currentValue = getQuestState?.(target)?.status ?? "unknown";
          break;
        case "quest_complete":
          currentValue = getQuestState?.(target)?.status === "success";
          break;
        case "reputation":
          currentValue = getReputation?.(target) ?? 0;
          break;
        case "item":
          currentValue = hasItem?.(target) ?? false;
          break;
        case "flag":
          currentValue = getFlag?.(target) ?? false;
          break;
        case "dialog_seen":
          currentValue = state.seenDialogs.has(target);
          break;
        case "level":
          currentValue = getPlayerLevel?.() ?? 1;
          break;
        case "class":
          currentValue = getPlayerClass?.() ?? "none";
          break;
        case "time_of_day":
          currentValue = getTimeOfDay?.() ?? 12;
          break;
        default:
          return true;
      }

      // Evaluate operator
      switch (operator) {
        case "eq":
          return currentValue === value;
        case "neq":
          return currentValue !== value;
        case "gt":
          return (currentValue as number) > (value as number);
        case "lt":
          return (currentValue as number) < (value as number);
        case "gte":
          return (currentValue as number) >= (value as number);
        case "lte":
          return (currentValue as number) <= (value as number);
        case "has":
          return Boolean(currentValue);
        case "not_has":
          return !currentValue;
        default:
          return true;
      }
    },
    [
      getPlayerStats,
      getQuestState,
      getReputation,
      hasItem,
      getFlag,
      getPlayerLevel,
      getPlayerClass,
      getTimeOfDay,
      state.seenDialogs,
    ]
  );

  // ========================================
  // Skill Check Resolution
  // ========================================

  const resolveSkillCheck = useCallback(
    (check: SkillCheck): { roll: number; result: SkillCheckResult; statValue: number } => {
      const stats = getPlayerStats?.() ?? {};
      const statValue = stats[check.stat] ?? 0;

      // Roll d20 + stat modifier
      const roll = Math.floor(Math.random() * 20) + 1;
      const total = roll + statValue;

      let result: SkillCheckResult;

      // Critical success on natural 18-20 or beating difficulty by 5+
      if (roll >= 20 - CRITICAL_ROLL_RANGE || total >= check.difficulty + 5) {
        result = "critical_success";
      }
      // Critical fail on natural 1-3 or failing by 5+
      else if (roll <= CRITICAL_ROLL_RANGE || total <= check.difficulty - 5) {
        result = total >= check.difficulty ? "success" : "critical_fail";
      }
      // Normal success/fail
      else {
        result = total >= check.difficulty ? "success" : "fail";
      }

      return { roll, result, statValue };
    },
    [getPlayerStats]
  );

  // ========================================
  // Filter Choices by Conditions
  // ========================================

  const filterChoices = useCallback(
    (choices: DialogChoice[]): DialogChoice[] => {
      return choices.filter((choice) => {
        // If hidden and condition fails, remove entirely
        if (choice.isHidden && choice.condition) {
          return checkCondition(choice.condition);
        }
        return true;
      });
    },
    [checkCondition]
  );

  // ========================================
  // Typewriter Animation
  // ========================================

  const startTypewriter = useCallback((text: string) => {
    if (typewriterRef.current) {
      clearInterval(typewriterRef.current);
    }

    let index = 0;
    dispatch({ type: "SET_TYPING", isTyping: true, text: "" });

    typewriterRef.current = window.setInterval(() => {
      index++;
      const displayed = text.slice(0, index);
      const progress = index / text.length;

      dispatch({ type: "UPDATE_DISPLAYED_TEXT", text: displayed, progress });

      if (index >= text.length) {
        if (typewriterRef.current) {
          clearInterval(typewriterRef.current);
          typewriterRef.current = null;
        }
        dispatch({ type: "SET_TYPING", isTyping: false });
      }
    }, DEFAULT_TYPEWRITER_SPEED);
  }, []);

  const skipTypewriter = useCallback(() => {
    if (typewriterRef.current) {
      clearInterval(typewriterRef.current);
      typewriterRef.current = null;
    }
    if (state.currentNode) {
      dispatch({
        type: "UPDATE_DISPLAYED_TEXT",
        text: state.currentNode.text,
        progress: 1,
      });
      dispatch({ type: "SET_TYPING", isTyping: false });
    }
  }, [state.currentNode]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (typewriterRef.current) {
        clearInterval(typewriterRef.current);
      }
    };
  }, []);

  // ========================================
  // Core Actions
  // ========================================

  // Define endDialog first (used by goToNode and selectChoice)
  const endDialog = useCallback(() => {
    if (state.activeDialog) {
      dispatch({ type: "MARK_DIALOG_SEEN", dialogId: state.activeDialog.id });
      emit({
        type: "dialog_end",
        dialogId: state.activeDialog.id,
        npcId: state.speakingNpc?.id ?? "",
      });
    }
    dispatch({ type: "END_DIALOG" });
  }, [state.activeDialog, state.speakingNpc, emit]);

  // Define goToNode second (uses endDialog, used by selectChoice)
  const goToNode = useCallback(
    (nodeId: string, effects?: DialogEffect[]) => {
      if (!state.activeDialog) return;

      const node = state.activeDialog.nodes[nodeId];
      if (!node) {
        console.error(`Node not found: ${nodeId}`);
        endDialog();
        return;
      }

      // Apply any pending effects
      effects?.forEach((effect: DialogEffect) => {
        emit({ type: "effect_apply", effect });
        onEffect?.(effect);
      });

      // Execute node onEnter actions
      node.onEnter?.forEach((action: { type: string; value?: string }) => {
        // Handle dialog actions (play_sound, etc.)
        console.log("Dialog action:", action);
      });

      const filteredChoices = filterChoices(node.choices);
      dispatch({ type: "SET_NODE", node, choices: filteredChoices });
      emit({ type: "node_enter", nodeId: node.id, speaker: node.speaker });
      dispatch({ type: "SET_SKILL_CHECK_RESULT", result: null });
      startTypewriter(node.text);
    },
    [state.activeDialog, emit, onEffect, filterChoices, startTypewriter, endDialog]
  );

  // Define selectChoice third (uses goToNode and endDialog)
  const selectChoice = useCallback(
    (choiceId: string) => {
      if (!state.activeDialog || !state.currentNode) return;

      const choice = state.availableChoices.find((c: DialogChoice) => c.id === choiceId);
      if (!choice) return;

      // Check if choice is disabled
      if (choice.isDisabled) return;
      if (choice.condition && !checkCondition(choice.condition)) return;

      emit({ type: "choice_select", choiceId, nodeId: state.currentNode.id });

      // Handle skill check
      if (choice.skillCheck) {
        const { roll, result, statValue } = resolveSkillCheck(choice.skillCheck);
        dispatch({
          type: "SET_SKILL_CHECK_RESULT",
          result: { check: choice.skillCheck, roll, result, statValue },
        });
        emit({
          type: "skill_check",
          stat: choice.skillCheck.stat,
          difficulty: choice.skillCheck.difficulty,
          result,
        });

        // Add to history
        dispatch({
          type: "ADD_HISTORY",
          entry: {
            dialogId: state.activeDialog.id,
            nodeId: state.currentNode.id,
            choiceId,
            timestamp: Date.now(),
            skillCheckResult: result,
            npcId: state.speakingNpc?.id ?? "",
          },
        });

        // Determine next node based on result
        let nextNodeId: string | null;
        if (result === "critical_success" && choice.skillCheck.criticalSuccess) {
          nextNodeId = choice.skillCheck.criticalSuccess;
        } else if (result === "critical_fail" && choice.skillCheck.criticalFail) {
          nextNodeId = choice.skillCheck.criticalFail;
        } else if (result === "fail" || result === "critical_fail") {
          nextNodeId = choice.failNode ?? choice.nextNode;
        } else {
          nextNodeId = choice.nextNode;
        }

        // Short delay to show result, then continue
        setTimeout(() => {
          if (nextNodeId) {
            goToNode(nextNodeId, choice.effects);
          } else {
            endDialog();
          }
        }, 1500);

        return;
      }

      // Add to history (no skill check)
      dispatch({
        type: "ADD_HISTORY",
        entry: {
          dialogId: state.activeDialog.id,
          nodeId: state.currentNode.id,
          choiceId,
          timestamp: Date.now(),
          npcId: state.speakingNpc?.id ?? "",
        },
      });

      // Apply effects
      if (choice.effects) {
        choice.effects.forEach((effect: DialogEffect) => {
          emit({ type: "effect_apply", effect });
          onEffect?.(effect);
        });
      }

      // Go to next node or end
      if (choice.nextNode) {
        goToNode(choice.nextNode, []);
      } else {
        endDialog();
      }
    },
    [state, checkCondition, resolveSkillCheck, emit, onEffect, goToNode, endDialog]
  );

  // Define startDialog last (standalone, doesn't call other dialog actions)
  const startDialog = useCallback(
    async (dialogId: string, npcId: string): Promise<boolean> => {
      dispatch({ type: "SET_LOADING", isLoading: true });

      // Get dialog tree (from sample data for now)
      const dialog = SAMPLE_DIALOGS[dialogId];
      if (!dialog) {
        dispatch({ type: "SET_ERROR", error: `Dialog not found: ${dialogId}` });
        return false;
      }

      // Get NPC data
      const npc = SAMPLE_NPCS[npcId];
      if (!npc) {
        dispatch({ type: "SET_ERROR", error: `NPC not found: ${npcId}` });
        return false;
      }

      // Check global dialog conditions
      if (dialog.conditions) {
        const canStart = dialog.conditions.every(checkCondition);
        if (!canStart) {
          dispatch({
            type: "SET_ERROR",
            error: "Dialog conditions not met",
          });
          return false;
        }
      }

      // Start dialog
      dispatch({ type: "START_DIALOG", dialog, npc });
      emit({ type: "dialog_start", dialogId, npcId });

      // Go to start node
      const startNode = dialog.nodes[dialog.startNode];
      if (startNode) {
        const filteredChoices = filterChoices(startNode.choices);
        dispatch({ type: "SET_NODE", node: startNode, choices: filteredChoices });
        emit({ type: "node_enter", nodeId: startNode.id, speaker: startNode.speaker });
        startTypewriter(startNode.text);
      }

      return true;
    },
    [checkCondition, emit, filterChoices, startTypewriter]
  );

  // ========================================
  // Choice Navigation
  // ========================================

  const selectNextChoice = useCallback(() => {
    dispatch({
      type: "SET_SELECTED_INDEX",
      index: state.selectedChoiceIndex + 1,
    });
  }, [state.selectedChoiceIndex]);

  const selectPrevChoice = useCallback(() => {
    dispatch({
      type: "SET_SELECTED_INDEX",
      index: state.selectedChoiceIndex - 1,
    });
  }, [state.selectedChoiceIndex]);

  const confirmChoice = useCallback(() => {
    if (state.isTyping) {
      skipTypewriter();
      return;
    }

    const choice = state.availableChoices[state.selectedChoiceIndex];
    if (choice) {
      selectChoice(choice.id);
    }
  }, [state.isTyping, state.availableChoices, state.selectedChoiceIndex, skipTypewriter, selectChoice]);

  // ========================================
  // Presentation
  // ========================================

  const setPresentationMode = useCallback((mode: PresentationMode) => {
    dispatch({ type: "SET_PRESENTATION_MODE", mode });
  }, []);

  // ========================================
  // Event Subscription
  // ========================================

  const subscribe = useCallback((listener: DialogEventListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  // ========================================
  // Helpers
  // ========================================

  const canSelectChoice = useCallback(
    (choice: DialogChoice): boolean => {
      if (choice.isDisabled) return false;
      if (choice.condition && !checkCondition(choice.condition)) return false;
      return true;
    },
    [checkCondition]
  );

  // ========================================
  // Context Value
  // ========================================

  const value: DialogContextValue = {
    state,
    startDialog,
    selectChoice,
    endDialog,
    skipTypewriter,
    selectNextChoice,
    selectPrevChoice,
    confirmChoice,
    setPresentationMode,
    subscribe,
    checkCondition,
    isDialogActive: state.activeDialog !== null,
    canSelectChoice,
  };

  return (
    <DialogContext.Provider value={value}>{children}</DialogContext.Provider>
  );
}

// ============================================================================
// Hook
// ============================================================================

export function useDialog(): DialogContextValue {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error("useDialog must be used within a DialogProvider");
  }
  return context;
}

export function useDialogOptional(): DialogContextValue | null {
  return useContext(DialogContext);
}
