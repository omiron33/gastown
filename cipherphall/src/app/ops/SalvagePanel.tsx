// src/app/ops/SalvagePanel.tsx
// Salvage Panel - Street doc tools for abandoned run recovery
// Shows salvageable runs and provides one-click recovery

import React, { useState, useMemo } from "react";
import { useOps } from "./OpsContext";

// =============================================================================
// Types
// =============================================================================

interface SalvageResult {
  abandoned: number;
  restarted: number;
  total: number;
  timestamp: Date;
}

// =============================================================================
// Component
// =============================================================================

export function SalvagePanel() {
  const { state, runSalvage, refreshOps } = useOps();
  const [isRunning, setIsRunning] = useState(false);
  const [lastResult, setLastResult] = useState<SalvageResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Analyze jobs for salvage candidates
  const salvageAnalysis = useMemo(() => {
    const abandoned = state.jobs.filter(j => j.status === "abandoned");
    const failed = state.jobs.filter(j => j.status === "failed");
    const checkpointed = state.jobs.filter(
      j => j.status === "checkpointed" || (j.checkpoint_progress ?? 0) > 0
    );
    const stale = state.jobs.filter(j => {
      if (j.status !== "running") return false;
      // Use started_at or created_at since updated_at isn't available
      const startedAt = j.started_at ? new Date(j.started_at) : new Date(j.created_at);
      const staleThreshold = Date.now() - 10 * 60 * 1000; // 10 minutes
      return startedAt.getTime() < staleThreshold;
    });

    return {
      abandoned,
      failed,
      checkpointed,
      stale,
      total: abandoned.length + failed.length + stale.length,
      recoverable: abandoned.length + checkpointed.filter(j => j.status === "abandoned").length,
    };
  }, [state.jobs]);

  // Run salvage operation
  const handleSalvage = async () => {
    setIsRunning(true);
    setError(null);

    try {
      const result = await runSalvage();
      if (result) {
        setLastResult({
          abandoned: result.abandoned,
          restarted: result.restarted,
          total: result.total_actions,
          timestamp: new Date(),
        });
      }
      await refreshOps();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Salvage failed");
    } finally {
      setIsRunning(false);
    }
  };

  // Get status color
  const getStatusColor = (count: number, threshold: number = 1) => {
    if (count === 0) return "var(--deck-text, #00ff41)";
    if (count < threshold) return "var(--deck-trace, #ff6600)";
    return "var(--deck-ice, #ff0040)";
  };

  return (
    <div className="salvage-panel">
      <div className="salvage-panel__header">
        <div className="salvage-panel__title">
          <span className="salvage-panel__icon">⚕</span>
          <span>STREET DOC</span>
        </div>
        <button
          className="salvage-panel__action"
          onClick={handleSalvage}
          disabled={isRunning || salvageAnalysis.total === 0}
          title={salvageAnalysis.total === 0 ? "No runs need salvage" : "Run salvage recovery"}
        >
          {isRunning ? "SCANNING..." : "RUN SALVAGE"}
        </button>
      </div>

      {/* Analysis Grid */}
      <div className="salvage-panel__grid">
        <div className="salvage-panel__stat">
          <span className="salvage-panel__stat-label">Abandoned</span>
          <span
            className="salvage-panel__stat-value"
            style={{ color: getStatusColor(salvageAnalysis.abandoned.length) }}
          >
            {salvageAnalysis.abandoned.length}
          </span>
        </div>
        <div className="salvage-panel__stat">
          <span className="salvage-panel__stat-label">Flatlined</span>
          <span
            className="salvage-panel__stat-value"
            style={{ color: getStatusColor(salvageAnalysis.failed.length) }}
          >
            {salvageAnalysis.failed.length}
          </span>
        </div>
        <div className="salvage-panel__stat">
          <span className="salvage-panel__stat-label">Stale</span>
          <span
            className="salvage-panel__stat-value"
            style={{ color: getStatusColor(salvageAnalysis.stale.length) }}
          >
            {salvageAnalysis.stale.length}
          </span>
        </div>
        <div className="salvage-panel__stat">
          <span className="salvage-panel__stat-label">Cached</span>
          <span
            className="salvage-panel__stat-value"
            style={{ color: "var(--deck-cache, #bf00ff)" }}
          >
            {salvageAnalysis.checkpointed.length}
          </span>
        </div>
      </div>

      {/* Recoverable Summary */}
      <div className="salvage-panel__summary">
        <span className="salvage-panel__summary-label">Recoverable runs:</span>
        <span className="salvage-panel__summary-value">
          {salvageAnalysis.recoverable}
        </span>
      </div>

      {/* Last Result */}
      {lastResult && (
        <div className="salvage-panel__result">
          <span className="salvage-panel__result-icon">✓</span>
          <span className="salvage-panel__result-text">
            Salvage complete: {lastResult.restarted} restarted, {lastResult.abandoned} marked abandoned
          </span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="salvage-panel__error">
          <span className="salvage-panel__error-icon">✗</span>
          <span className="salvage-panel__error-text">{error}</span>
        </div>
      )}

      {/* Salvage Candidates List */}
      {salvageAnalysis.total > 0 && (
        <div className="salvage-panel__candidates">
          <div className="salvage-panel__candidates-header">
            <span>SALVAGE CANDIDATES</span>
          </div>
          <div className="salvage-panel__candidates-list">
            {salvageAnalysis.abandoned.slice(0, 3).map(job => (
              <div key={job.id} className="salvage-panel__candidate">
                <span className="salvage-panel__candidate-status">○</span>
                <span className="salvage-panel__candidate-id">
                  {job.id.slice(0, 8)}
                </span>
                <span className="salvage-panel__candidate-type">abandoned</span>
              </div>
            ))}
            {salvageAnalysis.stale.slice(0, 3).map(job => (
              <div key={job.id} className="salvage-panel__candidate">
                <span className="salvage-panel__candidate-status" style={{ color: "var(--deck-trace)" }}>◐</span>
                <span className="salvage-panel__candidate-id">
                  {job.id.slice(0, 8)}
                </span>
                <span className="salvage-panel__candidate-type">stale</span>
              </div>
            ))}
            {salvageAnalysis.total > 6 && (
              <div className="salvage-panel__candidate salvage-panel__candidate--more">
                +{salvageAnalysis.total - 6} more...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default SalvagePanel;
