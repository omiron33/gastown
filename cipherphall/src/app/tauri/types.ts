export type CommandResult<T> = {
  ok: boolean;
  data: T | null;
  error: CommandError | null;
  meta: CommandMeta | null;
};

export type CommandError = {
  code: string;
  message: string;
  detail: string | null;
};

export type CommandMeta = {
  request_id: string;
  timestamp: string;
};

export type HealthStatus = {
  ok: boolean;
  db_version: string | null;
  migrations_ok: boolean;
  message: string | null;
};

export type RepoInfo = {
  id: string;
  path: string;
  name: string;
  last_commit_epoch: number;
  activity_tier: "low" | "medium" | "high";
  size_bytes?: number;
  file_count?: number;
  recent_commit_count?: number;
  total_commit_count?: number;
};

export type RepoScanResult = {
  root_path: string;
  scan_id: string;
  scanned_at: string;
  repos: RepoInfo[];
};

export type CityTransform = {
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  scale: { x: number; y: number; z: number };
};

export type CityEntity = {
  id: string;
  type: "building" | "prop" | "npc" | "marker";
  repo_id: string | null;
  district_id: string;
  transform: CityTransform;
  state: Record<string, unknown>;
};

export type WorldLayoutResult = {
  world_state_id: string;
  seed: string;
  generated_at: string;
  entities: CityEntity[];
};

export type SaveWorldSnapshotInput = {
  scan_id: string;
  entities: unknown[];
};

export type ProgressionPatch = {
  xp_delta?: number | null;
  creds_delta?: number | null;
  class_archetype?: string | null;
  quest_flags?: Record<string, unknown> | null;
  stats?: Record<string, unknown> | null;
  deck?: Record<string, unknown> | null;
  inventory?: unknown[] | null;
  skills?: unknown[] | null;
  loadout?: Record<string, unknown> | null;
};

export type PlayerProgression = Record<string, unknown>;

export type QuestStatus =
  | "offered"
  | "accepted"
  | "active"
  | "success"
  | "failed"
  | "abandoned"
  | "expired";

export type QuestInstance = Record<string, unknown> & {
  id: string;
  status: QuestStatus;
};

export type AgentRunStart = {
  run_id: string;
  repo_path: string;
  started_at: string;
  auto_approved?: boolean;
};

export type AgentRunCancel = {
  run_id: string;
  status: "cancelled" | "not_found" | "already_finished" | "failed";
};

export type AgentRunEventPayload = {
  runId: string;
  repoId: string;
  timestamp: string;
  status: string;
  summary: string;
  error?: string;
};

export type AgentEventLog = {
  run_id: string;
  repo_id?: string | null;
  event_type: string;
  status: string;
  summary: string;
  timestamp: string;
  error?: string | null;
};

export type EventEnvelope = {
  name: string;
  timestamp: string;
  payload: Record<string, unknown>;
  source?: "tauri" | "mock" | "test";
  version?: number;
};

export type ImageGenerationInput = {
  prompt: string;
  size: string;
  quality: string;
  background: string;
  output_format: string;
  output_compression?: number | null;
  backend?: "openai" | "comfyui" | "gemini" | null;
  /** Number of images to generate (1-4, default 1) */
  n?: number | null;
};

/** Cost info from OpenAI image generation */
export type ImageCostInfo = {
  usd_cost: number;
  size: string;
  quality: string;
  model: string;
  image_count: number;
};

/** Single generated image from a batch */
export type GeneratedImageInfo = {
  index: number;
  image_base64: string;
  image_path: string;
  metadata_path: string;
  request_id?: string | null;
  revised_prompt?: string | null;
};

export type ImageGenerationResult = {
  image_base64: string;
  revised_prompt: string | null;
  request_id: string | null;
  image_path: string;
  metadata_path: string;
  /** All generated images when n > 1 */
  images?: GeneratedImageInfo[] | null;
  multiview_images?: {
    view: string;
    image_base64: string;
    image_path: string;
    metadata_path: string;
    request_id?: string | null;
    revised_prompt?: string | null;
  }[] | null;
  multiview_base64?: string | null;
  multiview_revised_prompt?: string | null;
  multiview_request_id?: string | null;
  multiview_path?: string | null;
  multiview_metadata_path?: string | null;
  multiview_error?: string | null;
  cost?: ImageCostInfo | null;
};

export type TripoModel = "turbo" | "v2.5" | "v2" | "v3" | string;

export type MeshGenerationInput = {
  run_id: string;
  backend: string;
  image_path: string;
  tripo_model?: TripoModel;
};

