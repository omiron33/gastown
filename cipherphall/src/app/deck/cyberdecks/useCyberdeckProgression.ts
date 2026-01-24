/**
 * useCyberdeckProgression Hook
 *
 * Provides a convenient API for managing cyberdeck progression.
 * Handles:
 * - Getting the current deck variant
 * - Checking unlock status
 * - Executing tier-appropriate commands
 * - Managing jack status
 */

// @ts-nocheck
import { useCallback, useMemo } from "react";
import {
  useDeckProgressionStore,
  selectActiveDeckVariant,
  selectUnlockedTier,
  selectSelectedClass,
  selectJackStatus,
  selectActiveJobs,
  selectConvoys,
  selectRoster,
  selectFactionInfo,
} from "./progressionStore";
import {
  CyberdeckTier,
  CyberdeckClass,
  DeckVariant,
  CommandResult,
  getTierDisplayName,
  getClassDisplayName,
  TIER_UNLOCK_REQUIREMENTS,
} from "./types";
import { getDeckConfig, getAvailableCommands } from "./registry";

// =============================================================================
// Types
// =============================================================================

export interface CyberdeckProgressionState {
  // Current deck info
  activeDeckVariant: DeckVariant | null;
  unlockedTier: CyberdeckTier;
  selectedClass: CyberdeckClass | null;
  deckConfig: ReturnType<typeof getDeckConfig> | null;

  // Display names
  tierDisplayName: string;
  classDisplayName: string | null;

  // Session state
  isJackedIn: boolean;
  jackStatus: "offline" | "online" | "combat";
  traceLevel: number;
  creds: number;

  // Jobs and operations
  activeJobs: { id: string; status: string; prompt?: string }[];
  convoys: { id: string; name: string; jobs: string[]; status: string }[];
  roster: { callsign: string; class: string; status: string }[];
  maxConcurrentJobs: number;

  // Faction
  faction: {
    id: string | null;
    reputation: number;
    isMayor: boolean;
    isOverseer: boolean;
  };

  // Unlock status
  isDeckUnlocked: boolean;
  availableCommands: ReturnType<typeof getAvailableCommands>;
  nextTierRequirements: (typeof TIER_UNLOCK_REQUIREMENTS)[0] | null;
}

export interface CyberdeckProgressionActions {
  // Class selection
  selectClass: (deckClass: CyberdeckClass) => void;

  // Session control
  jackIn: () => void;
  jackOut: () => void;
  toggleJack: () => void;

  // Trace management
  addTrace: (amount: number) => void;
  reduceTrace: (amount: number) => void;
  resetTrace: () => void;

  // Creds management
  addCreds: (amount: number) => void;
  spendCreds: (amount: number) => boolean;

  // Job management
  startJob: (job: { id: string; prompt?: string }) => boolean;
  updateJobStatus: (
    jobId: string,
    status: "queued" | "running" | "completed" | "failed"
  ) => void;
  cancelJob: (jobId: string) => void;
  clearCompletedJobs: () => void;

  // Convoy management (Tier 3)
  createConvoy: (name: string, jobIds: string[]) => string | null;
  disbandConvoy: (convoyId: string) => void;

  // Progression
  completeQuest: (questId: string) => void;
  becomeMayor: () => void;
  becomeOverseer: () => void;
  checkForUpgrade: () => CyberdeckTier | null;

  // Reset
  reset: () => void;
}

export type UseCyberdeckProgression = CyberdeckProgressionState &
  CyberdeckProgressionActions;

// =============================================================================
// Hook Implementation
// =============================================================================

