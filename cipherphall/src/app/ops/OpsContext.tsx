// src/app/ops/OpsContext.tsx
// Operations Board context - state management for the Gastown agent orchestration UI

import React, {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  ReactNode,
} from "react";
import {
  WorkUnitResponse,
  QueueStats,
  SwarmStats,
  ProviderInfo,
  RecoverySummaryResponse,
} from "../tauri/types";
import {
  getWorkQueue,
  getQueueStats,
  getSwarmStats,
  listProviders,
  cancelWork,
  retryWork,
  runRecovery,
  compactLedger,
} from "../tauri/client";

// ============================================================================
// Types
// ============================================================================

/** Street event types for the feed */
export type StreetEventType =
  | "contract_posted"
  | "runner_jacked"
  | "matrix_trace"
  | "data_cached"
  | "extraction_complete"
  | "flatlined"
  | "run_aborted"
  | "salvage_run"
  | "fixer_online"
  | "fixer_offline"
  | "payday";             // Operation fully extracted

/** Street event for the activity feed */
export interface StreetEvent {
  id: string;
  timestamp: Date;
  type: StreetEventType;
  jobId?: string;
  message: string;
  nuyen?: number;
  runner?: string;
}

/** Runner slot status */
export type RunnerSlotStatus = "idle" | "deployed" | "burned" | "offline";

/** Runner slot in the grid */
export interface RunnerSlot {
  id: string;
  status: RunnerSlotStatus;
  callsign?: string;
  jobId?: string;
  fixer?: string;
  progress?: number;
}

/** Operation status */
export type OperationStatus =
  | "briefing"
  | "active"
  | "partial"
  | "extracted"
  | "burned";

/** Threat level */
export type ThreatLevel = "milk_run" | "standard" | "hot" | "suicide";

/** Operation wrapping multiple jobs */
export interface Operation {
  id: string;
  codename: string;
  status: OperationStatus;
  jobIds: string[];
  progress: number;
  extractedCount: number;
  totalCount: number;
  threatLevel: ThreatLevel;
  createdAt: Date;
}

/** Ops state */
export interface OpsState {
  // Core data
  jobs: WorkUnitResponse[];
  queueStats: QueueStats | null;
  swarmStats: SwarmStats | null;
  providers: ProviderInfo[];

  // Derived data
  operations: Operation[];
  streetFeed: StreetEvent[];
  runnerSlots: RunnerSlot[];

  // UI state
  selectedJobId: string | null;
  isLoading: boolean;
  error: string | null;
  lastRefreshAt: Date | null;
}

type OpsAction =
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_ERROR"; payload: string | null }
  | { type: "SET_JOBS"; payload: WorkUnitResponse[] }
  | { type: "SET_QUEUE_STATS"; payload: QueueStats }
  | { type: "SET_SWARM_STATS"; payload: SwarmStats }
  | { type: "SET_PROVIDERS"; payload: ProviderInfo[] }
  | { type: "SELECT_JOB"; payload: string | null }
  | { type: "ADD_STREET_EVENT"; payload: StreetEvent }
  | { type: "REFRESH_COMPLETE" };

// ============================================================================
// Codename Generator
// ============================================================================

const PREFIXES = [
  "SHADOW", "CHROME", "DRAGON", "GHOST", "RAZOR",
  "CIPHER", "NEON", "SILVER", "BLACK", "IRON",
  "STORM", "NIGHT", "BLOOD", "FROST", "FIRE",
];

const SUFFIXES = [
  "STRIKE", "FIST", "CLAW", "DANCE", "RUN",
  "HUNT", "FALL", "WAVE", "EDGE", "BLADE",
  "STORM", "WIND", "FURY", "HEART", "SOUL",
];

const CALLSIGNS = [
  "RAZOR", "GHOST", "SPIKE", "BLADE", "FANG",
  "WOLF", "HAWK", "VIPER", "STORM", "PHOENIX",
  "CIPHER", "PROXY", "NOVA", "ZERO", "ECHO",
];

export function generateCodename(): string {
  const prefix = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
  const suffix = SUFFIXES[Math.floor(Math.random() * SUFFIXES.length)];
  return `${prefix}_${suffix}`;
}

