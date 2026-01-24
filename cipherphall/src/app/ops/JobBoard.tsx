// src/app/ops/JobBoard.tsx
// Job board list - shows all contracts with filtering

import React, { useState, useMemo } from "react";
import { useOps, getStatusIcon, getStatusColor, mapStatusToStreet } from "./OpsContext";
import { WorkUnitResponse } from "../tauri/types";

type FilterStatus = "all" | "active" | "queued" | "done" | "failed";

interface JobRowProps {
  job: WorkUnitResponse;
  isSelected: boolean;
  onSelect: () => void;
  onAbort: () => void;
  onRetry: () => void;
}

function JobRow({ job, isSelected, onSelect, onAbort, onRetry }: JobRowProps) {
  const statusIcon = getStatusIcon(job.status);
  const statusColor = getStatusColor(job.status);
  const streetStatus = mapStatusToStreet(job.status);

  const tracePercent = job.checkpoint_progress != null
    ? Math.round(job.checkpoint_progress * 100)
    : 0;

  const canAbort = job.status === "running" || job.status === "queued";
  const canRetry = job.status === "failed" || job.status === "abandoned";

  // Format timestamp
  const createdAt = new Date(job.created_at);
  const timeStr = createdAt.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  // Truncate prompt for display
  const target = job.prompt?.slice(0, 40) ?? job.repo_path?.split("/").pop() ?? "—";

  return (
    <tr
      className={`ops-job-row ${isSelected ? "ops-job-row--selected" : ""}`}
      onClick={onSelect}
    >
      <td className="ops-job-row__id">
        <code>{job.id.slice(0, 8)}</code>
      </td>
      <td className="ops-job-row__status">
        <span className="ops-job-status" style={{ color: statusColor }}>
          <span className="ops-job-status__icon">{statusIcon}</span>
          <span className="ops-job-status__label">{streetStatus}</span>
        </span>
      </td>
      <td className="ops-job-row__fixer">
        <span className="ops-job-fixer">
          {job.provider === "claude" ? "Claude" : job.provider === "codex" ? "Codex" : job.provider}
        </span>
      </td>
      <td className="ops-job-row__target" title={job.prompt ?? ""}>
        {target.length > 40 ? `${target}...` : target}
      </td>
      <td className="ops-job-row__trace">
        <div className="ops-trace-bar">
          <div
            className="ops-trace-bar__fill"
            style={{
              width: `${tracePercent}%`,
              backgroundColor: statusColor,
            }}
          />
        </div>
        <span className="ops-trace-value">{tracePercent}%</span>
      </td>
      <td className="ops-job-row__time">{timeStr}</td>
      <td className="ops-job-row__actions">
        {canAbort && (
          <button
            className="ops-job-action ops-job-action--abort"
            onClick={(e) => { e.stopPropagation(); onAbort(); }}
            title="Abort run"
          >
            ⊘
          </button>
        )}
        {canRetry && (
          <button
            className="ops-job-action ops-job-action--retry"
            onClick={(e) => { e.stopPropagation(); onRetry(); }}
            title="Retry run"
          >
            ↻
          </button>
        )}
      </td>
    </tr>
  );
}

export function JobBoard() {
  const { state, selectJob, abortRun, retryRun } = useOps();
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [search, setSearch] = useState("");

  const filteredJobs = useMemo(() => {
    let jobs = state.jobs;

    // Filter by status
    if (filter === "active") {
      jobs = jobs.filter(j => j.status === "running" || j.status === "checkpointed");
    } else if (filter === "queued") {
      jobs = jobs.filter(j => j.status === "queued");
    } else if (filter === "done") {
      jobs = jobs.filter(j => j.status === "done");
    } else if (filter === "failed") {
      jobs = jobs.filter(j => j.status === "failed" || j.status === "abandoned" || j.status === "cancelled");
    }

    // Filter by search
    if (search.trim()) {
      const q = search.toLowerCase();
      jobs = jobs.filter(j =>
        j.id.toLowerCase().includes(q) ||
        j.prompt?.toLowerCase().includes(q) ||
        j.repo_path?.toLowerCase().includes(q)
      );
    }

    // Sort by created_at descending
    return [...jobs].sort((a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [state.jobs, filter, search]);

  return (
    <div className="ops-job-board">
      <div className="ops-job-board__header">
        <h3 className="ops-job-board__title">JOB BOARD</h3>
        <div className="ops-job-board__controls">
          <select
            className="ops-filter-select"
            value={filter}
            onChange={(e) => setFilter(e.target.value as FilterStatus)}
          >
            <option value="all">All Contracts</option>
            <option value="active">Active</option>
            <option value="queued">On Board</option>
            <option value="done">Extracted</option>
            <option value="failed">Flatlined</option>
          </select>
          <input
            type="text"
            className="ops-search-input"
            placeholder="Search contracts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="ops-job-board__table-wrapper">
        <table className="ops-job-table">
          <thead>
            <tr>
              <th>CONTRACT</th>
              <th>STATUS</th>
              <th>FIXER</th>
              <th>TARGET</th>
              <th>TRACE</th>
              <th>TIME</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredJobs.length === 0 ? (
              <tr>
                <td colSpan={7} className="ops-job-board__empty">
                  No contracts found
                </td>
              </tr>
            ) : (
              filteredJobs.map(job => (
                <JobRow
                  key={job.id}
                  job={job}
                  isSelected={state.selectedJobId === job.id}
                  onSelect={() => selectJob(job.id)}
                  onAbort={() => abortRun(job.id)}
                  onRetry={() => retryRun(job.id)}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
