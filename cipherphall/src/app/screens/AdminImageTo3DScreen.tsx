// @ts-nocheck
import { useEffect, useMemo, useState, useCallback } from "react";
import {
  AssetCategory,
  ImageCandidate,
  ImageGenerationSettings,
  ImageRunRecord,
  ManifestIntegration,
  MeshBackend,
  MeshVersion,
} from "../imageTo3d/types";
import GLBViewer from "../components/GLBViewer";
import { generateImage, OpenAIImageError } from "../imageTo3d/openai";
import { applyBackendToSettings, loadImageGenBackend, saveImageGenBackend, ImageGenBackend } from "../imageTo3d/backend";
// Note: storage.ts is deprecated - using Zustand store instead
import { generateMeshStub, getTripoBalance, openMeshFile, pingTauri, queueMeshJob } from "../tauri/client";
import { TripoModel } from "../tauri/types";
import type { AssetEntry } from "../assets/manifest";
import { useImageRunStore } from "../stores/imageRunStore";
import { approveImageRun, rejectImageRun, syncMeshQueued, syncMeshComplete, syncMeshApproved, syncAssetIntegrated } from "../assetPipeline/catalogImageQueue";

const DEFAULT_SETTINGS: ImageGenerationSettings = applyBackendToSettings(
  {
    model: "gpt-image-1.5",
    size: "1024x1024",
    quality: "auto",
    background: "opaque",
    outputFormat: "png",
  },
  loadImageGenBackend()
);

const ADMIN_ENABLED =
  import.meta.env.DEV || import.meta.env.VITE_ADMIN_ENABLED === "true";

const KENNEY_STYLE_PREFIX = `Create a stylized, low-poly 3D character concept in the style of Kenney game assets.

Requirements:
- Clean, simple geometry look
- Flat or very lightly shaded colors (no gradients, no painterly texture)
- Bright, readable color palette
- Cartoon-proportioned but anatomically clear
- Clearly separated body parts (head, torso, arms, legs)
- No tiny details, no cloth wrinkles, no noise
- Smooth surfaces suitable for mesh reconstruction
- Game-ready proportions

Pose & framing:
- Full body visible
- Neutral idle pose (arms slightly away from body)
- Front-facing
- Symmetrical stance
- Centered in frame
- Plain neutral background (solid gray or white)
- Even, studio-style lighting (no dramatic shadows)

Style constraints:
- Looks like it belongs in a Kenney asset pack
- Simple shapes over realism
- Readable silhouette at small size
- No photorealism
- No anime style
- No painterly or illustrative style

Character description:
`;

const formatDataUrl = (base64: string, format: ImageGenerationSettings["outputFormat"]) => {
  return `data:image/${format};base64,${base64}`;
};

const downloadBase64 = (
  base64: string,
  filename: string,
  format: ImageGenerationSettings["outputFormat"]
) => {
  const link = document.createElement("a");
  link.href = formatDataUrl(base64, format);
  link.download = filename;
  link.click();
};

const getRunProgress = (run: ImageRunRecord) => {
  switch (run.status) {
    case "image_ready":
    case "image_failed":
      return 100;
    default:
      return 0;
  }
};

// Category folder mapping for GLB destination paths
const CATEGORY_TO_FOLDER: Record<AssetCategory, string> = {
  building: "buildings",
  prop: "props",
  npc: "npcs",
  ice: "ice",
  environment: "environment",
  marker: "markers",
};

/**
 * Generate a destination path for an asset
 */
const getAssetDestinationPath = (assetId: string, category: AssetCategory): string => {
  const folder = CATEGORY_TO_FOLDER[category] ?? "misc";
  return `assets/exported/glb/${folder}/${assetId}.glb`;
};

/**
 * Creates a manifest entry from integration settings
 */
const createManifestEntryFromIntegration = (
  integration: ManifestIntegration,
  meshPath: string,
  meshBackend?: string | null
): AssetEntry => {
  const destinationPath = getAssetDestinationPath(integration.assetId, integration.category);

  const tags = [...integration.tags];
  if (meshBackend) {
    tags.push(`backend:${meshBackend}`);
  }
  tags.push(`integrated:${new Date().toISOString().split("T")[0]}`);

  return {
    id: integration.assetId,
    path: destinationPath,
    category: integration.category === "environment" ? "prop" : integration.category,
    scale: integration.scale,
    pivot: integration.pivot,
    source: "Cipherphall Image-to-3D Pipeline",
    license: "generated",
    attribution: "Cipherphall",
    collider: integration.collider,
    tags,
  };
};

/**
 * Generates integration commands and manifest JSON
 */
const generateIntegrationOutput = (
  run: ImageRunRecord,
  integration: ManifestIntegration
): { copyCommand: string; manifestJson: string } => {
  const destinationPath = getAssetDestinationPath(integration.assetId, integration.category);
  const sourcePath = run.meshPath ?? "";

  const copyCommand = `mkdir -p "$(dirname '${destinationPath}')" && cp "${sourcePath}" "${destinationPath}"`;

  const manifestEntry = createManifestEntryFromIntegration(
    integration,
    run.meshPath ?? "",
    run.meshBackend
  );

  const manifestJson = JSON.stringify(manifestEntry, null, 2);

  return { copyCommand, manifestJson };
};