export function generateCallsign(): string {
  return CALLSIGNS[Math.floor(Math.random() * CALLSIGNS.length)];
}

// ============================================================================
// Shadowrun Terminology Mapping
// ============================================================================

export function mapStatusToStreet(status: string): string {
  switch (status) {
    case "queued": return "On the Board";
    case "running": return "Jacked In";
    case "checkpointed": return "Data Cached";
    case "done": return "Extracted";
    case "failed": return "Flatlined";
    case "cancelled": return "Ghosted";
    case "abandoned": return "Burned";
    default: return status;
  }
}

export function getStatusIcon(status: string): string {
  switch (status) {
    case "queued": return "○";
    case "running": return "▶";
    case "checkpointed": return "⏸";
    case "done": return "✓";
    case "failed": return "✗";
    case "cancelled": return "⊘";
    case "abandoned": return "✗";
    default: return "?";
  }
}

export function getStatusColor(status: string): string {
  switch (status) {
    case "queued": return "#666";
    case "running": return "#00ffff";
    case "checkpointed": return "#bf00ff";
    case "done": return "#ffd700";
    case "failed": return "#ff0040";
    case "cancelled": return "#ff6600";
    case "abandoned": return "#ff0040";
    default: return "#999";
  }
}

export function getThreatColor(threat: ThreatLevel): string {
  switch (threat) {
    case "milk_run": return "#00ff88";
    case "standard": return "#00d4ff";
    case "hot": return "#ff6600";
    case "suicide": return "#ff0040";
    default: return "#999";
  }
}

// ============================================================================
// Reducer
// ============================================================================

const initialState: OpsState = {
  jobs: [],
  queueStats: null,
  swarmStats: null,
  providers: [],
  operations: [],
  streetFeed: [],
  runnerSlots: [],
  selectedJobId: null,
  isLoading: false,
  error: null,
  lastRefreshAt: null,
};

function deriveRunnerSlots(jobs: WorkUnitResponse[], maxSlots: number): RunnerSlot[] {
  const runningJobs = jobs.filter(j => j.status === "running");
  const slots: RunnerSlot[] = [];

  // Fill with running jobs
  for (let i = 0; i < maxSlots; i++) {
    const job = runningJobs[i];
    if (job) {
      slots.push({
        id: `slot-${i}`,
        status: "deployed",
        callsign: CALLSIGNS[i % CALLSIGNS.length],
        jobId: job.id,
        fixer: job.provider,
        progress: job.checkpoint_progress ?? 0,
      });
    } else {
      slots.push({
        id: `slot-${i}`,
        status: "idle",
        callsign: CALLSIGNS[i % CALLSIGNS.length],
      });
    }
  }

  return slots;
}

