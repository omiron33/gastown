// src/app/ops/OperationsPanel.tsx
// Active operations panel - shows shadowruns in progress

import React from "react";
import { useOps, Operation, getThreatColor, getStatusIcon, getStatusColor } from "./OpsContext";

interface OperationCardProps {
  operation: Operation;
  expanded: boolean;
  onToggle: () => void;
}

function OperationCard({ operation, expanded, onToggle }: OperationCardProps) {
  const { state } = useOps();
  const threatColor = getThreatColor(operation.threatLevel);

  // Get jobs for this operation
  const jobs = state.jobs.filter(j => operation.jobIds.includes(j.id));

  const statusIcon = operation.status === "extracted" ? "✓" :
                     operation.status === "burned" ? "✗" :
                     operation.status === "active" ? "▶" : "○";

  const threatLabel = operation.threatLevel.replace("_", " ").toUpperCase();

  return (
    <div className={`ops-operation-card ops-operation-card--${operation.status}`}>
      <div className="ops-operation-card__header" onClick={onToggle}>
        <div className="ops-operation-card__status">
          <span className="ops-operation-card__icon">{expanded ? "▼" : "▶"}</span>
          <span className="ops-operation-card__codename">Op: {operation.codename}</span>
        </div>
        <div className="ops-operation-card__progress">
          <div className="ops-progress-bar">
            <div
              className="ops-progress-bar__fill"
              style={{ width: `${operation.progress}%` }}
            />
          </div>
          <span className="ops-progress-value">{Math.round(operation.progress)}%</span>
        </div>
      </div>

      {expanded && (
        <div className="ops-operation-card__body">
          <div className="ops-operation-card__threat">
            <span className="ops-threat-label">Threat:</span>
            <span className="ops-threat-bar">
              {["milk_run", "standard", "hot", "suicide"].map((level, i) => (
                <span
                  key={level}
                  className={`ops-threat-block ${i <= ["milk_run", "standard", "hot", "suicide"].indexOf(operation.threatLevel) ? "ops-threat-block--active" : ""}`}
                  style={{
                    backgroundColor: i <= ["milk_run", "standard", "hot", "suicide"].indexOf(operation.threatLevel)
                      ? threatColor
                      : undefined
                  }}
                />
              ))}
            </span>
            <span className="ops-threat-name">{threatLabel}</span>
          </div>

          <div className="ops-operation-card__jobs">
            {jobs.map(job => {
              const icon = getStatusIcon(job.status);
              const color = getStatusColor(job.status);
              const progress = job.checkpoint_progress != null
                ? Math.round(job.checkpoint_progress * 100)
                : 0;

              return (
                <div key={job.id} className="ops-operation-job">
                  <span className="ops-operation-job__status" style={{ color }}>{icon}</span>
                  <span className="ops-operation-job__id">{job.id.slice(0, 8)}</span>
                  {job.status === "running" && (
                    <span className="ops-operation-job__progress">
                      <span className="ops-mini-bar">
                        <span
                          className="ops-mini-bar__fill"
                          style={{ width: `${progress}%`, backgroundColor: color }}
                        />
                      </span>
                      <span className="ops-mini-value">{progress}%</span>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function OperationsPanel() {
  const { state } = useOps();
  const [expandedOp, setExpandedOp] = React.useState<string | null>(null);

  // Only show recent operations (last 10)
  const recentOps = state.operations.slice(0, 10);

  // Group by status for display
  const activeOps = recentOps.filter(op => op.status === "active" || op.status === "partial");
  const completedOps = recentOps.filter(op => op.status === "extracted");
  const burnedOps = recentOps.filter(op => op.status === "burned");
  const briefingOps = recentOps.filter(op => op.status === "briefing");

  const allOpsDisplay = [...activeOps, ...briefingOps, ...completedOps, ...burnedOps];

  return (
    <div className="ops-operations-panel">
      <div className="ops-operations-panel__header">
        <h3 className="ops-operations-panel__title">ACTIVE OPERATIONS</h3>
      </div>
      <div className="ops-operations-panel__content">
        {allOpsDisplay.length === 0 ? (
          <div className="ops-operations-panel__empty">
            <span className="ops-operations-panel__empty-icon">◌</span>
            <span>No active operations</span>
          </div>
        ) : (
          allOpsDisplay.map(op => (
            <OperationCard
              key={op.id}
              operation={op}
              expanded={expandedOp === op.id}
              onToggle={() => setExpandedOp(expandedOp === op.id ? null : op.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}
