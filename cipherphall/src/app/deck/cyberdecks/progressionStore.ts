/**
 * Cyberdeck Progression Store
 *
 * Zustand store for managing cyberdeck progression state.
 * Tracks:
 * - Player's unlocked tier
 * - Selected class (after onboarding capstone)
 * - Current deck state (creds, trace, jobs)
 * - Faction status (mayor, overseer)
 */

// @ts-nocheck
import create from "zustand";
import {
  CyberdeckTier,
  CyberdeckClass,
  DeckVariant,
  Program,
  Module,
  TIER_UNLOCK_REQUIREMENTS,
  canUnlockTier,
  getDeckVariant,
} from "./types";

// =============================================================================
// Store Types
// =============================================================================

export interface DeckProgressionState {
  // Core progression
  unlockedTier: CyberdeckTier;
  selectedClass: CyberdeckClass | null;
  activeDeckVariant: DeckVariant | null;

  // Current session state
  jackStatus: "offline" | "online" | "combat";
  traceLevel: number;
  creds: number;
  concurrentJobs: number;

  // Active jobs
  activeJobs: {
    id: string;
    status: "queued" | "running" | "completed" | "failed";
    prompt?: string;
  }[];

  // Convoys (Tier 3)
  convoys: {
    id: string;
    name: string;
    jobs: string[];
    status: string;
  }[];

  // Roster (Tier 3)
  roster: {
    callsign: string;
    class: string;
    status: string;
  }[];

  // Programs and modules
  activePrograms: Program[];
  installedModules: Module[];

  // Faction status
  factionId: string | null;
  factionReputation: number;
  isMayor: boolean;
  isOverseer: boolean;

  // Quest tracking (for unlock checks)
  completedQuests: string[];
  allNPCsRecruited: boolean;

  // Loading state
  isLoading: boolean;
  error: string | null;
}

export interface DeckProgressionActions {
  // Class selection (onboarding capstone)
  selectClass: (deckClass: CyberdeckClass) => void;

  // Tier progression
  checkAndUnlockTier: () => CyberdeckTier | null;
  setTier: (tier: CyberdeckTier) => void;

  // Session management
  jackIn: () => void;
  jackOut: () => void;
  setTraceLevel: (level: number) => void;
  addTrace: (amount: number) => void;
  setCreds: (amount: number) => void;
  addCreds: (amount: number) => void;

  // Job management
  addJob: (job: { id: string; prompt?: string }) => void;
  updateJobStatus: (
    jobId: string,
    status: "queued" | "running" | "completed" | "failed"
  ) => void;
  removeJob: (jobId: string) => void;
  clearCompletedJobs: () => void;

  // Convoy management (Tier 3)
  createConvoy: (name: string, jobIds: string[]) => string;
  updateConvoyStatus: (convoyId: string, status: string) => void;
  disbandConvoy: (convoyId: string) => void;

  // Roster management (Tier 3)
  addToRoster: (runner: {
    callsign: string;
    class: string;
    status: string;
  }) => void;
  updateRunnerStatus: (callsign: string, status: string) => void;
  removeFromRoster: (callsign: string) => void;

  // Faction progression
  setFaction: (factionId: string) => void;
  setFactionReputation: (reputation: number) => void;
  addFactionReputation: (amount: number) => void;
  becomeMayor: () => void;
  becomeOverseer: () => void;

  // Quest tracking
  completeQuest: (questId: string) => void;
  setAllNPCsRecruited: (recruited: boolean) => void;

  // Program/module management
  installProgram: (program: Program) => void;
  uninstallProgram: (programId: string) => void;
  installModule: (module: Module) => void;
  uninstallModule: (moduleId: string) => void;

  // Utility
  getActiveDeckConfig: () => DeckVariant | null;
  getMaxConcurrentJobs: () => number;
  reset: () => void;
  clearError: () => void;
}

export type DeckProgressionStore = DeckProgressionState & DeckProgressionActions;

// =============================================================================
// Initial State
// =============================================================================

const initialState: DeckProgressionState = {
  // No deck until onboarding capstone is completed
  unlockedTier: CyberdeckTier.Streetdeck,
  selectedClass: null,
  activeDeckVariant: null,

  // Session state
  jackStatus: "offline",
  traceLevel: 0,
  creds: 0,
  concurrentJobs: 0,

  // Jobs
  activeJobs: [],
  convoys: [],
  roster: [],

  // Programs/modules
  activePrograms: [],
  installedModules: [],

  // Faction
  factionId: null,
  factionReputation: 0,
  isMayor: false,
  isOverseer: false,

  // Quest tracking
  completedQuests: [],
  allNPCsRecruited: false,

  // Loading
  isLoading: false,
  error: null,
};

