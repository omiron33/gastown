export type HudStatus = "loading" | "ready" | "error";

export type HudError = {
  message: string;
  recoverable: boolean;
  context: "quest" | "trace" | "progression" | "system";
};

export type HudQuestState = {
  id: string;
  title: string;
  sourceLabel: string | null;
  status:
    | "offered"
    | "accepted"
    | "active"
    | "success"
    | "failed"
    | "abandoned"
    | "expired";
  objectiveHint: string | null;
  marker: {
    icon: "rumor" | "contact" | "objective" | "unknown";
    label: string | null;
    distanceMeters: number | null;
    zoneLabel: string | null;
  } | null;
  risk: {
    tier: "low" | "medium" | "high" | "unknown";
    rewardMultiplier: number | null;
    canEscalate: boolean;
  };
  lastUpdated: string | null;
};

export type HudTraceState = {
  current: number;
  max: number;
  delta: number | null;
  tier: "low" | "warning" | "high" | "cap";
  warning: {
    title: string;
    detail: string | null;
  } | null;
  lockout: {
    active: boolean;
    reason: "forced_jackout" | "node_lock" | "cooldown" | "unknown";
    until: string | null;
  };
};

export type HudProgressionState = {
  level: number;
  xp: {
    total: number;
    toNext: number;
    progressRatio: number;
  };
  creds: number;
};

export type HudViewModel = {
  status: HudStatus;
  error: HudError | null;
  quest: HudQuestState | null;
  trace: HudTraceState;
  progression: HudProgressionState;
  timestamp: string;
};

export type HudVariant = "full" | "reduced";
