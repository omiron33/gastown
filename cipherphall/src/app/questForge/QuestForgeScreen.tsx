/**
 * Quest Forge Screen
 * Full-featured visual quest graph editor with AI generation
 */

import { useState, useCallback, useMemo, useEffect } from "react";
import { NeuronWeb } from "@omiron33/omi-neuron-web/visualization";
import { useForgeData } from "./useForgeData";
import {
  generateSuggestions,
  approveSuggestion,
  rejectSuggestion,
  configureAI,
  isAIConfigured,
} from "./aiGeneration";
import { exportGraph, downloadExport } from "./export";
import {
  listForgeSuggestionsByStatus,
  batchUpsertForgeSuggestions,
  updateForgeSuggestionStatus,
} from "../tauri/client";
import type { DbForgeSuggestionRecord } from "../tauri/types";
import type {
  ForgeNode,
  ForgeEdge,
  ForgeFilters,
  ForgeSuggestion,
  ForgeViewMode,
  ForgeDetailTab,
  AIGenerationType,
  ExportFormat,
  DEFAULT_FILTERS,
} from "./types";
import {
  DOMAIN_COLORS,
  STATUS_COLORS,
} from "./types";

// Helper to convert ForgeSuggestion to DbForgeSuggestionRecord
const toDbRecord = (s: ForgeSuggestion, sourceNodeId?: string): DbForgeSuggestionRecord => ({
  id: s.id,
  type: s.type,
  status: s.status,
  confidence: s.confidence,
  reasoning: s.reasoning || null,
  payload: s.payload as Record<string, unknown>,
  aiModel: s.aiModel,
  prompt: s.prompt,
  sourceNodeId: sourceNodeId || null,
  createdAt: s.createdAt,
  reviewedAt: s.reviewedAt || null,
});

// Helper to convert DbForgeSuggestionRecord to ForgeSuggestion
const fromDbRecord = (r: DbForgeSuggestionRecord): ForgeSuggestion => ({
  id: r.id,
  type: r.type as ForgeSuggestion["type"],
  status: r.status as ForgeSuggestion["status"],
  confidence: r.confidence,
  reasoning: r.reasoning || "",
  payload: r.payload as ForgeSuggestion["payload"],
  aiModel: r.aiModel,
  prompt: r.prompt,
  createdAt: r.createdAt,
  reviewedAt: r.reviewedAt || undefined,
});

// =============================================================================
// Component
// =============================================================================

