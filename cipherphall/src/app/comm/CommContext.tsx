// src/app/comm/CommContext.tsx
// Comm Channels - Real-time messaging and alert system
// Street-level communication for the Gastown agent orchestration

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useEffect,
  useRef,
  ReactNode,
} from "react";
import { getWorkQueue } from "../tauri/client";
import type { WorkUnitResponse } from "../tauri/types";

// =============================================================================
// Types
// =============================================================================

/** Comm channel types */
export type CommChannel =
  | "street"      // General street chatter
  | "fixer"       // Fixer direct comms
  | "runner"      // Runner status updates
  | "matrix"      // Matrix/System alerts
  | "corp"        // Corp trace warnings
  | "priority";   // High-priority alerts

/** Comm message priority */
export type CommPriority = "low" | "normal" | "high" | "critical";

/** Comm message */
export interface CommMessage {
  id: string;
  channel: CommChannel;
  priority: CommPriority;
  sender: string;
  content: string;
  timestamp: Date;
  jobId?: string;
  metadata?: {
    icon?: string;
    color?: string;
    sound?: boolean;
    sticky?: boolean;
  };
}

/** Alert for critical notifications */
export interface CommAlert {
  id: string;
  type: "ice" | "flatline" | "extraction" | "trace" | "system";
  title: string;
  message: string;
  timestamp: Date;
  jobId?: string;
  dismissed: boolean;
}

/** Runner status for the grid */
export interface RunnerStatus {
  callsign: string;
  jobId: string;
  status: "jacking" | "running" | "cached" | "extracted" | "flatlined" | "ghosted";
  progress: number;
  fixer: string;
  prompt?: string;
  startedAt: Date;
}

/** Comm state */
export interface CommState {
  messages: CommMessage[];
  alerts: CommAlert[];
  runners: RunnerStatus[];
  activeChannel: CommChannel | "all";
  unreadCount: Record<CommChannel, number>;
  isMuted: boolean;
  isConnected: boolean;
}

type CommAction =
  | { type: "ADD_MESSAGE"; message: Omit<CommMessage, "id" | "timestamp"> }
  | { type: "ADD_ALERT"; alert: Omit<CommAlert, "id" | "timestamp" | "dismissed"> }
  | { type: "DISMISS_ALERT"; alertId: string }
  | { type: "SET_CHANNEL"; channel: CommChannel | "all" }
  | { type: "SET_RUNNERS"; runners: RunnerStatus[] }
  | { type: "UPDATE_RUNNER"; jobId: string; status: Partial<RunnerStatus> }
  | { type: "REMOVE_RUNNER"; jobId: string }
  | { type: "MARK_READ"; channel: CommChannel }
  | { type: "SET_MUTED"; muted: boolean }
  | { type: "SET_CONNECTED"; connected: boolean }
  | { type: "CLEAR_CHANNEL"; channel: CommChannel };

// =============================================================================
// Runner Callsigns
// =============================================================================

const CALLSIGNS = [
  "RAZOR", "GHOST", "SPIKE", "BLADE", "FANG",
  "WOLF", "HAWK", "VIPER", "STORM", "PHOENIX",
  "CIPHER", "PROXY", "NOVA", "ZERO", "ECHO",
  "JACK", "SHADE", "CHROME", "DECKER", "TRACE",
];

const callsignMap = new Map<string, string>();

export function getCallsign(jobId: string): string {
  if (!callsignMap.has(jobId)) {
    const index = callsignMap.size % CALLSIGNS.length;
    callsignMap.set(jobId, CALLSIGNS[index]);
  }
  return callsignMap.get(jobId)!;
}

// =============================================================================
// Colors and Icons
// =============================================================================

export function getChannelColor(channel: CommChannel): string {
  switch (channel) {
    case "street": return "#888";
    case "fixer": return "#00d4ff";
    case "runner": return "#00ffff";
    case "matrix": return "#bf00ff";
    case "corp": return "#ff6600";
    case "priority": return "#ff0040";
    default: return "#999";
  }
}

export function getChannelIcon(channel: CommChannel): string {
  switch (channel) {
    case "street": return "◎";
    case "fixer": return "◆";
    case "runner": return "▶";
    case "matrix": return "◈";
    case "corp": return "!";
    case "priority": return "⚠";
    default: return "•";
  }
}

export function getPriorityColor(priority: CommPriority): string {
  switch (priority) {
    case "low": return "#666";
    case "normal": return "#888";
    case "high": return "#ff6600";
    case "critical": return "#ff0040";
    default: return "#888";
  }
}

export function getStatusIcon(status: RunnerStatus["status"]): string {
  switch (status) {
    case "jacking": return "◌";
    case "running": return "▶";
    case "cached": return "⏸";
    case "extracted": return "✓";
    case "flatlined": return "✗";
    case "ghosted": return "⊘";
    default: return "?";
  }
}

export function getStatusColor(status: RunnerStatus["status"]): string {
  switch (status) {
    case "jacking": return "#666";
    case "running": return "#00ffff";
    case "cached": return "#bf00ff";
    case "extracted": return "#ffd700";
    case "flatlined": return "#ff0040";
    case "ghosted": return "#ff6600";
    default: return "#999";
  }
}

