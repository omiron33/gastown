import { invoke as tauriInvoke } from "@tauri-apps/api/tauri";
import {
  AgentRunCancel,
  AgentRunStart,
  AgentEventLog,
  CommandResult,
  DbImageRunRecord,
  HealthStatus,
  ImageGenerationInput,
  ImageGenerationResult,
  MeshGenerationInput,
  MeshGenerationResult,
  MeshJobInput,
  MeshJobResult,
  OpenMeshInput,
  OpenMeshResult,
  TripoBalanceResult,
  ProgressionPatch,
  QuestInstance,
  QuestStatus,
  RepoInfo,
  RepoScanResult,
  WorldLayoutResult,
  SaveWorldSnapshotInput,
  // Gear system types
  DbGearTemplate,
  DbGearItem,
  PlayerGearState,
  EquipGearResult,
  UnequipGearResult,
  GearSlot,
  // Quest Forge suggestion types
  DbForgeSuggestionRecord,
} from "./types";

const resolveInvoke = () => {
  if (typeof window === "undefined") {
    return null;
  }
  return tauriInvoke as (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
};

const shouldUseMocks =
  typeof import.meta !== "undefined" &&
  import.meta.env?.VITE_USE_MOCKS === "true";

const mockResult = <T>(data: T): CommandResult<T> => ({
  ok: true,
  data,
  error: null,
  meta: null,
});

const mockError = (code: string, message: string): CommandResult<never> => ({
  ok: false,
  data: null,
  error: { code, message, detail: null },
  meta: null,
});

const buildMockLayout = (repos: RepoInfo[]): WorldLayoutResult => {
  const seed = `seed-${repos.length}`;
  const entities: WorldLayoutResult["entities"] = [];
  entities.push({
    id: "entity-hub-core",
    type: "building",
    repo_id: null,
    district_id: "hub-latchpoint",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1.5, y: 1.5, z: 1.5 },
    },
    state: { label: "Latchpoint Yard", marker_type: "hub" },
  });
  entities.push({
    id: "marker-hub-spawn",
    type: "marker",
    repo_id: null,
    district_id: "hub-latchpoint",
    transform: {
      position: { x: 0, y: 0.5, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 0.8, y: 0.8, z: 0.8 },
    },
    state: { label: "Hub Spawn", marker_type: "hub_spawn" },
  });

  const grid = Math.max(1, Math.ceil(Math.sqrt(repos.length || 1)));
  const spacing = 12;
  const offset = (grid - 1) / 2;

  repos.forEach((repo, index) => {
    const row = Math.floor(index / grid);
    const col = index % grid;
    const x = (col - offset) * spacing;
    const z = (row - offset) * spacing;
    const districtId = `district-${repo.id}`;

    entities.push({
      id: `entity-${repo.id}`,
      type: "building",
      repo_id: repo.id,
      district_id: districtId,
      transform: {
        position: { x, y: 0, z },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
      state: {
        label: repo.name,
        activity_tier: repo.activity_tier,
      },
    });

    entities.push({
      id: `marker-quest-${repo.id}`,
      type: "marker",
      repo_id: repo.id,
      district_id: districtId,
      transform: {
        position: { x, y: 1, z },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 0.6, y: 0.6, z: 0.6 },
      },
      state: { label: "Objective", marker_type: "quest" },
    });
  });

  return {
    world_state_id: `world-${seed}`,
    seed,
    generated_at: new Date().toISOString(),
    entities,
  };
};

const mockRepos = (): RepoInfo[] => [
  {
    id: "repo-alpha",
    path: "/mock/alpha",
    name: "alpha-protocol",
    last_commit_epoch: 0,
    activity_tier: "high",
  },
  {
    id: "repo-beta",
    path: "/mock/beta",
    name: "beta-terminal",
    last_commit_epoch: 0,
    activity_tier: "medium",
  },
  {
    id: "repo-gamma",
    path: "/mock/gamma",
    name: "gamma-vault",
    last_commit_epoch: 0,
    activity_tier: "low",
  },
];