const AdminImageTo3DScreen = () => {
  const supportsTauri =
    typeof window !== "undefined" && Boolean(window.__TAURI__);

  if (!ADMIN_ENABLED || !supportsTauri) {
    return (
      <div className="admin-image-to-3d admin-image-to-3d--locked">
        <h1>Admin access required</h1>
        <p>Run the desktop app to access the image-to-3D pipeline.</p>
      </div>
    );
  }
  // Use Zustand store for runs (shared across all panels)
  const runs = useImageRunStore((s) => s.runs);
  const selectedRunId = useImageRunStore((s) => s.selectedRunId);
  const setSelectedRunId = useImageRunStore((s) => s.setSelectedRunId);
  const storeUpsertRun = useImageRunStore((s) => s.upsertRun);
  const storeRemoveRun = useImageRunStore((s) => s.removeRun);
  const initialize = useImageRunStore((s) => s.initialize);
  const isInitialized = useImageRunStore((s) => s.isInitialized);

  // Local UI state
  const [prompt, setPrompt] = useState<string>("");
  const [settings, setSettings] = useState<ImageGenerationSettings>(DEFAULT_SETTINGS);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meshBackend, setMeshBackend] = useState<MeshBackend>("tripo");
  const [tripoModel, setTripoModel] = useState<TripoModel>("v2.5");
  const [sourceDir, setSourceDir] = useState<string>("");
  const [bridgeStatus, setBridgeStatus] = useState<string>("checking");
  const [tripoBalance, setTripoBalance] = useState<number | null>(null);
  const [tripoBalanceStatus, setTripoBalanceStatus] = useState<
    "idle" | "loading" | "ok" | "error"
  >("idle");
  const [tripoBalanceError, setTripoBalanceError] = useState<string | null>(null);
  const [rightPanelTab, setRightPanelTab] = useState<"runs" | "candidates">("runs");
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generateCategory, setGenerateCategory] = useState<AssetCategory>("npc");

  useEffect(() => {
    saveImageGenBackend(settings.backend);
  }, [settings.backend]);

  // Note: Runs are now loaded from database via Tauri IPC
  // The old localStorage storage is deprecated

  // Integration editing state
  const [editingIntegrationId, setEditingIntegrationId] = useState<string | null>(null);
  const [integrationForm, setIntegrationForm] = useState<ManifestIntegration>({
    assetId: "",
    category: "npc",
    tags: [],
    scale: 1,
    pivot: "base",
    collider: "capsule",
  });
  const [integrationOutput, setIntegrationOutput] = useState<{ copyCommand: string; manifestJson: string } | null>(null);

  // Note: Tauri event listeners are now handled globally by TauriEventProvider

  const keyStatus = useMemo(() => {
    return supportsTauri ? "env" : "missing";
  }, [supportsTauri]);

  const updateSettings = <K extends keyof ImageGenerationSettings>(
    key: K,
    value: ImageGenerationSettings[K]
  ) => {
    setSettings((prev) => {
      if (key === "backend") {
        return applyBackendToSettings(prev, value as ImageGenBackend);
      }
      return { ...prev, [key]: value };
    });
  };

  const checkBridge = async () => {
    setBridgeStatus("checking");
    const result = await pingTauri();
    if (result.ok) {
      setBridgeStatus("ok");
      return;
    }
    setBridgeStatus(result.error?.message ?? "invoke failed");
  };

  const refreshTripoBalance = async () => {
    if (!supportsTauri) {
      setTripoBalanceStatus("error");
      setTripoBalanceError("Run the desktop app to access Tripo balance.");
      return;
    }
    setTripoBalanceStatus("loading");
    const result = await getTripoBalance();
    if (!result.ok || !result.data) {
      setTripoBalanceStatus("error");
      setTripoBalanceError(result.error?.message ?? "Tripo balance unavailable.");
      return;
    }
    setTripoBalanceStatus("ok");
    setTripoBalance(result.data.balance ?? null);
    setTripoBalanceError(null);
  };

  useEffect(() => {
    if (supportsTauri) {
      checkBridge().catch(() => setBridgeStatus("invoke failed"));
      refreshTripoBalance().catch(() => {
        setTripoBalanceStatus("error");
        setTripoBalanceError("Tripo balance unavailable.");
      });
      // Initialize store if not already done (store auto-initializes, but ensure it's ready)
      if (!isInitialized) {
        initialize().catch((err) => {
          console.error("[AdminImageTo3DScreen] Failed to initialize store:", err);
        });
      }
    } else {
      setBridgeStatus("missing");
      setTripoBalanceStatus("error");
      setTripoBalanceError("Run the desktop app to access Tripo balance.");
    }
  }, [supportsTauri, initialize, isInitialized]);

  const handleGenerate = async () => {
    setError(null);
    if (!prompt.trim()) {
      setError("Add a prompt before generating.");
      return;
    }
    if (!supportsTauri) {
      setError(
        "OpenAI API key is required to generate images (run the desktop app with OPENAI_API_KEY set)."
      );
      return;
    }

    const now = new Date().toISOString();
    const finalPrompt = `${KENNEY_STYLE_PREFIX}${prompt.trim()}\n\nThe result should look like a clean, game-ready 3D character render that could be easily converted into a low-poly mesh.`;
      const run: ImageRunRecord = {
        id: `img-${Date.now()}`,
        prompt: finalPrompt,
        displayPrompt: prompt.trim(),
        status: "image_generating",
        createdAt: now,
        updatedAt: now,
        imageModel: settings.model,
        settings,
        imageApproved: false,
        assetCategory: generateCategory,
      };

    setIsGenerating(true);
    await storeUpsertRun(run);

    try {
      const result = await generateImage("", run.prompt, settings, { n: 4 });
      // Use first candidate as primary image for backwards compatibility
      const primaryCandidate = result.imageCandidates?.[0];
      const updated: ImageRunRecord = {
        ...run,
        status: "image_ready",
        updatedAt: new Date().toISOString(),
        imageBase64: primaryCandidate?.imageBase64 ?? result.imageBase64,
        revisedPrompt: primaryCandidate?.revisedPrompt ?? result.revisedPrompt ?? null,
        imageRequestId: primaryCandidate?.requestId ?? result.requestId ?? null,
        imagePath: primaryCandidate?.imagePath ?? result.imagePath ?? null,
        metadataPath: primaryCandidate?.metadataPath ?? result.metadataPath ?? null,
        imageCandidates: result.imageCandidates ?? null,
        selectedCandidateIndex: 0, // First one selected by default
        meshStatus: (primaryCandidate?.imagePath ?? result.imagePath) ? "mesh_pending" : undefined,
        multiviewImages: result.multiviewImages ?? null,
        multiviewBase64: result.multiviewBase64 ?? null,
        multiviewPath: result.multiviewPath ?? null,
        multiviewMetadataPath: result.multiviewMetadataPath ?? null,
        multiviewRequestId: result.multiviewRequestId ?? null,
        multiviewError: result.multiviewError ?? null,
        error: null,
        imageCost: result.cost ?? null,
      };
      await storeUpsertRun(updated);
    } catch (err) {
      const message =
        err instanceof OpenAIImageError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Image generation failed.";
      const failed: ImageRunRecord = {
        ...run,
        status: "image_failed",
        updatedAt: new Date().toISOString(),
        error: message,
      };
      await storeUpsertRun(failed);
      setError(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDelete = async (id: string) => {
    await storeRemoveRun(id);
  };

  const handleMeshStub = async (
    run: ImageRunRecord,
    backend: "tripo" | "meshy",
    model?: TripoModel
  ) => {
    setError(null);
    if (!supportsTauri) {
      setError("Mesh generation requires the desktop (Tauri) app.");
      return;
    }
    if (!run.imagePath) {
      setError("Image must be saved before generating a mesh.");
      return;
    }
    const updating: ImageRunRecord = {
      ...run,
      meshStatus: "mesh_generating",
      meshBackend: backend,
      meshError: null,
    };
    await storeUpsertRun(updating);

    // Sync to Asset Pipeline if linked to an asset
    if (run.assetId) {
      syncMeshQueued(run.id);
    }

    console.log("[handleMeshStub] Starting mesh generation for", run.id);
    let result;
    try {
      result = await generateMeshStub({
        run_id: run.id,
        backend,
        image_path: run.imagePath,
        tripo_model: backend === "tripo" ? model : undefined,
      });
      console.log("[handleMeshStub] Result received:", result);
    } catch (err) {
      console.error("[handleMeshStub] Exception caught:", err);
      const failed: ImageRunRecord = {
        ...updating,
        meshStatus: "mesh_failed",
        meshError: `Exception: ${err instanceof Error ? err.message : String(err)}`,
      };
      await storeUpsertRun(failed);
      return;
    }
    if (!result.ok || !result.data) {
      const errorParts = [result.error?.message ?? "Mesh generation failed."];
      if (result.error?.detail) {
        errorParts.push(`Detail: ${result.error.detail}`);
      }
      if (result.error?.code) {
        errorParts.push(`Code: ${result.error.code}`);
      }
      const failed: ImageRunRecord = {
        ...updating,
        meshStatus: "mesh_failed",
        meshError: errorParts.join("\n"),
      };
      await storeUpsertRun(failed);
      return;
    }

    // Create new mesh version
    const newMeshVersion: MeshVersion = {
      id: `mesh-${Date.now()}`,
      createdAt: new Date().toISOString(),
      backend,
      tripoModel: backend === "tripo" ? model : null,
      meshPath: result.data.mesh_path,
      metadataPath: result.data.metadata_path,
      approved: false,
    };

    // Add to history, keeping previous meshes
    const meshHistory = [...(updating.meshHistory || []), newMeshVersion];

    // Map mesh cost from Tauri response
    const meshCost = result.data.cost
      ? {
          creditsUsed: result.data.cost.credits_used,
          usdCost: result.data.cost.usd_cost,
          creditRate: result.data.cost.credit_rate,
          tripoModel: result.data.cost.tripo_model,
          balanceBefore: result.data.cost.balance_before ?? undefined,
          balanceAfter: result.data.cost.balance_after ?? undefined,
        }
      : null;

    const updated: ImageRunRecord = {
      ...updating,
      meshStatus: "mesh_ready",
      meshBackend: backend,
      meshPath: result.data.mesh_path,
      meshMetadataPath: result.data.metadata_path,
      meshError: null,
      meshHistory,
      activeMeshIndex: meshHistory.length - 1, // Point to newest mesh
      meshCost: meshCost ?? updating.meshCost, // Keep existing if no new cost
      tripoTaskId: result.data.tripo_task_id ?? null, // Save task ID for recovery
    };
    await storeUpsertRun(updated);

    // Sync mesh completion to Asset Pipeline if linked to an asset
    if (run.assetId) {
      syncMeshComplete(run.id, result.data.mesh_path);
    }
  };

  const handleMeshNavigate = async (run: ImageRunRecord, direction: "prev" | "next") => {
    if (!run.meshHistory || run.meshHistory.length <= 1) return;

    const currentIndex = run.activeMeshIndex ?? run.meshHistory.length - 1;
    let newIndex: number;

    if (direction === "prev") {
      newIndex = currentIndex > 0 ? currentIndex - 1 : run.meshHistory.length - 1;
    } else {
      newIndex = currentIndex < run.meshHistory.length - 1 ? currentIndex + 1 : 0;
    }

    const activeMesh = run.meshHistory[newIndex];
    const updated: ImageRunRecord = {
      ...run,
      activeMeshIndex: newIndex,
      meshPath: activeMesh.meshPath,
      meshMetadataPath: activeMesh.metadataPath,
      meshBackend: activeMesh.backend,
    };
    await storeUpsertRun(updated);
  };

  // Handler for selecting an image candidate
  const handleSelectCandidate = async (run: ImageRunRecord, candidateIndex: number) => {
    if (!run.imageCandidates || candidateIndex >= run.imageCandidates.length) return;

    const selectedCandidate = run.imageCandidates[candidateIndex];
    const updated: ImageRunRecord = {
      ...run,
      selectedCandidateIndex: candidateIndex,
      imageBase64: selectedCandidate.imageBase64,
      imagePath: selectedCandidate.imagePath,
      metadataPath: selectedCandidate.metadataPath ?? null,
      revisedPrompt: selectedCandidate.revisedPrompt ?? null,
      imageRequestId: selectedCandidate.requestId ?? null,
      imageApproved: false, // Reset approval when changing selection
      updatedAt: new Date().toISOString(),
    };
    await storeUpsertRun(updated);
  };

  const handleQueueJob = async (
    run: ImageRunRecord,
    backend: MeshBackend,
    options?: { imageDir?: string | null; imagePaths?: string[] | null }
  ) => {
    setError(null);
    if (!supportsTauri) {
      setError("Mesh generation requires the desktop (Tauri) app.");
      return;
    }
    const imageDir = options?.imageDir ?? sourceDir.trim();
    const imagePaths = options?.imagePaths ?? null;
    if (!imagePaths && !imageDir) {
      setError("Provide a folder path containing your multi-view images.");
      return;
    }

    const updating: ImageRunRecord = {
      ...run,
      meshStatus: "mesh_queued",
      meshBackend: backend,
      sourceImageDir: imageDir || null,
      sourceImagePaths: imagePaths,
      meshError: null,
    };
    await storeUpsertRun(updating);

    const result = await queueMeshJob({
      run_id: run.id,
      backend,
      image_dir: imageDir || null,
      image_paths: imagePaths ?? null,
    });

    if (!result.ok || !result.data) {
      const failed: ImageRunRecord = {
        ...updating,
        meshStatus: "mesh_failed",
        meshError: result.error?.message ?? "Mesh job queue failed.",
      };
      await storeUpsertRun(failed);
      return;
    }

    const updated: ImageRunRecord = {
      ...updating,
      meshJobPath: result.data.job_path,
    };
    await storeUpsertRun(updated);
  };

  const handleApproveImages = async (run: ImageRunRecord) => {
    if (!run.multiviewImages || run.multiviewImages.length === 0) {
      setError("Multi-view images are not ready yet.");
      return;
    }
    const approved: ImageRunRecord = {
      ...run,
      imageApproved: true,
      updatedAt: new Date().toISOString(),
    };
    await storeUpsertRun(approved);

    const imagePaths = run.multiviewImages.map((entry) => entry.imagePath);
    await handleQueueJob(approved, meshBackend, { imagePaths });
  };

  // Helper to get integration defaults for a run
  const getIntegrationDefaults = (run: ImageRunRecord): ManifestIntegration => {
    let assetId: string;
    let category: AssetCategory;

    if (run.assetId && run.assetCategory) {
      assetId = run.assetId;
      category = run.assetCategory;
    } else {
      const promptWords = (run.displayPrompt ?? run.prompt)
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, "")
        .split(/\s+/)
        .slice(0, 3)
        .join("_");
      assetId = `${promptWords || run.id}_a`;

      const promptLower = (run.displayPrompt ?? run.prompt).toLowerCase();
      category = "npc";
      if (promptLower.includes("building") || promptLower.includes("structure") || promptLower.includes("tower")) {
        category = "building";
      } else if (promptLower.includes("prop") || promptLower.includes("item") || promptLower.includes("object")) {
        category = "prop";
      } else if (promptLower.includes("ice") || promptLower.includes("sentry") || promptLower.includes("enemy")) {
        category = "ice";
      }
    }

    const collider = category === "npc" ? "capsule" : "box";
    const scale = category === "npc" ? 0.5 : 1;

    return {
      assetId,
      category,
      tags: ["generated", "image-to-3d"],
      scale,
      pivot: "base",
      collider,
    };
  };

  // Direct integration - one click, uses defaults
  const handleDirectIntegration = async (run: ImageRunRecord) => {
    const defaults = getIntegrationDefaults(run);
    const output = generateIntegrationOutput(run, defaults);

    const integration: ManifestIntegration = {
      ...defaults,
      integratedAt: new Date().toISOString(),
      destinationPath: getAssetDestinationPath(defaults.assetId, defaults.category),
      manifestEntry: output.manifestJson,
    };

    const updated: ImageRunRecord = {
      ...run,
      manifestIntegration: integration,
      manifestIntegrated: true,
      updatedAt: new Date().toISOString(),
    };

    await storeUpsertRun(updated);

    // Sync to Asset Pipeline state
    if (run.assetId) {
      await syncAssetIntegrated(run.assetId);
    }
  };

  // Integration handlers (for edit mode)
  const handleStartIntegration = (run: ImageRunRecord) => {
    const defaults = getIntegrationDefaults(run);
    setIntegrationForm(defaults);
    setEditingIntegrationId(run.id);
    setIntegrationOutput(null);
  };

  const handleCancelIntegration = () => {
    setEditingIntegrationId(null);
    setIntegrationForm({
      assetId: "",
      category: "npc",
      tags: [],
      scale: 1,
      pivot: "base",
      collider: "capsule",
    });
    setIntegrationOutput(null);
  };

  const handleGenerateIntegration = (run: ImageRunRecord) => {
    if (!integrationForm.assetId.trim()) {
      setError("Asset ID is required for integration.");
      return;
    }
    const output = generateIntegrationOutput(run, integrationForm);
    setIntegrationOutput(output);
  };

  const handleConfirmIntegration = async (run: ImageRunRecord) => {
    if (!integrationOutput) return;

    const integration: ManifestIntegration = {
      ...integrationForm,
      integratedAt: new Date().toISOString(),
      destinationPath: getAssetDestinationPath(integrationForm.assetId, integrationForm.category),
      manifestEntry: integrationOutput.manifestJson,
    };

    const updated: ImageRunRecord = {
      ...run,
      manifestIntegration: integration,
      manifestIntegrated: true,
      updatedAt: new Date().toISOString(),
    };

    await storeUpsertRun(updated);

    // Reset state
    setEditingIntegrationId(null);
    setIntegrationOutput(null);
    setIntegrationForm({
      assetId: "",
      category: "npc",
      tags: [],
      scale: 1,
      pivot: "base",
      collider: "capsule",
    });
  };

  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).catch((err) => {
      setError(`Failed to copy: ${err.message}`);
    });
  };

  // Filter state
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  // selectedRunId comes from Zustand store (declared at top)

  // Delete confirmation modal state
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleteType, setDeleteType] = useState<"run" | "mesh">("run");

  const handleDeleteConfirm = (id: string, type: "run" | "mesh") => {
    setDeleteConfirmId(id);
    setDeleteType(type);
  };

  const handleDeleteCancel = () => {
    setDeleteConfirmId(null);
    setDeleteType("run");
  };

  const handleDeleteExecute = async () => {
    if (!deleteConfirmId) return;
    const run = runs.find(r => r.id === deleteConfirmId);
    if (!run) return;

    if (deleteType === "run") {
      // Delete entire run - if linked to an asset, this counts as rejection
      if (run.assetId) {
        // Use rejectImageRun to handle asset pipeline transition back to draft
        await rejectImageRun(deleteConfirmId);
      } else {
        // Not linked to an asset, just remove normally
        await storeRemoveRun(deleteConfirmId);
      }
      if (selectedRunId === deleteConfirmId) {
        setSelectedRunId(null);
      }
    } else {
      // Delete only the current mesh version
      if (!run.meshHistory || run.meshHistory.length === 0) return;
      const currentIndex = run.activeMeshIndex ?? run.meshHistory.length - 1;
      const newHistory = run.meshHistory.filter((_, i) => i !== currentIndex);

      let updated: ImageRunRecord;
      if (newHistory.length === 0) {
        // No meshes left, clear mesh data
        updated = {
          ...run,
          meshHistory: [],
          activeMeshIndex: undefined,
          meshPath: undefined,
          meshMetadataPath: undefined,
          meshBackend: undefined,
          meshStatus: undefined,
          updatedAt: new Date().toISOString(),
        };
      } else {
        // Point to the previous mesh or the last one
        const newIndex = Math.min(currentIndex, newHistory.length - 1);
        const activeMesh = newHistory[newIndex];
        updated = {
          ...run,
          meshHistory: newHistory,
          activeMeshIndex: newIndex,
          meshPath: activeMesh.meshPath,
          meshMetadataPath: activeMesh.metadataPath,
          meshBackend: activeMesh.backend,
          updatedAt: new Date().toISOString(),
        };
      }
      await storeUpsertRun(updated);
    }
    setDeleteConfirmId(null);
    setDeleteType("run");
  };

  // Card mesh navigation (separate from preview)
  const handleCardMeshNav = (e: React.MouseEvent, run: ImageRunRecord, direction: "prev" | "next") => {
    e.stopPropagation(); // Prevent card selection
    handleMeshNavigate(run, direction);
  };

  // Card image candidate navigation
  const handleCardCandidateNav = async (e: React.MouseEvent, run: ImageRunRecord, direction: "prev" | "next") => {
    e.stopPropagation(); // Prevent card selection
    if (!run.imageCandidates || run.imageCandidates.length <= 1) return;

    const currentIndex = run.selectedCandidateIndex ?? 0;
    const maxIndex = run.imageCandidates.length - 1;
    let newIndex: number;

    if (direction === "prev") {
      newIndex = currentIndex > 0 ? currentIndex - 1 : maxIndex;
    } else {
      newIndex = currentIndex < maxIndex ? currentIndex + 1 : 0;
    }

    // Update the displayed candidate (but don't finalize yet)
    const candidate = run.imageCandidates[newIndex];
    const updated: ImageRunRecord = {
      ...run,
      selectedCandidateIndex: newIndex,
      imageBase64: candidate.imageBase64,
      imagePath: candidate.imagePath,
      updatedAt: new Date().toISOString(),
    };
    await storeUpsertRun(updated);
  };

  // Keep selected candidate and delete others - also approves the image
  const handleKeepCandidate = async (e: React.MouseEvent, run: ImageRunRecord) => {
    e.stopPropagation(); // Prevent card selection
    if (!run.imageCandidates || run.imageCandidates.length <= 1) return;

    const selectedIndex = run.selectedCandidateIndex ?? 0;
    const keptCandidate = run.imageCandidates[selectedIndex];

    // Update run to only have the kept candidate (clear candidates list)
    const updated: ImageRunRecord = {
      ...run,
      imageBase64: keptCandidate.imageBase64,
      imagePath: keptCandidate.imagePath,
      metadataPath: keptCandidate.metadataPath ?? null,
      revisedPrompt: keptCandidate.revisedPrompt ?? null,
      imageRequestId: keptCandidate.requestId ?? null,
      imageCandidates: null, // Clear candidates - selection is final
      selectedCandidateIndex: null,
      imageApproved: true, // Mark as approved
      updatedAt: new Date().toISOString(),
    };
    await storeUpsertRun(updated);

    // Sync approval to Asset Pipeline if linked to an asset
    if (run.assetId) {
      // Note: approveImageRun will re-fetch and transition the asset
      // The imageApproved flag was already set above, so this just syncs the asset state
      await approveImageRun(run.id);
    }
  };

  // Get selected run
  const selectedRun = useMemo(() => {
    return runs.find(r => r.id === selectedRunId) ?? null;
  }, [runs, selectedRunId]);

  // Filter runs
  const filteredRuns = useMemo(() => {
    return runs.filter(run => {
      // Category filter
      if (categoryFilter !== "all") {
        const runCategory = run.assetCategory ?? "npc";
        if (runCategory !== categoryFilter) return false;
      }
      // Status filter
      if (statusFilter !== "all") {
        if (statusFilter === "has_mesh" && !run.meshPath) return false;
        if (statusFilter === "pending_mesh" && run.meshPath) return false;
        if (statusFilter === "approved" && !run.meshApproved) return false;
        if (statusFilter === "integrated" && !run.manifestIntegrated) return false;
      }
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchPrompt = (run.displayPrompt ?? run.prompt).toLowerCase().includes(q);
        const matchId = run.id.toLowerCase().includes(q);
        const matchAssetId = run.assetId?.toLowerCase().includes(q);
        if (!matchPrompt && !matchId && !matchAssetId) return false;
      }
      return true;
    });
  }, [runs, categoryFilter, statusFilter, searchQuery]);

  return (
    <div className="intake-screen">
      {/* Compact Header */}
      <header className="intake-header">
        <div className="intake-header__title">
          <span className="intake-header__eyebrow">Cipherphall Asset Forge</span>
          <h1>Image → 3D Intake</h1>
        </div>
        <div className="intake-header__status">
          <button
            className="intake-generate-btn"
            onClick={() => setShowGenerateModal(true)}
            disabled={isGenerating}
          >
            + Generate
          </button>
          <button
            className="intake-btn"
            onClick={async () => {
              // Queue all runs that have approved images but no mesh
              const runsToQueue = runs.filter(
                (r) =>
                  r.imageApproved &&
                  r.imagePath &&
                  !r.meshPath &&
                  r.meshStatus !== "mesh_pending" &&
                  r.meshStatus !== "mesh_generating"
              );
              if (runsToQueue.length === 0) {
                setError("No images ready to queue");
                return;
              }
              for (const run of runsToQueue) {
                const queued: ImageRunRecord = {
                  ...run,
                  meshStatus: "mesh_pending",
                  meshBackend: "tripo",
                  updatedAt: new Date().toISOString(),
                };
                await storeUpsertRun(queued);
              }
            }}
            title="Queue all approved images for mesh generation"
          >
            Queue All ({runs.filter(r => r.imageApproved && r.imagePath && !r.meshPath && r.meshStatus !== "mesh_pending" && r.meshStatus !== "mesh_generating").length})
          </button>
          <div className="intake-status-chip" data-status={keyStatus === "env" ? "ok" : "error"}>
            <span className="intake-status-chip__dot" />
            <span>OpenAI</span>
          </div>
          <div className="intake-status-chip" data-status={tripoBalanceStatus === "ok" ? "ok" : tripoBalanceStatus === "error" ? "error" : "pending"}>
            <span className="intake-status-chip__dot" />
            <span>Tripo {tripoBalance !== null && `(${tripoBalance})`}</span>
          </div>
          <div className="intake-status-chip" data-status={bridgeStatus === "ok" ? "ok" : "error"}>
            <span className="intake-status-chip__dot" />
            <span>Bridge</span>
          </div>
          {/* Mesh queue status */}
          {(() => {
            const pendingCount = runs.filter(r => r.meshStatus === "mesh_pending").length;
            const generatingCount = runs.filter(r => r.meshStatus === "mesh_generating").length;
            if (pendingCount + generatingCount === 0) return null;
            return (
              <div className="intake-status-chip" data-status={generatingCount > 0 ? "ok" : "pending"}>
                <span className="intake-status-chip__dot" />
                <span>Queue: {generatingCount > 0 ? `${generatingCount} running` : ""}{generatingCount > 0 && pendingCount > 0 ? ", " : ""}{pendingCount > 0 ? `${pendingCount} pending` : ""}</span>
              </div>
            );
          })()}
        </div>
      </header>

      {/* Main Content: 2/3 + 1/3 split */}
      <div className="intake-main">
        {/* Left Panel: Preview */}
        <div className="intake-left">
          {/* Preview Area */}
          <section className="intake-preview">
            {selectedRun ? (
              <>
                {/* Info Panel - Top of Preview */}
                <div className="intake-preview__info">
                  <div className="intake-preview__stats">
                    <div className="intake-stat">
                      <span className="intake-stat__label">ID</span>
                      <span className="intake-stat__value">{selectedRun.id}</span>
                    </div>
                    <div className="intake-stat">
                      <span className="intake-stat__label">Status</span>
                      <span className="intake-stat__value intake-stat__value--status" data-status={selectedRun.status}>
                        {selectedRun.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    {selectedRun.meshBackend && (
                      <div className="intake-stat">
                        <span className="intake-stat__label">Backend</span>
                        <span className="intake-stat__value">{selectedRun.meshBackend}</span>
                      </div>
                    )}
                    {selectedRun.meshPath && (
                      <div className="intake-stat">
                        <span className="intake-stat__label">Mesh</span>
                        <span className="intake-stat__value intake-stat__value--mono">{selectedRun.meshPath.split("/").pop()}</span>
                      </div>
                    )}
                    <div className="intake-stat">
                      <span className="intake-stat__label">Created</span>
                      <span className="intake-stat__value">{new Date(selectedRun.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  {/* Cost Summary */}
                  {(selectedRun.imageCost || selectedRun.meshCost) && (
                    <div className="intake-preview__costs">
                      <span className="intake-stat__label">Generation Cost</span>
                      <div className="intake-cost-breakdown">
                        {selectedRun.imageCost && (
                          <div className="intake-cost-item">
                            <span className="intake-cost-item__label">Image ({selectedRun.imageCost.quality}, {selectedRun.imageCost.size})</span>
                            <span className="intake-cost-item__value">${selectedRun.imageCost.usdCost.toFixed(3)}</span>
                          </div>
                        )}
                        {selectedRun.meshCost && (
                          <div className="intake-cost-item">
                            <span className="intake-cost-item__label">Mesh ({selectedRun.meshCost.tripoModel}, {selectedRun.meshCost.creditsUsed} credits)</span>
                            <span className="intake-cost-item__value">${selectedRun.meshCost.usdCost.toFixed(3)}</span>
                          </div>
                        )}
                        <div className="intake-cost-item intake-cost-item--total">
                          <span className="intake-cost-item__label">Total</span>
                          <span className="intake-cost-item__value">
                            ${((selectedRun.imageCost?.usdCost ?? 0) + (selectedRun.meshCost?.usdCost ?? 0)).toFixed(3)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="intake-preview__prompt">
                    <span className="intake-stat__label">Prompt</span>
                    <p>{selectedRun.displayPrompt ?? selectedRun.prompt}</p>
                  </div>
                  <div className="intake-preview__actions">
                    {selectedRun.imageBase64 && !selectedRun.meshPath && (
                      <div className="intake-preview__mesh-controls">
                        <select
                          value={tripoModel}
                          onChange={(e) => setTripoModel(e.target.value as TripoModel)}
                          className="intake-select intake-select--compact"
                          disabled={selectedRun.meshStatus === "mesh_generating" || selectedRun.meshStatus === "mesh_pending"}
                        >
                          <option value="turbo">Turbo (~20 cr)</option>
                          <option value="v2.5">v2.5 (~30 cr)</option>
                          <option value="v3">v3 (~50 cr)</option>
                        </select>
                        <button
                          className="intake-btn"
                          onClick={async () => {
                            // Queue the mesh by setting status to mesh_pending
                            const queued: ImageRunRecord = {
                              ...selectedRun,
                              meshStatus: "mesh_pending",
                              meshBackend: "tripo",
                              updatedAt: new Date().toISOString(),
                            };
                            await storeUpsertRun(queued);
                          }}
                          disabled={selectedRun.meshStatus === "mesh_generating" || selectedRun.meshStatus === "mesh_pending"}
                          title="Add to background queue - meshes process one at a time"
                        >
                          {selectedRun.meshStatus === "mesh_pending" ? "Queued" : "Queue"}
                        </button>
                        <button
                          className="intake-btn intake-btn--primary"
                          onClick={() => handleMeshStub(selectedRun, "tripo", tripoModel)}
                          disabled={selectedRun.meshStatus === "mesh_generating" || selectedRun.meshStatus === "mesh_pending"}
                          title="Generate immediately (bypasses queue)"
                        >
                          {selectedRun.meshStatus === "mesh_generating" ? "Generating..." : "Generate Now"}
                        </button>
                      </div>
                    )}
                    {selectedRun.meshPath && (
                      <>
                        <button
                          className="intake-btn"
                          onClick={async () => {
                            const result = await openMeshFile({ mesh_path: selectedRun.meshPath as string, app: "blender" });
                            if (!result.ok) setError(result.error?.message ?? "Failed to open");
                          }}
                        >
                          Open in Blender
                        </button>
                        {!selectedRun.meshApproved && (
                          <button
                            className="intake-btn intake-btn--success"
                            onClick={async () => {
                              const approved: ImageRunRecord = { ...selectedRun, meshApproved: true, updatedAt: new Date().toISOString() };
                              await storeUpsertRun(approved);
                              // Sync to Asset Pipeline if linked to an asset
                              if (selectedRun.assetId) {
                                syncMeshApproved(selectedRun.id);
                              }
                            }}
                          >
                            Approve Mesh
                          </button>
                        )}
                        {selectedRun.meshApproved && !selectedRun.manifestIntegrated && (
                          <>
                            <button
                              className="intake-btn intake-btn--primary"
                              onClick={() => handleDirectIntegration(selectedRun)}
                              title="Mark as integrated with default settings"
                            >
                              Integrate
                            </button>
                            <button
                              className="intake-btn"
                              onClick={() => handleStartIntegration(selectedRun)}
                              title="Edit integration settings before marking integrated"
                            >
                              Edit...
                            </button>
                          </>
                        )}
                      </>
                    )}
                    {selectedRun.meshPath && (
                      <button
                        className="intake-btn intake-btn--warning"
                        onClick={() => handleDeleteConfirm(selectedRun.id, "mesh")}
                        title="Delete current mesh version only"
                      >
                        Delete Mesh
                      </button>
                    )}
                    <button
                      className="intake-btn intake-btn--danger"
                      onClick={() => handleDeleteConfirm(selectedRun.id, "run")}
                    >
                      Delete Run
                    </button>
                  </div>
                  {/* Integration Panel */}
                  {editingIntegrationId === selectedRun.id && selectedRun.meshApproved && (
                    <div className="intake-integration">
                      <h4>Manifest Integration</h4>
                      <div className="intake-integration__form">
                        <label>
                          Asset ID
                          <input
                            type="text"
                            value={integrationForm.assetId}
                            onChange={(e) => setIntegrationForm(prev => ({ ...prev, assetId: e.target.value }))}
                          />
                        </label>
                        <label>
                          Category
                          <select
                            value={integrationForm.category}
                            onChange={(e) => setIntegrationForm(prev => ({
                              ...prev,
                              category: e.target.value as AssetCategory,
                              collider: e.target.value === "npc" ? "capsule" : "box",
                            }))}
                          >
                            <option value="npc">NPC</option>
                            <option value="prop">Prop</option>
                            <option value="building">Building</option>
                            <option value="ice">ICE</option>
                          </select>
                        </label>
                        <label>
                          Scale
                          <input
                            type="number"
                            step="0.1"
                            value={integrationForm.scale}
                            onChange={(e) => setIntegrationForm(prev => ({ ...prev, scale: parseFloat(e.target.value) || 1 }))}
                          />
                        </label>
                      </div>
                      <div className="intake-integration__actions">
                        <button className="intake-btn" onClick={() => handleGenerateIntegration(selectedRun)}>Generate</button>
                        <button className="intake-btn" onClick={handleCancelIntegration}>Cancel</button>
                        {integrationOutput && (
                          <button className="intake-btn intake-btn--success" onClick={() => handleConfirmIntegration(selectedRun)}>
                            Mark Integrated
                          </button>
                        )}
                      </div>
                      {integrationOutput && (
                        <div className="intake-integration__output">
                          <pre>{integrationOutput.copyCommand}</pre>
                          <pre>{integrationOutput.manifestJson}</pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {/* Viewer - Bottom of Preview */}
                <div className={`intake-preview__viewer ${selectedRun.assetCategory !== "npc" ? "intake-preview__viewer--no-ring" : ""}`}>
                  {selectedRun.meshHistory && selectedRun.meshHistory.length > 0 ? (
                    <>
                      <GLBViewer
                        src={`/${selectedRun.meshHistory[selectedRun.activeMeshIndex ?? selectedRun.meshHistory.length - 1].meshPath?.replace(/^assets\//, "")}`}
                        className="intake-preview__glb"
                      />
                      {/* Source image thumbnail */}
                      {selectedRun.imageBase64 && (
                        <div className="intake-preview__source-thumb">
                          <img
                            src={formatDataUrl(selectedRun.imageBase64, selectedRun.settings.outputFormat)}
                            alt="Source image"
                          />
                        </div>
                      )}
                    </>
                  ) : selectedRun.imageBase64 ? (
                    <img
                      src={formatDataUrl(selectedRun.imageBase64, selectedRun.settings.outputFormat)}
                      alt="Generated preview"
                      className="intake-preview__image"
                    />
                  ) : (
                    <div className="intake-preview__placeholder">
                      <span>No preview available</span>
                    </div>
                  )}
                  {selectedRun.meshHistory && selectedRun.meshHistory.length > 1 && (
                    <div className="intake-preview__nav">
                      <button onClick={() => handleMeshNavigate(selectedRun, "prev")}>←</button>
                      <span>{(selectedRun.activeMeshIndex ?? selectedRun.meshHistory.length - 1) + 1} / {selectedRun.meshHistory.length}</span>
                      <button onClick={() => handleMeshNavigate(selectedRun, "next")}>→</button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="intake-preview__empty">
                <div className="intake-preview__empty-icon">◇</div>
                <p>Select a run to preview</p>
                <span>Click on any card in the runs panel to see details and actions</span>
              </div>
            )}
          </section>
        </div>

        {/* Right Panel: Runs Grid / Candidates */}
        <div className="intake-right">
          {/* Tab Bar */}
          <div className="intake-tabs">
            <button
              className={`intake-tab ${rightPanelTab === "runs" ? "intake-tab--active" : ""}`}
              onClick={() => setRightPanelTab("runs")}
            >
              Recent Runs <span className="intake-tab__count">{filteredRuns.length}</span>
            </button>
            <button
              className={`intake-tab ${rightPanelTab === "candidates" ? "intake-tab--active" : ""}`}
              onClick={() => setRightPanelTab("candidates")}
              disabled={!selectedRun?.imageCandidates?.length}
            >
              Image Candidates {selectedRun?.imageCandidates?.length ? <span className="intake-tab__count">{selectedRun.imageCandidates.length}</span> : null}
            </button>
          </div>

          {rightPanelTab === "runs" && (
            <>
              <div className="intake-runs-header">
                <div className="intake-filters">
                  <input
                    type="text"
                    className="intake-search"
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <select
                    className="intake-select"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                  >
                    <option value="all">All Categories</option>
                    <option value="npc">NPCs</option>
                    <option value="prop">Props</option>
                    <option value="building">Buildings</option>
                    <option value="ice">ICE</option>
                  </select>
                  <select
                    className="intake-select"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">All Status</option>
                    <option value="has_mesh">Has Mesh</option>
                    <option value="pending_mesh">Pending Mesh</option>
                    <option value="approved">Approved</option>
                    <option value="integrated">Integrated</option>
                  </select>
                </div>
              </div>

          {filteredRuns.length === 0 ? (
            <div className="intake-runs-empty">
              <p>No runs match your filters</p>
            </div>
          ) : (
            <div className="intake-runs-grid">
              {filteredRuns.map((run) => (
                <article
                  key={run.id}
                  className={`intake-card ${selectedRunId === run.id ? "intake-card--selected" : ""} ${run.manifestIntegrated ? "intake-card--integrated" : ""}`}
                  onClick={() => setSelectedRunId(run.id)}
                >
                  <div className="intake-card__preview">
                    {/* Show image thumbnail for cards (not GLBViewer to avoid WebGL context limits) */}
                    {run.imageBase64 ? (
                      <img
                        src={formatDataUrl(run.imageBase64, run.settings.outputFormat)}
                        alt="Preview"
                        className="intake-card__image"
                      />
                    ) : (
                      <div className="intake-card__placeholder">
                        {run.status === "image_generating" ? (
                          <span className="intake-spinner" />
                        ) : (
                          <span>◇</span>
                        )}
                      </div>
                    )}
                    {/* 3D badge overlay for runs with mesh */}
                    {run.meshHistory && run.meshHistory.length > 0 && (
                      <div className="intake-card__3d-badge">3D</div>
                    )}
                    {run.meshStatus === "mesh_generating" && (
                      <div className="intake-card__generating">
                        <span className="intake-spinner" />
                      </div>
                    )}
                    {/* Image candidate navigation */}
                    {run.imageCandidates && run.imageCandidates.length > 1 && !run.meshPath && (
                      <div className="intake-card__candidates">
                        <button
                          className="intake-card__candidate-nav intake-card__candidate-nav--prev"
                          onClick={(e) => handleCardCandidateNav(e, run, "prev")}
                          title="Previous image"
                        >
                          ‹
                        </button>
                        <span className="intake-card__candidate-count">
                          {(run.selectedCandidateIndex ?? 0) + 1}/{run.imageCandidates.length}
                        </span>
                        <button
                          className="intake-card__candidate-nav intake-card__candidate-nav--next"
                          onClick={(e) => handleCardCandidateNav(e, run, "next")}
                          title="Next image"
                        >
                          ›
                        </button>
                        <button
                          className="intake-card__keep-btn"
                          onClick={(e) => handleKeepCandidate(e, run)}
                          title="Keep this image and discard others"
                        >
                          Keep
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="intake-card__footer">
                    <span className="intake-card__status" data-status={run.status}>
                      {run.meshPath ? "MESH" : run.meshStatus === "mesh_generating" ? "GENERATING" : run.meshStatus === "mesh_pending" ? "QUEUED" : (run.imageCandidates && run.imageCandidates.length > 0) ? `${run.imageCandidates.length} IMAGES` : (run.imageBase64 || run.imagePath) ? "IMAGE" : "PENDING"}
                    </span>
                    {run.meshHistory && run.meshHistory.length > 1 && (
                      <div className="intake-card__mesh-nav">
                        <button
                          className="intake-card__nav-btn"
                          onClick={(e) => handleCardMeshNav(e, run, "prev")}
                          title="Previous mesh version"
                        >
                          ‹
                        </button>
                        <span className="intake-card__mesh-count">
                          {(run.activeMeshIndex ?? run.meshHistory.length - 1) + 1}/{run.meshHistory.length}
                        </span>
                        <button
                          className="intake-card__nav-btn"
                          onClick={(e) => handleCardMeshNav(e, run, "next")}
                          title="Next mesh version"
                        >
                          ›
                        </button>
                      </div>
                    )}
                    {run.manifestIntegrated && <span className="intake-card__badge">✓</span>}
                  </div>
                </article>
              ))}
            </div>
          )}
            </>
          )}

          {/* Image Candidates Tab */}
          {rightPanelTab === "candidates" && selectedRun?.imageCandidates && (
            <div className="intake-candidates">
              <div className="intake-candidates__header">
                <h3>Select Best Image for {selectedRun.displayPrompt || "this run"}</h3>
                <p className="intake-candidates__hint">Click an image to select it as the primary image for mesh generation</p>
              </div>
              <div className="intake-candidates__grid">
                {selectedRun.imageCandidates.map((candidate, idx) => (
                  <div
                    key={candidate.id}
                    className={`intake-candidate ${(selectedRun.selectedCandidateIndex ?? 0) === idx ? "intake-candidate--selected" : ""}`}
                    onClick={async () => {
                      const updated: ImageRunRecord = {
                        ...selectedRun,
                        selectedCandidateIndex: idx,
                        imageBase64: candidate.imageBase64,
                        imagePath: candidate.imagePath,
                        metadataPath: candidate.metadataPath,
                        revisedPrompt: candidate.revisedPrompt ?? selectedRun.revisedPrompt,
                        updatedAt: new Date().toISOString(),
                      };
                      await storeUpsertRun(updated);
                    }}
                  >
                    <div className="intake-candidate__preview">
                      <img
                        src={formatDataUrl(candidate.imageBase64, selectedRun.settings.outputFormat)}
                        alt={`Candidate ${idx + 1}`}
                      />
                      {(selectedRun.selectedCandidateIndex ?? 0) === idx && (
                        <div className="intake-candidate__selected-badge">✓ Selected</div>
                      )}
                    </div>
                    <div className="intake-candidate__info">
                      <span className="intake-candidate__index">Image {idx + 1}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="intake-candidates__actions">
                <button
                  className="intake-btn intake-btn--primary"
                  onClick={async () => {
                    // Keep selected candidate, discard others
                    if (!selectedRun.imageCandidates) return;
                    const selectedIdx = selectedRun.selectedCandidateIndex ?? 0;
                    const kept = selectedRun.imageCandidates[selectedIdx];
                    const updated: ImageRunRecord = {
                      ...selectedRun,
                      imageCandidates: [kept],
                      selectedCandidateIndex: 0,
                      imageBase64: kept.imageBase64,
                      imagePath: kept.imagePath,
                      metadataPath: kept.metadataPath,
                      updatedAt: new Date().toISOString(),
                    };
                    await storeUpsertRun(updated);
                    setRightPanelTab("runs");
                  }}
                >
                  Keep Selected &amp; Discard Others
                </button>
                <button
                  className="intake-btn"
                  onClick={() => setRightPanelTab("runs")}
                >
                  Back to Runs
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="intake-modal-overlay" onClick={handleDeleteCancel}>
          <div className="intake-modal" onClick={(e) => e.stopPropagation()}>
            <div className="intake-modal__icon">⚠</div>
            <h3 className="intake-modal__title">
              {deleteType === "run" ? "Delete Run?" : "Delete Mesh?"}
            </h3>
            <p className="intake-modal__message">
              {deleteType === "run"
                ? "This will permanently delete the run including all images, meshes, and metadata. This action cannot be undone."
                : "This will delete the current mesh version. Other mesh versions will be preserved."}
            </p>
            <div className="intake-modal__actions">
              <button className="intake-btn" onClick={handleDeleteCancel}>
                Cancel
              </button>
              <button
                className={`intake-btn ${deleteType === "run" ? "intake-btn--danger" : "intake-btn--warning"}`}
                onClick={handleDeleteExecute}
              >
                {deleteType === "run" ? "Delete Run" : "Delete Mesh"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Generate Asset Modal */}
      {showGenerateModal && (
        <div className="intake-modal-overlay" onClick={() => setShowGenerateModal(false)}>
          <div className="intake-modal intake-modal--generate" onClick={(e) => e.stopPropagation()}>
            <h3 className="intake-modal__title">Generate Asset</h3>
            <div className="intake-modal__form">
              <div className="intake-modal__settings">
                <select
                  value={settings.backend}
                  onChange={(e) => updateSettings("backend", e.target.value as ImageGenBackend)}
                  className="intake-select"
                >
                  <option value="openai">OpenAI (gpt-image-1.5)</option>
                  <option value="comfyui">Local (ComfyUI)</option>
                  <option value="gemini">Gemini (gemini-3-pro)</option>
                </select>
                <select
                  value={generateCategory}
                  onChange={(e) => setGenerateCategory(e.target.value as AssetCategory)}
                  className="intake-select"
                >
                  <option value="npc">👤 NPC</option>
                  <option value="prop">📦 Prop</option>
                  <option value="building">🏢 Building</option>
                  <option value="ice">🔷 ICE</option>
                  <option value="environment">🌍 Environment</option>
                </select>
                <select
                  value={settings.size}
                  onChange={(e) => updateSettings("size", e.target.value as ImageGenerationSettings["size"])}
                  className="intake-select"
                >
                  <option value="1024x1024">1024²</option>
                  <option value="1536x1024">1536×1024</option>
                  <option value="1024x1536">1024×1536</option>
                  <option value="auto">Auto</option>
                </select>
                <select
                  value={settings.quality}
                  onChange={(e) => updateSettings("quality", e.target.value as ImageGenerationSettings["quality"])}
                  className="intake-select"
                >
                  <option value="auto">Auto</option>
                  <option value="high">High</option>
                  <option value="medium">Med</option>
                </select>
                <select
                  value={tripoModel}
                  onChange={(e) => setTripoModel(e.target.value as TripoModel)}
                  className="intake-select"
                >
                  <option value="turbo">Tripo Turbo</option>
                  <option value="v2.5">Tripo v2.5</option>
                  <option value="v3">Tripo v3</option>
                </select>
              </div>
              <textarea
                className="intake-modal__textarea"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe your asset... (e.g. 'cyberpunk street vendor with neon visor')"
                rows={4}
              />
              {error && <p className="intake-error">{error}</p>}
            </div>
            <div className="intake-modal__actions">
              <button className="intake-btn" onClick={() => setShowGenerateModal(false)}>
                Cancel
              </button>
              <button
                className="intake-btn intake-btn--primary"
                onClick={async () => {
                  await handleGenerate();
                  if (!error) {
                    setShowGenerateModal(false);
                    setPrompt("");
                  }
                }}
                disabled={isGenerating || !prompt.trim()}
              >
                {isGenerating ? "Generating..." : "Generate Image"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminImageTo3DScreen;
