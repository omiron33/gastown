// src/app/deck/DeckContext.tsx
// The Deck - Cyberdeck Console Context
// Manages Matrix state for the diegetic terminal interface

import React, { createContext, useContext, useReducer, useCallback, useRef, ReactNode } from "react";
import {
  cancelWork,
  getWorkQueue,
  getQueueStats,
  listProviders,
  sendGtMail,
} from "../tauri/client";
import { queueConciergeVibe, swarmConciergeVibe } from "../../lib/persona";
import type { WorkUnitResponse, ProviderInfo, QueueStats } from "../tauri/types";

// =============================================================================
// Types
// =============================================================================

export type MatrixLineType =
  | "input"        // Runner command
  | "output"       // Fixer response
  | "system"       // Matrix system message
  | "ice"          // ICE encounter
  | "trace"        // Corp trace activity
  | "cache"        // Data cache/checkpoint
  | "loot"         // Successful extraction
  | "divider";     // Visual separator

export interface MatrixLine {
  id: string;
  type: MatrixLineType;
  content: string;
  timestamp: Date;
  jobId?: string;
  metadata?: {
    progress?: number;
    iceType?: string;
    threatLevel?: number;
    fixer?: string;
    nuyen?: number;
  };
}

export type JackStatus = "online" | "offline" | "combat";
export type FixerType = "claude" | "codex";

export interface DeckState {
  mode: "street" | "matrix";
  activeFixer: FixerType;
  commandHistory: string[];
  historyIndex: number;
  dataStream: MatrixLine[];
  activeRun: string | null;
  jackStatus: JackStatus;
  targetRepo: string | null;
  traceLevel: number; // 0-100
  nuyen: number;
  // Backend data
  activeJobs: WorkUnitResponse[];
  queueStats: QueueStats | null;
  providers: ProviderInfo[];
  isLoading: boolean;
}

// =============================================================================
// Actions
// =============================================================================

type DeckAction =
  | { type: "JACK_IN" }
  | { type: "JACK_OUT" }
  | { type: "SET_FIXER"; fixer: FixerType }
  | { type: "SET_TARGET"; target: string | null }
  | { type: "ADD_LINE"; line: Omit<MatrixLine, "id" | "timestamp"> }
  | { type: "ADD_COMMAND"; command: string }
  | { type: "CLEAR_STREAM" }
  | { type: "SET_HISTORY_INDEX"; index: number }
  | { type: "SET_ACTIVE_RUN"; jobId: string | null }
  | { type: "SET_TRACE_LEVEL"; level: number }
  | { type: "ADD_NUYEN"; amount: number }
  | { type: "SET_JACK_STATUS"; status: JackStatus }
  | { type: "SET_JOBS"; jobs: WorkUnitResponse[] }
  | { type: "SET_QUEUE_STATS"; stats: QueueStats }
  | { type: "SET_PROVIDERS"; providers: ProviderInfo[] }
  | { type: "SET_LOADING"; loading: boolean };

// =============================================================================
// Initial State
// =============================================================================

const initialState: DeckState = {
  mode: "matrix",
  activeFixer: "claude",
  commandHistory: [],
  historyIndex: -1,
  dataStream: [],
  activeRun: null,
  jackStatus: "offline",
  targetRepo: null,
  traceLevel: 0,
  nuyen: 0,
  activeJobs: [],
  queueStats: null,
  providers: [],
  isLoading: false,
};

// Runner callsigns for display
const RUNNER_CALLSIGNS = [
  "RAZOR", "GHOST", "SPIKE", "BLADE", "FANG",
  "WOLF", "HAWK", "VIPER", "STORM", "PHOENIX",
  "CIPHER", "PROXY", "NOVA", "ZERO", "ECHO",
];

function getRandomCallsign(): string {
  return RUNNER_CALLSIGNS[Math.floor(Math.random() * RUNNER_CALLSIGNS.length)];
}

// =============================================================================
// Reducer
// =============================================================================