const mockProgression = (): Record<string, unknown> => ({
  player_id: "player-01",
  handle: "Rook",
  level: 1,
  xp_total: 0,
  xp_to_next: 1000,
  creds: 120,
  class_archetype: "none",
  stats: {
    perception: 2,
    control: 2,
    flow: 2,
    nerve: 2,
    reputation: 1,
  },
  deck: {
    streetdeckOwned: true,
    deckTier: 0,
    moduleSlots: 1,
    programSlots: 1,
    hud: {
      enabled: false,
      widgets: [],
      presets: [],
    },
    worldState: {
      position: { x: 0, y: 0.6, z: 0 },
      mode: "world",
      lastPoi: null,
    },
  },
  inventory: [],
  skills: [],
  loadout: {
    deckId: null,
    equippedItems: [],
    equippedSkills: [],
  },
  quest_flags: {
    walkthrough_started: true,
  },
});

const mockQuests = (): QuestInstance[] => [
  {
    id: "quest-001",
    template_id: "template-001",
    title: "Signal Spike",
    status: "active",
    risk_tier: "low",
    reward_state: "pending",
    outcome: null,
    objectives: [
      {
        id: "obj-001",
        template_id: "obj-template-001",
        status: "active",
        progress_current: 1,
        progress_required: 3,
      },
    ],
  },
];

const mockInvoke = async <T>(
  command: string,
  args?: Record<string, unknown>
): Promise<CommandResult<T>> => {
  switch (command) {
    case "db_health_check":
      return mockResult<HealthStatus>({
        ok: true,
        db_version: null,
        migrations_ok: true,
        message: null,
      }) as CommandResult<T>;
    case "scan_repos": {
      const rootPath = (args?.root_path as string | undefined) ?? "/mock";
      return mockResult<RepoScanResult>({
        root_path: rootPath,
        scan_id: `scan-${Date.now()}`,
        scanned_at: new Date().toISOString(),
        repos: mockRepos(),
      }) as CommandResult<T>;
    }
    case "build_layout": {
      const repos = (args?.repos as RepoInfo[] | undefined) ?? mockRepos();
      return mockResult<WorldLayoutResult>(buildMockLayout(repos)) as CommandResult<T>;
    }
    case "start_agent_run": {
      const repoPath = (args?.repo_path as string | undefined) ?? "/mock";
      return mockResult<AgentRunStart>({
        run_id: `run-${Date.now()}`,
        repo_path: repoPath,
        started_at: new Date().toISOString(),
        auto_approved: Boolean(args?.auto_approve),
      }) as CommandResult<T>;
    }
    case "get_player_progression": {
      return mockResult<Record<string, unknown>>(mockProgression()) as CommandResult<T>;
    }
    case "update_player_progression": {
      return mockResult<Record<string, unknown>>(mockProgression()) as CommandResult<T>;
    }
    case "list_active_quests": {
      return mockResult<QuestInstance[]>(mockQuests()) as CommandResult<T>;
    }
    case "update_quest_status": {
      return mockResult<QuestInstance>({
        ...mockQuests()[0],
        status: (args?.status as QuestStatus) ?? "active",
      }) as CommandResult<T>;
    }
    case "cancel_agent_run": {
      const runId = (args?.run_id as string | undefined) ?? "run-unknown";
      return mockResult<AgentRunCancel>({
        run_id: runId,
        status: "cancelled",
      }) as CommandResult<T>;
    }
    case "save_world_snapshot": {
      return mockResult<string>(`snapshot-${Date.now()}`) as CommandResult<T>;
    }
    case "list_agent_events": {
      return mockResult<AgentEventLog[]>([]) as CommandResult<T>;
    }
    case "generate_image": {
      return mockError(
        "mock_unavailable",
        "Image generation not available in mock mode."
      ) as CommandResult<T>;
    }
    case "generate_mesh_stub": {
      return mockError(
        "mock_unavailable",
        "Mesh generation not available in mock mode."
      ) as CommandResult<T>;
    }
    case "queue_mesh_job": {
      return mockError(
        "mock_unavailable",
        "Mesh job queue not available in mock mode."
      ) as CommandResult<T>;
    }
    case "tripo_get_balance": {
      return mockResult<TripoBalanceResult>({
        balance: null,
        raw: { mocked: true },
      }) as CommandResult<T>;
    }
    case "open_mesh_file": {
      return mockError(
        "mock_unavailable",
        "Open mesh file not available in mock mode."
      ) as CommandResult<T>;
    }
    default:
      return mockError(
        "tauri_unavailable",
        `Mock handler missing for ${command}.`
      ) as CommandResult<T>;
  }
};