// =============================================================================
// Store Creation
// =============================================================================

export const useDeckProgressionStore = create<DeckProgressionStore>(
  (set, get) => ({
    ...initialState,

    // ========================================================================
    // Class Selection
    // ========================================================================

    selectClass: (deckClass: CyberdeckClass) => {
      set({
        selectedClass: deckClass,
        activeDeckVariant: getDeckVariant(CyberdeckTier.Streetdeck, deckClass),
      });
    },

    // ========================================================================
    // Tier Progression
    // ========================================================================

    checkAndUnlockTier: () => {
      const state = get();

      // Check each tier's requirements in order
      for (const req of TIER_UNLOCK_REQUIREMENTS) {
        // Skip if already unlocked
        if (state.unlockedTier === req.tier) continue;

        // Check if can unlock
        const canUnlock = canUnlockTier(req, {
          questsCompleted: state.completedQuests,
          factionReputation: state.factionReputation,
          creds: state.creds,
          isMayor: state.isMayor,
          isOverseer: state.isOverseer,
          allNPCsRecruited: state.allNPCsRecruited,
        });

        if (canUnlock) {
          const newVariant = state.selectedClass
            ? getDeckVariant(req.tier, state.selectedClass)
            : null;

          set({
            unlockedTier: req.tier,
            activeDeckVariant: newVariant,
          });

          return req.tier;
        }
      }

      return null;
    },

    setTier: (tier: CyberdeckTier) => {
      const state = get();
      set({
        unlockedTier: tier,
        activeDeckVariant: state.selectedClass
          ? getDeckVariant(tier, state.selectedClass)
          : null,
      });
    },

    // ========================================================================
    // Session Management
    // ========================================================================

    jackIn: () => {
      set({ jackStatus: "online" });
    },

    jackOut: () => {
      set({ jackStatus: "offline", traceLevel: 0 });
    },

    setTraceLevel: (level: number) => {
      set({ traceLevel: Math.max(0, Math.min(100, level)) });
    },

    addTrace: (amount: number) => {
      const state = get();
      set({
        traceLevel: Math.max(0, Math.min(100, state.traceLevel + amount)),
      });
    },

    setCreds: (amount: number) => {
      set({ creds: Math.max(0, amount) });
    },

    addCreds: (amount: number) => {
      const state = get();
      set({ creds: Math.max(0, state.creds + amount) });
    },

    // ========================================================================
    // Job Management
    // ========================================================================

    addJob: (job: { id: string; prompt?: string }) => {
      const state = get();
      const maxJobs = get().getMaxConcurrentJobs();

      if (state.activeJobs.length >= maxJobs) {
        set({ error: `Maximum concurrent jobs reached (${maxJobs})` });
        return;
      }

      const newJobs = [...state.activeJobs, { ...job, status: "queued" as const }];
      set({
        activeJobs: newJobs,
        concurrentJobs: newJobs.filter((j) => j.status === "running").length,
      });
    },

    updateJobStatus: (
      jobId: string,
      status: "queued" | "running" | "completed" | "failed"
    ) => {
      const state = get();
      const newJobs = state.activeJobs.map((j) =>
        j.id === jobId ? { ...j, status } : j
      );
      set({
        activeJobs: newJobs,
        concurrentJobs: newJobs.filter((j) => j.status === "running").length,
      });
    },

    removeJob: (jobId: string) => {
      const state = get();
      const newJobs = state.activeJobs.filter((j) => j.id !== jobId);
      set({
        activeJobs: newJobs,
        concurrentJobs: newJobs.filter((j) => j.status === "running").length,
      });
    },

    clearCompletedJobs: () => {
      const state = get();
      set({
        activeJobs: state.activeJobs.filter(
          (j) => j.status !== "completed" && j.status !== "failed"
        ),
      });
    },

    // ========================================================================
    // Convoy Management (Tier 3)
    // ========================================================================

    createConvoy: (name: string, jobIds: string[]) => {
      const convoyId = `convoy-${Date.now().toString(36)}`;
      const state = get();
      set({
        convoys: [
          ...state.convoys,
          { id: convoyId, name, jobs: jobIds, status: "active" },
        ],
      });
      return convoyId;
    },

    updateConvoyStatus: (convoyId: string, status: string) => {
      const state = get();
      set({
        convoys: state.convoys.map((c) =>
          c.id === convoyId ? { ...c, status } : c
        ),
      });
    },

    disbandConvoy: (convoyId: string) => {
      const state = get();
      set({
        convoys: state.convoys.filter((c) => c.id !== convoyId),
      });
    },

    // ========================================================================
    // Roster Management (Tier 3)
    // ========================================================================

    addToRoster: (runner: {
      callsign: string;
      class: string;
      status: string;
    }) => {
      const state = get();
      const existing = state.roster.find((r) => r.callsign === runner.callsign);
      if (!existing) {
        set({ roster: [...state.roster, runner] });
      }
    },

    updateRunnerStatus: (callsign: string, status: string) => {
      const state = get();
      set({
        roster: state.roster.map((r) =>
          r.callsign === callsign ? { ...r, status } : r
        ),
      });
    },

    removeFromRoster: (callsign: string) => {
      const state = get();
      set({
        roster: state.roster.filter((r) => r.callsign !== callsign),
      });
    },

    // ========================================================================
    // Faction Progression
    // ========================================================================

    setFaction: (factionId: string) => {
      set({ factionId });
    },

    setFactionReputation: (reputation: number) => {
      set({ factionReputation: Math.max(0, Math.min(100, reputation)) });
    },

    addFactionReputation: (amount: number) => {
      const state = get();
      set({
        factionReputation: Math.max(
          0,
          Math.min(100, state.factionReputation + amount)
        ),
      });
    },

    becomeMayor: () => {
      set({ isMayor: true });
      get().checkAndUnlockTier();
    },

    becomeOverseer: () => {
      set({ isOverseer: true });
      get().checkAndUnlockTier();
    },

    // ========================================================================
    // Quest Tracking
    // ========================================================================

    completeQuest: (questId: string) => {
      const state = get();
      if (!state.completedQuests.includes(questId)) {
        set({ completedQuests: [...state.completedQuests, questId] });
      }
      get().checkAndUnlockTier();
    },

    setAllNPCsRecruited: (recruited: boolean) => {
      set({ allNPCsRecruited: recruited });
      get().checkAndUnlockTier();
    },

    // ========================================================================
    // Program/Module Management
    // ========================================================================

    installProgram: (program: Program) => {
      const state = get();
      const existing = state.activePrograms.find((p) => p.id === program.id);
      if (!existing) {
        set({ activePrograms: [...state.activePrograms, program] });
      }
    },

    uninstallProgram: (programId: string) => {
      const state = get();
      set({
        activePrograms: state.activePrograms.filter((p) => p.id !== programId),
      });
    },

    installModule: (module: Module) => {
      const state = get();
      const existing = state.installedModules.find((m) => m.id === module.id);
      if (!existing) {
        set({ installedModules: [...state.installedModules, module] });
      }
    },

    uninstallModule: (moduleId: string) => {
      const state = get();
      set({
        installedModules: state.installedModules.filter(
          (m) => m.id !== moduleId
        ),
      });
    },

    // ========================================================================
    // Utility
    // ========================================================================

    getActiveDeckConfig: () => {
      return get().activeDeckVariant;
    },

    getMaxConcurrentJobs: () => {
      const { unlockedTier } = get();
      switch (unlockedTier) {
        case CyberdeckTier.Streetdeck:
          return 1;
        case CyberdeckTier.RigConsole:
          return 3;
        case CyberdeckTier.MayorTerminal:
          return 10;
        default:
          return 1;
      }
    },

    reset: () => {
      set(initialState);
    },

    clearError: () => {
      set({ error: null });
    },
  })
);

