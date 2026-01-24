export type HealthStatusState = "unknown" | "ok" | "error";

export type SystemState = {
  health: HealthStatusState;
  lastHealthCheckAt: string | null;
  lastError: string | null;
};

export type WorldScanStatus = "idle" | "scanning" | "ready" | "error";

export type DistrictView = {
  id: string;
  name: string;
  type: "core" | "market" | "residential" | "decay" | "unknown";
  activityLevel: "high" | "medium" | "low" | "unknown";
};

export type WorldEntityView = {
  id: string;
  type: "building" | "prop" | "npc" | "marker" | "unknown";
  repoId: string | null;
  districtId: string;
  transform: {
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; z: number };
    scale: { x: number; y: number; z: number };
  };
  state: Record<string, unknown>;
  activityTier: "high" | "medium" | "low" | "unknown";
  label: string | null;
};

export type WorldLayoutView = {
  worldId: string;
  seed: string;
  generatedAt: string;
  districts: DistrictView[];
  entities: WorldEntityView[];
};

export type LootCrateView = {
  id: string;
  position: { x: number; y: number; z: number };
  items: string[];
  skills: string[];
  source: string;
  spawnedAt: string;
};

export type WorldState = {
  layout: WorldLayoutView | null;
  scanStatus: WorldScanStatus;
  lastScanAt: string | null;
  modifiers: string[];
  lootCrates: LootCrateView[];
};

export type QuestObjectiveView = {
  id: string;
  templateId: string;
  status: "pending" | "active" | "success" | "failed" | "skipped";
  progress: { current: number; required: number };
};

export type QuestView = {
  id: string;
  templateId: string;
  title: string;
  status:
    | "offered"
    | "accepted"
    | "active"
    | "success"
    | "failed"
    | "abandoned"
    | "expired";
  riskTier: "low" | "medium" | "high" | "unknown";
  objectives: QuestObjectiveView[];
  rewardState: "pending" | "granted" | "revoked" | "unknown";
  outcome: "success" | "failure" | "abandon" | null;
  startedAt: string | null;
  completedAt: string | null;
  locationId: string | null;
  npcGiverId: string | null;
};

export type QuestState = {
  active: QuestView[];
  offered: QuestView[];
  lastQuestEventAt: string | null;
};

export type ProgressionView = {
  playerId: string;
  handle: string;
  level: number;
  xpTotal: number;
  xpToNext: number;
  creds: number;
  classArchetype: "none" | "decker" | "fixer" | "architect";
  stats: {
    perception: number;
    control: number;
    flow: number;
    nerve: number;
    reputation: number;
  };
  deck: {
    streetdeckOwned: boolean;
    deckTier: number;
    moduleSlots: number;
    programSlots: number;
    hud?: {
      enabled?: boolean;
      widgets?: string[];
      presets?: string[];
    };
    worldState?: {
      position: { x: number; y: number; z: number };
      mode: "world" | "terminal";
      lastPoi?: string | null;
    };
  };
  inventory: string[];
  skills: string[];
  loadout: {
    deckId: string | null;
    equippedItems: string[];
    equippedSkills: string[];
  };
  questFlags: Record<string, boolean>;
  lastHubLocation: string | null;
  /** Concierge persona configuration */
  concierge?: {
    /** Active persona ID (e.g., "uprising-rebel", "syndicate-fixer") */
    activePersonaId: string;
    /** Briefing style preference */
    briefingStyle?: "conversational" | "tactical" | "narrative" | "minimal";
    /** Custom name override */
    customName?: string;
    /** Custom title override */
    customTitle?: string;
  };
};

export type ProgressionState = {
  stats: ProgressionView | null;
  lastUpdatedAt: string | null;
};

export type AgentRunStatus =
  | "idle"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export type AgentRunEventView = {
  runId: string;
  repoId: string;
  status: string;
  summary: string;
  timestamp: string;
  error?: string | null;
};

export type AgentState = {
  activeRunId: string | null;
  status: AgentRunStatus;
  lastEventAt: string | null;
  events: AgentRunEventView[];
};

export type AppState = {
  system: SystemState;
  world: WorldState;
  quests: QuestState;
  progression: ProgressionState;
  agent: AgentState;
};