const invokeCommand = async <T>(
  command: string,
  args?: Record<string, unknown>
): Promise<CommandResult<T>> => {
  const invoke = resolveInvoke();
  if (!invoke) {
    return shouldUseMocks
      ? mockInvoke<T>(command, args ?? {})
      : mockError(
          "tauri_unavailable",
          "Tauri invoke unavailable; run the desktop app to use local commands."
        );
  }

  try {
    const result = await invoke(command, args ?? {});
    return result as CommandResult<T>;
  } catch (error) {
    const detail =
      error instanceof Error ? error.message : JSON.stringify(error ?? {});
    return mockError("tauri_invoke_failed", detail) as CommandResult<T>;
  }
};

export const dbHealthCheck = () => invokeCommand<HealthStatus>("db_health_check");

export const scanRepos = (root_path: string) =>
  invokeCommand<RepoScanResult>("scan_repos", { root_path });

export const buildLayout = (repos: unknown[]) =>
  invokeCommand<WorldLayoutResult>("build_layout", { repos });

export const getPlayerProgression = (player_id: string) =>
  invokeCommand<Record<string, unknown>>("get_player_progression", {
    player_id,
  });

export const updatePlayerProgression = (
  player_id: string,
  patch: ProgressionPatch
) =>
  invokeCommand<Record<string, unknown>>("update_player_progression", {
    player_id,
    patch,
  });

export const listActiveQuests = (player_id: string) =>
  invokeCommand<QuestInstance[]>("list_active_quests", { player_id });

export const updateQuestStatus = (instance_id: string, status: QuestStatus) =>
  invokeCommand<QuestInstance>("update_quest_status", {
    instance_id,
    status,
  });

export const startAgentRun = (repo_path: string, auto_approve = false) =>
  invokeCommand<AgentRunStart>("start_agent_run", {
    repo_path,
    auto_approve,
  });

export const cancelAgentRun = (run_id: string) =>
  invokeCommand<AgentRunCancel>("cancel_agent_run", { run_id });

export const saveWorldSnapshot = (input: SaveWorldSnapshotInput) =>
  invokeCommand<string>("save_world_snapshot", input);

export const listAgentEvents = (limit = 25) =>
  invokeCommand<AgentEventLog[]>("list_agent_events", { limit });

export const generateImage = (input: ImageGenerationInput) =>
  invokeCommand<ImageGenerationResult>("generate_image", { input });

export const getTripoBalance = () =>
  invokeCommand<TripoBalanceResult>("tripo_get_balance");

import type { TripoTaskStatusResult } from "./types";

export const checkTripoTaskStatus = (taskId: string) =>
  invokeCommand<TripoTaskStatusResult>("tripo_check_task", { task_id: taskId });

export const resumeTripoTask = (runId: string, taskId: string) =>
  invokeCommand<MeshGenerationResult>("tripo_resume_task", { run_id: runId, task_id: taskId });

export const generateMeshStub = (input: MeshGenerationInput) =>
  invokeCommand<MeshGenerationResult>("generate_mesh_stub", { input });