// =============================================================================
// Selectors
// =============================================================================

/** Get current deck variant */
export const selectActiveDeckVariant = (state: DeckProgressionStore) =>
  state.activeDeckVariant;

/** Get current tier */
export const selectUnlockedTier = (state: DeckProgressionStore) =>
  state.unlockedTier;

/** Get selected class */
export const selectSelectedClass = (state: DeckProgressionStore) =>
  state.selectedClass;

/** Check if deck is unlocked (onboarding capstone completed) */
export const selectIsDeckUnlocked = (state: DeckProgressionStore) =>
  state.selectedClass !== null;

/** Get jack status */
export const selectJackStatus = (state: DeckProgressionStore) =>
  state.jackStatus;

/** Get active jobs */
export const selectActiveJobs = (state: DeckProgressionStore) =>
  state.activeJobs;

/** Get convoys */
export const selectConvoys = (state: DeckProgressionStore) => state.convoys;

/** Get roster */
export const selectRoster = (state: DeckProgressionStore) => state.roster;

/** Check if player is mayor */
export const selectIsMayor = (state: DeckProgressionStore) => state.isMayor;

/** Check if player is overseer */
export const selectIsOverseer = (state: DeckProgressionStore) =>
  state.isOverseer;

/** Get faction info for current tier */
export const selectFactionInfo = (state: DeckProgressionStore) => ({
  id: state.factionId,
  reputation: state.factionReputation,
  isMayor: state.isMayor,
  isOverseer: state.isOverseer,
});
