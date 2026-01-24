import {
  Dispatch,
  ReactNode,
  createContext,
  useContext,
  useMemo,
  useReducer,
} from "react";
import {
  EventEnvelope,
  HealthStatus,
  QuestInstance,
  WorldLayoutResult,
} from "../tauri/types";
import {
  AgentRunEventView,
  AgentState,
  AppState,
  HealthStatusState,
  LootCrateView,
  ProgressionState,
  QuestState,
  SystemState,
  WorldState,
} from "./types";
import { normalizeProgression } from "./adapters/progression";
import { normalizeQuest } from "./adapters/quests";
import { mergeWorldLayouts, normalizeWorldLayout } from "./adapters/world";
import { getRecord } from "./adapters/common";

export type AppAction =
  | { type: "SYSTEM_HEALTH"; payload: HealthStatus; timestamp: string }
  | { type: "WORLD_LAYOUT_SNAPSHOT"; payload: WorldLayoutResult }
  | { type: "WORLD_LOOT_SPAWN"; payload: LootCrateView }
  | { type: "WORLD_LOOT_COLLECTED"; payload: { id: string } }
  | { type: "WORLD_RESET" }
  | { type: "QUESTS_SNAPSHOT"; payload: QuestInstance[] }
  | { type: "PROGRESSION_SNAPSHOT"; payload: Record<string, unknown> }
  | { type: "EVENT_RECEIVED"; payload: EventEnvelope };

const initialSystemState: SystemState = {
  health: "unknown",
  lastHealthCheckAt: null,
  lastError: null,
};

const initialWorldState: WorldState = {
  layout: null,
  scanStatus: "idle",
  lastScanAt: null,
  modifiers: [],
  lootCrates: [],
};

const initialQuestState: QuestState = {
  active: [],
  offered: [],
  lastQuestEventAt: null,
};

const initialProgressionState: ProgressionState = {
  stats: null,
  lastUpdatedAt: null,
};

const initialAgentState: AgentState = {
  activeRunId: null,
  status: "idle",
  lastEventAt: null,
  events: [],
};

const initialState: AppState = {
  system: initialSystemState,
  world: initialWorldState,
  quests: initialQuestState,
  progression: initialProgressionState,
  agent: initialAgentState,
};

const isTerminalQuestStatus = (status: string) =>
  status === "success" ||
  status === "failed" ||
  status === "abandoned" ||
  status === "expired";

const mergeQuestList = (
  list: QuestState["active"],
  quest: ReturnType<typeof normalizeQuest>
) => {
  const existing = list.findIndex((entry) => entry.id === quest.id);
  if (existing === -1) {
    return [...list, quest];
  }
  return list.map((entry, index) => (index === existing ? quest : entry));
};

const applyQuestEvent = (
  state: QuestState,
  quest: ReturnType<typeof normalizeQuest>,
  timestamp: string
): QuestState => {
  if (quest.status === "offered") {
    return {
      ...state,
      offered: mergeQuestList(state.offered, quest),
      lastQuestEventAt: timestamp,
    };
  }

  const nextActive = isTerminalQuestStatus(quest.status)
    ? state.active.filter((entry) => entry.id !== quest.id)
    : mergeQuestList(state.active, quest);

  return {
    ...state,
    active: nextActive,
    offered: state.offered.filter((entry) => entry.id !== quest.id),
    lastQuestEventAt: timestamp,
  };
};

const applyRewardGranted = (
  state: QuestState,
  questId: string
): QuestState => {
  const updateReward = (quest: QuestState["active"][number]) =>
    quest.id === questId
      ? { ...quest, rewardState: "granted" as const }
      : quest;

  return {
    ...state,
    active: state.active.map(updateReward),
    offered: state.offered.map(updateReward),
  };
};

const resolveSystemHealth = (status: HealthStatus): HealthStatusState =>
  status.ok ? "ok" : "error";

