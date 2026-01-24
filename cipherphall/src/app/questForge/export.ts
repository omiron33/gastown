/**
 * Quest Forge Export Utilities
 * Export quest graph data in various formats for documentation and agent consumption
 */

import type {
  ForgeGraphData,
  ForgeNode,
  ForgeEdge,
  ForgeCluster,
  ExportFormat,
  ExportOptions,
  ExportResult,
} from "./types";

// =============================================================================
// Export Functions
// =============================================================================

export function exportGraph(
  data: ForgeGraphData,
  options: ExportOptions
): ExportResult {
  // Filter nodes if needed
  let nodes = data.nodes;
  let edges = data.edges;

  if (options.filterByStatus && options.filterByStatus.length > 0) {
    nodes = nodes.filter((n) => options.filterByStatus!.includes(n.status));
    const nodeIds = new Set(nodes.map((n) => n.id));
    edges = edges.filter((e) => nodeIds.has(e.from) && nodeIds.has(e.to));
  }

  if (options.filterByDomain && options.filterByDomain.length > 0) {
    nodes = nodes.filter((n) => options.filterByDomain!.includes(n.domain));
    const nodeIds = new Set(nodes.map((n) => n.id));
    edges = edges.filter((e) => nodeIds.has(e.from) && nodeIds.has(e.to));
  }

  const filteredData = { nodes, edges, clusters: data.clusters };

  switch (options.format) {
    case "json":
      return exportAsJSON(filteredData, options);
    case "markdown":
      return exportAsMarkdown(filteredData, options);
    case "mermaid":
      return exportAsMermaid(filteredData);
    case "agent":
      return exportForAgent(filteredData);
    default:
      return exportAsJSON(filteredData, options);
  }
}

// =============================================================================
// JSON Export
// =============================================================================

function exportAsJSON(
  data: ForgeGraphData,
  options: ExportOptions
): ExportResult {
  const exportData = {
    version: "1.0.0",
    exportedAt: new Date().toISOString(),
    stats: {
      nodeCount: data.nodes.length,
      edgeCount: data.edges.length,
      clusterCount: data.clusters.length,
    },
    nodes: data.nodes.map((n) => ({
      id: n.id,
      slug: n.slug,
      label: n.label,
      nodeType: n.nodeType,
      domain: n.domain,
      status: n.status,
      description: n.description,
      connectionCount: n.connectionCount,
      ...(options.includeMetadata ? { metadata: n.metadata } : {}),
      ...(options.includeEmbeddings && n.embedding ? { embedding: n.embedding } : {}),
    })),
    edges: data.edges.map((e) => ({
      id: e.id,
      from: e.from,
      to: e.to,
      type: e.relationshipType,
      strength: e.strength,
      ...(options.includeMetadata && e.metadata ? { metadata: e.metadata } : {}),
    })),
    clusters: data.clusters.map((c) => ({
      id: c.id,
      label: c.label,
      nodeIds: c.nodeIds,
    })),
  };

  return {
    content: JSON.stringify(exportData, null, 2),
    filename: `quest-forge-export-${Date.now()}.json`,
    mimeType: "application/json",
  };
}

// =============================================================================
// Markdown Export
// =============================================================================