function generateId(): string {
  return `line-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function deckReducer(state: DeckState, action: DeckAction): DeckState {
  switch (action.type) {
    case "JACK_IN":
      return {
        ...state,
        jackStatus: "online",
        mode: "matrix",
      };

    case "JACK_OUT":
      return {
        ...state,
        jackStatus: "offline",
        mode: "street",
        activeRun: null,
      };

    case "SET_FIXER":
      return {
        ...state,
        activeFixer: action.fixer,
      };

    case "SET_TARGET":
      return {
        ...state,
        targetRepo: action.target,
      };

    case "ADD_LINE":
      return {
        ...state,
        dataStream: [
          ...state.dataStream,
          {
            ...action.line,
            id: generateId(),
            timestamp: new Date(),
          },
        ],
      };

    case "ADD_COMMAND":
      return {
        ...state,
        commandHistory: [...state.commandHistory, action.command],
        historyIndex: -1,
      };

    case "CLEAR_STREAM":
      return {
        ...state,
        dataStream: [],
      };

    case "SET_HISTORY_INDEX":
      return {
        ...state,
        historyIndex: action.index,
      };

    case "SET_ACTIVE_RUN":
      return {
        ...state,
        activeRun: action.jobId,
        jackStatus: action.jobId ? "combat" : state.jackStatus === "combat" ? "online" : state.jackStatus,
      };

    case "SET_TRACE_LEVEL":
      return {
        ...state,
        traceLevel: Math.max(0, Math.min(100, action.level)),
      };

    case "ADD_NUYEN":
      return {
        ...state,
        nuyen: state.nuyen + action.amount,
      };

    case "SET_JACK_STATUS":
      return {
        ...state,
        jackStatus: action.status,
      };

    case "SET_JOBS":
      return {
        ...state,
        activeJobs: action.jobs,
      };

    case "SET_QUEUE_STATS":
      return {
        ...state,
        queueStats: action.stats,
      };

    case "SET_PROVIDERS":
      return {
        ...state,
        providers: action.providers,
      };

    case "SET_LOADING":
      return {
        ...state,
        isLoading: action.loading,
      };

    default:
      return state;
  }
}

// =============================================================================
// Context
// =============================================================================

interface DeckContextValue {
  state: DeckState;
  jackIn: () => void;
  jackOut: () => void;
  setFixer: (fixer: FixerType) => void;
  setTarget: (target: string | null) => void;
  addLine: (line: Omit<MatrixLine, "id" | "timestamp">) => void;
  addCommand: (command: string) => void;
  clearStream: () => void;
  setHistoryIndex: (index: number) => void;
  setActiveRun: (jobId: string | null) => void;
  setTraceLevel: (level: number) => void;
  addNuyen: (amount: number) => void;
  executeCommand: (command: string) => void;
  // Backend operations
  slotJob: (prompt: string) => Promise<void>;
  assembleTeam: (count: number, prompt: string) => Promise<void>;
  abortRun: (jobId: string) => Promise<void>;
  refreshData: () => Promise<void>;
}

const DeckContext = createContext<DeckContextValue | null>(null);

// =============================================================================
// Provider
// =============================================================================

interface DeckProviderProps {
  children: ReactNode;
}

export function DeckProvider({ children }: DeckProviderProps) {
  const [state, dispatch] = useReducer(deckReducer, initialState);
  const jobCallsignsRef = useRef<Map<string, string>>(new Map());

  // Get or create callsign for a job
  const getJobCallsign = useCallback((jobId: string): string => {
    if (!jobCallsignsRef.current.has(jobId)) {
      jobCallsignsRef.current.set(jobId, getRandomCallsign());
    }
    return jobCallsignsRef.current.get(jobId)!;
  }, []);

  const addLine = useCallback((line: Omit<MatrixLine, "id" | "timestamp">) => {
    dispatch({ type: "ADD_LINE", line });
  }, []);

  // Refresh data from backend
  const refreshData = useCallback(async () => {
    dispatch({ type: "SET_LOADING", loading: true });
    try {
      const [queueRes, statsRes, providersRes] = await Promise.all([
        getWorkQueue(),
        getQueueStats(),
        listProviders(),
      ]);

      if (queueRes.ok && queueRes.data) {
        dispatch({ type: "SET_JOBS", jobs: queueRes.data });
      }
      if (statsRes.ok && statsRes.data) {
        dispatch({ type: "SET_QUEUE_STATS", stats: statsRes.data });
      }
      if (providersRes.ok && providersRes.data) {
        dispatch({ type: "SET_PROVIDERS", providers: providersRes.data });
      }
    } catch (err) {
      addLine({
        type: "ice",
        content: `Matrix error: ${err instanceof Error ? err.message : "Unknown error"}`,
      });
    } finally {
      dispatch({ type: "SET_LOADING", loading: false });
    }
  }, [addLine]);

  const jackIn = useCallback(() => {
    dispatch({ type: "JACK_IN" });
    dispatch({
      type: "ADD_LINE",
      line: {
        type: "system",
        content: "NEURAL LINK ESTABLISHED. Welcome to the Matrix, runner.",
      },
    });
    // Fetch initial data when jacking in
    refreshData();
  }, [refreshData]);

  const jackOut = useCallback(() => {
    dispatch({
      type: "ADD_LINE",
      line: {
        type: "system",
        content: "DISCONNECTING... Neural link severed. Back to meatspace.",
      },
    });
    dispatch({ type: "JACK_OUT" });
  }, []);

  const setFixer = useCallback((fixer: FixerType) => {
    dispatch({ type: "SET_FIXER", fixer });
    const fixerName = fixer === "claude" ? "Ms. Claude" : "Mr. Codex";
    dispatch({
      type: "ADD_LINE",
      line: {
        type: "system",
        content: `Switching contact to ${fixerName}...`,
        metadata: { fixer },
      },
    });
  }, []);

  const setTarget = useCallback((target: string | null) => {
    dispatch({ type: "SET_TARGET", target });
    if (target) {
      dispatch({
        type: "ADD_LINE",
        line: {
          type: "system",
          content: `TARGET ACQUIRED: ${target}`,
        },
      });
    }
  }, []);

  const addCommand = useCallback((command: string) => {
    dispatch({ type: "ADD_COMMAND", command });
  }, []);

  const clearStream = useCallback(() => {
    dispatch({ type: "CLEAR_STREAM" });
  }, []);

  const setHistoryIndex = useCallback((index: number) => {
    dispatch({ type: "SET_HISTORY_INDEX", index });
  }, []);

  const setActiveRun = useCallback((jobId: string | null) => {
    dispatch({ type: "SET_ACTIVE_RUN", jobId });
  }, []);

  const setTraceLevel = useCallback((level: number) => {
    dispatch({ type: "SET_TRACE_LEVEL", level });
  }, []);

  const addNuyen = useCallback((amount: number) => {
    dispatch({ type: "ADD_NUYEN", amount });
  }, []);

  // Slot a new job (queue vibe task)
  const slotJob = useCallback(async (prompt: string) => {
    const fixerName = state.activeFixer === "claude" ? "Ms. Claude" : "Mr. Codex";
    const callsign = getRandomCallsign();

    addLine({
      type: "output",
      content: `${fixerName}: "Copy that, runner. Slotting job..."`,
      metadata: { fixer: state.activeFixer },
    });

    dispatch({ type: "SET_LOADING", loading: true });

    try {
      const result = await queueConciergeVibe({
        prompt,
        provider: state.activeFixer,
        repo_path: state.targetRepo,
      });

      if (result.ok && result.data) {
        const jobId = result.data.id;
        jobCallsignsRef.current.set(jobId, callsign);

        addLine({
          type: "system",
          content: `▶ Job slotted. Runner ${callsign} assigned.`,
          jobId,
          metadata: { fixer: state.activeFixer },
        });

        addLine({
          type: "output",
          content: `${fixerName}: "Contract ${jobId.slice(0, 8)} is on the board. ${callsign} is jacking in."`,
          jobId,
          metadata: { fixer: state.activeFixer },
        });

        dispatch({ type: "SET_ACTIVE_RUN", jobId });
        await refreshData();
      } else {
        addLine({
          type: "ice",
          content: `ICE ENCOUNTERED: ${result.error?.message ?? "Job slot failed"}`,
        });
      }
    } catch (err) {
      addLine({
        type: "ice",
        content: `BLACK ICE: ${err instanceof Error ? err.message : "Unknown error"}`,
      });
    } finally {
      dispatch({ type: "SET_LOADING", loading: false });
    }
  }, [state.activeFixer, state.targetRepo, addLine, refreshData, getJobCallsign]);

  // Assemble a runner team (swarm)
  const assembleTeam = useCallback(async (count: number, prompt: string) => {
    const fixerName = state.activeFixer === "claude" ? "Ms. Claude" : "Mr. Codex";

    addLine({
      type: "output",
      content: `${fixerName}: "Assembling a team of ${count}. This is a crew job, chummer."`,
      metadata: { fixer: state.activeFixer },
    });

    dispatch({ type: "SET_LOADING", loading: true });

    try {
      const result = await swarmConciergeVibe({
        prompt,
        count,
        providers: [state.activeFixer],
        repo_path: state.targetRepo,
      });

      if (result.ok && result.data) {
        const jobIds = result.data;
        const callsigns = jobIds.map((id, i) => {
          const callsign = RUNNER_CALLSIGNS[i % RUNNER_CALLSIGNS.length];
          jobCallsignsRef.current.set(id, callsign);
          return callsign;
        });

        addLine({
          type: "system",
          content: `▶ Team assembled: ${callsigns.join(", ")}`,
        });

        addLine({
          type: "output",
          content: `${fixerName}: "Team is locked and loaded. ${jobIds.length} runners, all jacking in parallel."`,
          metadata: { fixer: state.activeFixer },
        });

        // Show individual job assignments
        jobIds.forEach((id, i) => {
          addLine({
            type: "trace",
            content: `  └─ ${callsigns[i]}: Contract ${id.slice(0, 8)} assigned`,
            jobId: id,
          });
        });

        dispatch({ type: "SET_JACK_STATUS", status: "combat" });
        await refreshData();
      } else {
        addLine({
          type: "ice",
          content: `ICE ENCOUNTERED: ${result.error?.message ?? "Team assembly failed"}`,
        });
      }
    } catch (err) {
      addLine({
        type: "ice",
        content: `BLACK ICE: ${err instanceof Error ? err.message : "Unknown error"}`,
      });
    } finally {
      dispatch({ type: "SET_LOADING", loading: false });
    }
  }, [state.activeFixer, state.targetRepo, addLine, refreshData]);

  // Abort a run
  const abortRun = useCallback(async (jobId: string) => {
    const callsign = getJobCallsign(jobId);

    addLine({
      type: "system",
      content: `⊘ Aborting ${callsign}'s run...`,
      jobId,
    });

    try {
      const result = await cancelWork(jobId);

      if (result.ok) {
        addLine({
          type: "output",
          content: `${callsign} ghosted. Contract ${jobId.slice(0, 8)} cancelled.`,
          jobId,
        });
        if (state.activeRun === jobId) {
          dispatch({ type: "SET_ACTIVE_RUN", jobId: null });
        }
        await refreshData();
      } else {
        addLine({
          type: "ice",
          content: `Abort failed: ${result.error?.message ?? "Unknown error"}`,
        });
      }
    } catch (err) {
      addLine({
        type: "ice",
        content: `BLACK ICE: ${err instanceof Error ? err.message : "Unknown error"}`,
      });
    }
  }, [state.activeRun, addLine, refreshData, getJobCallsign]);

  const executeCommand = useCallback((command: string) => {
    // Add command to history
    addCommand(command);

    // Add input line to stream
    addLine({ type: "input", content: command });

    // Parse and handle commands
    const trimmed = command.trim();
    const parts = trimmed.split(/\s+/);
    const cmd = parts[0]?.toLowerCase();
    const args = parts.slice(1);

    switch (cmd) {
      case "/jack":
        if (args[0] === "in") {
          jackIn();
        } else if (args[0] === "out") {
          jackOut();
        } else {
          addLine({
            type: "output",
            content: state.jackStatus === "offline"
              ? "You're currently jacked out. Use /jack in to connect."
              : "You're currently jacked in. Use /jack out to disconnect.",
          });
        }
        break;

      case "/fixer":
      case "/contact":
        if (args[0] === "claude" || args[0] === "codex") {
          setFixer(args[0] as FixerType);
        } else {
          addLine({
            type: "output",
            content: "Available fixers: claude, codex",
            metadata: { fixer: state.activeFixer },
          });
        }
        break;

      case "/target":
      case "/corp":
      case "/mark":
        if (args.length > 0) {
          setTarget(args.join(" "));
        } else {
          addLine({
            type: "output",
            content: state.targetRepo
              ? `Current target: ${state.targetRepo}`
              : "No target set. Use /target <path> to mark a corp system.",
          });
        }
        break;

      case "/clear":
      case "/wipe":
        clearStream();
        break;

      case "/status":
      case "/sitrep":
        addLine({
          type: "output",
          content: `DECK STATUS:
  Jack: ${state.jackStatus.toUpperCase()}
  Fixer: ${state.activeFixer === "claude" ? "Ms. Claude" : "Mr. Codex"}
  Target: ${state.targetRepo || "NONE"}
  Trace: ${state.traceLevel}%
  Nuyen: ¥${state.nuyen.toLocaleString()}`,
        });
        break;

      case "/help":
      case "/wtf":
        addLine({
          type: "output",
          content: `DECK COMMANDS:
  /run <prompt>     - Slot a new job
  /team <n> <prompt> - Assemble runner team
  /fixer <name>     - Switch fixer contact
  /target <path>    - Set target system
  /board            - Show job board
  /abort <id>       - Abort a run
  /mail <addr> <subj> :: <msg> - Send mail to mayor/rigs
  /status           - Show deck status
  /clear            - Clear matrix stream
  /jack in|out      - Jack in/out of Matrix
  /help             - Show this help`,
        });
        break;

      case "/run":
      case "/job":
      case "/slot":
        if (args.length === 0) {
          addLine({
            type: "output",
            content: "Usage: /run <job description>",
          });
        } else {
          const prompt = args.join(" ");
          slotJob(prompt);
        }
        break;

      case "/team":
      case "/crew":
      case "/squad":
        if (args.length < 2) {
          addLine({
            type: "output",
            content: "Usage: /team <count> <job description>",
          });
        } else {
          const count = parseInt(args[0], 10);
          if (isNaN(count) || count < 1 || count > 10) {
            addLine({
              type: "ice",
              content: "Team size must be between 1 and 10 runners.",
            });
          } else {
            const prompt = args.slice(1).join(" ");
            assembleTeam(count, prompt);
          }
        }
        break;

      case "/abort":
      case "/kill":
      case "/ghost":
        if (args.length === 0) {
          if (state.activeRun) {
            abortRun(state.activeRun);
          } else {
            addLine({
              type: "output",
              content: "No active run to abort. Use /abort <job-id> to specify.",
            });
          }
        } else {
          const jobId = args[0];
          // Try to find full job ID from partial
          const fullJobId = state.activeJobs.find(j => j.id.startsWith(jobId))?.id ?? jobId;
          abortRun(fullJobId);
        }
        break;

      case "/board":
      case "/jobs":
      case "/queue":
        {
          const running = state.activeJobs.filter(j => j.status === "running");
          const queued = state.activeJobs.filter(j => j.status === "queued");
          const cached = state.activeJobs.filter(j => j.status === "checkpointed");

          if (state.activeJobs.length === 0) {
            addLine({
              type: "output",
              content: "JOB BOARD: Matrix quiet. No active contracts.",
            });
          } else {
            addLine({
              type: "system",
              content: `JOB BOARD: ${running.length} running, ${queued.length} queued, ${cached.length} cached`,
            });

            // Show active jobs
            [...running, ...cached, ...queued].slice(0, 10).forEach(job => {
              const callsign = getJobCallsign(job.id);
              const statusIcon = job.status === "running" ? "▶" :
                                job.status === "checkpointed" ? "⏸" : "○";
              const progress = job.checkpoint_progress != null
                ? ` ${Math.round(job.checkpoint_progress * 100)}%`
                : "";
              addLine({
                type: "trace",
                content: `  ${statusIcon} ${callsign} [${job.id.slice(0, 8)}]${progress} - ${job.prompt?.slice(0, 40) ?? "—"}`,
                jobId: job.id,
              });
            });
          }
          refreshData();
        }
        break;

      case "/refresh":
        addLine({
          type: "system",
          content: "Refreshing Matrix data...",
        });
        refreshData();
        break;

      case "/mail":
      case "/send":
        {
          // Usage: /mail <address> <subject> :: <message>
          // Example: /mail mayor/ Status Update :: Work complete on feature X
          if (args.length < 2) {
            addLine({
              type: "output",
              content: `MAIL USAGE:
  /mail <address> <subject> :: <message>

ADDRESSES:
  mayor/           - Send to Mayor
  <rig>/witness    - Send to a rig's Witness
  <rig>/refinery   - Send to a rig's Refinery
  <rig>/<polecat>  - Send to a specific polecat

EXAMPLES:
  /mail mayor/ Status Update :: Work complete
  /mail cipherphall/witness Question :: Need clarification on task`,
            });
          } else {
            const address = args[0];
            const restArgs = args.slice(1).join(" ");
            // Parse "subject :: message" format
            const separatorIndex = restArgs.indexOf("::");
            let subject: string;
            let message: string;

            if (separatorIndex !== -1) {
              subject = restArgs.slice(0, separatorIndex).trim();
              message = restArgs.slice(separatorIndex + 2).trim();
            } else {
              // If no :: separator, use all args as subject and prompt for message
              subject = restArgs;
              message = "(sent from THE DECK)";
            }

            addLine({
              type: "system",
              content: `Sending mail to ${address}...`,
            });

            sendGtMail({
              address,
              subject,
              message,
            }).then((result) => {
              if (result.ok && result.data?.success) {
                addLine({
                  type: "loot",
                  content: `Mail sent to ${address}: "${subject}"`,
                });
              } else {
                addLine({
                  type: "ice",
                  content: `Mail failed: ${result.error?.message ?? "Unknown error"}`,
                });
              }
            }).catch((err) => {
              addLine({
                type: "ice",
                content: `Mail error: ${err instanceof Error ? err.message : "Unknown error"}`,
              });
            });
          }
        }
        break;

      default:
        if (trimmed.startsWith("/")) {
          addLine({
            type: "ice",
            content: `Unknown command: ${cmd}. Type /help for available commands.`,
          });
        } else if (trimmed) {
          // Treat non-command input as a quick run
          slotJob(trimmed);
        }
        break;
    }
  }, [state, addCommand, addLine, jackIn, jackOut, setFixer, setTarget, clearStream, slotJob, assembleTeam, abortRun, refreshData, getJobCallsign]);

  const value: DeckContextValue = {
    state,
    jackIn,
    jackOut,
    setFixer,
    setTarget,
    addLine,
    addCommand,
    clearStream,
    setHistoryIndex,
    setActiveRun,
    setTraceLevel,
    addNuyen,
    executeCommand,
    // Backend operations
    slotJob,
    assembleTeam,
    abortRun,
    refreshData,
  };

  return <DeckContext.Provider value={value}>{children}</DeckContext.Provider>;
}

// =============================================================================
// Hook
// =============================================================================

export function useDeck(): DeckContextValue {
  const context = useContext(DeckContext);
  if (!context) {
    throw new Error("useDeck must be used within a DeckProvider");
  }
  return context;
}

export default DeckContext;