// =============================================================================
// Initial State
// =============================================================================

const initialState: CommState = {
  messages: [],
  alerts: [],
  runners: [],
  activeChannel: "all",
  unreadCount: {
    street: 0,
    fixer: 0,
    runner: 0,
    matrix: 0,
    corp: 0,
    priority: 0,
  },
  isMuted: false,
  isConnected: false,
};

// =============================================================================
// Reducer
// =============================================================================

function generateId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function commReducer(state: CommState, action: CommAction): CommState {
  switch (action.type) {
    case "ADD_MESSAGE":
      return {
        ...state,
        messages: [
          { ...action.message, id: generateId(), timestamp: new Date() },
          ...state.messages,
        ].slice(0, 100), // Keep last 100 messages
        unreadCount: {
          ...state.unreadCount,
          [action.message.channel]: state.unreadCount[action.message.channel] + 1,
        },
      };

    case "ADD_ALERT":
      return {
        ...state,
        alerts: [
          { ...action.alert, id: generateId(), timestamp: new Date(), dismissed: false },
          ...state.alerts,
        ].slice(0, 20), // Keep last 20 alerts
      };

    case "DISMISS_ALERT":
      return {
        ...state,
        alerts: state.alerts.map((a) =>
          a.id === action.alertId ? { ...a, dismissed: true } : a
        ),
      };

    case "SET_CHANNEL":
      return {
        ...state,
        activeChannel: action.channel,
        unreadCount:
          action.channel === "all"
            ? state.unreadCount
            : { ...state.unreadCount, [action.channel]: 0 },
      };

    case "SET_RUNNERS":
      return {
        ...state,
        runners: action.runners,
      };

    case "UPDATE_RUNNER":
      return {
        ...state,
        runners: state.runners.map((r) =>
          r.jobId === action.jobId ? { ...r, ...action.status } : r
        ),
      };

    case "REMOVE_RUNNER":
      return {
        ...state,
        runners: state.runners.filter((r) => r.jobId !== action.jobId),
      };

    case "MARK_READ":
      return {
        ...state,
        unreadCount: { ...state.unreadCount, [action.channel]: 0 },
      };

    case "SET_MUTED":
      return {
        ...state,
        isMuted: action.muted,
      };

    case "SET_CONNECTED":
      return {
        ...state,
        isConnected: action.connected,
      };

    case "CLEAR_CHANNEL":
      return {
        ...state,
        messages: state.messages.filter((m) => m.channel !== action.channel),
      };

    default:
      return state;
  }
}

// =============================================================================
// Context
// =============================================================================

interface CommContextValue {
  state: CommState;
  postMessage: (message: Omit<CommMessage, "id" | "timestamp">) => void;
  postAlert: (alert: Omit<CommAlert, "id" | "timestamp" | "dismissed">) => void;
  dismissAlert: (alertId: string) => void;
  setChannel: (channel: CommChannel | "all") => void;
  markRead: (channel: CommChannel) => void;
  setMuted: (muted: boolean) => void;
  clearChannel: (channel: CommChannel) => void;
  // Convenience methods
  fixerSays: (fixer: string, content: string, priority?: CommPriority) => void;
  runnerUpdate: (jobId: string, content: string, priority?: CommPriority) => void;
  matrixAlert: (content: string, priority?: CommPriority) => void;
  corpTrace: (content: string, level: number) => void;
}

const CommContext = createContext<CommContextValue | null>(null);

// =============================================================================
// Provider
// =============================================================================

interface CommProviderProps {
  children: ReactNode;
  pollInterval?: number;
}