function exportAsMarkdown(
  data: ForgeGraphData,
  options: ExportOptions
): ExportResult {
  const lines: string[] = [];

  lines.push("# Quest Forge Export");
  lines.push("");
  lines.push(`*Exported: ${new Date().toISOString()}*`);
  lines.push("");
  lines.push("## Statistics");
  lines.push("");
  lines.push(`- **Nodes:** ${data.nodes.length}`);
  lines.push(`- **Edges:** ${data.edges.length}`);
  lines.push(`- **Clusters:** ${data.clusters.length}`);
  lines.push("");

  // Group nodes by type
  const nodesByType = new Map<string, ForgeNode[]>();
  for (const node of data.nodes) {
    const list = nodesByType.get(node.nodeType) || [];
    list.push(node);
    nodesByType.set(node.nodeType, list);
  }

  lines.push("## Nodes by Type");
  lines.push("");

  for (const [type, nodes] of nodesByType) {
    lines.push(`### ${capitalize(type)}s (${nodes.length})`);
    lines.push("");

    for (const node of nodes) {
      lines.push(`#### ${node.label}`);
      lines.push("");
      lines.push(`- **ID:** \`${node.slug}\``);
      lines.push(`- **Domain:** ${node.domain}`);
      lines.push(`- **Status:** ${node.status}`);
      if (node.description) {
        lines.push(`- **Description:** ${node.description}`);
      }
      lines.push(`- **Connections:** ${node.connectionCount}`);

      if (options.includeMetadata && Object.keys(node.metadata).length > 0) {
        lines.push("");
        lines.push("**Metadata:**");
        for (const [key, value] of Object.entries(node.metadata)) {
          if (value !== undefined && value !== null) {
            lines.push(`- ${key}: ${JSON.stringify(value)}`);
          }
        }
      }
      lines.push("");
    }
  }

  // Clusters
  if (data.clusters.length > 0) {
    lines.push("## Clusters");
    lines.push("");

    for (const cluster of data.clusters) {
      lines.push(`### ${cluster.label}`);
      lines.push("");
      lines.push(`- **ID:** \`${cluster.id}\``);
      lines.push(`- **Quests:** ${cluster.nodeIds.join(", ")}`);
      lines.push("");
    }
  }

  // Edge summary
  lines.push("## Relationships");
  lines.push("");

  const edgesByType = new Map<string, ForgeEdge[]>();
  for (const edge of data.edges) {
    const list = edgesByType.get(edge.relationshipType) || [];
    list.push(edge);
    edgesByType.set(edge.relationshipType, list);
  }

  for (const [type, edges] of edgesByType) {
    lines.push(`### ${capitalize(type)} (${edges.length})`);
    lines.push("");
    for (const edge of edges) {
      lines.push(`- \`${edge.from}\` → \`${edge.to}\``);
    }
    lines.push("");
  }

  return {
    content: lines.join("\n"),
    filename: `quest-forge-export-${Date.now()}.md`,
    mimeType: "text/markdown",
  };
}

// =============================================================================
// Mermaid Export
// =============================================================================

