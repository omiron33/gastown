import { HudViewModel, HudQuestState, HudTraceState } from "../hud/types";
import { AppState } from "./types";

const buildQuestState = (state: AppState): HudQuestState | null => {
  const quest = state.quests.active[0] ?? state.quests.offered[0] ?? null;
  if (!quest) {
    return null;
  }
  const objective = quest.objectives[0] ?? null;
  const objectiveHint = objective
    ? `${objective.status.toUpperCase()}: ${objective.progress.current}/${objective.progress.required}`
    : null;

  return {
    id: quest.id,
    title: quest.title,
    sourceLabel: quest.npcGiverId,
    status: quest.status,
    objectiveHint,
    marker: null,
    risk: {
      tier: quest.riskTier,
      rewardMultiplier: null,
      canEscalate: false,
    },
    lastUpdated: quest.completedAt ?? quest.startedAt ?? null,
  };
};

const defaultTraceState: HudTraceState = {
  current: 0,
  max: 100,
  delta: null,
  tier: "low",
  warning: null,
  lockout: {
    active: false,
    reason: "unknown",
    until: null,
  },
};

export const selectHudViewModel = (state: AppState): HudViewModel => {
  const progression = state.progression.stats;
  const systemStatus = state.system.health;
  const status =
    systemStatus === "error"
      ? "error"
      : progression
      ? "ready"
      : "loading";

  const totalXp = progression?.xpTotal ?? 0;
  const toNext = progression?.xpToNext ?? 0;
  const xpDenominator = totalXp + toNext;
  const progressRatio = xpDenominator > 0 ? totalXp / xpDenominator : 0;

  return {
    status,
    error:
      status === "error"
        ? {
            message: state.system.lastError ?? "System health check failed.",
            recoverable: true,
            context: "system",
          }
        : null,
    quest: buildQuestState(state),
    trace: defaultTraceState,
    progression: {
      level: progression?.level ?? 1,
      xp: {
        total: totalXp,
        toNext,
        progressRatio,
      },
      creds: progression?.creds ?? 0,
    },
    timestamp: new Date().toISOString(),
  };
};