export function CommProvider({ children, pollInterval = 3000 }: CommProviderProps) {
  const [state, dispatch] = useReducer(commReducer, initialState);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const previousJobsRef = useRef<Map<string, string>>(new Map());

  // Post a message
  const postMessage = useCallback((message: Omit<CommMessage, "id" | "timestamp">) => {
    dispatch({ type: "ADD_MESSAGE", message });
  }, []);

  // Post an alert
  const postAlert = useCallback((alert: Omit<CommAlert, "id" | "timestamp" | "dismissed">) => {
    dispatch({ type: "ADD_ALERT", alert });
  }, []);

  // Dismiss an alert
  const dismissAlert = useCallback((alertId: string) => {
    dispatch({ type: "DISMISS_ALERT", alertId });
  }, []);

  // Set active channel
  const setChannel = useCallback((channel: CommChannel | "all") => {
    dispatch({ type: "SET_CHANNEL", channel });
  }, []);

  // Mark channel as read
  const markRead = useCallback((channel: CommChannel) => {
    dispatch({ type: "MARK_READ", channel });
  }, []);

  // Set muted state
  const setMuted = useCallback((muted: boolean) => {
    dispatch({ type: "SET_MUTED", muted });
  }, []);

  // Clear channel
  const clearChannel = useCallback((channel: CommChannel) => {
    dispatch({ type: "CLEAR_CHANNEL", channel });
  }, []);

  // Convenience: Fixer message
  const fixerSays = useCallback((fixer: string, content: string, priority: CommPriority = "normal") => {
    postMessage({
      channel: "fixer",
      priority,
      sender: fixer,
      content,
    });
  }, [postMessage]);

  // Convenience: Runner update
  const runnerUpdate = useCallback((jobId: string, content: string, priority: CommPriority = "normal") => {
    const callsign = getCallsign(jobId);
    postMessage({
      channel: "runner",
      priority,
      sender: callsign,
      content,
      jobId,
    });
  }, [postMessage]);

  // Convenience: Matrix alert
  const matrixAlert = useCallback((content: string, priority: CommPriority = "normal") => {
    postMessage({
      channel: "matrix",
      priority,
      sender: "MATRIX",
      content,
    });
  }, [postMessage]);

  // Convenience: Corp trace
  const corpTrace = useCallback((content: string, level: number) => {
    const priority: CommPriority = level >= 80 ? "critical" : level >= 60 ? "high" : "normal";
    postMessage({
      channel: "corp",
      priority,
      sender: "TRACE",
      content,
    });

    if (level >= 80) {
      postAlert({
        type: "trace",
        title: "CORP TRACE DETECTED",
        message: content,
      });
    }
  }, [postMessage, postAlert]);

  // Map job status to runner status
  const mapJobToRunner = (job: WorkUnitResponse): RunnerStatus => {
    let status: RunnerStatus["status"] = "jacking";
    if (job.status === "running") status = "running";
    else if (job.status === "checkpointed") status = "cached";
    else if (job.status === "done") status = "extracted";
    else if (job.status === "failed" || job.status === "abandoned") status = "flatlined";
    else if (job.status === "cancelled") status = "ghosted";

    return {
      callsign: getCallsign(job.id),
      jobId: job.id,
      status,
      progress: job.checkpoint_progress ?? 0,
      fixer: job.provider === "claude" ? "Ms. Claude" : "Mr. Codex",
      prompt: job.prompt ?? undefined,
      startedAt: new Date(job.started_at ?? job.created_at),
    };
  };

  // Poll for job updates
  const pollJobs = useCallback(async () => {
    try {
      const result = await getWorkQueue();
      if (!result.ok || !result.data) return;

      const jobs = result.data;
      const prevJobs = previousJobsRef.current;

      // Check for status changes
      for (const job of jobs) {
        const prevStatus = prevJobs.get(job.id);

        if (!prevStatus) {
          // New job
          runnerUpdate(job.id, `Jacking in - ${job.prompt?.slice(0, 50) ?? "Contract accepted"}`);
        } else if (prevStatus !== job.status) {
          // Status changed
          const callsign = getCallsign(job.id);

          switch (job.status) {
            case "running":
              runnerUpdate(job.id, `Running the shadows...`);
              break;
            case "checkpointed":
              runnerUpdate(job.id, `Data cached at step ${job.checkpoint_step ?? "?"}`, "high");
              matrixAlert(`${callsign} cached data. Ready to resume.`);
              break;
            case "done":
              runnerUpdate(job.id, `Extraction complete!`, "high");
              postAlert({
                type: "extraction",
                title: "EXTRACTION COMPLETE",
                message: `${callsign} completed the run successfully.`,
                jobId: job.id,
              });
              break;
            case "failed":
            case "abandoned":
              runnerUpdate(job.id, `FLATLINED. ${job.error ?? "Unknown error"}`, "critical");
              postAlert({
                type: "flatline",
                title: "RUNNER DOWN",
                message: `${callsign} flatlined. ${job.error ?? "Check the logs."}`,
                jobId: job.id,
              });
              break;
            case "cancelled":
              runnerUpdate(job.id, `Ghosted. Run aborted.`);
              break;
          }
        }
      }

      // Update previous jobs map
      previousJobsRef.current = new Map(jobs.map((j) => [j.id, j.status]));

      // Update runner grid
      const activeJobs = jobs.filter(
        (j) => j.status === "running" || j.status === "checkpointed" || j.status === "queued"
      );
      dispatch({ type: "SET_RUNNERS", runners: activeJobs.map(mapJobToRunner) });
      dispatch({ type: "SET_CONNECTED", connected: true });
    } catch (err) {
      dispatch({ type: "SET_CONNECTED", connected: false });
    }
  }, [runnerUpdate, matrixAlert, postAlert]);

  // Start polling
  useEffect(() => {
    pollJobs(); // Initial fetch
    pollRef.current = setInterval(pollJobs, pollInterval);

    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
      }
    };
  }, [pollJobs, pollInterval]);

  const value: CommContextValue = {
    state,
    postMessage,
    postAlert,
    dismissAlert,
    setChannel,
    markRead,
    setMuted,
    clearChannel,
    fixerSays,
    runnerUpdate,
    matrixAlert,
    corpTrace,
  };

  return <CommContext.Provider value={value}>{children}</CommContext.Provider>;
}

// =============================================================================
// Hook
// =============================================================================

export function useComm(): CommContextValue {
  const context = useContext(CommContext);
  if (!context) {
    throw new Error("useComm must be used within a CommProvider");
  }
  return context;
}

export default CommContext;