export function useCyberdeckProgression(): UseCyberdeckProgression {
  // Store selectors
  const activeDeckVariant = useDeckProgressionStore(selectActiveDeckVariant);
  const unlockedTier = useDeckProgressionStore(selectUnlockedTier);
  const selectedClass = useDeckProgressionStore(selectSelectedClass);
  const jackStatus = useDeckProgressionStore(selectJackStatus);
  const activeJobs = useDeckProgressionStore(selectActiveJobs);
  const convoys = useDeckProgressionStore(selectConvoys);
  const roster = useDeckProgressionStore(selectRoster);
  const factionInfo = useDeckProgressionStore(selectFactionInfo);

  // Store values
  const traceLevel = useDeckProgressionStore((state) => state.traceLevel);
  const creds = useDeckProgressionStore((state) => state.creds);
  const completedQuests = useDeckProgressionStore(
    (state) => state.completedQuests
  );

  // Store actions
  const storeSelectClass = useDeckProgressionStore(
    (state) => state.selectClass
  );
  const storeJackIn = useDeckProgressionStore((state) => state.jackIn);
  const storeJackOut = useDeckProgressionStore((state) => state.jackOut);
  const storeAddTrace = useDeckProgressionStore((state) => state.addTrace);
  const storeSetTraceLevel = useDeckProgressionStore(
    (state) => state.setTraceLevel
  );
  const storeAddCreds = useDeckProgressionStore((state) => state.addCreds);
  const storeSetCreds = useDeckProgressionStore((state) => state.setCreds);
  const storeAddJob = useDeckProgressionStore((state) => state.addJob);
  const storeUpdateJobStatus = useDeckProgressionStore(
    (state) => state.updateJobStatus
  );
  const storeRemoveJob = useDeckProgressionStore((state) => state.removeJob);
  const storeClearCompletedJobs = useDeckProgressionStore(
    (state) => state.clearCompletedJobs
  );
  const storeCreateConvoy = useDeckProgressionStore(
    (state) => state.createConvoy
  );
  const storeDisbandConvoy = useDeckProgressionStore(
    (state) => state.disbandConvoy
  );
  const storeCompleteQuest = useDeckProgressionStore(
    (state) => state.completeQuest
  );
  const storeBecomeMayor = useDeckProgressionStore(
    (state) => state.becomeMayor
  );
  const storeBecomeOverseer = useDeckProgressionStore(
    (state) => state.becomeOverseer
  );
  const storeCheckAndUnlockTier = useDeckProgressionStore(
    (state) => state.checkAndUnlockTier
  );
  const storeReset = useDeckProgressionStore((state) => state.reset);
  const storeGetMaxConcurrentJobs = useDeckProgressionStore(
    (state) => state.getMaxConcurrentJobs
  );

  // Derived values
  const deckConfig = useMemo(
    () => (activeDeckVariant ? getDeckConfig(activeDeckVariant) : null),
    [activeDeckVariant]
  );

  const tierDisplayName = useMemo(
    () => getTierDisplayName(unlockedTier),
    [unlockedTier]
  );

  const classDisplayName = useMemo(
    () => (selectedClass ? getClassDisplayName(selectedClass) : null),
    [selectedClass]
  );

  const isDeckUnlocked = selectedClass !== null;

  const isJackedIn = jackStatus !== "offline";

  const availableCommands = useMemo(
    () => (activeDeckVariant ? getAvailableCommands(activeDeckVariant) : []),
    [activeDeckVariant]
  );

  const maxConcurrentJobs = storeGetMaxConcurrentJobs();

  // Next tier requirements
  const nextTierRequirements = useMemo(() => {
    const currentTierIndex = [
      CyberdeckTier.Streetdeck,
      CyberdeckTier.RigConsole,
      CyberdeckTier.MayorTerminal,
    ].indexOf(unlockedTier);

    if (currentTierIndex === 2) return null; // Already at max tier

    const nextTier = [
      CyberdeckTier.Streetdeck,
      CyberdeckTier.RigConsole,
      CyberdeckTier.MayorTerminal,
    ][currentTierIndex + 1];

    return TIER_UNLOCK_REQUIREMENTS.find((r) => r.tier === nextTier) ?? null;
  }, [unlockedTier]);

  // Actions
  const selectClass = useCallback(
    (deckClass: CyberdeckClass) => {
      storeSelectClass(deckClass);
    },
    [storeSelectClass]
  );

  const jackIn = useCallback(() => {
    if (!isDeckUnlocked) return;
    storeJackIn();
  }, [isDeckUnlocked, storeJackIn]);

  const jackOut = useCallback(() => {
    storeJackOut();
  }, [storeJackOut]);

  const toggleJack = useCallback(() => {
    if (isJackedIn) {
      jackOut();
    } else {
      jackIn();
    }
  }, [isJackedIn, jackIn, jackOut]);

  const addTrace = useCallback(
    (amount: number) => {
      storeAddTrace(amount);
    },
    [storeAddTrace]
  );

  const reduceTrace = useCallback(
    (amount: number) => {
      storeAddTrace(-amount);
    },
    [storeAddTrace]
  );

  const resetTrace = useCallback(() => {
    storeSetTraceLevel(0);
  }, [storeSetTraceLevel]);

  const addCreds = useCallback(
    (amount: number) => {
      storeAddCreds(amount);
    },
    [storeAddCreds]
  );

  const spendCreds = useCallback(
    (amount: number) => {
      if (creds < amount) return false;
      storeSetCreds(creds - amount);
      return true;
    },
    [creds, storeSetCreds]
  );

  const startJob = useCallback(
    (job: { id: string; prompt?: string }) => {
      if (activeJobs.length >= maxConcurrentJobs) return false;
      storeAddJob(job);
      return true;
    },
    [activeJobs.length, maxConcurrentJobs, storeAddJob]
  );

  const updateJobStatus = useCallback(
    (
      jobId: string,
      status: "queued" | "running" | "completed" | "failed"
    ) => {
      storeUpdateJobStatus(jobId, status);
    },
    [storeUpdateJobStatus]
  );

  const cancelJob = useCallback(
    (jobId: string) => {
      storeRemoveJob(jobId);
    },
    [storeRemoveJob]
  );

  const clearCompletedJobs = useCallback(() => {
    storeClearCompletedJobs();
  }, [storeClearCompletedJobs]);

  const createConvoy = useCallback(
    (name: string, jobIds: string[]) => {
      if (unlockedTier !== CyberdeckTier.MayorTerminal) return null;
      return storeCreateConvoy(name, jobIds);
    },
    [unlockedTier, storeCreateConvoy]
  );

  const disbandConvoy = useCallback(
    (convoyId: string) => {
      storeDisbandConvoy(convoyId);
    },
    [storeDisbandConvoy]
  );

  const completeQuest = useCallback(
    (questId: string) => {
      storeCompleteQuest(questId);
    },
    [storeCompleteQuest]
  );

  const becomeMayor = useCallback(() => {
    storeBecomeMayor();
  }, [storeBecomeMayor]);

  const becomeOverseer = useCallback(() => {
    storeBecomeOverseer();
  }, [storeBecomeOverseer]);

  const checkForUpgrade = useCallback(() => {
    return storeCheckAndUnlockTier();
  }, [storeCheckAndUnlockTier]);

  const reset = useCallback(() => {
    storeReset();
  }, [storeReset]);

  // Format jobs for components
  const formattedJobs = useMemo(
    () =>
      activeJobs.map((j) => ({
        id: j.id,
        status: j.status,
        prompt: j.prompt,
      })),
    [activeJobs]
  );

  return {
    // State
    activeDeckVariant,
    unlockedTier,
    selectedClass,
    deckConfig,
    tierDisplayName,
    classDisplayName,
    isJackedIn,
    jackStatus,
    traceLevel,
    creds,
    activeJobs: formattedJobs,
    convoys,
    roster,
    maxConcurrentJobs,
    faction: factionInfo,
    isDeckUnlocked,
    availableCommands,
    nextTierRequirements,

    // Actions
    selectClass,
    jackIn,
    jackOut,
    toggleJack,
    addTrace,
    reduceTrace,
    resetTrace,
    addCreds,
    spendCreds,
    startJob,
    updateJobStatus,
    cancelJob,
    clearCompletedJobs,
    createConvoy,
    disbandConvoy,
    completeQuest,
    becomeMayor,
    becomeOverseer,
    checkForUpgrade,
    reset,
  };
}

export default useCyberdeckProgression;