function deriveOperations(jobs: WorkUnitResponse[]): Operation[] {
  // Group jobs by quest_id (if any) or create single-job operations
  const byQuest = new Map<string, WorkUnitResponse[]>();
  const standalone: WorkUnitResponse[] = [];

  for (const job of jobs) {
    if (job.quest_id) {
      const existing = byQuest.get(job.quest_id) ?? [];
      existing.push(job);
      byQuest.set(job.quest_id, existing);
    } else {
      standalone.push(job);
    }
  }

  const ops: Operation[] = [];

  // Create operations from quest groups
  for (const [questId, questJobs] of byQuest) {
    const doneCount = questJobs.filter(j => j.status === "done").length;
    const failedCount = questJobs.filter(j => j.status === "failed" || j.status === "abandoned").length;
    const activeCount = questJobs.filter(j => j.status === "running" || j.status === "checkpointed").length;

    let status: OperationStatus = "briefing";
    if (activeCount > 0) status = "active";
    if (doneCount > 0 && doneCount < questJobs.length) status = "partial";
    if (doneCount === questJobs.length) status = "extracted";
    if (failedCount > 0) status = "burned";

    ops.push({
      id: questId,
      codename: generateCodename(),
      status,
      jobIds: questJobs.map(j => j.id),
      progress: questJobs.length > 0 ? (doneCount / questJobs.length) * 100 : 0,
      extractedCount: doneCount,
      totalCount: questJobs.length,
      threatLevel: questJobs.length > 3 ? "hot" : "standard",
      createdAt: new Date(questJobs[0].created_at),
    });
  }

  // Create single-job operations for standalone work
  for (const job of standalone) {
    let status: OperationStatus = "briefing";
    if (job.status === "running" || job.status === "checkpointed") status = "active";
    if (job.status === "done") status = "extracted";
    if (job.status === "failed" || job.status === "abandoned") status = "burned";

    ops.push({
      id: job.id,
      codename: generateCodename(),
      status,
      jobIds: [job.id],
      progress: job.status === "done" ? 100 : (job.checkpoint_progress ?? 0) * 100,
      extractedCount: job.status === "done" ? 1 : 0,
      totalCount: 1,
      threatLevel: "milk_run",
      createdAt: new Date(job.created_at),
    });
  }

  return ops.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

function opsReducer(state: OpsState, action: OpsAction): OpsState {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, isLoading: action.payload };

    case "SET_ERROR":
      return { ...state, error: action.payload, isLoading: false };

    case "SET_JOBS": {
      const maxSlots = state.swarmStats?.max_concurrent ?? 5;
      return {
        ...state,
        jobs: action.payload,
        runnerSlots: deriveRunnerSlots(action.payload, maxSlots),
        operations: deriveOperations(action.payload),
      };
    }

    case "SET_QUEUE_STATS":
      return { ...state, queueStats: action.payload };

    case "SET_SWARM_STATS": {
      const maxSlots = action.payload.max_concurrent;
      return {
        ...state,
        swarmStats: action.payload,
        runnerSlots: deriveRunnerSlots(state.jobs, maxSlots),
      };
    }

    case "SET_PROVIDERS":
      return { ...state, providers: action.payload };

    case "SELECT_JOB":
      return { ...state, selectedJobId: action.payload };

    case "ADD_STREET_EVENT":
      return {
        ...state,
        streetFeed: [action.payload, ...state.streetFeed].slice(0, 50),
      };

    case "REFRESH_COMPLETE":
      return {
        ...state,
        isLoading: false,
        lastRefreshAt: new Date(),
      };

    default:
      return state;
  }
}

// ============================================================================
// Context
// ============================================================================

interface OpsContextValue {
  state: OpsState;
  refreshOps: () => Promise<void>;
  selectJob: (jobId: string | null) => void;
  abortRun: (jobId: string) => Promise<void>;
  retryRun: (jobId: string) => Promise<void>;
  runSalvage: () => Promise<RecoverySummaryResponse | null>;
  compactData: () => Promise<void>;
}

const OpsContext = createContext<OpsContextValue | null>(null);

// ============================================================================
// Provider
// ============================================================================

interface OpsProviderProps {
  children: ReactNode;
  pollInterval?: number; // ms, default 5000
}

