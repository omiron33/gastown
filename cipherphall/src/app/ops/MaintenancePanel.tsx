// src/app/ops/MaintenancePanel.tsx
// Maintenance Panel - System health and data management
// Shows matrix stability, ledger stats, and cleanup tools

import React, { useState, useMemo } from "react";
import { useOps } from "./OpsContext";

// =============================================================================
// Types
// =============================================================================

interface HealthIndicator {
  name: string;
  status: "stable" | "warning" | "critical";
  value: string;
  detail?: string;
}

// =============================================================================
// Component
// =============================================================================

export function MaintenancePanel() {
  const { state, compactData, refreshOps } = useOps();
  const [isCompacting, setIsCompacting] = useState(false);
  const [lastCompact, setLastCompact] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Calculate health indicators
  const healthIndicators = useMemo((): HealthIndicator[] => {
    const indicators: HealthIndicator[] = [];

    // Matrix connection status
    indicators.push({
      name: "Matrix Link",
      status: state.error ? "critical" : "stable",
      value: state.error ? "UNSTABLE" : "ONLINE",
      detail: state.error || undefined,
    });

    // Queue health
    const queuedCount = state.queueStats?.queued ?? 0;
    const queueStatus = queuedCount > 20 ? "warning" : queuedCount > 50 ? "critical" : "stable";
    indicators.push({
      name: "Job Queue",
      status: queueStatus,
      value: `${queuedCount} pending`,
      detail: queuedCount > 20 ? "Queue backing up" : undefined,
    });

    // Runner pool
    const activeRunners = state.swarmStats?.currently_running ?? 0;
    const maxRunners = state.swarmStats?.max_concurrent ?? 5;
    const runnerUtilization = maxRunners > 0 ? (activeRunners / maxRunners) * 100 : 0;
    indicators.push({
      name: "Runner Pool",
      status: runnerUtilization > 90 ? "warning" : "stable",
      value: `${activeRunners}/${maxRunners} active`,
      detail: runnerUtilization > 90 ? "Near capacity" : undefined,
    });

    // Failed runs (last 24h based on jobs list)
    const recentFailed = state.jobs.filter(j => j.status === "failed").length;
    indicators.push({
      name: "Failure Rate",
      status: recentFailed > 5 ? "critical" : recentFailed > 2 ? "warning" : "stable",
      value: `${recentFailed} flatlined`,
      detail: recentFailed > 2 ? "Check job configs" : undefined,
    });

    // Provider status
    const onlineProviders = state.providers.filter(p => p.available).length;
    const totalProviders = state.providers.length;
    indicators.push({
      name: "Fixers",
      status: onlineProviders === 0 ? "critical" : onlineProviders < totalProviders ? "warning" : "stable",
      value: `${onlineProviders}/${totalProviders} online`,
    });

    return indicators;
  }, [state]);

  // Overall system health
  const systemHealth = useMemo(() => {
    const criticalCount = healthIndicators.filter(h => h.status === "critical").length;
    const warningCount = healthIndicators.filter(h => h.status === "warning").length;

    if (criticalCount > 0) return { status: "critical", label: "CRITICAL" };
    if (warningCount > 1) return { status: "warning", label: "DEGRADED" };
    if (warningCount === 1) return { status: "warning", label: "CAUTION" };
    return { status: "stable", label: "NOMINAL" };
  }, [healthIndicators]);

  // Run compact operation
  const handleCompact = async () => {
    setIsCompacting(true);
    setError(null);

    try {
      await compactData();
      setLastCompact(new Date());
      await refreshOps();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Compact failed");
    } finally {
      setIsCompacting(false);
    }
  };

  // Get status color
  const getStatusColor = (status: "stable" | "warning" | "critical") => {
    switch (status) {
      case "critical":
        return "var(--deck-ice, #ff0040)";
      case "warning":
        return "var(--deck-trace, #ff6600)";
      default:
        return "var(--deck-text, #00ff41)";
    }
  };

  // Get status icon
  const getStatusIcon = (status: "stable" | "warning" | "critical") => {
    switch (status) {
      case "critical":
        return "✗";
      case "warning":
        return "◐";
      default:
        return "◉";
    }
  };

  return (
    <div className="maintenance-panel">
      <div className="maintenance-panel__header">
        <div className="maintenance-panel__title">
          <span className="maintenance-panel__icon">⚙</span>
          <span>MATRIX HEALTH</span>
        </div>
        <div
          className="maintenance-panel__system-status"
          style={{ color: getStatusColor(systemHealth.status as any) }}
        >
          {systemHealth.label}
        </div>
      </div>

      {/* Health Indicators */}
      <div className="maintenance-panel__indicators">
        {healthIndicators.map((indicator, i) => (
          <div key={i} className="maintenance-panel__indicator">
            <span
              className="maintenance-panel__indicator-icon"
              style={{ color: getStatusColor(indicator.status) }}
            >
              {getStatusIcon(indicator.status)}
            </span>
            <div className="maintenance-panel__indicator-info">
              <span className="maintenance-panel__indicator-name">
                {indicator.name}
              </span>
              <span
                className="maintenance-panel__indicator-value"
                style={{ color: getStatusColor(indicator.status) }}
              >
                {indicator.value}
              </span>
            </div>
            {indicator.detail && (
              <span className="maintenance-panel__indicator-detail">
                {indicator.detail}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Maintenance Actions */}
      <div className="maintenance-panel__actions">
        <div className="maintenance-panel__action-group">
          <button
            className="maintenance-panel__action-btn"
            onClick={handleCompact}
            disabled={isCompacting}
            title="Compact ledger and archive old data"
          >
            {isCompacting ? "COMPACTING..." : "COMPACT LEDGER"}
          </button>
          <span className="maintenance-panel__action-hint">
            Archive completed runs
          </span>
        </div>
      </div>

      {/* Last Compact */}
      {lastCompact && (
        <div className="maintenance-panel__last-action">
          <span className="maintenance-panel__last-action-icon">✓</span>
          <span>
            Ledger compacted at {lastCompact.toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            })}
          </span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="maintenance-panel__error">
          <span className="maintenance-panel__error-icon">✗</span>
          <span>{error}</span>
        </div>
      )}

      {/* Stats Footer */}
      <div className="maintenance-panel__stats">
        <div className="maintenance-panel__stat">
          <span className="maintenance-panel__stat-label">Total Jobs</span>
          <span className="maintenance-panel__stat-value">{state.jobs.length}</span>
        </div>
        <div className="maintenance-panel__stat">
          <span className="maintenance-panel__stat-label">Completed</span>
          <span className="maintenance-panel__stat-value">
            {state.queueStats?.done ?? 0}
          </span>
        </div>
        <div className="maintenance-panel__stat">
          <span className="maintenance-panel__stat-label">Uptime</span>
          <span className="maintenance-panel__stat-value">
            {state.lastRefreshAt ? "Active" : "—"}
          </span>
        </div>
      </div>
    </div>
  );
}

export default MaintenancePanel;