/** Cost info from Tripo mesh generation */
export type MeshCostInfo = {
  credits_used: number;
  usd_cost: number;
  credit_rate: number;
  tripo_model: string;
  balance_before?: number | null;
  balance_after?: number | null;
};

export type MeshGenerationResult = {
  backend: string;
  mesh_path: string;
  metadata_path: string;
  cost?: MeshCostInfo | null;
  tripo_task_id?: string | null;
};

export type MeshJobInput = {
  run_id: string;
  backend: string;
  image_dir?: string | null;
  image_paths?: string[] | null;
};

export type MeshJobResult = {
  backend: string;
  job_path: string;
};

export type TripoBalanceResult = {
  balance: number | null;
  raw: Record<string, unknown>;
};

export type OpenMeshInput = {
  mesh_path: string;
  app?: "blender" | "default" | null;
};

export type OpenMeshResult = {
  opened: boolean;
  app: string;
  path: string;
};

export type ImageProgressEvent = {
  run_id: string;
  status: string;
  progress: number;
  partial_image_base64: string | null;
  partial_index: number | null;
};

export type TripoProgressEvent = {
  run_id: string;
  status: string;
  progress: number;
  task_id: string | null;
};

export type TripoTaskStatusInput = {
  task_id: string;
};

export type TripoTaskStatusResult = {
  task_id: string;
  status: string;
  progress: number;
  model_url?: string | null;
  error?: string | null;
};

// =============================================================================
// Image Run Database Types (snake_case from Rust)
// =============================================================================

/** Image run record from database (snake_case field names from Rust) */
export type DbImageRunRecord = {
  id: string;
  prompt: string;
  displayPrompt?: string | null;
  status: string;
  assetId?: string | null;
  assetCategory?: string | null;
  createdAt: string;
  updatedAt: string;
  imageModel: string;
  imageApproved: boolean;
  imageRequestId?: string | null;
  revisedPrompt?: string | null;
  imageBase64?: string | null;
  imagePath?: string | null;
  metadataPath?: string | null;
  imageCandidates?: unknown | null;
  selectedCandidateIndex?: number | null;
  meshStatus?: string | null;
  meshBackend?: string | null;
  meshPath?: string | null;
  meshMetadataPath?: string | null;
  meshJobPath?: string | null;
  sourceImagePaths?: unknown | null;
  sourceImageDir?: string | null;
  meshError?: string | null;
  tripoTaskId?: string | null;
  multiviewBase64?: string | null;
  multiviewPath?: string | null;
  multiviewMetadataPath?: string | null;
  multiviewRequestId?: string | null;
  multiviewError?: string | null;
  multiviewImages?: unknown | null;
  meshApproved: boolean;
  meshHistory?: unknown | null;
  activeMeshIndex?: number | null;
  settings: unknown;
  error?: string | null;
  manifestIntegration?: unknown | null;
  manifestIntegrated: boolean;
  imageCost?: unknown | null;
  meshCost?: unknown | null;
  costSummary?: unknown | null;
};

// =============================================================================
// Gear System Types (for Tauri IPC)
// =============================================================================

/** Equipment slot types */
export type GearSlot =
  | "head"
  | "shoulders"
  | "chest"
  | "hands"
  | "waist"
  | "legs"
  | "feet"
  | "back"
  | "mainHand"
  | "offHand";

/** Gear rarity tiers */
export type GearRarity =
  | "common"
  | "uncommon"
  | "rare"
  | "epic"
  | "legendary";

/** 3D attachment offset */
export type GearAttachOffset = {
  x: number;
  y: number;
  z: number;
};

/** Stat modifiers on gear */
export type GearStatModifiers = {
  perception?: number;
  control?: number;
  flow?: number;
  nerve?: number;
  reputation?: number;
  armor?: number;
  energy?: number;
  hackPower?: number;
  cooldownReduction?: number;
  critChance?: number;
  critDamage?: number;
};

/** Gear template from database (shared definition) */
export type DbGearTemplate = {
  id: string;
  slug: string;
  name: string;
  description: string;
  flavorText?: string | null;
  slot: GearSlot;
  rarity: GearRarity;
  requiredLevel: number;
  requiredClass?: string[] | null;
  stats: GearStatModifiers;
  meshId?: string | null;
  iconPath?: string | null;
  attachPoint?: string | null;
  attachOffset?: GearAttachOffset | null;
  attachScale?: number | null;
  setId?: string | null;
  tags?: string[] | null;
  createdAt: string;
};

/** Gear item instance owned by player */
export type DbGearItem = DbGearTemplate & {
  instanceId: string;
  templateId: string;
  acquiredAt: string;
  inventorySlot?: number | null;
};

