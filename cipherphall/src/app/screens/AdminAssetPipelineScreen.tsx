// @ts-nocheck
import { useEffect, useState, useCallback, useMemo, ReactNode } from "react";
import type {
  AssetStatus,
  AssetCategory,
  AssetPriority,
  AssetRequirement,
  AssetStateEntry,
  BudgetState,
  PipelineState,
  SizeClass,
} from "../assetPipeline/types";
import {
  loadPipelineState,
  savePipelineState,
  getBudgetState,
  getAssetsByStatus,
  getAllAssetStates,
  transitionAsset,
  transitionAssets,
  importCatalogToStateAsync,
  canGenerateMesh,
  ensureCacheLoaded,
  invalidateCache,
  updateAssetEntry,
  syncAssetIntegrated as syncAssetIntegratedDirect,
} from "../assetPipeline/stateManager";
import {
  queueCatalogAssetImage,
  queueCatalogAssetsBulk,
  getImageRunForAsset,
  resetAssetToDraft,
  syncAssetIntegrated,
} from "../assetPipeline/catalogImageQueue";
import { getActiveTheme } from "../assetPipeline/themeManager";
import { CIPHERPHALL_THEME, buildAssetPrompt } from "../assetPipeline/themes/cipherphall";
import { getTripoBalance, generateMeshStub, queueStandeeCutout, listCutoutJobs } from "../tauri/client";
import type { TripoModel } from "../tauri/types";
import { useImageRunStore } from "../stores/imageRunStore";
import type { ImageRunRecord } from "../imageTo3d/types";
import { syncMeshQueued, syncMeshComplete } from "../assetPipeline/catalogImageQueue";

// =============================================================================
// JSON Tree Viewer Component (for prompt detail view)
// =============================================================================

interface JsonTreeProps {
  data: unknown;
  name?: string;
  defaultExpanded?: boolean;
  level?: number;
  path?: string[];
  onUpdate?: (path: string[], value: unknown) => void;
  editable?: boolean;
}

function JsonTreeNode({
  data,
  name,
  defaultExpanded = true,
  level = 0,
  path = [],
  onUpdate,
  editable = false,
}: JsonTreeProps) {
  const [expanded, setExpanded] = useState(defaultExpanded && level < 2);
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState("");

  const isObject = data !== null && typeof data === "object";
  const isArray = Array.isArray(data);
  const isEmpty = isObject && Object.keys(data as object).length === 0;

  const toggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation();
    setExpanded(!expanded);
  };

  const startEdit = (e: React.MouseEvent) => {
    if (!editable || isObject) return;
    e.stopPropagation();
    setEditValue(data === null ? "" : String(data));
    setEditing(true);
  };

  const commitEdit = () => {
    if (onUpdate && path.length > 0) {
      let newValue: unknown = editValue;
      if (editValue === "" || editValue.toLowerCase() === "null") {
        newValue = null;
      } else if (editValue === "true") {
        newValue = true;
      } else if (editValue === "false") {
        newValue = false;
      } else if (!isNaN(Number(editValue)) && editValue.trim() !== "") {
        newValue = Number(editValue);
      }
      onUpdate(path, newValue);
    }
    setEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commitEdit();
    } else if (e.key === "Escape") {
      setEditing(false);
    }
  };

  const getEllipsisPreview = (obj: object): string => {
    const entries = Object.entries(obj);
    if (entries.length === 0) return "";
    const preview = entries
      .slice(0, 2)
      .map(([k, v]) => {
        if (v === null) return `${k}: null`;
        if (typeof v === "string") return `${k}: "${v.slice(0, 20)}${v.length > 20 ? "..." : ""}"`;
        if (typeof v === "object") return `${k}: {...}`;
        return `${k}: ${v}`;
      })
      .join(", ");
    return entries.length > 2 ? `${preview}, ...` : preview;
  };

  const renderValue = (value: unknown): ReactNode => {
    if (editing) {
      return (
        <input
          type="text"
          className="json-tree__input"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={commitEdit}
          autoFocus
          onClick={(e) => e.stopPropagation()}
        />
      );
    }

    const valueElement = (() => {
      if (value === null) return <span className="json-tree__null">null</span>;
      if (typeof value === "boolean") return <span className="json-tree__boolean">{value.toString()}</span>;
      if (typeof value === "number") return <span className="json-tree__number">{value}</span>;
      if (typeof value === "string") {
        if (value.length > 80) {
          return <span className="json-tree__string json-tree__string--long">"{value}"</span>;
        }
        return <span className="json-tree__string">"{value}"</span>;
      }
      return <span>{String(value)}</span>;
    })();

    if (editable && !isObject) {
      return (
        <span className="json-tree__editable" onClick={startEdit} title="Click to edit">
          {valueElement}
        </span>
      );
    }

    return valueElement;
  };

  if (!isObject) {
    return (
      <div className="json-tree__leaf" style={{ paddingLeft: level * 16 }}>
        {name && <span className="json-tree__key">{name}: </span>}
        {renderValue(data)}
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="json-tree__leaf" style={{ paddingLeft: level * 16 }}>
        {name && <span className="json-tree__key">{name}: </span>}
        <span className="json-tree__bracket">{isArray ? "[]" : "{}"}</span>
      </div>
    );
  }

  const entries = Object.entries(data as object);

  return (
    <div className="json-tree__node">
      <div
        className="json-tree__header"
        style={{ paddingLeft: level * 16 }}
        onClick={toggleExpand}
      >
        <span className={`json-tree__toggle ${expanded ? "expanded" : ""}`}>
          {expanded ? "−" : "+"}
        </span>
        {name && <span className="json-tree__key">{name}: </span>}
        <span className="json-tree__bracket">{isArray ? "[" : "{"}</span>
        {!expanded && (
          <span className="json-tree__ellipsis" title="Click to expand">
            {getEllipsisPreview(data as object)}
          </span>
        )}
        {!expanded && <span className="json-tree__bracket">{isArray ? "]" : "}"}</span>}
      </div>
      {expanded && (
        <>
          <div className="json-tree__children">
            {entries.map(([key, value]) => (
              <JsonTreeNode
                key={key}
                name={isArray ? `[${key}]` : key}
                data={value}
                level={level + 1}
                path={[...path, key]}
                onUpdate={onUpdate}
                editable={editable}
                defaultExpanded={level < 1}
              />
            ))}
          </div>
          <div className="json-tree__close" style={{ paddingLeft: level * 16 }}>
            <span className="json-tree__bracket">{isArray ? "]" : "}"}</span>
          </div>
        </>
      )}
    </div>
  );
}

function JsonTreeViewer({ data, editable = false, onUpdate }: { data: unknown; editable?: boolean; onUpdate?: (path: string[], value: unknown) => void }) {
  return (
    <div className="json-tree">
      <JsonTreeNode
        data={data}
        defaultExpanded={true}
        editable={editable}
        onUpdate={onUpdate}
        path={[]}
      />
    </div>
  );
}

// =============================================================================
// Constants
// =============================================================================

const ADMIN_ENABLED =
  import.meta.env.DEV || import.meta.env.VITE_ADMIN_ENABLED === "true";

type Tab = "suggested" | "linked";

const SIZE_CLASS_OPTIONS: { value: SizeClass; label: string }[] = [
  { value: "small", label: "Small (0.6×0.9)" },
  { value: "standard", label: "Standard (0.8×1.2)" },
  { value: "large", label: "Large (1.0×1.5)" },
  { value: "huge", label: "Huge (1.2×1.8)" },
];

const SIZE_CLASS_TO_FOOTPRINT: Record<SizeClass, number> = {
  small: 1,
  standard: 1,
  large: 1,
  huge: 2,
};

const STATUS_LABELS: Record<AssetStatus, string> = {
  new: "New",
  draft: "Draft",
  image_queued: "Image Queued",
  image_ready: "Images Ready",
  image_approved: "Approved",
  // Standee cutout path (default)
  cutout_queued: "Cutout Queued",
  cutout_ready: "Cutout Ready",
  cutout_approved: "Cutout Approved",
  // Mesh path (opt-in for props)
  mesh_queued: "Mesh Queued",
  mesh_ready: "Mesh Ready",
  mesh_approved: "Ready to Link",
  integrated: "Integrated",
};

const PRIORITY_COLORS: Record<AssetPriority, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#22c55e",
};

const CATEGORY_ICONS: Record<AssetCategory | "marker", string> = {
  building: "🏢",
  prop: "📦",
  npc: "👤",
  ice: "🔷",
  environment: "🌍",
  marker: "📍",
};