function exportAsMermaid(data: ForgeGraphData): ExportResult {
  const lines: string[] = [];

  lines.push("```mermaid");
  lines.push("flowchart TD");
  lines.push("");

  // Define nodes with styling
  for (const node of data.nodes) {
    const shape = getNodeShape(node.nodeType);
    const sanitizedLabel = node.label.replace(/"/g, "'");
    lines.push(`    ${node.id}${shape[0]}"${sanitizedLabel}"${shape[1]}`);
  }

  lines.push("");

  // Define edges
  for (const edge of data.edges) {
    const arrow = getEdgeArrow(edge.relationshipType);
    const label = edge.label || edge.relationshipType;
    lines.push(`    ${edge.from} ${arrow}|${label}| ${edge.to}`);
  }

  lines.push("");

  // Add styling classes
  lines.push("    classDef quest fill:#3b82f6,stroke:#1d4ed8,color:#fff");
  lines.push("    classDef character fill:#f59e0b,stroke:#d97706,color:#fff");
  lines.push("    classDef location fill:#10b981,stroke:#059669,color:#fff");
  lines.push("    classDef story_arc fill:#8b5cf6,stroke:#7c3aed,color:#fff");
  lines.push("    classDef item fill:#ec4899,stroke:#db2777,color:#fff");
  lines.push("    classDef faction fill:#ef4444,stroke:#dc2626,color:#fff");

  // Assign classes
  for (const node of data.nodes) {
    lines.push(`    class ${node.id} ${node.nodeType}`);
  }

  lines.push("```");

  return {
    content: lines.join("\n"),
    filename: `quest-forge-diagram-${Date.now()}.md`,
    mimeType: "text/markdown",
  };
}

function getNodeShape(type: string): [string, string] {
  switch (type) {
    case "quest":
      return ["[", "]"];
    case "character":
      return ["((", "))"];
    case "location":
      return ["{", "}"];
    case "story_arc":
      return ["[[", "]]"];
    case "item":
      return ["(", ")"];
    case "faction":
      return [">", "]"];
    default:
      return ["[", "]"];
  }
}

function getEdgeArrow(type: string): string {
  switch (type) {
    case "unlocks":
      return "==>";
    case "requires":
      return "-..->";
    case "features":
      return "-->";
    case "belongs_to":
      return "---";
    case "branches_to":
      return "-.->";
    case "references":
      return "~~~";
    default:
      return "-->";
  }
}

// =============================================================================
// Agent Export (for coding agents)
// =============================================================================

function exportForAgent(data: ForgeGraphData): ExportResult {
  const agentData = {
    purpose: "Quest graph data for coding agent consumption",
    version: "1.0.0",
    exportedAt: new Date().toISOString(),

    // Flat list of quest IDs with dependencies
    questDependencies: data.nodes
      .filter((n) => n.nodeType === "quest")
      .map((quest) => ({
        id: quest.slug,
        title: quest.label,
        status: quest.status,
        requires: data.edges
          .filter((e) => e.to === quest.id && e.relationshipType === "requires")
          .map((e) => e.from),
        unlocks: data.edges
          .filter((e) => e.from === quest.id && e.relationshipType === "unlocks")
          .map((e) => e.to),
        characters: data.edges
          .filter((e) => e.from === quest.id && e.relationshipType === "features")
          .map((e) => e.to)
          .filter((id) => data.nodes.find((n) => n.id === id)?.nodeType === "character"),
      })),

    // Quest chains for sequential implementation
    chains: data.clusters.map((cluster) => ({
      id: cluster.id,
      name: cluster.label,
      quests: cluster.nodeIds,
    })),

    // Characters with quest appearances
    characters: data.nodes
      .filter((n) => n.nodeType === "character")
      .map((char) => ({
        id: char.slug,
        name: char.label,
        appearsIn: data.edges
          .filter((e) => e.to === char.id && e.relationshipType === "features")
          .map((e) => e.from),
      })),

    // Implementation order (topological sort of quest dependencies)
    suggestedImplementationOrder: getTopologicalOrder(data),
  };

  return {
    content: JSON.stringify(agentData, null, 2),
    filename: `quest-forge-agent-${Date.now()}.json`,
    mimeType: "application/json",
  };
}

// =============================================================================
// Utilities
// =============================================================================

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).replace(/_/g, " ");
}

function getTopologicalOrder(data: ForgeGraphData): string[] {
  const quests = data.nodes.filter((n) => n.nodeType === "quest");
  const questIds = new Set(quests.map((q) => q.id));

  // Build adjacency list for dependencies
  const inDegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();

  for (const quest of quests) {
    inDegree.set(quest.id, 0);
    adjacency.set(quest.id, []);
  }

  for (const edge of data.edges) {
    if (edge.relationshipType === "requires" && questIds.has(edge.from) && questIds.has(edge.to)) {
      // edge.from requires edge.to to be complete first
      // so edge.to must come before edge.from
      adjacency.get(edge.to)?.push(edge.from);
      inDegree.set(edge.from, (inDegree.get(edge.from) || 0) + 1);
    }
  }

  // Kahn's algorithm
  const queue: string[] = [];
  const result: string[] = [];

  for (const [id, degree] of inDegree) {
    if (degree === 0) {
      queue.push(id);
    }
  }

  while (queue.length > 0) {
    const current = queue.shift()!;
    result.push(current);

    for (const neighbor of adjacency.get(current) || []) {
      const newDegree = (inDegree.get(neighbor) || 0) - 1;
      inDegree.set(neighbor, newDegree);
      if (newDegree === 0) {
        queue.push(neighbor);
      }
    }
  }

  // If there's a cycle, just return what we have
  return result;
}

// =============================================================================
// Download Helper
// =============================================================================

export function downloadExport(result: ExportResult): void {
  const blob = new Blob([result.content], { type: result.mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = result.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