export const queueMeshJob = (input: MeshJobInput) =>
  invokeCommand<MeshJobResult>("queue_mesh_job", { input });

export const pingTauri = () =>
  invokeCommand<string>("ping");

export const openMeshFile = (input: OpenMeshInput) =>
  invokeCommand<OpenMeshResult>("open_mesh_file", { input });

// =============================================================================
// Image Run Database Operations
// =============================================================================

export const listImageRuns = (limit = 100) =>
  invokeCommand<DbImageRunRecord[]>("list_image_runs", { limit });

export const getImageRun = (id: string) =>
  invokeCommand<DbImageRunRecord | null>("get_image_run", { id });

export const getImageRunsForAsset = (asset_id: string) =>
  invokeCommand<DbImageRunRecord[]>("get_image_runs_for_asset", { asset_id });

export const testImageRunDeserialize = (record: DbImageRunRecord) =>
  invokeCommand<string>("test_image_run_deserialize", { record });

export const upsertImageRun = (record: DbImageRunRecord) =>
  invokeCommand<boolean>("upsert_image_run", { record });

export const deleteImageRun = (id: string) =>
  invokeCommand<boolean>("delete_image_run", { id });

// =============================================================================
// Gear System Operations
// =============================================================================

/** Get all gear templates (shared item definitions) */
export const getGearCatalog = () =>
  invokeCommand<DbGearTemplate[]>("get_gear_catalog");

/** Get a player's complete gear state (inventory + equipped + base stats) */
export const getPlayerGear = (playerId: string) =>
  invokeCommand<PlayerGearState>("get_player_gear", { player_id: playerId });

/** Equip an item to a slot */
export const equipGear = (playerId: string, slot: GearSlot, itemId: string) =>
  invokeCommand<EquipGearResult>("equip_gear", {
    player_id: playerId,
    slot,
    item_id: itemId,
  });

/** Unequip an item from a slot */
export const unequipGear = (playerId: string, slot: GearSlot) =>
  invokeCommand<UnequipGearResult>("unequip_gear", {
    player_id: playerId,
    slot,
  });

/** Grant a gear item to a player from a template */
export const grantGear = (playerId: string, templateId: string) =>
  invokeCommand<DbGearItem>("grant_gear", {
    player_id: playerId,
    template_id: templateId,
  });

/** Remove an item from a player's inventory */
export const removeGear = (playerId: string, itemId: string) =>
  invokeCommand<boolean>("remove_gear", {
    player_id: playerId,
    item_id: itemId,
  });

// =============================================================================
// Asset Pipeline State Operations (Database-backed)
// =============================================================================

/** Database-backed pipeline state (budget, theme) */
export type DbPipelineState = {
  version: string;
  lastUpdated: string;
  activeThemeId: string;
  budget: {
    totalBudget: number;
    creditsUsed: number;
    creditsRemaining: number;
    meshesGenerated: number;
    meshesFailed: number;
    alertLevel: string;
    history: unknown;
  };
};

/** Database-backed asset state entry */
export type DbAssetStateEntry = {
  assetId: string;
  themeId: string;
  status: string;
  imageRunId?: string | null;
  imageStatus?: string | null;
  imagePath?: string | null;
  imageApprovedAt?: string | null;
  // Cutout fields (standee-first path)
  cutoutStatus?: string | null;
  cutoutPath?: string | null;
  cutoutApprovedAt?: string | null;
  // Mesh fields (optional path)
  meshBackend?: string | null;
  meshStatus?: string | null;
  meshPath?: string | null;
  meshApprovedAt?: string | null;
  manifestEntryId?: string | null;
  integratedAt?: string | null;
  // Standee metadata
  standeeMetadata?: unknown | null;
  createdAt: string;
  updatedAt: string;
  history: unknown;
};

/** Pipeline statistics */
export type DbPipelineStats = {
  total: number;
  byStatus: Record<string, number>;
};