// =============================================================================
// Types
// =============================================================================

type CatalogAsset = AssetRequirement & {
  state?: AssetStateEntry;
  imageRun?: ImageRunRecord;
};

// =============================================================================
// Component
// =============================================================================

const AdminAssetPipelineScreen = () => {
  const supportsTauri =
    typeof window !== "undefined" && Boolean(window.__TAURI__);

  // Subscribe to image run store for cross-screen sync
  const imageRuns = useImageRunStore((s) => s.runs);
  const isStoreInitialized = useImageRunStore((s) => s.isInitialized);
  const initializeStore = useImageRunStore((s) => s.initialize);

  // State
  const [activeTab, setActiveTab] = useState<Tab>("suggested");
  const [catalog, setCatalog] = useState<AssetRequirement[]>([]);
  const [pipelineState, setPipelineState] = useState<PipelineState | null>(null);
  const [budget, setBudget] = useState<BudgetState | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [generatingIds, setGeneratingIds] = useState<Set<string>>(new Set());
  const [bulkProgress, setBulkProgress] = useState<{ current: number; total: number; assetName: string } | null>(null);
  const [tripoBalance, setTripoBalance] = useState<number | null>(null);
  const [tripoModel, setTripoModel] = useState<TripoModel>("v2.5");
  const [meshGeneratingIds, setMeshGeneratingIds] = useState<Set<string>>(new Set());
  const [meshProgress, setMeshProgress] = useState<{ current: number; total: number; assetName: string } | null>(null);
  const [showMeshModal, setShowMeshModal] = useState(false);
  const [resetConfirm, setResetConfirm] = useState<{ assetId: string; displayName: string } | null>(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generateAssetId, setGenerateAssetId] = useState<string>("");

  // Batch mode enhancements
  const [batchMode, setBatchMode] = useState(false);

  // Prompt history and detail
  const [showPromptHistory, setShowPromptHistory] = useState(false);
  const [showPromptDetail, setShowPromptDetail] = useState(false);
  const [selectedAssetForHistory, setSelectedAssetForHistory] = useState<string | null>(null);
  const [promptViewMode, setPromptViewMode] = useState<"tree" | "raw" | "text">("tree");

  // Batch edit modal
  const [showBatchEditModal, setShowBatchEditModal] = useState(false);
  const [batchEditSizeClass, setBatchEditSizeClass] = useState<SizeClass | "">("");
  const [batchEditTags, setBatchEditTags] = useState<string>("");
  const [batchEditTagsMode, setBatchEditTagsMode] = useState<"add" | "replace">("add");

  // Cutout workflow
  const [cutoutProgress, setCutoutProgress] = useState<{ current: number; total: number; assetName: string } | null>(null);
  const [cutoutGeneratingIds, setCutoutGeneratingIds] = useState<Set<string>>(new Set());

  // Filters - persist to localStorage
  const FILTER_STORAGE_KEY = "assetPipeline.filters";
  const getStoredFilters = () => {
    try {
      const stored = localStorage.getItem(FILTER_STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  };
  const storedFilters = getStoredFilters();

  const [filterCategory, setFilterCategory] = useState<AssetCategory | "all">(
    storedFilters.category ?? "all"
  );
  const [filterPriority, setFilterPriority] = useState<AssetPriority | "all">(
    storedFilters.priority ?? "all"
  );
  const [filterStatus, setFilterStatus] = useState<AssetStatus | "all">(
    storedFilters.status ?? "all"
  );
  const [filterDistrict, setFilterDistrict] = useState<string | "all">(
    storedFilters.district ?? "all"
  );
  const [searchQuery, setSearchQuery] = useState(storedFilters.search ?? "");

  // Persist filters to localStorage when they change
  useEffect(() => {
    localStorage.setItem(
      FILTER_STORAGE_KEY,
      JSON.stringify({
        category: filterCategory,
        priority: filterPriority,
        status: filterStatus,
        district: filterDistrict,
        search: searchQuery,
      })
    );
  }, [filterCategory, filterPriority, filterStatus, filterDistrict, searchQuery]);

  // Load catalog from JSON file and initialize pipeline state from database
  useEffect(() => {
    const loadCatalogAndState = async () => {
      try {
        // Invalidate cache to ensure fresh data from database
        invalidateCache();

        // First ensure pipeline state is loaded from database
        await ensureCacheLoaded();

        // Then load catalog
        const response = await fetch("/pipeline/asset-catalog.json");
        if (!response.ok) {
          throw new Error("Catalog not found. Run: node scripts/enumerate-city-assets.mjs");
        }
        const data = await response.json();
        setCatalog(data.requirements || []);

        // Import to state manager (async version saves to database)
        const state = await importCatalogToStateAsync(data);
        setPipelineState(state);
        setBudget(state.budget);
      } catch (err) {
        console.error("Failed to load catalog:", err);
        setError(err instanceof Error ? err.message : "Failed to load catalog");
      }
    };
    loadCatalogAndState();
  }, []);

  // Initialize image run store (ensures DB data is loaded)
  useEffect(() => {
    if (supportsTauri && !isStoreInitialized) {
      initializeStore().catch((err) => {
        console.error("[AdminAssetPipelineScreen] Failed to initialize image run store:", err);
      });
    }
  }, [supportsTauri, isStoreInitialized, initializeStore]);

  // Fetch actual Tripo balance from API
  useEffect(() => {
    if (!supportsTauri) return;
    const fetchBalance = async () => {
      const result = await getTripoBalance();
      if (result.ok && result.data?.balance != null) {
        setTripoBalance(result.data.balance);
      }
    };
    fetchBalance();
  }, [supportsTauri]);

  // Refresh state (reload from database cache)
  const refreshState = useCallback(async () => {
    const state = await ensureCacheLoaded();
    setPipelineState(state);
    setBudget(state.budget);
  }, []);

  // Sync integrated runs from Image-to-3D to Asset Pipeline state (runs once after init)
  const [hasSyncedIntegrated, setHasSyncedIntegrated] = useState(false);
  useEffect(() => {
    if (!isStoreInitialized || !pipelineState || hasSyncedIntegrated) return;

    const integratedRuns = imageRuns.filter(
      (run) => run.manifestIntegrated && run.assetId && run.meshPath
    );

    let synced = 0;
    const syncPromises: Promise<boolean>[] = [];
    for (const run of integratedRuns) {
      const entry = pipelineState.entries[run.assetId!];
      if (!entry || entry.status !== "integrated") {
        syncPromises.push(syncAssetIntegrated(run.assetId!));
        synced++;
      }
    }

    // Also sync catalog assets marked existsInManifest that aren't yet integrated
    // (catches assets generated outside the UI workflow, e.g. via scripts or agents)
    for (const req of catalog) {
      if (req.existsInManifest) {
        const entry = pipelineState.entries[req.id];
        if (!entry || entry.status !== "integrated") {
          syncAssetIntegratedDirect(req.id, req.id, "");
          synced++;
        }
      }
    }

    setHasSyncedIntegrated(true);

    if (synced > 0) {
      Promise.all(syncPromises).then(() => {
        console.log(`[AdminAssetPipelineScreen] Synced ${synced} integrated assets to pipeline state`);
        refreshState();
      });
    }
  }, [isStoreInitialized, imageRuns, pipelineState, hasSyncedIntegrated, refreshState, catalog]);

  // Combine catalog with state and image runs
  const assets: CatalogAsset[] = useMemo(() => {
    if (!catalog.length) return [];
    return catalog.map((req) => {
      // Get all runs for this asset, sorted by most recent first
      const runsForAsset = imageRuns
        .filter((r) => r.assetId === req.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return {
        ...req,
        state: pipelineState?.entries[req.id],
        imageRun: runsForAsset[0], // Latest run
      };
    });
  }, [catalog, pipelineState, imageRuns]);

  // Filter assets
  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      // Tab filter
      const isIntegrated = asset.state?.status === "integrated";
      if (activeTab === "linked" && !isIntegrated) return false;
      if (activeTab === "suggested" && isIntegrated) return false;

      // Category filter
      if (filterCategory !== "all" && asset.category !== filterCategory) return false;

      // Priority filter
      if (filterPriority !== "all" && asset.priority !== filterPriority) return false;

      // Status filter
      if (filterStatus !== "all") {
        const status = asset.state?.status || "new";
        if (status !== filterStatus) return false;
      }

      // District filter
      if (filterDistrict !== "all" && asset.district !== filterDistrict) return false;

      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matches =
          asset.id.toLowerCase().includes(query) ||
          asset.displayName.toLowerCase().includes(query) ||
          asset.basePrompt.toLowerCase().includes(query);
        if (!matches) return false;
      }

      return true;
    });
  }, [assets, activeTab, filterCategory, filterPriority, filterStatus, filterDistrict, searchQuery]);

  // Get unique districts from catalog
  const districts = useMemo(() => {
    const set = new Set<string>();
    catalog.forEach((a) => {
      if (a.district) set.add(a.district);
    });
    return Array.from(set).sort();
  }, [catalog]);

  // Selection handlers
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAll = () => {
    setSelectedIds(new Set(filteredAssets.map((a) => a.id)));
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  // Bulk actions
  const handleBulkTransition = (toStatus: AssetStatus) => {
    const ids = Array.from(selectedIds);
    const result = transitionAssets(ids, toStatus);
    if (result.failed.length > 0) {
      setError(`Failed to transition: ${result.failed.join(", ")}`);
    }
    refreshState();
    clearSelection();
  };

  const handleTransition = async (assetId: string, toStatus: AssetStatus, isReset?: boolean) => {
    // For reset to draft, show confirmation dialog first
    if (isReset && toStatus === "draft") {
      const asset = catalog.find((a) => a.id === assetId);
      setResetConfirm({ assetId, displayName: asset?.displayName || assetId });
      return;
    }

    // For image_queued, trigger actual generation instead of just changing state
    if (toStatus === "image_queued") {
      const asset = catalog.find((a) => a.id === assetId);
      if (!asset) {
        setError(`Asset not found: ${assetId}`);
        return;
      }

      // First transition to draft if needed (required before image_queued)
      const currentState = pipelineState?.entries[assetId];
      if (currentState?.status === "new") {
        transitionAsset(assetId, "draft");
      }

      setGeneratingIds((prev) => new Set(prev).add(assetId));
      setError(null);

      const result = await queueCatalogAssetImage(asset);

      setGeneratingIds((prev) => {
        const next = new Set(prev);
        next.delete(assetId);
        return next;
      });

      if (!result.success) {
        setError(`Failed to generate image for ${asset.displayName}: ${result.error}`);
      }

      refreshState();
      return;
    }

    // For other transitions, just update state
    const result = transitionAsset(assetId, toStatus);
    if (!result) {
      setError(`Failed to transition ${assetId}`);
    } else if (toStatus === "integrated") {
      // Sync integrated status back to Image-to-3D run
      await syncAssetIntegrated(assetId);
    }
    refreshState();
  };

  // Handle generate from modal
  const handleGenerateFromModal = async () => {
    if (!generateAssetId) return;

    const asset = catalog.find((a) => a.id === generateAssetId);
    if (!asset) {
      setError(`Asset not found: ${generateAssetId}`);
      return;
    }

    setShowGenerateModal(false);

    // First transition to draft if needed
    const currentState = pipelineState?.entries[generateAssetId];
    if (currentState?.status === "new") {
      transitionAsset(generateAssetId, "draft");
    }

    setGeneratingIds((prev) => new Set(prev).add(generateAssetId));
    setError(null);

    const result = await queueCatalogAssetImage(asset);

    setGeneratingIds((prev) => {
      const next = new Set(prev);
      next.delete(generateAssetId);
      return next;
    });

    if (!result.success) {
      setError(`Failed to generate image for ${asset.displayName}: ${result.error}`);
    }

    setGenerateAssetId("");
    refreshState();
  };

  // Get the selected asset for the modal
  const selectedGenerateAsset = useMemo(() => {
    return catalog.find((a) => a.id === generateAssetId);
  }, [catalog, generateAssetId]);

  // Get the full prompt for the selected asset
  const selectedAssetFullPrompt = useMemo(() => {
    if (!selectedGenerateAsset) return "";
    try {
      const theme = getActiveTheme();
      return buildAssetPrompt(theme, {
        category: selectedGenerateAsset.category as keyof typeof CIPHERPHALL_THEME.visualStyles,
        basePrompt: selectedGenerateAsset.basePrompt,
        raceId: selectedGenerateAsset.race,
        districtId: selectedGenerateAsset.district,
        subcategory: selectedGenerateAsset.subcategory,
        displayName: selectedGenerateAsset.displayName,
        notes: selectedGenerateAsset.notes,
      });
    } catch {
      return selectedGenerateAsset.basePrompt;
    }
  }, [selectedGenerateAsset]);

  // Get assets available for generation (catalog or draft status)
  const generatableAssets = useMemo(() => {
    return catalog.filter((a) => {
      const state = pipelineState?.entries[a.id];
      return !state || state.status === "new" || state.status === "draft";
    });
  }, [catalog, pipelineState]);

  const handleConfirmReset = async () => {
    if (!resetConfirm) return;

    const { assetId } = resetConfirm;
    setResetConfirm(null);
    setGeneratingIds((prev) => new Set(prev).add(assetId)); // Show loading state
    setError(null);

    try {
      const result = await resetAssetToDraft(assetId);
      if (!result.success) {
        setError(`Failed to reset ${assetId}: ${result.error}`);
      } else if (result.deletedFiles.length > 0) {
        console.log(`[AdminAssetPipelineScreen] Reset ${assetId}, deleted ${result.deletedFiles.length} files`);
      }
    } catch (err) {
      setError(`Failed to reset ${assetId}: ${err instanceof Error ? err.message : "Unknown error"}`);
    }

    setGeneratingIds((prev) => {
      const next = new Set(prev);
      next.delete(assetId);
      return next;
    });

    refreshState();
  };

  const handleBulkQueueImages = async () => {
    const ids = Array.from(selectedIds);
    const assetsToQueue = catalog.filter((a) => {
      if (!ids.includes(a.id)) return false;
      const state = pipelineState?.entries[a.id];
      // Can queue if in catalog or draft state
      return !state || state.status === "new" || state.status === "draft";
    });

    if (assetsToQueue.length === 0) {
      setError("No assets selected that can be queued for image generation.");
      return;
    }

    // First transition all to draft if needed
    assetsToQueue.forEach((asset) => {
      const state = pipelineState?.entries[asset.id];
      if (!state || state.status === "new") {
        transitionAsset(asset.id, "draft");
      }
    });

    setGeneratingIds(new Set(assetsToQueue.map((a) => a.id)));
    setBulkProgress({ current: 0, total: assetsToQueue.length, assetName: assetsToQueue[0].displayName });
    setError(null);

    const result = await queueCatalogAssetsBulk(
      assetsToQueue,
      undefined,
      (completed, total, current) => {
        setBulkProgress({ current: completed, total, assetName: current.displayName });
      }
    );

    setGeneratingIds(new Set());
    setBulkProgress(null);
    clearSelection();

    if (result.failed.length > 0) {
      setError(`${result.queued.length} images queued, ${result.failed.length} failed: ${result.failed.map((f) => f.assetId).join(", ")}`);
    }

    refreshState();
  };

  const handleBulkGenerateMeshes = async () => {
    const ids = Array.from(selectedIds);
    const store = useImageRunStore.getState();

    // Find assets with approved images that don't have meshes yet
    // Skip any that are already queued or generating via background queue
    const assetsToMesh = catalog.filter((a) => {
      if (!ids.includes(a.id)) return false;
      const state = pipelineState?.entries[a.id];
      // Can generate mesh if image is approved
      if (state?.status !== "image_approved") return false;
      // Check if already being processed by queue
      if (state.imageRunId) {
        const run = useImageRunStore.getState().runs.find((r) => r.id === state.imageRunId);
        if (run?.meshStatus === "mesh_pending" || run?.meshStatus === "mesh_generating") {
          return false; // Skip - already in queue or being processed
        }
      }
      return true;
    });

    if (assetsToMesh.length === 0) {
      setError("No selected assets with approved images ready for mesh generation.");
      return;
    }

    // Get image runs for these assets
    const runsToMesh: { asset: AssetRequirement; run: ImageRunRecord }[] = [];
    for (const asset of assetsToMesh) {
      const state = pipelineState?.entries[asset.id];
      if (state?.imageRunId) {
        const run = store.runs.find((r) => r.id === state.imageRunId);
        if (run && run.imagePath && !run.meshPath) {
          runsToMesh.push({ asset, run });
        }
      }
    }

    if (runsToMesh.length === 0) {
      setError("No image runs found for selected assets, or meshes already exist.");
      return;
    }

    setMeshGeneratingIds(new Set(runsToMesh.map((r) => r.asset.id)));
    setMeshProgress({ current: 0, total: runsToMesh.length, assetName: runsToMesh[0].asset.displayName });
    setError(null);

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < runsToMesh.length; i++) {
      const { asset, run } = runsToMesh[i];
      setMeshProgress({ current: i, total: runsToMesh.length, assetName: asset.displayName });

      try {
        // Sync mesh queued state
        syncMeshQueued(run.id);

        // Update run to show generating
        const updatingRun: ImageRunRecord = {
          ...run,
          meshStatus: "mesh_generating",
          updatedAt: new Date().toISOString(),
        };
        await store.upsertRun(updatingRun);

        // Generate mesh
        const result = await generateMeshStub({
          run_id: run.id,
          backend: "tripo",
          image_path: run.imagePath!,
          tripo_model: tripoModel,
        });

        if (result.ok && result.data) {
          // Convert cost from snake_case to camelCase
          const meshCost = result.data.cost ? {
            creditsUsed: result.data.cost.credits_used,
            usdCost: result.data.cost.usd_cost,
            creditRate: result.data.cost.credit_rate,
            tripoModel: result.data.cost.tripo_model,
            balanceBefore: result.data.cost.balance_before ?? undefined,
            balanceAfter: result.data.cost.balance_after ?? undefined,
          } : null;

          // Update run with mesh result
          const completedRun: ImageRunRecord = {
            ...run,
            meshStatus: "mesh_ready",
            meshPath: result.data.mesh_path,
            meshMetadataPath: result.data.metadata_path,
            meshBackend: "tripo",
            tripoTaskId: result.data.tripo_task_id ?? null,
            meshCost,
            updatedAt: new Date().toISOString(),
          };
          await store.upsertRun(completedRun);

          // Sync completion to Asset Pipeline
          syncMeshComplete(run.id, result.data.mesh_path);
          successCount++;
        } else {
          // Update run with error
          const failedRun: ImageRunRecord = {
            ...run,
            meshStatus: "mesh_failed",
            meshError: result.error?.message ?? "Unknown error",
            updatedAt: new Date().toISOString(),
          };
          await store.upsertRun(failedRun);
          failCount++;
        }
      } catch (err) {
        failCount++;
        console.error(`Mesh generation failed for ${asset.id}:`, err);
      }
    }

    setMeshGeneratingIds(new Set());
    setMeshProgress(null);
    clearSelection();

    if (failCount > 0) {
      setError(`${successCount} meshes generated, ${failCount} failed.`);
    }

    refreshState();
  };

  // Bulk queue to cutout (standee-first workflow)
  const handleBulkQueueCutouts = async () => {
    const ids = Array.from(selectedIds);
    const assetsToCutout = catalog.filter((a) => {
      if (!ids.includes(a.id)) return false;
      const state = pipelineState?.entries[a.id];
      // Can queue cutout if image is approved
      return state?.status === "image_approved";
    });

    if (assetsToCutout.length === 0) {
      setError("No selected assets with approved images ready for cutout generation.");
      return;
    }

    setCutoutGeneratingIds(new Set(assetsToCutout.map((a) => a.id)));
    setCutoutProgress({ current: 0, total: assetsToCutout.length, assetName: assetsToCutout[0].displayName });
    setError(null);

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < assetsToCutout.length; i++) {
      const asset = assetsToCutout[i];
      setCutoutProgress({ current: i, total: assetsToCutout.length, assetName: asset.displayName });

      try {
        // Get the image path from the image run
        const state = pipelineState?.entries[asset.id];
        const run = state?.imageRunId ? imageRuns.find((r) => r.id === state.imageRunId) : null;
        const imagePath = run?.imagePath;

        if (!imagePath) {
          console.error(`No image path found for asset ${asset.id}`);
          failCount++;
          continue;
        }

        // Queue to Blender via Tauri command
        if (supportsTauri) {
          const result = await queueStandeeCutout({
            character_id: asset.id,
            image_path: imagePath,
          });

          if (result.ok) {
            // Transition to cutout_queued
            transitionAsset(asset.id, "cutout_queued");
            successCount++;
          } else {
            console.error(`Cutout queue failed for ${asset.id}:`, result.error);
            failCount++;
          }
        } else {
          // Fallback: just transition state (mock mode)
          transitionAsset(asset.id, "cutout_queued");
          successCount++;
        }
      } catch (err) {
        failCount++;
        console.error(`Cutout queue failed for ${asset.id}:`, err);
      }
    }

    setCutoutGeneratingIds(new Set());
    setCutoutProgress(null);
    clearSelection();

    if (failCount > 0) {
      setError(`${successCount} assets queued for cutout, ${failCount} failed.`);
    }

    refreshState();
  };

  // Bulk approve cutouts
  const handleBulkApproveCutouts = async () => {
    const ids = Array.from(selectedIds);
    const result = transitionAssets(ids, "cutout_approved");
    if (result.failed.length > 0) {
      setError(`Failed to approve cutouts: ${result.failed.join(", ")}`);
    }
    refreshState();
    clearSelection();
  };

  // Bulk reset to draft
  const handleBulkReset = async () => {
    const ids = Array.from(selectedIds);
    setGeneratingIds(new Set(ids));
    setError(null);

    let successCount = 0;
    let failCount = 0;
    const errors: string[] = [];

    for (const assetId of ids) {
      try {
        const result = await resetAssetToDraft(assetId);
        if (result.success) {
          successCount++;
        } else {
          failCount++;
          errors.push(`${assetId}: ${result.error}`);
        }
      } catch (err) {
        failCount++;
        errors.push(`${assetId}: ${err instanceof Error ? err.message : "Unknown error"}`);
      }
    }

    setGeneratingIds(new Set());
    clearSelection();

    if (failCount > 0) {
      setError(`${successCount} assets reset, ${failCount} failed: ${errors.slice(0, 3).join("; ")}`);
    }

    refreshState();
  };

  // Batch edit handler
  const handleBatchEdit = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) {
      setShowBatchEditModal(false);
      return;
    }

    let updatedCount = 0;
    for (const assetId of ids) {
      const state = pipelineState?.entries[assetId];
      if (!state) continue;

      const updates: Partial<AssetStateEntry> = {};

      // Update size class if selected
      if (batchEditSizeClass) {
        updates.sizeClass = batchEditSizeClass;
        updates.hexFootprint = SIZE_CLASS_TO_FOOTPRINT[batchEditSizeClass];
      }

      if (Object.keys(updates).length > 0) {
        updateAssetEntry(assetId, updates);
        updatedCount++;
      }
    }

    // Handle tag updates - tags are in the catalog, not state
    // For now, we'll just log this - full implementation would update the catalog JSON
    if (batchEditTags.trim()) {
      console.log(`[AdminAssetPipelineScreen] Tag update requested for ${ids.length} assets:`, {
        mode: batchEditTagsMode,
        tags: batchEditTags.split(",").map(t => t.trim()).filter(Boolean),
      });
    }

    setShowBatchEditModal(false);
    setBatchEditSizeClass("");
    setBatchEditTags("");
    clearSelection();

    if (updatedCount > 0) {
      refreshState();
    }
  };

  // Get prompt for selected asset (for history/detail view)
  const selectedAssetPrompt = useMemo(() => {
    if (!selectedAssetForHistory) return null;
    const asset = catalog.find(a => a.id === selectedAssetForHistory);
    if (!asset) return null;

    const run = imageRuns.find(r => r.assetId === selectedAssetForHistory);
    if (run?.prompt) {
      return {
        prompt: run.prompt,
        displayPrompt: run.displayPrompt || asset.basePrompt,
        createdAt: run.createdAt,
        imagePath: run.imagePath,
      };
    }

    // Fall back to building prompt from theme
    try {
      const theme = getActiveTheme();
      const fullPrompt = buildAssetPrompt(theme, {
        category: asset.category as keyof typeof CIPHERPHALL_THEME.visualStyles,
        basePrompt: asset.basePrompt,
        raceId: asset.race,
        districtId: asset.district,
        subcategory: asset.subcategory,
        displayName: asset.displayName,
        notes: asset.notes,
      });
      return {
        prompt: fullPrompt,
        displayPrompt: asset.basePrompt,
        createdAt: null,
        imagePath: null,
      };
    } catch {
      return {
        prompt: asset.basePrompt,
        displayPrompt: asset.basePrompt,
        createdAt: null,
        imagePath: null,
      };
    }
  }, [selectedAssetForHistory, catalog, imageRuns]);

  // Get all prompt history for an asset
  const assetPromptHistory = useMemo(() => {
    if (!selectedAssetForHistory) return [];
    return imageRuns
      .filter(r => r.assetId === selectedAssetForHistory && r.prompt)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [selectedAssetForHistory, imageRuns]);

  // Stats
  const stats = useMemo(() => {
    const byStatus: Record<string, number> = {};
    assets.forEach((a) => {
      const status = a.state?.status || "new";
      byStatus[status] = (byStatus[status] || 0) + 1;
    });
    return byStatus;
  }, [assets]);

  // Budget alert
  const budgetAlertClass = useMemo(() => {
    if (!budget) return "";
    switch (budget.alertLevel) {
      case "warning":
        return "admin-pipeline__budget--warning";
      case "critical":
        return "admin-pipeline__budget--critical";
      case "stop":
        return "admin-pipeline__budget--stop";
      default:
        return "";
    }
  }, [budget]);

  if (!ADMIN_ENABLED) {
    return (
      <div className="admin-pipeline admin-pipeline--locked">
        <h1>Admin access required</h1>
        <p>Enable admin mode to access the asset pipeline.</p>
      </div>
    );
  }

  return (
    <div className="admin-pipeline">
      <header className="admin-pipeline__header">
        <div>
          <p className="admin-pipeline__eyebrow">Asset Pipeline</p>
          <h1>Cyberpunk City Assets</h1>
          <p className="admin-pipeline__subtitle">
            Manage {catalog.length} assets for the Cipherphall city
          </p>
        </div>

        {/* Budget tracker - only show for mesh workflow (hidden for standee-first) */}
        {budget && filterStatus && ["mesh_queued", "mesh_ready", "mesh_approved"].includes(filterStatus) && (
          <div className={`admin-pipeline__budget ${budgetAlertClass}`}>
            <h3>Tripo Budget</h3>
            <div className="admin-pipeline__budget-bar">
              <div
                className="admin-pipeline__budget-fill"
                style={{ width: `${(budget.creditsUsed / budget.totalBudget) * 100}%` }}
              />
            </div>
            <div className="admin-pipeline__budget-stats">
              <span>{budget.creditsUsed.toLocaleString()} / {budget.totalBudget.toLocaleString()} budgeted</span>
              {tripoBalance !== null && (
                <span className="admin-pipeline__budget-actual">
                  💰 {tripoBalance.toLocaleString()} credits in account
                </span>
              )}
              <span>{budget.meshesGenerated} meshes generated</span>
              {budget.alertLevel !== "ok" && (
                <span className="admin-pipeline__budget-alert">
                  {budget.alertLevel === "stop" ? "⛔ Manual approval required" :
                   budget.alertLevel === "critical" ? "🔴 Critical - HIGH priority only" :
                   "⚠️ Warning - Prioritize HIGH assets"}
                </span>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Tabs */}
      <nav className="admin-pipeline__tabs">
        <button
          className={`admin-pipeline__tab ${activeTab === "suggested" ? "admin-pipeline__tab--active" : ""}`}
          onClick={() => setActiveTab("suggested")}
        >
          Suggested ({assets.filter((a) => a.state?.status !== "integrated").length})
        </button>
        <button
          className={`admin-pipeline__tab ${activeTab === "linked" ? "admin-pipeline__tab--active" : ""}`}
          onClick={() => setActiveTab("linked")}
        >
          Linked ({assets.filter((a) => a.state?.status === "integrated").length})
        </button>
      </nav>

      {/* Filters */}
      <section className="admin-pipeline__filters">
        <button
          className={`admin-pipeline__batch-toggle ${batchMode ? "admin-pipeline__batch-toggle--active" : ""}`}
          onClick={() => {
            setBatchMode(!batchMode);
            if (batchMode) {
              clearSelection();
            }
          }}
        >
          {batchMode ? "Exit Batch" : "Batch Mode"}
        </button>
        <input
          type="text"
          placeholder="Search assets..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="admin-pipeline__search"
        />
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value as AssetCategory | "all")}
        >
          <option value="all">All Categories</option>
          <option value="building">🏢 Buildings</option>
          <option value="prop">📦 Props</option>
          <option value="npc">👤 NPCs</option>
          <option value="ice">🔷 ICE</option>
          <option value="marker">📍 Markers</option>
          <option value="environment">🌍 Environment</option>
        </select>
        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value as AssetPriority | "all")}
        >
          <option value="all">All Priorities</option>
          <option value="critical">🔴 Critical</option>
          <option value="high">🟠 High</option>
          <option value="medium">🟡 Medium</option>
          <option value="low">🟢 Low</option>
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as AssetStatus | "all")}
        >
          <option value="all">All Statuses</option>
          <option value="new">New</option>
          <option value="draft">Draft</option>
          <option value="image_queued">Image Queued</option>
          <option value="image_ready">Images Ready</option>
          <option value="image_approved">Image Approved</option>
          <option value="cutout_queued">Cutout Queued</option>
          <option value="cutout_ready">Cutout Ready</option>
          <option value="cutout_approved">Cutout Approved</option>
          <option value="mesh_queued">Mesh Queued</option>
          <option value="mesh_ready">Mesh Ready</option>
          <option value="mesh_approved">Mesh Approved</option>
          <option value="integrated">Integrated</option>
        </select>
        <select
          value={filterDistrict}
          onChange={(e) => setFilterDistrict(e.target.value)}
        >
          <option value="all">All Districts</option>
          {districts.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </section>

      {/* Selection actions */}
      {selectedIds.size > 0 && (
        <section className="admin-pipeline__bulk-actions">
          <div className="admin-pipeline__bulk-actions-row">
            <span className="admin-pipeline__selection-count">{selectedIds.size} selected</span>
            <button onClick={selectAll} className="admin-pipeline__action-btn--secondary">Select All</button>
            <button onClick={clearSelection} className="admin-pipeline__action-btn--secondary">Clear</button>
            <button
              onClick={() => setShowBatchEditModal(true)}
              className="admin-pipeline__action-btn--secondary"
            >
              ✏️ Edit Batch
            </button>
          </div>
          <div className="admin-pipeline__bulk-actions-row">
            <span className="admin-pipeline__action-group-label">Image:</span>
            <button onClick={() => handleBulkTransition("draft")}>→ Draft</button>
            <button
              onClick={handleBulkQueueImages}
              disabled={generatingIds.size > 0}
              className="admin-pipeline__action-btn--primary"
            >
              {generatingIds.size > 0 ? "Generating..." : "🎨 Queue Images"}
            </button>
            <button onClick={() => handleBulkTransition("image_approved")}>✓ Approve</button>
          </div>
          <div className="admin-pipeline__bulk-actions-row">
            <span className="admin-pipeline__action-group-label">Cutout:</span>
            <button
              onClick={handleBulkQueueCutouts}
              disabled={cutoutGeneratingIds.size > 0}
              className="admin-pipeline__action-btn--primary"
            >
              {cutoutGeneratingIds.size > 0 ? "Queuing..." : "🔪 Queue Cutouts"}
            </button>
            <button onClick={() => handleBulkTransition("cutout_approved")}>✓ Approve Cutouts</button>
            <button onClick={handleBulkApproveCutouts}>→ Integrate</button>
          </div>
          <div className="admin-pipeline__bulk-actions-row">
            <span className="admin-pipeline__action-group-label">Mesh:</span>
            <button
              onClick={() => setShowMeshModal(true)}
              disabled={meshGeneratingIds.size > 0}
            >
              {meshGeneratingIds.size > 0 ? "Generating..." : "🧊 Generate Meshes"}
            </button>
            <button onClick={() => handleBulkTransition("mesh_approved")}>✓ Approve Meshes</button>
          </div>
          <div className="admin-pipeline__bulk-actions-row">
            <span className="admin-pipeline__action-group-label">Reset:</span>
            <button
              onClick={handleBulkReset}
              disabled={generatingIds.size > 0}
              className="admin-pipeline__action-btn--danger"
            >
              🗑️ Reset to Draft
            </button>
          </div>
        </section>
      )}

      {/* Bulk generation progress */}
      {bulkProgress && (
        <section className="admin-pipeline__bulk-progress">
          <div className="admin-pipeline__bulk-progress-bar">
            <div
              className="admin-pipeline__bulk-progress-fill"
              style={{ width: `${(bulkProgress.current / bulkProgress.total) * 100}%` }}
            />
          </div>
          <span>
            🎨 Generating image {bulkProgress.current + 1} of {bulkProgress.total}: {bulkProgress.assetName}
          </span>
        </section>
      )}

      {/* Mesh generation progress */}
      {meshProgress && (
        <section className="admin-pipeline__bulk-progress">
          <div className="admin-pipeline__bulk-progress-bar">
            <div
              className="admin-pipeline__bulk-progress-fill admin-pipeline__bulk-progress-fill--mesh"
              style={{ width: `${(meshProgress.current / meshProgress.total) * 100}%` }}
            />
          </div>
          <span>
            🧊 Generating mesh {meshProgress.current + 1} of {meshProgress.total}: {meshProgress.assetName}
          </span>
        </section>
      )}

      {/* Cutout generation progress */}
      {cutoutProgress && (
        <section className="admin-pipeline__bulk-progress">
          <div className="admin-pipeline__bulk-progress-bar">
            <div
              className="admin-pipeline__bulk-progress-fill admin-pipeline__bulk-progress-fill--cutout"
              style={{ width: `${(cutoutProgress.current / cutoutProgress.total) * 100}%` }}
            />
          </div>
          <span>
            🔪 Queuing cutout {cutoutProgress.current + 1} of {cutoutProgress.total}: {cutoutProgress.assetName}
          </span>
        </section>
      )}

      {/* Stats bar */}
      <section className="admin-pipeline__stats">
        <button
          className="admin-pipeline__generate-btn"
          onClick={() => setShowGenerateModal(true)}
          disabled={generatingIds.size > 0 || generatableAssets.length === 0}
        >
          🎨 Generate Asset
        </button>
        <div className="admin-pipeline__stats-pills">
          {Object.entries(stats).map(([status, count]) => (
            <span key={status} className="admin-pipeline__stat">
              {STATUS_LABELS[status as AssetStatus] || status}: {count}
            </span>
          ))}
        </div>
      </section>

      {error && (
        <div className="admin-pipeline__error">
          {error}
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* Asset grid */}
      <section className="admin-pipeline__grid">
        {filteredAssets.length === 0 ? (
          <p className="admin-pipeline__empty">No assets match your filters.</p>
        ) : (
          <>
            <div className="admin-pipeline__grid-header">
              <input
                type="checkbox"
                checked={selectedIds.size === filteredAssets.length && filteredAssets.length > 0}
                onChange={(e) => e.target.checked ? selectAll() : clearSelection()}
              />
              <span>Asset</span>
              <span>Category</span>
              <span>Priority</span>
              <span>Status</span>
              <span>District</span>
              <span>Actions</span>
            </div>
            {filteredAssets.map((asset) => (
              <AssetRow
                key={asset.id}
                asset={asset}
                selected={selectedIds.has(asset.id)}
                isGenerating={generatingIds.has(asset.id)}
                onToggleSelect={() => toggleSelect(asset.id)}
                onTransition={(toStatus, isReset) => handleTransition(asset.id, toStatus, isReset)}
                onViewPrompt={(assetId) => {
                  setSelectedAssetForHistory(assetId);
                  setShowPromptDetail(true);
                }}
                onViewHistory={(assetId) => {
                  setSelectedAssetForHistory(assetId);
                  setShowPromptHistory(true);
                }}
              />
            ))}
          </>
        )}
      </section>

      {/* Reset Confirmation Modal */}
      {resetConfirm && (
        <div className="admin-pipeline__modal-overlay" onClick={() => setResetConfirm(null)}>
          <div className="admin-pipeline__modal" onClick={(e) => e.stopPropagation()}>
            <h3>Reset Asset to Draft?</h3>
            <p>
              Are you sure you want to reset <strong>{resetConfirm.displayName}</strong> to draft status?
            </p>
            <p className="admin-pipeline__modal-warning">
              This will permanently delete all generated images and meshes for this asset.
            </p>
            <div className="admin-pipeline__modal-actions">
              <button
                className="admin-pipeline__modal-btn admin-pipeline__modal-btn--cancel"
                onClick={() => setResetConfirm(null)}
              >
                Cancel
              </button>
              <button
                className="admin-pipeline__modal-btn admin-pipeline__modal-btn--danger"
                onClick={handleConfirmReset}
              >
                Reset to Draft
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Mesh Generation Modal */}
      {showMeshModal && (
        <div className="admin-pipeline__modal-overlay" onClick={() => setShowMeshModal(false)}>
          <div className="admin-pipeline__modal" onClick={(e) => e.stopPropagation()}>
            <h3>🧊 Generate Meshes</h3>
            <p>
              Generate 3D meshes for <strong>{selectedIds.size}</strong> selected assets with approved images.
            </p>
            <div className="admin-pipeline__modal-form">
              <label>
                Tripo Model
                <select
                  value={tripoModel}
                  onChange={(e) => setTripoModel(e.target.value as TripoModel)}
                  className="admin-pipeline__modal-select"
                >
                  <option value="turbo">Turbo (~20 credits) - Fast drafts</option>
                  <option value="v2.5">v2.5 (~30 credits) - High quality</option>
                  <option value="v3">v3 (~50 credits) - Best quality</option>
                </select>
              </label>
              {tripoBalance !== null && (
                <p className="admin-pipeline__modal-balance">
                  Current balance: <strong>{tripoBalance}</strong> credits
                </p>
              )}
            </div>
            <div className="admin-pipeline__modal-actions">
              <button
                className="admin-pipeline__modal-btn admin-pipeline__modal-btn--cancel"
                onClick={() => setShowMeshModal(false)}
              >
                Cancel
              </button>
              <button
                className="admin-pipeline__modal-btn admin-pipeline__modal-btn--primary"
                onClick={() => {
                  setShowMeshModal(false);
                  handleBulkGenerateMeshes();
                }}
              >
                Generate Meshes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Generate Asset Modal */}
      {showGenerateModal && (
        <div className="admin-pipeline__modal-overlay" onClick={() => setShowGenerateModal(false)}>
          <div className="admin-pipeline__modal admin-pipeline__modal--generate" onClick={(e) => e.stopPropagation()}>
            <h3>Generate Asset Image</h3>
            <div className="admin-pipeline__modal-form">
              <label>
                Select Asset
                <select
                  value={generateAssetId}
                  onChange={(e) => setGenerateAssetId(e.target.value)}
                  className="admin-pipeline__modal-select"
                >
                  <option value="">-- Choose an asset --</option>
                  {generatableAssets.map((asset) => (
                    <option key={asset.id} value={asset.id}>
                      {CATEGORY_ICONS[asset.category as keyof typeof CATEGORY_ICONS] || "📦"} {asset.displayName}
                    </option>
                  ))}
                </select>
              </label>

              {selectedGenerateAsset && (
                <>
                  <div className="admin-pipeline__modal-info">
                    <div className="admin-pipeline__modal-info-row">
                      <span className="admin-pipeline__modal-label">Category:</span>
                      <span>{selectedGenerateAsset.category}</span>
                    </div>
                    <div className="admin-pipeline__modal-info-row">
                      <span className="admin-pipeline__modal-label">Priority:</span>
                      <span style={{ color: PRIORITY_COLORS[selectedGenerateAsset.priority] }}>
                        {selectedGenerateAsset.priority}
                      </span>
                    </div>
                    {selectedGenerateAsset.district && (
                      <div className="admin-pipeline__modal-info-row">
                        <span className="admin-pipeline__modal-label">District:</span>
                        <span>{selectedGenerateAsset.district}</span>
                      </div>
                    )}
                  </div>

                  <div className="admin-pipeline__modal-prompt-section">
                    <label>Base Prompt</label>
                    <p className="admin-pipeline__modal-base-prompt">{selectedGenerateAsset.basePrompt}</p>
                  </div>

                  <details className="admin-pipeline__modal-details">
                    <summary>Full Prompt (with theme)</summary>
                    <pre className="admin-pipeline__modal-full-prompt">{selectedAssetFullPrompt}</pre>
                  </details>
                </>
              )}
            </div>

            <div className="admin-pipeline__modal-actions">
              <button
                className="admin-pipeline__modal-btn admin-pipeline__modal-btn--cancel"
                onClick={() => {
                  setShowGenerateModal(false);
                  setGenerateAssetId("");
                }}
              >
                Cancel
              </button>
              <button
                className="admin-pipeline__modal-btn admin-pipeline__modal-btn--primary"
                onClick={handleGenerateFromModal}
                disabled={!generateAssetId || generatingIds.size > 0}
              >
                🎨 Generate Image
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Prompt History Modal */}
      {showPromptHistory && selectedAssetForHistory && (
        <div className="admin-pipeline__modal-overlay" onClick={() => {
          setShowPromptHistory(false);
          setSelectedAssetForHistory(null);
        }}>
          <div className="admin-pipeline__modal admin-pipeline__modal--history" onClick={(e) => e.stopPropagation()}>
            <div className="admin-pipeline__modal-header">
              <h3>Prompt History</h3>
              <span className="admin-pipeline__modal-subtitle">
                {catalog.find(a => a.id === selectedAssetForHistory)?.displayName}
              </span>
              <button
                className="admin-pipeline__modal-close"
                onClick={() => {
                  setShowPromptHistory(false);
                  setSelectedAssetForHistory(null);
                }}
              >
                ×
              </button>
            </div>
            <div className="admin-pipeline__modal-content">
              <div className="admin-pipeline__history-grid">
                {assetPromptHistory.length === 0 ? (
                  <div className="admin-pipeline__history-empty">
                    <span>No prompt history yet</span>
                    <p>Generate images for this asset to see prompts here</p>
                  </div>
                ) : (
                  assetPromptHistory.slice(0, 12).map((run) => (
                    <div key={run.id} className="admin-pipeline__history-card">
                      <div className="admin-pipeline__history-card-header">
                        <span className="admin-pipeline__history-card-date">
                          {new Date(run.createdAt).toLocaleDateString()}
                        </span>
                        <span className="admin-pipeline__history-card-time">
                          {new Date(run.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span className={`admin-pipeline__history-card-badge admin-pipeline__history-card-badge--${run.status}`}>
                          {run.status}
                        </span>
                      </div>
                      <div className="admin-pipeline__history-card-content">
                        <p className="admin-pipeline__history-card-prompt">
                          {run.displayPrompt || run.prompt?.slice(0, 150)}...
                        </p>
                      </div>
                      {run.imagePath && (
                        <div className="admin-pipeline__history-card-preview">
                          <span className="admin-pipeline__history-card-path">
                            {run.imagePath.split("/").pop()}
                          </span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Prompt Detail Modal */}
      {showPromptDetail && selectedAssetForHistory && selectedAssetPrompt && (
        <div className="admin-pipeline__modal-overlay" onClick={() => {
          setShowPromptDetail(false);
          setSelectedAssetForHistory(null);
        }}>
          <div className="admin-pipeline__modal admin-pipeline__modal--prompt" onClick={(e) => e.stopPropagation()}>
            <div className="admin-pipeline__modal-header">
              <h3>Prompt Details</h3>
              <span className="admin-pipeline__modal-subtitle">
                {catalog.find(a => a.id === selectedAssetForHistory)?.displayName}
              </span>
              <button
                className="admin-pipeline__modal-close"
                onClick={() => {
                  setShowPromptDetail(false);
                  setSelectedAssetForHistory(null);
                }}
              >
                ×
              </button>
            </div>
            <div className="admin-pipeline__modal-content">
              <div className="admin-pipeline__prompt-preview">
                <div className="admin-pipeline__prompt-header">
                  <h4>Generated Prompt</h4>
                  <div className="admin-pipeline__prompt-toggle">
                    <button
                      className={`admin-pipeline__toggle-btn ${promptViewMode === "tree" ? "admin-pipeline__toggle-btn--active" : ""}`}
                      onClick={() => setPromptViewMode("tree")}
                    >
                      Tree
                    </button>
                    <button
                      className={`admin-pipeline__toggle-btn ${promptViewMode === "text" ? "admin-pipeline__toggle-btn--active" : ""}`}
                      onClick={() => setPromptViewMode("text")}
                    >
                      Text
                    </button>
                    <button
                      className={`admin-pipeline__toggle-btn ${promptViewMode === "raw" ? "admin-pipeline__toggle-btn--active" : ""}`}
                      onClick={() => setPromptViewMode("raw")}
                    >
                      Raw
                    </button>
                  </div>
                </div>
                {promptViewMode === "tree" ? (
                  <div className="admin-pipeline__prompt-tree">
                    {(() => {
                      try {
                        const parsed = JSON.parse(selectedAssetPrompt.prompt);
                        return <JsonTreeViewer data={parsed} />;
                      } catch {
                        return <JsonTreeViewer data={{ prompt_text: selectedAssetPrompt.prompt }} />;
                      }
                    })()}
                  </div>
                ) : (
                  <pre className="admin-pipeline__prompt-raw">
                    {selectedAssetPrompt.prompt}
                  </pre>
                )}
                {selectedAssetPrompt.createdAt && (
                  <div className="admin-pipeline__prompt-meta">
                    Generated: {new Date(selectedAssetPrompt.createdAt).toLocaleString()}
                  </div>
                )}
              </div>
            </div>
            <div className="admin-pipeline__modal-actions">
              <button
                className="admin-pipeline__modal-btn"
                onClick={() => {
                  setShowPromptDetail(false);
                  setShowPromptHistory(true);
                }}
              >
                View History
              </button>
              <button
                className="admin-pipeline__modal-btn admin-pipeline__modal-btn--cancel"
                onClick={() => {
                  setShowPromptDetail(false);
                  setSelectedAssetForHistory(null);
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Edit Modal */}
      {showBatchEditModal && (
        <div className="admin-pipeline__modal-overlay" onClick={() => setShowBatchEditModal(false)}>
          <div className="admin-pipeline__modal admin-pipeline__modal--batch-edit" onClick={(e) => e.stopPropagation()}>
            <h3>Batch Edit {selectedIds.size} Assets</h3>
            <div className="admin-pipeline__modal-form">
              <label>
                Size Class
                <select
                  value={batchEditSizeClass}
                  onChange={(e) => setBatchEditSizeClass(e.target.value as SizeClass | "")}
                  className="admin-pipeline__modal-select"
                >
                  <option value="">-- No change --</option>
                  {SIZE_CLASS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Tags (comma-separated)
                <input
                  type="text"
                  value={batchEditTags}
                  onChange={(e) => setBatchEditTags(e.target.value)}
                  placeholder="e.g., cyberpunk, neon, street"
                  className="admin-pipeline__modal-input"
                />
              </label>

              <div className="admin-pipeline__modal-radio-group">
                <label>
                  <input
                    type="radio"
                    name="tagsMode"
                    value="add"
                    checked={batchEditTagsMode === "add"}
                    onChange={() => setBatchEditTagsMode("add")}
                  />
                  Add to existing tags
                </label>
                <label>
                  <input
                    type="radio"
                    name="tagsMode"
                    value="replace"
                    checked={batchEditTagsMode === "replace"}
                    onChange={() => setBatchEditTagsMode("replace")}
                  />
                  Replace all tags
                </label>
              </div>

              <div className="admin-pipeline__modal-info">
                <p className="admin-pipeline__modal-hint">
                  Size class changes update the pipeline state immediately.
                  Tag changes require a catalog update (not persisted yet).
                </p>
              </div>
            </div>

            <div className="admin-pipeline__modal-actions">
              <button
                className="admin-pipeline__modal-btn admin-pipeline__modal-btn--cancel"
                onClick={() => {
                  setShowBatchEditModal(false);
                  setBatchEditSizeClass("");
                  setBatchEditTags("");
                }}
              >
                Cancel
              </button>
              <button
                className="admin-pipeline__modal-btn admin-pipeline__modal-btn--primary"
                onClick={handleBatchEdit}
                disabled={!batchEditSizeClass && !batchEditTags.trim()}
              >
                Apply to {selectedIds.size} Assets
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// =============================================================================
// Asset Row Component
// =============================================================================

type AssetRowProps = {
  asset: CatalogAsset;
  selected: boolean;
  isGenerating: boolean;
  onToggleSelect: () => void;
  onTransition: (toStatus: AssetStatus, isReset?: boolean) => void;
  onViewPrompt?: (assetId: string) => void;
  onViewHistory?: (assetId: string) => void;
};

const AssetRow = ({ asset, selected, isGenerating, onToggleSelect, onTransition, onViewPrompt, onViewHistory }: AssetRowProps) => {
  const [expanded, setExpanded] = useState(false);
  const status = asset.state?.status || "new";
  const imageRun = asset.imageRun;

  // Generate full prompt preview
  const fullPrompt = useMemo(() => {
    try {
      const theme = getActiveTheme();
      return buildAssetPrompt(theme, {
        category: asset.category as keyof typeof CIPHERPHALL_THEME.visualStyles,
        basePrompt: asset.basePrompt,
        raceId: asset.race,
        districtId: asset.district,
      });
    } catch {
      return asset.basePrompt;
    }
  }, [asset]);

  // Get next valid transitions
  const nextActions = useMemo(() => {
    const actions: { label: string; status: AssetStatus; isReset?: boolean }[] = [];
    switch (status) {
      case "new":
        actions.push({ label: "→ Draft", status: "draft" });
        break;
      case "draft":
        actions.push({ label: "🎨 Generate Image", status: "image_queued" });
        break;
      case "image_queued":
        // Allow retry for stuck assets (reset to draft, then can re-queue)
        actions.push({ label: "↩ Reset to Draft", status: "draft", isReset: true });
        break;
      case "image_ready":
        actions.push({ label: "✓ Approve Image", status: "image_approved" });
        // Add reset option to clear images and start over
        actions.push({ label: "🗑️ Reset", status: "draft", isReset: true });
        break;
      case "image_approved":
        // Standee-first: default to cutout, mesh is opt-in
        actions.push({ label: "🔪 Queue Cutout", status: "cutout_queued" });
        if (asset.needs3DMesh) {
          actions.push({ label: "🧊 Queue Mesh", status: "mesh_queued" });
        }
        actions.push({ label: "🗑️ Reset", status: "draft", isReset: true });
        break;
      case "cutout_queued":
        actions.push({ label: "🗑️ Reset", status: "draft", isReset: true });
        break;
      case "cutout_ready":
        actions.push({ label: "✓ Approve Cutout", status: "cutout_approved" });
        actions.push({ label: "↩ Reject", status: "image_approved" });
        actions.push({ label: "🗑️ Reset", status: "draft", isReset: true });
        break;
      case "cutout_approved":
        actions.push({ label: "🔗 Integrate", status: "integrated" });
        actions.push({ label: "🗑️ Reset", status: "draft", isReset: true });
        break;
      case "mesh_queued":
        actions.push({ label: "🗑️ Reset", status: "draft", isReset: true });
        break;
      case "mesh_ready":
        actions.push({ label: "✓ Approve Mesh", status: "mesh_approved" });
        actions.push({ label: "↩ Reject", status: "image_approved" });
        actions.push({ label: "🗑️ Reset", status: "draft", isReset: true });
        break;
      case "mesh_approved":
        actions.push({ label: "🔗 Integrate", status: "integrated" });
        actions.push({ label: "🗑️ Reset", status: "draft", isReset: true });
        break;
    }
    return actions;
  }, [status]);

  return (
    <div className={`admin-pipeline__row ${selected ? "admin-pipeline__row--selected" : ""}`}>
      <input
        type="checkbox"
        checked={selected}
        onChange={onToggleSelect}
      />
      <div className="admin-pipeline__row-main" onClick={() => setExpanded(!expanded)}>
        <div className="admin-pipeline__asset-info">
          <span className="admin-pipeline__asset-name">
            {CATEGORY_ICONS[asset.category as keyof typeof CATEGORY_ICONS] || "📦"} {asset.displayName}
          </span>
          <code className="admin-pipeline__asset-id">{asset.id}</code>
          {asset.sizeClass && (
            <span className={`admin-pipeline__size-badge admin-pipeline__size-badge--${asset.sizeClass}`}>
              {asset.sizeClass}
            </span>
          )}
          {imageRun?.prompt && (
            <button
              className="admin-pipeline__prompt-btn"
              onClick={(e) => {
                e.stopPropagation();
                onViewPrompt?.(asset.id);
              }}
              title="View prompt details"
            >
              📝
            </button>
          )}
          {/* Cutout status badge */}
          {["cutout_queued", "cutout_ready", "cutout_approved"].includes(status) && (
            <span className={`admin-pipeline__cutout-badge admin-pipeline__cutout-badge--${status}`}>
              {status === "cutout_queued" ? "🔪 Queued" :
               status === "cutout_ready" ? "🔪 Ready" :
               "🔪 Approved"}
            </span>
          )}
        </div>
      </div>
      <span className="admin-pipeline__category">{asset.category}</span>
      <span
        className="admin-pipeline__priority"
        style={{ color: PRIORITY_COLORS[asset.priority] }}
      >
        {asset.priority}
      </span>
      <span className={`admin-pipeline__status admin-pipeline__status--${status}`}>
        {STATUS_LABELS[status]}
      </span>
      <span className="admin-pipeline__district">{asset.district || "—"}</span>
      <div className="admin-pipeline__actions">
        {isGenerating ? (
          <span className="admin-pipeline__generating">
            <span className="admin-pipeline__generating-spinner" />
            Generating...
          </span>
        ) : (
          nextActions.map((action) => (
            <button
              key={`${action.status}-${action.isReset ? "reset" : "normal"}`}
              onClick={() => onTransition(action.status, action.isReset)}
              className={`admin-pipeline__action-btn ${action.status === "image_queued" ? "admin-pipeline__action-btn--primary" : ""} ${action.isReset ? "admin-pipeline__action-btn--danger" : ""}`}
            >
              {action.status === "image_queued" ? "🎨 Generate Image" : action.label}
            </button>
          ))
        )}
      </div>

      {expanded && (
        <div className="admin-pipeline__expanded">
          <div className="admin-pipeline__expanded-section">
            <h4>Base Prompt</h4>
            <p>{asset.basePrompt}</p>
          </div>
          <div className="admin-pipeline__expanded-section">
            <h4>Full Prompt (with theme)</h4>
            <pre>{fullPrompt}</pre>
          </div>
          {asset.linkedPoiIds && asset.linkedPoiIds.length > 0 && (
            <div className="admin-pipeline__expanded-section">
              <h4>Linked POIs</h4>
              <ul>
                {asset.linkedPoiIds.map((poi) => (
                  <li key={poi}>{poi}</li>
                ))}
              </ul>
            </div>
          )}
          {asset.notes && (
            <div className="admin-pipeline__expanded-section">
              <h4>Notes</h4>
              <p>{asset.notes}</p>
            </div>
          )}
          {/* Image Run Info */}
          {imageRun && (
            <div className="admin-pipeline__expanded-section">
              <h4>Image Run</h4>
              <div className="admin-pipeline__image-run-info">
                <p><strong>Status:</strong> {imageRun.status}</p>
                <p><strong>Created:</strong> {new Date(imageRun.createdAt).toLocaleString()}</p>
                {imageRun.imageCandidates && imageRun.imageCandidates.length > 0 && (
                  <p><strong>Candidates:</strong> {imageRun.imageCandidates.length} images generated</p>
                )}
                {imageRun.meshPath && (
                  <p><strong>Mesh:</strong> {imageRun.meshPath.split("/").pop()}</p>
                )}
                {imageRun.error && (
                  <p className="admin-pipeline__error-text"><strong>Error:</strong> {imageRun.error}</p>
                )}
                {/* Image preview */}
                {imageRun.imageBase64 && (
                  <div className="admin-pipeline__image-preview">
                    <img
                      src={`data:image/${imageRun.settings.outputFormat};base64,${imageRun.imageBase64}`}
                      alt="Generated preview"
                      style={{ maxWidth: "200px", maxHeight: "200px", borderRadius: "8px" }}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
          {/* Cutout Info */}
          {asset.state?.cutoutBlendPath && (
            <div className="admin-pipeline__expanded-section">
              <h4>Blender Cutout</h4>
              <div className="admin-pipeline__cutout-info">
                <p><strong>Blend File:</strong> {asset.state.cutoutBlendPath.split("/").pop()}</p>
                {asset.state.cutoutGlbPath && (
                  <p><strong>GLB Export:</strong> {asset.state.cutoutGlbPath.split("/").pop()}</p>
                )}
                {asset.state.cutoutApprovedAt && (
                  <p><strong>Approved:</strong> {new Date(asset.state.cutoutApprovedAt).toLocaleString()}</p>
                )}
                <button
                  className="admin-pipeline__action-btn admin-pipeline__action-btn--blender"
                  onClick={(e) => {
                    e.stopPropagation();
                    // Open in Blender via shell command
                    if (window.__TAURI__) {
                      import("@tauri-apps/api/shell").then(({ open }) => {
                        open(asset.state!.cutoutBlendPath!);
                      });
                    }
                  }}
                >
                  🎨 Open in Blender
                </button>
              </div>
            </div>
          )}
          {asset.state && (
            <div className="admin-pipeline__expanded-section">
              <h4>State History</h4>
              <ul className="admin-pipeline__history">
                {asset.state.history.slice(-5).map((entry, i) => (
                  <li key={i}>
                    <span className="admin-pipeline__history-time">
                      {new Date(entry.timestamp).toLocaleString()}
                    </span>
                    <span>{entry.action}: {entry.fromStatus} → {entry.toStatus}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminAssetPipelineScreen;
