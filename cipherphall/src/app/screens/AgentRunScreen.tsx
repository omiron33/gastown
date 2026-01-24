import { useState, useMemo } from "react";
import { cancelAgentRun, startAgentRun } from "../tauri/client";
import { useAppDispatch, useAppState } from "../state/store";
import type { AgentRunEventView } from "../state/types";

const STATUS_CONFIG: Record<string, { icon: string; color: string; label: string }> = {
  idle: { icon: "○", color: "#64748b", label: "Idle" },
  started: { icon: "▶", color: "#00d4ff", label: "Started" },
  running: { icon: "◉", color: "#22c55e", label: "Running" },
  completed: { icon: "✓", color: "#ffd700", label: "Completed" },
  success: { icon: "✓", color: "#22c55e", label: "Success" },
  failed: { icon: "✗", color: "#ef4444", label: "Failed" },
  cancelled: { icon: "⊘", color: "#f97316", label: "Cancelled" },
  error: { icon: "!", color: "#ef4444", label: "Error" },
};

function getStatusConfig(status: string) {
  return STATUS_CONFIG[status] ?? { icon: "?", color: "#64748b", label: status };
}

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatRelativeTime(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);

  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h ago`;
  return date.toLocaleDateString();
}

function TimelineEvent({ event }: { event: AgentRunEventView }) {
  const config = getStatusConfig(event.status);

  return (
    <div className="agent-timeline__event">
      <div className="agent-timeline__event-marker">
        <span
          className="agent-timeline__event-icon"
          style={{ color: config.color }}
        >
          {config.icon}
        </span>
        <div className="agent-timeline__event-line" />
      </div>
      <div className="agent-timeline__event-content">
        <div className="agent-timeline__event-header">
          <span
            className="agent-timeline__event-status"
            style={{ color: config.color }}
          >
            {config.label}
          </span>
          <span className="agent-timeline__event-time" title={formatTimestamp(event.timestamp)}>
            {formatRelativeTime(event.timestamp)}
          </span>
        </div>
        <p className="agent-timeline__event-summary">{event.summary}</p>
        {event.error && (
          <p className="agent-timeline__event-error">{event.error}</p>
        )}
        <span className="agent-timeline__event-repo">{event.repoId}</span>
      </div>
    </div>
  );
}

const AgentRunScreen = () => {
  const appState = useAppState();
  const dispatch = useAppDispatch();
  const [repoPath, setRepoPath] = useState(
    import.meta.env.VITE_REPO_ROOT ?? ""
  );
  const [isRunning, setIsRunning] = useState(false);

  const autoApprove = Boolean(
    appState.progression.stats?.deck.streetdeckOwned
  );

  const agentStatus = appState.agent.status;
  const statusConfig = getStatusConfig(agentStatus);

  // Sort events by timestamp (newest first)
  const sortedEvents = useMemo(() => {
    return [...appState.agent.events].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [appState.agent.events]);

  const handleStart = async () => {
    setIsRunning(true);
    const result = await startAgentRun(repoPath, autoApprove);
    if (
      !window.__TAURI__ &&
      import.meta.env.VITE_USE_MOCKS === "true" &&
      result.ok &&
      result.data
    ) {
      dispatch({
        type: "EVENT_RECEIVED",
        payload: {
          name: "agent.run.started",
          timestamp: new Date().toISOString(),
          payload: {
            run_id: result.data.run_id,
            repo_id: result.data.repo_path,
            status: "started",
            summary: "Mock agent run started.",
          },
          source: "mock",
        },
      });
    }
    setIsRunning(false);
  };

  const handleCancel = async () => {
    if (!appState.agent.activeRunId) {
      return;
    }
    await cancelAgentRun(appState.agent.activeRunId);
  };

  return (
    <div className="admin-screen">
      <header className="admin-screen__header">
        <div className="admin-screen__title">
          <span className="admin-screen__eyebrow">Cipherphall Systems</span>
          <h1>Agent Run Monitor</h1>
        </div>
        <div className="admin-screen__status">
          <div
            className="admin-status-chip"
            data-status={agentStatus === "running" ? "ok" : agentStatus === "failed" ? "error" : "pending"}
          >
            <span className="admin-status-chip__dot" />
            <span>{statusConfig.label}</span>
          </div>
          {appState.agent.activeRunId && (
            <div className="admin-status-chip" data-status="ok">
              <span className="admin-status-chip__dot" />
              <span>Run Active</span>
            </div>
          )}
          <div
            className="admin-status-chip"
            data-status={autoApprove ? "ok" : "pending"}
          >
            <span className="admin-status-chip__dot" />
            <span>Auto-approve {autoApprove ? "On" : "Off"}</span>
          </div>
        </div>
      </header>

      <div className="admin-screen__main">
        <div className="admin-screen__content">
          {/* Run Controls */}
          <div className="admin-screen__section">
            <h2>Start New Run</h2>
            <div className="agent-controls">
              <input
                type="text"
                className="admin-search"
                value={repoPath}
                onChange={(event) => setRepoPath(event.target.value)}
                placeholder="Repository path..."
                style={{ flex: 1 }}
              />
              <button
                className="admin-btn admin-btn--primary"
                onClick={handleStart}
                disabled={isRunning || !repoPath.trim()}
              >
                {isRunning ? "Starting..." : "Start Run"}
              </button>
              <button
                className="admin-btn admin-btn--danger"
                onClick={handleCancel}
                disabled={!appState.agent.activeRunId}
              >
                Cancel Run
              </button>
            </div>
          </div>

          {/* Event Timeline */}
          <div className="admin-screen__section">
            <h2>Event Timeline</h2>
            {sortedEvents.length === 0 ? (
              <div className="admin-empty">
                <div className="admin-empty__icon">◇</div>
                <p>No agent events yet</p>
                <span>Start an agent run to see events appear here</span>
              </div>
            ) : (
              <div className="agent-timeline">
                {sortedEvents.map((event) => (
                  <TimelineEvent
                    key={`${event.runId}-${event.timestamp}`}
                    event={event}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="admin-screen__sidebar">
          {/* Current Run Info */}
          <div className="admin-screen__section">
            <h2>Current Run</h2>
            {appState.agent.activeRunId ? (
              <div className="agent-run-info">
                <div className="agent-run-info__row">
                  <span className="agent-run-info__label">Run ID</span>
                  <code className="agent-run-info__value">{appState.agent.activeRunId}</code>
                </div>
                <div className="agent-run-info__row">
                  <span className="agent-run-info__label">Status</span>
                  <span
                    className="agent-run-info__value"
                    style={{ color: statusConfig.color }}
                  >
                    {statusConfig.icon} {statusConfig.label}
                  </span>
                </div>
                {appState.agent.lastEventAt && (
                  <div className="agent-run-info__row">
                    <span className="agent-run-info__label">Last Event</span>
                    <span className="agent-run-info__value">
                      {formatRelativeTime(appState.agent.lastEventAt)}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <p style={{ color: "#64748b", fontSize: "13px", margin: 0 }}>
                No active run. Start a run to monitor progress.
              </p>
            )}
          </div>

          {/* Statistics */}
          <div className="admin-screen__section">
            <h2>Statistics</h2>
            <div className="agent-stats">
              <div className="agent-stats__item">
                <span className="agent-stats__value">{appState.agent.events.length}</span>
                <span className="agent-stats__label">Total Events</span>
              </div>
              <div className="agent-stats__item">
                <span className="agent-stats__value">
                  {appState.agent.events.filter(e => e.status === "completed" || e.status === "success").length}
                </span>
                <span className="agent-stats__label">Successful</span>
              </div>
              <div className="agent-stats__item">
                <span className="agent-stats__value">
                  {appState.agent.events.filter(e => e.status === "failed" || e.status === "error").length}
                </span>
                <span className="agent-stats__label">Failed</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentRunScreen;