export function QuestForgeScreen() {
  const { graphData, isLoading, error, refresh, addGhostNode, removeGhostNode, approveGhostNode, addEdges } =
    useForgeData();

  // View state
  const [viewMode, setViewMode] = useState<ForgeViewMode>("graph");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<ForgeDetailTab>("overview");
  const [filters, setFilters] = useState<ForgeFilters>({
    nodeTypes: [],
    domains: [],
    statuses: [],
    searchQuery: "",
    showSuggestions: true,
    showGhostNodes: true,
  });

  // AI state - load suggestions from database
  const [suggestions, setSuggestions] = useState<ForgeSuggestion[]>([]);
  const [suggestionsLoaded, setSuggestionsLoaded] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiApiKey, setAiApiKey] = useState(
    () => import.meta.env.VITE_OPENAI_API_KEY || ""
  );

  // Load pending suggestions from database on mount
  useEffect(() => {
    const loadSuggestions = async () => {
      try {
        const result = await listForgeSuggestionsByStatus("pending", 100);
        if (result.ok && result.data) {
          setSuggestions(result.data.map(fromDbRecord));
        }
      } catch (err) {
        console.error("Failed to load suggestions from database:", err);
      } finally {
        setSuggestionsLoaded(true);
      }
    };
    loadSuggestions();
  }, []);

  // Export state
  const [showExportModal, setShowExportModal] = useState(false);

  // Help popup state
  const [showHelp, setShowHelp] = useState(false);

  // Node position overrides (for dragging)
  const [positionOverrides, setPositionOverrides] = useState<Record<string, [number, number, number]>>(() => {
    try {
      const saved = localStorage.getItem("quest-forge-positions");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Save positions to localStorage when they change
  useEffect(() => {
    if (Object.keys(positionOverrides).length > 0) {
      localStorage.setItem("quest-forge-positions", JSON.stringify(positionOverrides));
    }
  }, [positionOverrides]);

  // Handle node drag end - save position
  const handleNodeDragEnd = useCallback((node: { id: string }, position: [number, number, number]) => {
    setPositionOverrides((prev) => ({
      ...prev,
      [node.id]: position,
    }));
  }, []);

  // Configure AI when key changes
  useEffect(() => {
    if (aiApiKey) {
      configureAI({ apiKey: aiApiKey });
    }
  }, [aiApiKey]);

  // Filter graph data
  const filteredData = useMemo(() => {
    let nodes = graphData.nodes;
    let edges = graphData.edges;

    // Filter by node type
    if (filters.nodeTypes.length > 0) {
      nodes = nodes.filter((n) => filters.nodeTypes.includes(n.nodeType));
    }

    // Filter by domain
    if (filters.domains.length > 0) {
      nodes = nodes.filter((n) => filters.domains.includes(n.domain));
    }

    // Filter by status
    if (filters.statuses.length > 0) {
      nodes = nodes.filter((n) => filters.statuses.includes(n.status));
    }

    // Filter by search query
    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      nodes = nodes.filter(
        (n) =>
          n.label.toLowerCase().includes(query) ||
          n.slug.toLowerCase().includes(query) ||
          n.description?.toLowerCase().includes(query)
      );
    }

    // Filter ghost nodes if needed
    if (!filters.showGhostNodes) {
      nodes = nodes.filter((n) => !n.metadata.isGhost);
    }

    // Filter edges to only include visible nodes
    const nodeIds = new Set(nodes.map((n) => n.id));
    edges = edges.filter((e) => nodeIds.has(e.from) && nodeIds.has(e.to));

    return { nodes, edges, clusters: graphData.clusters };
  }, [graphData, filters]);

  // Calculate storyboard layout positions (left-to-right based on dependencies)
  const layoutOverrides = useMemo(() => {
    const overrides: Record<string, [number, number, number]> = {};
    const nodes = filteredData.nodes;
    const edges = filteredData.edges;

    // Build adjacency for dependency traversal
    const outgoing = new Map<string, string[]>();
    const incoming = new Map<string, string[]>();
    for (const e of edges) {
      if (!outgoing.has(e.from)) outgoing.set(e.from, []);
      outgoing.get(e.from)!.push(e.to);
      if (!incoming.has(e.to)) incoming.set(e.to, []);
      incoming.get(e.to)!.push(e.from);
    }

    // Calculate depth (distance from root nodes) using BFS
    const depth = new Map<string, number>();
    const roots = nodes.filter((n) => !incoming.has(n.id) || incoming.get(n.id)!.length === 0);

    // If no clear roots, use all quest nodes as potential roots
    const startNodes = roots.length > 0 ? roots : nodes.filter((n) => n.nodeType === "quest");

    const queue: { id: string; d: number }[] = startNodes.map((n) => ({ id: n.id, d: 0 }));
    while (queue.length > 0) {
      const { id, d } = queue.shift()!;
      if (depth.has(id)) continue;
      depth.set(id, d);
      for (const next of outgoing.get(id) ?? []) {
        if (!depth.has(next)) {
          queue.push({ id: next, d: d + 1 });
        }
      }
    }

    // Assign depth 0 to any unvisited nodes (disconnected)
    for (const n of nodes) {
      if (!depth.has(n.id)) depth.set(n.id, 0);
    }

    // Group nodes by depth for vertical spreading
    const byDepth = new Map<number, string[]>();
    for (const [id, d] of depth) {
      if (!byDepth.has(d)) byDepth.set(d, []);
      byDepth.get(d)!.push(id);
    }

    // Assign positions: X = depth * spacing, Y = spread within depth
    const xSpacing = 8;
    const ySpacing = 5;
    for (const [d, ids] of byDepth) {
      const count = ids.length;
      const yOffset = ((count - 1) * ySpacing) / 2;
      ids.forEach((id, i) => {
        overrides[id] = [d * xSpacing, i * ySpacing - yOffset, 0];
      });
    }

    return overrides;
  }, [filteredData]);

  // Transform to NeuronWeb format
  const neuronData = useMemo(() => {
    return {
      nodes: filteredData.nodes.map((n) => ({
        id: n.id,
        slug: n.slug,
        label: n.label,
        domain: n.domain, // Use category for quests, nodeType for others
        status: n.status,
        summary: n.summary || n.description || "",
        description: n.description || "",
        metadata: n.metadata,
        connectionCount: n.connectionCount,
        createdAt: n.createdAt,
        updatedAt: n.updatedAt,
        tier: (n.status === "draft" ? "tertiary" : n.status === "active" ? "primary" : "secondary") as "primary" | "secondary" | "tertiary",
        positionOverride: layoutOverrides[n.id] || null,
      })),
      edges: filteredData.edges.map((e) => ({
        id: e.id,
        from: e.from,
        to: e.to,
        fromNodeId: e.from,
        toNodeId: e.to,
        relationshipType: e.relationshipType,
        label: e.label || e.relationshipType,
        strength: e.strength,
        metadata: e.metadata || {},
      })),
      clusters: filteredData.clusters.map((c) => ({
        id: c.id,
        label: c.label,
        nodeIds: c.nodeIds,
        color: c.color,
        position: c.position,
      })),
    };
  }, [filteredData, layoutOverrides]);

  // Selected node details
  const selectedNode = useMemo(() => {
    return graphData.nodes.find((n) => n.id === selectedNodeId) || null;
  }, [graphData.nodes, selectedNodeId]);

  // Get connected nodes for selected node
  const connectedNodes = useMemo(() => {
    if (!selectedNodeId) return { incoming: [], outgoing: [] };

    const incoming = graphData.edges
      .filter((e) => e.to === selectedNodeId)
      .map((e) => ({
        edge: e,
        node: graphData.nodes.find((n) => n.id === e.from),
      }))
      .filter((x) => x.node);

    const outgoing = graphData.edges
      .filter((e) => e.from === selectedNodeId)
      .map((e) => ({
        edge: e,
        node: graphData.nodes.find((n) => n.id === e.to),
      }))
      .filter((x) => x.node);

    return { incoming, outgoing };
  }, [selectedNodeId, graphData]);

  // Unique domains for filter
  const availableDomains = useMemo(() => {
    return [...new Set(graphData.nodes.map((n) => n.domain))].sort();
  }, [graphData.nodes]);

  // =============================================================================
  // Handlers
  // =============================================================================

  const handleNodeClick = useCallback((node: { id: string; slug?: string }) => {
    setSelectedNodeId(node.id);
    setDetailTab("overview");
  }, []);

  const handleGenerateAI = useCallback(
    async (type: AIGenerationType) => {
      if (!selectedNodeId && type !== "find_gaps" && type !== "infer_edges") {
        return;
      }

      setIsGenerating(true);
      try {
        const result = await generateSuggestions({
          type,
          context: {
            questId: selectedNodeId || undefined,
            questLabel: selectedNode?.label,
            questDescription: selectedNode?.description,
            questType: selectedNode?.nodeType,
            nodeIds: selectedNodeId ? [selectedNodeId] : graphData.nodes.map((n) => n.id),
            storyArc: selectedNode?.domain,
            // Include connected nodes for context
            connectedNodes: graphData.edges
              .filter((e) => e.from === selectedNodeId || e.to === selectedNodeId)
              .map((e) => {
                const otherId = e.from === selectedNodeId ? e.to : e.from;
                const otherNode = graphData.nodes.find((n) => n.id === otherId);
                return otherNode ? `${otherNode.label} (${e.relationshipType})` : null;
              })
              .filter(Boolean) as string[],
          },
        });

        console.log("[Quest Forge] AI result:", result);

        // Save new suggestions to database
        const dbRecords = result.suggestions.map((s) => toDbRecord(s, selectedNodeId || undefined));
        try {
          const saveResult = await batchUpsertForgeSuggestions(dbRecords);
          if (saveResult.ok) {
            console.log("[Quest Forge] Saved suggestions to database");
          } else {
            console.error("[Quest Forge] Failed to save suggestions:", saveResult.error);
          }
        } catch (err) {
          console.error("[Quest Forge] Error saving suggestions:", err);
        }

        setSuggestions((prev) => [...prev, ...result.suggestions]);
      } catch (err) {
        console.error("AI generation failed:", err);
      } finally {
        setIsGenerating(false);
      }
    },
    [selectedNodeId, selectedNode, graphData.nodes, graphData.edges]
  );

  const handleApproveSuggestion = useCallback(
    async (suggestion: ForgeSuggestion) => {
      const result = approveSuggestion(suggestion, {
        nodes: graphData.nodes,
        edges: graphData.edges,
      });

      // Find new nodes and edges
      const newNodes = result.nodes.filter(
        (n) => !graphData.nodes.find((existing) => existing.id === n.id)
      );
      const newEdges = result.edges.filter(
        (e) => !graphData.edges.find((existing) => existing.id === e.id)
      );

      // Add ghost nodes with their connecting edges for tree layout
      for (const node of newNodes) {
        const nodeEdges = newEdges.filter(
          (e) => e.from === node.id || e.to === node.id
        );
        addGhostNode(node, nodeEdges);
      }

      // Add remaining edges (e.g., inferred edges between existing nodes)
      const remainingEdges = newEdges.filter(
        (e) => !newNodes.some((n) => e.from === n.id || e.to === n.id)
      );
      if (remainingEdges.length > 0) {
        addEdges(remainingEdges);
      }

      // Update suggestion status in database
      try {
        const dbResult = await updateForgeSuggestionStatus(suggestion.id, "approved");
        if (!dbResult.ok) {
          console.error("[Quest Forge] Failed to update suggestion status:", dbResult.error);
        }
      } catch (err) {
        console.error("[Quest Forge] Error updating suggestion status:", err);
      }

      // Update local state
      setSuggestions((prev) =>
        prev.map((s) =>
          s.id === suggestion.id ? { ...s, status: "approved", reviewedAt: new Date().toISOString() } : s
        )
      );
    },
    [graphData, addGhostNode, addEdges]
  );

  const handleRejectSuggestion = useCallback(async (suggestion: ForgeSuggestion) => {
    // Update suggestion status in database
    try {
      const dbResult = await updateForgeSuggestionStatus(suggestion.id, "rejected");
      if (!dbResult.ok) {
        console.error("[Quest Forge] Failed to update suggestion status:", dbResult.error);
      }
    } catch (err) {
      console.error("[Quest Forge] Error updating suggestion status:", err);
    }

    // Update local state
    setSuggestions((prev) =>
      prev.map((s) => (s.id === suggestion.id ? rejectSuggestion(s) : s))
    );
  }, []);

  const handleExport = useCallback(
    (format: ExportFormat) => {
      const result = exportGraph(graphData, {
        format,
        includeMetadata: true,
        includeEmbeddings: false,
      });
      downloadExport(result);
      setShowExportModal(false);
    },
    [graphData]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape to deselect
      if (e.key === "Escape") {
        setSelectedNodeId(null);
      }
      // R to refresh
      if (e.key === "r" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        refresh();
      }
      // E for export
      if (e.key === "e" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setShowExportModal(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [refresh]);

  // =============================================================================
  // Render
  // =============================================================================

  if (isLoading) {
    return (
      <div className="quest-forge quest-forge--loading">
        <div className="quest-forge__loader">
          <div className="quest-forge__spinner" />
          <p>Loading quest graph...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="quest-forge quest-forge--error">
        <div className="quest-forge__error-content">
          <h2>Failed to load quest data</h2>
          <p>{error}</p>
          <button onClick={refresh}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="quest-forge">
      {/* Header */}
      <header className="quest-forge__header">
        <div className="quest-forge__title">
          <h1>Quest Forge</h1>
          <span className="quest-forge__subtitle">Narrative Builder</span>
        </div>

        <div className="quest-forge__stats">
          <span>
            {filteredData.nodes.length}/{graphData.nodes.length} nodes
          </span>
          <span>{filteredData.edges.length} edges</span>
          <span>{graphData.clusters.length} clusters</span>
        </div>

        <div className="quest-forge__actions">
          {Object.keys(positionOverrides).length > 0 && (
            <button
              className="quest-forge__btn quest-forge__btn--text"
              onClick={() => {
                setPositionOverrides({});
                localStorage.removeItem("quest-forge-positions");
              }}
              title="Reset node positions to default"
            >
              Reset Layout
            </button>
          )}
          <button
            className="quest-forge__btn quest-forge__btn--secondary"
            onClick={refresh}
            title="Refresh (Cmd+R)"
          >
            Refresh
          </button>
          <button
            className="quest-forge__btn quest-forge__btn--primary"
            onClick={() => setShowExportModal(true)}
            title="Export (Cmd+E)"
          >
            Export
          </button>
          <button
            className="quest-forge__help-btn"
            onClick={() => setShowHelp(!showHelp)}
            title="Help"
            aria-label="Show help"
          >
            ?
          </button>
        </div>
      </header>

      {/* Help Popup */}
      {showHelp && (
        <div className="quest-forge__help-popup">
          <div className="quest-forge__help-header">
            <h3>Quest Forge Controls</h3>
            <button
              className="quest-forge__close"
              onClick={() => setShowHelp(false)}
              aria-label="Close help"
            >
              ×
            </button>
          </div>
          <div className="quest-forge__help-content">
            <div className="quest-forge__help-section">
              <h4>Camera Controls</h4>
              <ul>
                <li><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Pan the view</li>
                <li><kbd>Q</kbd> Zoom out</li>
                <li><kbd>E</kbd> Zoom in</li>
                <li><kbd>Scroll wheel</kbd> Zoom in/out</li>
              </ul>
            </div>
            <div className="quest-forge__help-section">
              <h4>Node Interaction</h4>
              <ul>
                <li><kbd>Click</kbd> Select node and view details</li>
                <li><kbd>Shift</kbd> + <kbd>Drag</kbd> Reposition node (saved automatically)</li>
                <li><kbd>Arrow keys</kbd> Navigate between nodes</li>
                <li><kbd>Escape</kbd> Deselect node</li>
              </ul>
            </div>
            <div className="quest-forge__help-section">
              <h4>Shortcuts</h4>
              <ul>
                <li><kbd>Cmd/Ctrl + R</kbd> Refresh data</li>
                <li><kbd>Cmd/Ctrl + E</kbd> Export graph</li>
              </ul>
            </div>
            <div className="quest-forge__help-section">
              <h4>Filters</h4>
              <p>Use the left sidebar to filter by node type, domain, or search for specific nodes.</p>
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="quest-forge__main">
        {/* Sidebar - Filters */}
        <aside className="quest-forge__sidebar">
          <div className="quest-forge__filter-section">
            <h3>Search</h3>
            <input
              type="text"
              placeholder="Search nodes..."
              value={filters.searchQuery}
              onChange={(e) => setFilters((f) => ({ ...f, searchQuery: e.target.value }))}
              className="quest-forge__search"
            />
          </div>

          <div className="quest-forge__filter-section">
            <h3>Node Types</h3>
            <div className="quest-forge__filter-chips">
              {(["quest", "character", "location", "story_arc", "item", "faction"] as const).map(
                (type) => (
                  <button
                    key={type}
                    className={`quest-forge__chip ${
                      filters.nodeTypes.includes(type) ? "quest-forge__chip--active" : ""
                    }`}
                    onClick={() =>
                      setFilters((f) => ({
                        ...f,
                        nodeTypes: f.nodeTypes.includes(type)
                          ? f.nodeTypes.filter((t) => t !== type)
                          : [...f.nodeTypes, type],
                      }))
                    }
                    style={{
                      borderColor: filters.nodeTypes.includes(type) ? DOMAIN_COLORS[type] : undefined,
                      backgroundColor: filters.nodeTypes.includes(type)
                        ? `${DOMAIN_COLORS[type]}22`
                        : undefined,
                    }}
                  >
                    {type.replace("_", " ")}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="quest-forge__filter-section">
            <h3>Domains</h3>
            <div className="quest-forge__filter-chips">
              {availableDomains.map((domain) => (
                <button
                  key={domain}
                  className={`quest-forge__chip ${
                    filters.domains.includes(domain) ? "quest-forge__chip--active" : ""
                  }`}
                  onClick={() =>
                    setFilters((f) => ({
                      ...f,
                      domains: f.domains.includes(domain)
                        ? f.domains.filter((d) => d !== domain)
                        : [...f.domains, domain],
                    }))
                  }
                >
                  {domain}
                </button>
              ))}
            </div>
          </div>

          <div className="quest-forge__filter-section">
            <h3>Options</h3>
            <label className="quest-forge__toggle">
              <input
                type="checkbox"
                checked={filters.showGhostNodes}
                onChange={(e) => setFilters((f) => ({ ...f, showGhostNodes: e.target.checked }))}
              />
              Show draft nodes
            </label>
            <label className="quest-forge__toggle">
              <input
                type="checkbox"
                checked={filters.showSuggestions}
                onChange={(e) => setFilters((f) => ({ ...f, showSuggestions: e.target.checked }))}
              />
              Show AI suggestions
            </label>
          </div>

          {filters.nodeTypes.length > 0 || filters.domains.length > 0 ? (
            <button
              className="quest-forge__btn quest-forge__btn--text"
              onClick={() =>
                setFilters({
                  nodeTypes: [],
                  domains: [],
                  statuses: [],
                  searchQuery: "",
                  showSuggestions: true,
                  showGhostNodes: true,
                })
              }
            >
              Clear all filters
            </button>
          ) : null}
        </aside>

        {/* Graph View - Tree layout, rotation locked */}
        <div
          className="quest-forge__graph-container"
          onContextMenu={(e) => e.preventDefault()}
          onMouseDown={(e) => { if (e.button === 1 || e.button === 2) e.preventDefault(); }}
        >
          {viewMode === "graph" && (
            <NeuronWeb
              key={`tree-2d-${neuronData.nodes.length}-${neuronData.edges.length}`}
              graphData={{
                nodes: neuronData.nodes,
                edges: neuronData.edges,
                clusters: [], // Hide cluster polygons
              }}
              onNodeClick={handleNodeClick}
              focusNodeSlug={selectedNodeId}
              layout={{
                mode: "tree",
                tree: {
                  direction: "right",
                  horizontalSpacing: 2,
                  verticalSpacing: 1.5,
                },
                overrides: positionOverrides,
              }}
              draggable={{
                enabled: true,
                constrainToPlane: "xy",
              }}
              onNodeDragEnd={handleNodeDragEnd}
              keyboardControls={{
                enabled: true,
                panSpeed: 1.5,
                zoomSpeed: 1.2,
              }}
              cameraFit={{
                enabled: true,
                mode: "once",
                viewportFraction: 0.85,
                padding: 0.1,
              }}
              clickZoom={{
                enabled: false,
              }}
              rendering={{
                animations: {
                  enableCameraTween: false,
                },
                nodes: {
                  size: { value: 0.8 },
                  hover: {
                    scale: 1.3,
                  },
                },
                edges: {
                  width: { value: 1 },
                },
                resolvers: {
                  getNodeStyle: (node) => ({
                    color: DOMAIN_COLORS[node.domain] || DOMAIN_COLORS.quest,
                  }),
                },
              }}
              density={{
                spread: 0.5,
              }}
              theme={{
                colors: {
                  background: "#0a0a12",
                  edgeDefault: "#334155",
                  edgeActive: "#00d4ff",
                  labelText: "#e2e8f0",
                  labelBackground: "rgba(10, 10, 18, 0.9)",
                },
                effects: {
                  starfieldEnabled: false,
                  autoRotateEnabled: false,
                  ambientMotionEnabled: false,
                  glowEnabled: true,
                  glowIntensity: 0.4,
                  bloomEnabled: true,
                  bloomStrength: 0.3,
                  bloomRadius: 0.5,
                  bloomThreshold: 0.8,
                },
              }}
              domainColors={DOMAIN_COLORS}
              fullHeight
            />
          )}

          {viewMode === "list" && (
            <div className="quest-forge__list">
              {filteredData.nodes.map((node) => (
                <div
                  key={node.id}
                  className={`quest-forge__list-item ${
                    selectedNodeId === node.id ? "quest-forge__list-item--selected" : ""
                  }`}
                  onClick={() => handleNodeClick({ id: node.id })}
                >
                  <span
                    className="quest-forge__list-type"
                    style={{ backgroundColor: DOMAIN_COLORS[node.nodeType] }}
                  >
                    {node.nodeType}
                  </span>
                  <span className="quest-forge__list-label">{node.label}</span>
                  <span className="quest-forge__list-domain">{node.domain}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detail Panel */}
        {selectedNode && (
          <aside className="quest-forge__detail">
            <div className="quest-forge__detail-header">
              <h2>{selectedNode.label}</h2>
              <button
                className="quest-forge__close"
                onClick={() => setSelectedNodeId(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="quest-forge__detail-tabs">
              {(["overview", "connections", "history", "ai"] as const).map((tab) => (
                <button
                  key={tab}
                  className={`quest-forge__tab ${detailTab === tab ? "quest-forge__tab--active" : ""}`}
                  onClick={() => setDetailTab(tab)}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>

            <div className="quest-forge__detail-content">
              {detailTab === "overview" && (
                <div className="quest-forge__overview">
                  <div className="quest-forge__meta">
                    <span className="quest-forge__meta-label">Type</span>
                    <span
                      className="quest-forge__meta-value quest-forge__badge"
                      style={{ backgroundColor: DOMAIN_COLORS[selectedNode.nodeType] }}
                    >
                      {selectedNode.nodeType}
                    </span>
                  </div>
                  <div className="quest-forge__meta">
                    <span className="quest-forge__meta-label">Domain</span>
                    <span className="quest-forge__meta-value">{selectedNode.domain}</span>
                  </div>
                  <div className="quest-forge__meta">
                    <span className="quest-forge__meta-label">Status</span>
                    <span
                      className="quest-forge__meta-value quest-forge__badge"
                      style={{ backgroundColor: STATUS_COLORS[selectedNode.status] }}
                    >
                      {selectedNode.status}
                    </span>
                  </div>
                  <div className="quest-forge__meta">
                    <span className="quest-forge__meta-label">ID</span>
                    <code className="quest-forge__meta-value">{selectedNode.slug}</code>
                  </div>
                  {selectedNode.description && (
                    <div className="quest-forge__description">
                      <h4>Description</h4>
                      <p>{selectedNode.description}</p>
                    </div>
                  )}
                  {selectedNode.metadata && Object.keys(selectedNode.metadata).length > 0 && (
                    <div className="quest-forge__metadata">
                      <h4>Metadata</h4>
                      <pre>{JSON.stringify(selectedNode.metadata, null, 2)}</pre>
                    </div>
                  )}
                </div>
              )}

              {detailTab === "connections" && (
                <div className="quest-forge__connections">
                  <h4>Incoming ({connectedNodes.incoming.length})</h4>
                  {connectedNodes.incoming.map(({ edge, node }) => (
                    <div
                      key={edge.id}
                      className="quest-forge__connection"
                      onClick={() => node && handleNodeClick({ id: node.id })}
                    >
                      <span className="quest-forge__connection-label">{node?.label}</span>
                      <span className="quest-forge__connection-type">{edge.relationshipType}</span>
                    </div>
                  ))}

                  <h4>Outgoing ({connectedNodes.outgoing.length})</h4>
                  {connectedNodes.outgoing.map(({ edge, node }) => (
                    <div
                      key={edge.id}
                      className="quest-forge__connection"
                      onClick={() => node && handleNodeClick({ id: node.id })}
                    >
                      <span className="quest-forge__connection-label">{node?.label}</span>
                      <span className="quest-forge__connection-type">{edge.relationshipType}</span>
                    </div>
                  ))}
                </div>
              )}

              {detailTab === "history" && (
                <div className="quest-forge__history">
                  <div className="quest-forge__meta">
                    <span className="quest-forge__meta-label">Created</span>
                    <span className="quest-forge__meta-value">
                      {new Date(selectedNode.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="quest-forge__meta">
                    <span className="quest-forge__meta-label">Updated</span>
                    <span className="quest-forge__meta-value">
                      {new Date(selectedNode.updatedAt).toLocaleString()}
                    </span>
                  </div>
                  {selectedNode.metadata.aiGenerated && (
                    <>
                      <div className="quest-forge__meta">
                        <span className="quest-forge__meta-label">AI Generated</span>
                        <span className="quest-forge__meta-value">Yes</span>
                      </div>
                      <div className="quest-forge__meta">
                        <span className="quest-forge__meta-label">Model</span>
                        <span className="quest-forge__meta-value">
                          {selectedNode.metadata.aiModel}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}

              {detailTab === "ai" && (
                <div className="quest-forge__ai">
                  <div className="quest-forge__ai-config">
                    <label>OpenAI API Key</label>
                    <input
                      type="password"
                      placeholder="sk-..."
                      value={aiApiKey}
                      onChange={(e) => setAiApiKey(e.target.value)}
                    />
                    <small>Optional. Mock data used if not provided.</small>
                  </div>

                  <div className="quest-forge__ai-actions">
                    <h4>Generate</h4>
                    <button
                      className="quest-forge__btn"
                      onClick={() => handleGenerateAI("suggest_branch")}
                      disabled={isGenerating}
                    >
                      {isGenerating ? "Generating..." : "Suggest Branches"}
                    </button>
                    <button
                      className="quest-forge__btn"
                      onClick={() => handleGenerateAI("find_gaps")}
                      disabled={isGenerating}
                    >
                      Find Narrative Gaps
                    </button>
                    <button
                      className="quest-forge__btn"
                      onClick={() => handleGenerateAI("infer_edges")}
                      disabled={isGenerating}
                    >
                      Infer Connections
                    </button>
                  </div>

                  {suggestions.length > 0 && (
                    <div className="quest-forge__suggestions">
                      <h4>Suggestions ({suggestions.filter((s) => s.status === "pending").length})</h4>
                      {suggestions
                        .filter((s) => s.status === "pending")
                        .map((suggestion) => (
                          <div key={suggestion.id} className="quest-forge__suggestion quest-forge__suggestion--expanded">
                            <div className="quest-forge__suggestion-header">
                              <span className="quest-forge__suggestion-type">{suggestion.type}</span>
                              <span className="quest-forge__suggestion-confidence">
                                {Math.round(suggestion.confidence * 100)}%
                              </span>
                            </div>

                            {/* Title */}
                            <h5 className="quest-forge__suggestion-title">
                              {suggestion.payload.node?.label || "Untitled"}
                            </h5>

                            {/* Full Description */}
                            {suggestion.payload.node?.description && (
                              <p className="quest-forge__suggestion-description">
                                {suggestion.payload.node.description}
                              </p>
                            )}

                            {/* Metadata tags */}
                            <div className="quest-forge__suggestion-meta">
                              {suggestion.payload.node?.archetype && (
                                <span className="quest-forge__suggestion-tag">
                                  {suggestion.payload.node.archetype}
                                </span>
                              )}
                              {suggestion.payload.node?.connection_type && (
                                <span className="quest-forge__suggestion-tag">
                                  {suggestion.payload.node.connection_type}
                                </span>
                              )}
                              <span className="quest-forge__suggestion-tag quest-forge__suggestion-tag--model">
                                {suggestion.aiModel}
                              </span>
                            </div>

                            {/* AI Reasoning */}
                            {suggestion.reasoning && (
                              <div className="quest-forge__suggestion-reasoning">
                                <strong>AI Reasoning:</strong> {suggestion.reasoning}
                              </div>
                            )}

                            <div className="quest-forge__suggestion-actions">
                              <button
                                className="quest-forge__btn quest-forge__btn--approve"
                                onClick={() => handleApproveSuggestion(suggestion)}
                              >
                                Approve
                              </button>
                              <button
                                className="quest-forge__btn quest-forge__btn--reject"
                                onClick={() => handleRejectSuggestion(suggestion)}
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* View mode toggle */}
      <div className="quest-forge__view-toggle">
        <button
          className={`quest-forge__view-btn ${viewMode === "graph" ? "quest-forge__view-btn--active" : ""}`}
          onClick={() => setViewMode("graph")}
        >
          Graph
        </button>
        <button
          className={`quest-forge__view-btn ${viewMode === "list" ? "quest-forge__view-btn--active" : ""}`}
          onClick={() => setViewMode("list")}
        >
          List
        </button>
      </div>

      {/* Export Modal */}
      {showExportModal && (
        <div className="quest-forge__modal-overlay" onClick={() => setShowExportModal(false)}>
          <div className="quest-forge__modal" onClick={(e) => e.stopPropagation()}>
            <h2>Export Quest Graph</h2>
            <p>Choose an export format:</p>
            <div className="quest-forge__export-options">
              <button
                className="quest-forge__export-btn"
                onClick={() => handleExport("json")}
              >
                <span className="quest-forge__export-icon">{ }</span>
                <span className="quest-forge__export-label">JSON</span>
                <small>Full data with metadata</small>
              </button>
              <button
                className="quest-forge__export-btn"
                onClick={() => handleExport("markdown")}
              >
                <span className="quest-forge__export-icon">#</span>
                <span className="quest-forge__export-label">Markdown</span>
                <small>Human-readable docs</small>
              </button>
              <button
                className="quest-forge__export-btn"
                onClick={() => handleExport("mermaid")}
              >
                <span className="quest-forge__export-icon">◇</span>
                <span className="quest-forge__export-label">Mermaid</span>
                <small>Flowchart diagram</small>
              </button>
              <button
                className="quest-forge__export-btn"
                onClick={() => handleExport("agent")}
              >
                <span className="quest-forge__export-icon">⚙</span>
                <span className="quest-forge__export-label">Agent</span>
                <small>For coding agents</small>
              </button>
            </div>
            <button
              className="quest-forge__btn quest-forge__btn--text"
              onClick={() => setShowExportModal(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default QuestForgeScreen;