export function OpsProvider({ children, pollInterval = 5000 }: OpsProviderProps) {
  const [state, dispatch] = useReducer(opsReducer, initialState);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const previousJobsRef = useRef<Map<string, string>>(new Map());

  const refreshOps = useCallback(async () => {
    dispatch({ type: "SET_LOADING", payload: true });

    try {
      // Fetch all data in parallel
      const [queueRes, statsRes, swarmRes, providersRes] = await Promise.all([
        getWorkQueue(),
        getQueueStats(),
        getSwarmStats(),
        listProviders(),
      ]);

      if (queueRes.ok && queueRes.data) {
        // Generate street events for status changes
        const newJobs = queueRes.data;
        const prevJobs = previousJobsRef.current;

        for (const job of newJobs) {
          const prevStatus = prevJobs.get(job.id);
          if (prevStatus && prevStatus !== job.status) {
            // Status changed - create event
            let eventType: StreetEventType = "matrix_trace";
            if (job.status === "running" && prevStatus === "queued") eventType = "runner_jacked";
            else if (job.status === "checkpointed") eventType = "data_cached";
            else if (job.status === "done") eventType = "extraction_complete";
            else if (job.status === "failed" || job.status === "abandoned") eventType = "flatlined";
            else if (job.status === "cancelled") eventType = "run_aborted";

            dispatch({
              type: "ADD_STREET_EVENT",
              payload: {
                id: `event-${Date.now()}-${job.id}`,
                timestamp: new Date(),
                type: eventType,
                jobId: job.id,
                message: `${job.id.slice(0, 8)} ${mapStatusToStreet(job.status)}`,
                runner: CALLSIGNS[Math.floor(Math.random() * CALLSIGNS.length)],
              },
            });
          } else if (!prevStatus) {
            // New job
            dispatch({
              type: "ADD_STREET_EVENT",
              payload: {
                id: `event-${Date.now()}-${job.id}`,
                timestamp: new Date(),
                type: "contract_posted",
                jobId: job.id,
                message: `Contract posted: ${job.prompt?.slice(0, 30) ?? job.id.slice(0, 8)}...`,
              },
            });
          }
        }

        // Update previous jobs map
        previousJobsRef.current = new Map(newJobs.map(j => [j.id, j.status]));

        dispatch({ type: "SET_JOBS", payload: newJobs });
      }

      if (statsRes.ok && statsRes.data) {
        dispatch({ type: "SET_QUEUE_STATS", payload: statsRes.data });
      }

      if (swarmRes.ok && swarmRes.data) {
        dispatch({ type: "SET_SWARM_STATS", payload: swarmRes.data });
      }

      if (providersRes.ok && providersRes.data) {
        dispatch({ type: "SET_PROVIDERS", payload: providersRes.data });
      }

      dispatch({ type: "REFRESH_COMPLETE" });
    } catch (err) {
      dispatch({
        type: "SET_ERROR",
        payload: err instanceof Error ? err.message : "Failed to refresh ops data",
      });
    }
  }, []);

  const selectJob = useCallback((jobId: string | null) => {
    dispatch({ type: "SELECT_JOB", payload: jobId });
  }, []);

  const abortRun = useCallback(async (jobId: string) => {
    const result = await cancelWork(jobId);
    if (result.ok) {
      dispatch({
        type: "ADD_STREET_EVENT",
        payload: {
          id: `event-${Date.now()}-abort`,
          timestamp: new Date(),
          type: "run_aborted",
          jobId,
          message: `Run aborted: ${jobId.slice(0, 8)}`,
        },
      });
      await refreshOps();
    }
  }, [refreshOps]);

  const retryRun = useCallback(async (jobId: string) => {
    const result = await retryWork(jobId);
    if (result.ok) {
      dispatch({
        type: "ADD_STREET_EVENT",
        payload: {
          id: `event-${Date.now()}-retry`,
          timestamp: new Date(),
          type: "contract_posted",
          jobId,
          message: `Contract reposted: ${jobId.slice(0, 8)}`,
        },
      });
      await refreshOps();
    }
  }, [refreshOps]);

  const runSalvage = useCallback(async (): Promise<RecoverySummaryResponse | null> => {
    const result = await runRecovery();
    if (result.ok && result.data) {
      dispatch({
        type: "ADD_STREET_EVENT",
        payload: {
          id: `event-${Date.now()}-salvage`,
          timestamp: new Date(),
          type: "salvage_run",
          message: `Salvage complete: ${result.data.total_actions} actions`,
        },
      });
      await refreshOps();
      return result.data;
    }
    return null;
  }, [refreshOps]);

  const compactData = useCallback(async () => {
    await compactLedger();
    await refreshOps();
  }, [refreshOps]);

  // Initial fetch
  useEffect(() => {
    refreshOps();
  }, [refreshOps]);

  // Set up polling
  useEffect(() => {
    pollRef.current = setInterval(refreshOps, pollInterval);
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
      }
    };
  }, [refreshOps, pollInterval]);

  const value: OpsContextValue = {
    state,
    refreshOps,
    selectJob,
    abortRun,
    retryRun,
    runSalvage,
    compactData,
  };

  return (
    <OpsContext.Provider value={value}>
      {children}
    </OpsContext.Provider>
  );
}

// ============================================================================
// Hook
// ============================================================================

export function useOps(): OpsContextValue {
  const context = useContext(OpsContext);
  if (!context) {
    throw new Error("useOps must be used within an OpsProvider");
  }
  return context;
}