const reduceEvent = (state: AppState, event: EventEnvelope): AppState => {
  const { name, timestamp, payload } = event;

  if (name === "system.health") {
    const record = getRecord(payload);
    const okValue = record?.ok === true;
    const nextHealth: HealthStatusState = okValue ? "ok" : "error";

    return {
      ...state,
      system: {
        health: nextHealth,
        lastHealthCheckAt: timestamp,
        lastError: okValue ? null : "system.health failure",
      },
    };
  }

  if (name === "world.scan.completed") {
    const layout = payload as WorldLayoutResult;
    const normalized = normalizeWorldLayout(layout);
    return {
      ...state,
      world: {
        ...state.world,
        layout: mergeWorldLayouts(state.world.layout, normalized),
        scanStatus: "ready",
        lastScanAt: timestamp,
        modifiers: state.world.modifiers,
      },
    };
  }

  if (name.startsWith("quest.")) {
    const quest = normalizeQuest(payload as QuestInstance);
    return {
      ...state,
      quests: applyQuestEvent(state.quests, quest, timestamp),
    };
  }

  if (name === "reward.granted") {
    const record = getRecord(payload);
    const questId =
      (record?.quest_id as string | undefined) ??
      (record?.questId as string | undefined) ??
      (record?.id as string | undefined);
    if (!questId) {
      return state;
    }
    return {
      ...state,
      quests: applyRewardGranted(state.quests, questId),
    };
  }

  if (name === "progression.updated") {
    return {
      ...state,
      progression: {
        stats: normalizeProgression(payload),
        lastUpdatedAt: timestamp,
      },
    };
  }

  if (name === "world.modifier.applied") {
    const record = getRecord(payload);
    const modifier =
      (record?.modifier as string | undefined) ??
      (record?.name as string | undefined) ??
      "unknown-modifier";
    return {
      ...state,
      world: {
        ...state.world,
        modifiers: [modifier, ...state.world.modifiers].slice(0, 5),
      },
    };
  }

  if (name.startsWith("agent.run.")) {
    const record = getRecord(payload);
    const runId =
      (record?.run_id as string | undefined) ??
      (record?.runId as string | undefined) ??
      "unknown-run";
    const repoId =
      (record?.repo_id as string | undefined) ??
      (record?.repoId as string | undefined) ??
      "unknown-repo";
    const summary =
      (record?.summary as string | undefined) ?? "Agent event received.";
    const status =
      (record?.status as string | undefined) ??
      name.replace("agent.run.", "");
    const error = (record?.error as string | undefined) ?? null;

    const nextEvent: AgentRunEventView = {
      runId,
      repoId,
      status,
      summary,
      timestamp,
      error,
    };

    const nextEvents = [nextEvent, ...state.agent.events].slice(0, 20);
    const isTerminal = status === "completed" || status === "failed";
    const nextStatus = isTerminal
      ? (status as AgentState["status"])
      : "running";

    return {
      ...state,
      agent: {
        activeRunId: runId,
        status: nextStatus,
        lastEventAt: timestamp,
        events: nextEvents,
      },
    };
  }

  return state;
};

const reducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case "SYSTEM_HEALTH":
      return {
        ...state,
        system: {
          health: resolveSystemHealth(action.payload),
          lastHealthCheckAt: action.timestamp,
          lastError: action.payload.ok ? null : action.payload.message,
        },
      };
    case "WORLD_LAYOUT_SNAPSHOT":
      {
        const normalized = normalizeWorldLayout(action.payload);
      return {
        ...state,
        world: {
          ...state.world,
          layout: mergeWorldLayouts(state.world.layout, normalized),
          scanStatus: "ready",
          lastScanAt: new Date().toISOString(),
          modifiers: state.world.modifiers,
        },
      };
      }
    case "WORLD_LOOT_SPAWN": {
      const exists = state.world.lootCrates.some(
        (crate) => crate.id === action.payload.id
      );
      if (exists) {
        return state;
      }
      return {
        ...state,
        world: {
          ...state.world,
          lootCrates: [...state.world.lootCrates, action.payload],
        },
      };
    }
    case "WORLD_LOOT_COLLECTED":
      return {
        ...state,
        world: {
          ...state.world,
          lootCrates: state.world.lootCrates.filter(
            (crate) => crate.id !== action.payload.id
          ),
        },
      };
    case "WORLD_RESET":
      return {
        ...state,
        world: { ...initialWorldState },
      };
    case "QUESTS_SNAPSHOT":
      return {
        ...state,
        quests: {
          ...state.quests,
          active: action.payload.map((quest) => normalizeQuest(quest)),
          lastQuestEventAt: new Date().toISOString(),
        },
      };
    case "PROGRESSION_SNAPSHOT":
      return {
        ...state,
        progression: {
          stats: normalizeProgression(action.payload),
          lastUpdatedAt: new Date().toISOString(),
        },
      };
    case "EVENT_RECEIVED":
      return reduceEvent(state, action.payload);
    default:
      return state;
  }
};

const AppStateContext = createContext<AppState | null>(null);
const AppDispatchContext = createContext<Dispatch<AppAction> | null>(null);

export const AppStateProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const memoState = useMemo(() => state, [state]);

  return (
    <AppStateContext.Provider value={memoState}>
      <AppDispatchContext.Provider value={dispatch}>
        {children}
      </AppDispatchContext.Provider>
    </AppStateContext.Provider>
  );
};

export const useAppState = (): AppState => {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error("useAppState must be used within AppStateProvider.");
  }
  return context;
};

export const useAppDispatch = (): Dispatch<AppAction> => {
  const context = useContext(AppDispatchContext);
  if (!context) {
    throw new Error("useAppDispatch must be used within AppStateProvider.");
  }
  return context;
};