/** Get the pipeline state (budget, theme, etc.) */
export const getPipelineState = () =>
  invokeCommand<DbPipelineState>("get_pipeline_state");

/** Update the pipeline state */
export const updatePipelineState = (state: DbPipelineState) =>
  invokeCommand<boolean>("update_pipeline_state", { state });

/** List all asset states */
export const listAssetStates = () =>
  invokeCommand<DbAssetStateEntry[]>("list_asset_states");

/** Get assets by status */
export const getAssetsByStatus = (status: string) =>
  invokeCommand<DbAssetStateEntry[]>("get_assets_by_status", { status });

/** Get a single asset state */
export const getAssetState = (assetId: string) =>
  invokeCommand<DbAssetStateEntry | null>("get_asset_state", { asset_id: assetId });

/** Upsert (insert or update) an asset state */
export const upsertAssetState = (entry: DbAssetStateEntry) =>
  invokeCommand<boolean>("upsert_asset_state", { entry });

/** Batch upsert multiple assets */
export const batchUpsertAssetStates = (entries: DbAssetStateEntry[]) =>
  invokeCommand<boolean>("batch_upsert_asset_states", { entries });

/** Delete an asset state */
export const deleteAssetState = (assetId: string) =>
  invokeCommand<boolean>("delete_asset_state", { asset_id: assetId });

/** Get pipeline statistics */
export const getPipelineStats = () =>
  invokeCommand<DbPipelineStats>("get_pipeline_stats");

// =============================================================================
// Quest Forge Suggestion Operations (Database-backed)
// =============================================================================

/** List all forge suggestions */
export const listForgeSuggestions = (limit = 100) =>
  invokeCommand<DbForgeSuggestionRecord[]>("list_forge_suggestions", { limit });

/** List suggestions by status (pending, approved, rejected) */
export const listForgeSuggestionsByStatus = (status: string, limit = 100) =>
  invokeCommand<DbForgeSuggestionRecord[]>("list_forge_suggestions_by_status", { status, limit });

/** List suggestions for a specific source node */
export const listForgeSuggestionsByNode = (sourceNodeId: string, limit = 100) =>
  invokeCommand<DbForgeSuggestionRecord[]>("list_forge_suggestions_by_node", { source_node_id: sourceNodeId, limit });

/** Get a single forge suggestion by ID */
export const getForgeSuggestion = (id: string) =>
  invokeCommand<DbForgeSuggestionRecord | null>("get_forge_suggestion", { id });

/** Upsert (insert or update) a forge suggestion */
export const upsertForgeSuggestion = (record: DbForgeSuggestionRecord) =>
  invokeCommand<boolean>("upsert_forge_suggestion", { record });

/** Batch upsert multiple forge suggestions */
export const batchUpsertForgeSuggestions = (records: DbForgeSuggestionRecord[]) =>
  invokeCommand<boolean>("batch_upsert_forge_suggestions", { records });

/** Update suggestion status (approve/reject) */
export const updateForgeSuggestionStatus = (id: string, status: string) =>
  invokeCommand<boolean>("update_forge_suggestion_status", { id, status });

/** Delete a forge suggestion */
export const deleteForgeSuggestion = (id: string) =>
  invokeCommand<boolean>("delete_forge_suggestion", { id });

/** Delete all suggestions for a source node */
export const deleteForgeSuggestionsByNode = (sourceNodeId: string) =>
  invokeCommand<number>("delete_forge_suggestions_by_node", { source_node_id: sourceNodeId });

// =============================================================================
// Agent Orchestration Operations (Gastown-inspired)
// =============================================================================

import type {
  ProviderInfo,
  WorkUnitResponse,
  QueueStats,
  SwarmStats,
  RecoverySummaryResponse,
  QueueVibeInput,
  QueueAgentRunInput,
  SwarmVibeInput,
} from "./types";

