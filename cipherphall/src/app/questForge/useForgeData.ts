/**
 * useForgeData Hook
 * Loads quest templates and transforms them to graph data
 */

import { useState, useEffect, useCallback } from "react";
import { questRegistry } from "../quests";
import type { ForgeGraphData, ForgeNode, ForgeEdge } from "./types";
import { transformQuestsToGraph } from "./transformer";

export interface UseForgeDataResult {
  graphData: ForgeGraphData;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  // Ghost node management
  addGhostNode: (node: ForgeNode, edges?: ForgeEdge[]) => void;
  removeGhostNode: (nodeId: string) => void;
  approveGhostNode: (nodeId: string) => void;
  addEdges: (edges: ForgeEdge[]) => void;
}

export function useForgeData(): UseForgeDataResult {
  const [graphData, setGraphData] = useState<ForgeGraphData>({
    nodes: [],
    edges: [],
    clusters: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Initialize the quest registry
      await questRegistry.initialize();

      // Get all templates and chains
      const templates = questRegistry.getAllTemplates();
      const chainIds = questRegistry.getAllChainIds();
      const chains = chainIds.map((id) => ({
        id,
        quests: questRegistry.getChain(id),
      }));

      // Transform to graph data
      const data = transformQuestsToGraph(templates, chains);
      setGraphData(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load quest data";
      setError(message);
      console.error("[useForgeData] Error loading quest data:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load on mount
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Ghost node management
  const addGhostNode = useCallback(
    (node: ForgeNode, edges: ForgeEdge[] = []) => {
      setGraphData((prev) => ({
        ...prev,
        nodes: [...prev.nodes, { ...node, status: "draft" }],
        edges: [...prev.edges, ...edges],
      }));
    },
    []
  );

  const removeGhostNode = useCallback((nodeId: string) => {
    setGraphData((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== nodeId),
      edges: prev.edges.filter((e) => e.from !== nodeId && e.to !== nodeId),
    }));
  }, []);

  const approveGhostNode = useCallback((nodeId: string) => {
    setGraphData((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              status: "default" as const,
              metadata: { ...n.metadata, isGhost: false },
            }
          : n
      ),
    }));
  }, []);

  const addEdges = useCallback((edges: ForgeEdge[]) => {
    setGraphData((prev) => ({
      ...prev,
      edges: [...prev.edges, ...edges],
    }));
  }, []);

  return {
    graphData,
    isLoading,
    error,
    refresh: loadData,
    addGhostNode,
    removeGhostNode,
    approveGhostNode,
    addEdges,
  };
}
