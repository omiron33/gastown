export type ImageGenerationSettings = {
  backend: "openai" | "comfyui" | "gemini";
  model: "gpt-image-1.5" | "flux1-schnell" | "gemini-3-pro-image-preview";
  size: "1024x1024" | "1536x1024" | "1024x1536" | "auto";
  quality: "low" | "medium" | "high" | "auto";
  background: "opaque" | "transparent" | "auto";
  outputFormat: "png" | "jpeg" | "webp";
  outputCompression?: number;
};

/** Cost tracking for a single generation */
export type GenerationCost = {
  /** Estimated USD cost */
  usdCost: number;
  /** Breakdown by component */
  breakdown?: {
    label: string;
    amount: number;
    unit: string;
  }[];
};

/** OpenAI image generation cost details */
export type ImageCost = {
  /** Estimated USD cost based on size/quality */
  usdCost: number;
  /** Size used for pricing */
  size: string;
  /** Quality tier used */
  quality: string;
  /** Model used */
  model: string;
  /** Number of images generated (including multiview) */
  imageCount: number;
};

/** Tripo mesh generation cost details */
export type MeshCost = {
  /** Credits consumed */
  creditsUsed: number;
  /** Estimated USD cost (credits * rate) */
  usdCost: number;
  /** Credit-to-USD rate used */
  creditRate: number;
  /** Model used */
  tripoModel: string;
  /** Balance before generation (if available) */
  balanceBefore?: number;
  /** Balance after generation (if available) */
  balanceAfter?: number;
};

/** Combined cost summary for a run */
export type RunCostSummary = {
  /** Total USD cost */
  totalUsd: number;
  /** Image generation cost */
  imageCost?: ImageCost;
  /** Mesh generation cost */
  meshCost?: MeshCost;
};

export type ImageRunStatus =
  | "draft"
  | "image_generating"
  | "image_ready"
  | "image_failed";

export type MeshRunStatus =
  | "mesh_pending"
  | "mesh_generating"
  | "mesh_ready"
  | "mesh_failed"
  | "mesh_queued";

export type MeshBackend = "tripo" | "meshy" | "object_capture" | "photogrammetry";

export type MeshVersion = {
  id: string;
  createdAt: string;
  backend: MeshBackend;
  tripoModel?: string | null;
  meshPath: string;
  metadataPath?: string | null;
  approved?: boolean;
};

export type AssetCategory = "npc" | "prop" | "building" | "ice" | "environment" | "marker";

/** A single image candidate from generation (one of 4) */
export type ImageCandidate = {
  id: string;
  index: number;
  imageBase64: string;
  imagePath: string;
  metadataPath?: string | null;
  requestId?: string | null;
  revisedPrompt?: string | null;
  selected?: boolean;
  createdAt: string;
};

export type ManifestIntegration = {
  assetId: string;
  category: AssetCategory;
  tags: string[];
  scale: number;
  pivot: "base" | "center";
  collider: "box" | "capsule" | "sphere" | "none";
  integratedAt?: string;
  destinationPath?: string;
  manifestEntry?: string; // JSON string of the manifest entry
};

export type ImageRunRecord = {
  id: string;
  prompt: string;
  displayPrompt?: string | null;
  status: ImageRunStatus;
  // Link to catalog asset (if generated from Asset Pipeline)
  assetId?: string | null;
  assetCategory?: AssetCategory | null;
  createdAt: string;
  updatedAt: string;
  imageModel: string;
  imageApproved?: boolean;
  imageRequestId?: string | null;
  revisedPrompt?: string | null;
  imageBase64?: string | null;
  imagePath?: string | null;
  metadataPath?: string | null;
  // Multiple image candidates (up to 4 per generation)
  imageCandidates?: ImageCandidate[] | null;
  selectedCandidateIndex?: number | null;
  meshStatus?: MeshRunStatus;
  meshBackend?: MeshBackend | null;
  meshPath?: string | null;
  meshMetadataPath?: string | null;
  meshJobPath?: string | null;
  sourceImagePaths?: string[] | null;
  sourceImageDir?: string | null;
  meshError?: string | null;
  tripoTaskId?: string | null; // Tripo API task ID for status tracking/recovery
  multiviewBase64?: string | null;
  multiviewPath?: string | null;
  multiviewMetadataPath?: string | null;
  multiviewRequestId?: string | null;
  multiviewError?: string | null;
  multiviewImages?: {
    view: string;
    imageBase64: string;
    imagePath: string;
    metadataPath: string;
    requestId?: string | null;
    revisedPrompt?: string | null;
  }[] | null;
  meshApproved?: boolean;
  meshHistory?: MeshVersion[] | null;
  activeMeshIndex?: number;
  settings: ImageGenerationSettings;
  error?: string | null;
  // Manifest integration fields
  manifestIntegration?: ManifestIntegration | null;
  manifestIntegrated?: boolean;
  // Cost tracking fields
  imageCost?: ImageCost | null;
  meshCost?: MeshCost | null;
  costSummary?: RunCostSummary | null;
};

export type ImageRunStore = {
  runs: ImageRunRecord[];
};