/** List available agent providers */
export const listProviders = () =>
  invokeCommand<ProviderInfo[]>("list_providers");

/** Get current provider configuration */
export const getProviderConfig = () =>
  invokeCommand<ProviderInfo>("get_provider_config");

/** Queue a vibe coding task (direct AI interaction) */
export const queueVibe = (input: QueueVibeInput) =>
  invokeCommand<WorkUnitResponse>("queue_vibe", { input });

/** Queue an agent run task (game mode, quest-driven) */
export const queueAgentRun = (input: QueueAgentRunInput) =>
  invokeCommand<WorkUnitResponse>("queue_agent_run", { input });

/** Get all work units in the queue */
export const getWorkQueue = () =>
  invokeCommand<WorkUnitResponse[]>("get_work_queue");

/** Get incomplete work units (queued, running, checkpointed) */
export const getIncompleteWork = () =>
  invokeCommand<WorkUnitResponse[]>("get_incomplete_work");

/** Get a specific work unit by ID */
export const getWorkUnit = (id: string) =>
  invokeCommand<WorkUnitResponse | null>("get_work_unit", { id });

/** Cancel a work unit */
export const cancelWork = (id: string) =>
  invokeCommand<boolean>("cancel_work", { id });

/** Retry a failed work unit */
export const retryWork = (id: string) =>
  invokeCommand<WorkUnitResponse>("retry_work", { id });

/** Get queue statistics */
export const getQueueStats = () =>
  invokeCommand<QueueStats>("get_queue_stats");

/** Run recovery to resume interrupted work */
export const runRecovery = () =>
  invokeCommand<RecoverySummaryResponse>("run_recovery");

/** Queue multiple vibe tasks for swarm (parallel) execution */
export const swarmVibe = (input: SwarmVibeInput) =>
  invokeCommand<string[]>("swarm_vibe", { input });

/** Get swarm statistics */
export const getSwarmStats = () =>
  invokeCommand<SwarmStats>("get_swarm_stats");

/** Compact the work ledger (cleanup old entries) */
export const compactLedger = () =>
  invokeCommand<boolean>("compact_ledger");

/** Archive old completed work */
export const archiveOldWork = (olderThanHours?: number) =>
  invokeCommand<number>("archive_old_work", { older_than_hours: olderThanHours });

// =============================================================================
// Gas Town Mail Operations
// =============================================================================

/** Input for sending Gas Town mail */
export type GtMailSendInput = {
  address: string;      // e.g., "mayor/", "rig/witness", "rig/refinery"
  subject: string;
  message: string;
  priority?: number;    // 0=urgent, 1=high, 2=normal (default), 3=low, 4=backlog
  message_type?: string; // "task", "scavenge", "notification" (default), "reply"
};

/** Result from sending Gas Town mail */
export type GtMailSendResult = {
  success: boolean;
  message_id: string | null;
  output: string;
};

/** Send a mail message via Gas Town (gt mail send) */
export const sendGtMail = (input: GtMailSendInput) =>
  invokeCommand<GtMailSendResult>("gt_mail_send", { input });

// =============================================================================
// Standee Cutout Queue Commands
// =============================================================================

import type { QueueCutoutInput, QueueCutoutResult, StandeeCutoutJob } from "./types";

/** Queue a standee cutout job for Blender processing */
export const queueStandeeCutout = (input: QueueCutoutInput) =>
  invokeCommand<QueueCutoutResult>("queue_standee_cutout", { input });

/** List cutout jobs, optionally filtered by character_id or status */
export const listCutoutJobs = (characterId?: string, status?: string, limit?: number) =>
  invokeCommand<StandeeCutoutJob[]>("list_cutout_jobs", {
    character_id: characterId,
    status,
    limit,
  });

/** Get a single cutout job by ID */
export const getCutoutJob = (jobId: string) =>
  invokeCommand<StandeeCutoutJob | null>("get_cutout_job", { job_id: jobId });