/** Player's complete gear state */
export type PlayerGearState = {
  inventory: DbGearItem[];
  equipped: Record<GearSlot, DbGearItem | null>;
  baseStats: {
    perception: number;
    control: number;
    flow: number;
    nerve: number;
    reputation: number;
  };
};

/** Result of equipping an item */
export type EquipGearResult = {
  success: boolean;
  previousItem: DbGearItem | null;
  newItem: DbGearItem;
  slot: GearSlot;
};

/** Result of unequipping an item */
export type UnequipGearResult = {
  success: boolean;
  item: DbGearItem;
  slot: GearSlot;
  newInventorySlot: number;
};

/** Input for equipping gear */
export type EquipGearInput = {
  playerId: string;
  slot: GearSlot;
  itemId: string;
};

/** Input for unequipping gear */
export type UnequipGearInput = {
  playerId: string;
  slot: GearSlot;
};

/** Input for granting gear to a player */
export type GrantGearInput = {
  playerId: string;
  templateId: string;
};

// =============================================================================
// Quest Forge Suggestion Types (for Tauri IPC)
// =============================================================================

/** Forge suggestion type */
export type ForgeSuggestionType = "edge" | "node" | "branch" | "bio" | "gap";

/** Forge suggestion status */
export type ForgeSuggestionStatus = "pending" | "approved" | "rejected";

/** Forge suggestion record from database */
export type DbForgeSuggestionRecord = {
  id: string;
  type: ForgeSuggestionType;
  status: ForgeSuggestionStatus;
  confidence: number;
  reasoning?: string | null;
  payload: Record<string, unknown>;
  aiModel: string;
  prompt: string;
  sourceNodeId?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
};

// =============================================================================
// Agent Orchestration Types (Gastown-inspired)
// =============================================================================

/** Agent provider type */
export type AgentProvider = "claude" | "codex";

/** Provider info for display */
export type ProviderInfo = {
  provider: string;
  available: boolean;
  has_api_key: boolean;
  command: string;
};

/** Work mode - game (quest-driven) or vibe coding (direct interaction) */
export type WorkMode = "game" | "vibe_coding";

/** Work unit type */
export type WorkType = "agent_run" | "quest_task" | "contract" | "vibe";

/** Work unit status */
export type WorkStatus =
  | "queued"
  | "running"
  | "checkpointed"
  | "done"
  | "failed"
  | "cancelled"
  | "abandoned";

/** Work unit response from backend */
export type WorkUnitResponse = {
  id: string;
  work_type: string;
  mode: string;
  status: string;
  provider: string;
  prompt?: string | null;
  repo_path?: string | null;
  quest_id?: string | null;
  has_checkpoint: boolean;
  checkpoint_step?: number | null;
  checkpoint_progress?: number | null;
  error?: string | null;
  created_at: string;
  started_at?: string | null;
  completed_at?: string | null;
};

/** Queue statistics */
export type QueueStats = {
  queued: number;
  running: number;
  checkpointed: number;
  done: number;
  failed: number;
  cancelled: number;
  abandoned: number;
};

/** Swarm statistics */
export type SwarmStats = {
  max_concurrent: number;
  currently_running: number;
  available_slots: number;
  queue_stats: QueueStats;
};

/** Recovery summary */
export type RecoverySummaryResponse = {
  abandoned: number;
  restarted: number;
  to_resume: string[];
  unchanged: number;
  total_actions: number;
};

/** Input for queuing a vibe coding task */
export type QueueVibeInput = {
  prompt: string;
  provider?: string | null;
  repo_path?: string | null;
  /** Persona system prompt to set character/personality for the AI session */
  system_prompt?: string | null;
};

/** Input for queuing an agent run task */
export type QueueAgentRunInput = {
  repo_path: string;
  provider?: string | null;
  quest_id?: string | null;
  /** Persona system prompt to set character/personality for the AI session */
  system_prompt?: string | null;
};

/** Input for swarm vibe tasks */
export type SwarmVibeInput = {
  prompt: string;
  count: number;
  providers?: string[] | null;
  repo_path?: string | null;
  /** Persona system prompt to set character/personality for the AI sessions */
  system_prompt?: string | null;
};

// =============================================================================
// Standee Cutout Queue Types
// =============================================================================

/** Input for queuing a standee cutout job */
export type QueueCutoutInput = {
  character_id: string;
  image_path: string;
};

/** Result from queuing a cutout job */
export type QueueCutoutResult = {
  job_id: string;
  character_id: string;
  status: string;
};

/** Standee cutout job record */
export type StandeeCutoutJob = {
  id: string;
  character_id: string;
  status: string;
  image_path: string;
  output_blend_path: string | null;
  error_message: string | null;
  retry_count: number;
  created_at: string;
  updated_at: string;
};
