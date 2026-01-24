// src/app/comm/RunnerGrid.tsx
// Runner Grid - Visual display of active runners with Shadowrun styling

import React from "react";
import { useComm, RunnerStatus, getStatusIcon, getStatusColor } from "./CommContext";

interface RunnerCardProps {
  runner: RunnerStatus;
  onClick?: () => void;
}

function RunnerCard({ runner, onClick }: RunnerCardProps) {
  const statusIcon = getStatusIcon(runner.status);
  const statusColor = getStatusColor(runner.status);

  const progressPercent = Math.round(runner.progress * 100);
  const isActive = runner.status === "running" || runner.status === "cached";

  return (
    <div
      className={`runner-card runner-card--${runner.status}`}
      onClick={onClick}
      style={{ cursor: onClick ? "pointer" : "default" }}
    >
      {/* Status indicator */}
      <div className="runner-card__status" style={{ color: statusColor }}>
        <span className="runner-card__status-icon">{statusIcon}</span>
      </div>

      {/* Runner info */}
      <div className="runner-card__info">
        <div className="runner-card__callsign">{runner.callsign}</div>
        <div className="runner-card__job">
          <code>{runner.jobId.slice(0, 8)}</code>
        </div>
      </div>

      {/* Progress bar */}
      {isActive && (
        <div className="runner-card__progress">
          <div className="runner-card__progress-bar">
            <div
              className="runner-card__progress-fill"
              style={{
                width: `${progressPercent}%`,
                backgroundColor: statusColor,
              }}
            />
          </div>
          <span className="runner-card__progress-value">{progressPercent}%</span>
        </div>
      )}

      {/* Fixer */}
      <div className="runner-card__fixer">
        <span className="runner-card__fixer-label">Fixer:</span>
        <span className="runner-card__fixer-name">{runner.fixer}</span>
      </div>

      {/* Pulse animation for active runners */}
      {runner.status === "running" && (
        <div className="runner-card__pulse" style={{ borderColor: statusColor }} />
      )}
    </div>
  );
}

interface RunnerSlotProps {
  index: number;
}

function RunnerSlot({ index }: RunnerSlotProps) {
  return (
    <div className="runner-slot runner-slot--empty">
      <div className="runner-slot__number">{index + 1}</div>
      <div className="runner-slot__status">○</div>
      <div className="runner-slot__label">IDLE</div>
    </div>
  );
}

interface RunnerGridProps {
  maxSlots?: number;
  onRunnerClick?: (runner: RunnerStatus) => void;
}

export function RunnerGrid({ maxSlots = 5, onRunnerClick }: RunnerGridProps) {
  const { state } = useComm();
  const { runners } = state;

  // Create slots array
  const slots: (RunnerStatus | null)[] = [];
  for (let i = 0; i < maxSlots; i++) {
    slots.push(runners[i] ?? null);
  }

  const activeCount = runners.filter(
    (r) => r.status === "running" || r.status === "cached" || r.status === "jacking"
  ).length;

  return (
    <div className="runner-grid">
      <div className="runner-grid__header">
        <h3 className="runner-grid__title">RUNNER TEAM</h3>
        <span className="runner-grid__count">
          <span className="runner-grid__active">{activeCount}</span>
          <span className="runner-grid__divider">/</span>
          <span className="runner-grid__max">{maxSlots}</span>
        </span>
      </div>

      <div className="runner-grid__slots">
        {slots.map((runner, i) =>
          runner ? (
            <RunnerCard
              key={runner.jobId}
              runner={runner}
              onClick={onRunnerClick ? () => onRunnerClick(runner) : undefined}
            />
          ) : (
            <RunnerSlot key={`slot-${i}`} index={i} />
          )
        )}
      </div>

      {/* Team status bar */}
      <div className="runner-grid__status-bar">
        <div className="runner-grid__connection">
          <span
            className={`runner-grid__dot ${state.isConnected ? "runner-grid__dot--connected" : ""}`}
          >
            {state.isConnected ? "◉" : "○"}
          </span>
          <span className="runner-grid__status-label">
            {state.isConnected ? "MATRIX ONLINE" : "OFFLINE"}
          </span>
        </div>
        {activeCount > 0 && (
          <div className="runner-grid__running">
            <span className="runner-grid__running-icon">▶</span>
            <span className="runner-grid__running-count">{activeCount} active</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default RunnerGrid;
