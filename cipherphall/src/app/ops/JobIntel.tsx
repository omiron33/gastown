// src/app/ops/JobIntel.tsx
// Job intel panel - detailed view of selected contract

import React from "react";
import { useOps, getStatusIcon, getStatusColor, mapStatusToStreet } from "./OpsContext";

export function JobIntel() {
  const { state, selectJob, abortRun, retryRun } = useOps();
  const { selectedJobId, jobs } = state;

  const job = selectedJobId ? jobs.find(j => j.id === selectedJobId) : null;

  if (!job) {
    return (
      <div className="ops-job-intel ops-job-intel--empty">
        <div className="ops-job-intel__empty-content">
          <span className="ops-job-intel__empty-icon">◎</span>
          <span className="ops-job-intel__empty-text">Select a contract to view intel</span>
        </div>
      </div>
    );
  }

  const statusIcon = getStatusIcon(job.status);
  const statusColor = getStatusColor(job.status);
  const streetStatus = mapStatusToStreet(job.status);

  const canAbort = job.status === "running" || job.status === "queued";
  const canRetry = job.status === "failed" || job.status === "abandoned";

  const createdAt = new Date(job.created_at);
  const startedAt = job.started_at ? new Date(job.started_at) : null;
  const completedAt = job.completed_at ? new Date(job.completed_at) : null;

  const formatTime = (date: Date) => date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return (
    <div className="ops-job-intel">
      <div className="ops-job-intel__header">
        <h3 className="ops-job-intel__title">JOB INTEL</h3>
        <button
          className="ops-job-intel__close"
          onClick={() => selectJob(null)}
          title="Close"
        >
          ×
        </button>
      </div>

      <div className="ops-job-intel__content">
        {/* Contract ID */}
        <div className="ops-job-intel__row">
          <span className="ops-job-intel__label">Contract</span>
          <code className="ops-job-intel__value">{job.id}</code>
        </div>

        {/* Status */}
        <div className="ops-job-intel__row">
          <span className="ops-job-intel__label">Status</span>
          <span className="ops-job-intel__status" style={{ color: statusColor }}>
            {statusIcon} {streetStatus}
          </span>
        </div>

        {/* Fixer */}
        <div className="ops-job-intel__row">
          <span className="ops-job-intel__label">Fixer</span>
          <span className="ops-job-intel__value">
            {job.provider === "claude" ? "Claude" : job.provider === "codex" ? "Codex" : job.provider}
          </span>
        </div>

        {/* Mode */}
        <div className="ops-job-intel__row">
          <span className="ops-job-intel__label">Mode</span>
          <span className="ops-job-intel__value">
            {job.mode === "vibe_coding" ? "Vibe Coding" : "Game"}
          </span>
        </div>

        {/* Trace Level */}
        {job.checkpoint_progress != null && (
          <div className="ops-job-intel__row">
            <span className="ops-job-intel__label">Trace</span>
            <div className="ops-job-intel__trace">
              <div className="ops-intel-trace-bar">
                <div
                  className="ops-intel-trace-bar__fill"
                  style={{
                    width: `${Math.round(job.checkpoint_progress * 100)}%`,
                    backgroundColor: statusColor,
                  }}
                />
              </div>
              <span>{Math.round(job.checkpoint_progress * 100)}%</span>
            </div>
          </div>
        )}

        {/* Checkpoint */}
        {job.has_checkpoint && (
          <div className="ops-job-intel__row">
            <span className="ops-job-intel__label">Data Cache</span>
            <span className="ops-job-intel__value ops-job-intel__value--highlight">
              Step {job.checkpoint_step ?? "?"}
            </span>
          </div>
        )}

        {/* Target/Prompt */}
        {job.prompt && (
          <div className="ops-job-intel__block">
            <span className="ops-job-intel__label">Target</span>
            <div className="ops-job-intel__prompt">{job.prompt}</div>
          </div>
        )}

        {/* Repo Path */}
        {job.repo_path && (
          <div className="ops-job-intel__row">
            <span className="ops-job-intel__label">Repo</span>
            <code className="ops-job-intel__value ops-job-intel__value--mono">
              {job.repo_path}
            </code>
          </div>
        )}

        {/* Timestamps */}
        <div className="ops-job-intel__timestamps">
          <div className="ops-job-intel__timestamp">
            <span className="ops-job-intel__timestamp-label">Posted</span>
            <span className="ops-job-intel__timestamp-value">{formatTime(createdAt)}</span>
          </div>
          {startedAt && (
            <div className="ops-job-intel__timestamp">
              <span className="ops-job-intel__timestamp-label">Jacked</span>
              <span className="ops-job-intel__timestamp-value">{formatTime(startedAt)}</span>
            </div>
          )}
          {completedAt && (
            <div className="ops-job-intel__timestamp">
              <span className="ops-job-intel__timestamp-label">
                {job.status === "done" ? "Extracted" : "Ended"}
              </span>
              <span className="ops-job-intel__timestamp-value">{formatTime(completedAt)}</span>
            </div>
          )}
        </div>

        {/* Error */}
        {job.error && (
          <div className="ops-job-intel__error">
            <span className="ops-job-intel__error-label">Error</span>
            <div className="ops-job-intel__error-message">{job.error}</div>
          </div>
        )}

        {/* Actions */}
        <div className="ops-job-intel__actions">
          {canAbort && (
            <button
              className="admin-btn admin-btn--danger"
              onClick={() => abortRun(job.id)}
            >
              ⊘ Abort Run
            </button>
          )}
          {canRetry && (
            <button
              className="admin-btn admin-btn--primary"
              onClick={() => retryRun(job.id)}
            >
              ↻ Retry Run
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
