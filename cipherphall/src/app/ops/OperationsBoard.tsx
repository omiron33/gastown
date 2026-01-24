// src/app/ops/OperationsBoard.tsx
// Main operations board component - Gastown agent orchestration UI

import React, { useState } from "react";
import { OpsProvider, useOps } from "./OpsContext";
import { RunnerPoolCard } from "./RunnerPoolCard";
import { JobBoardCards } from "./JobBoardCard";
import { FixerStatusCard } from "./FixerStatusCard";
import { JobBoard } from "./JobBoard";
import { StreetFeed } from "./StreetFeed";
import { OperationsPanel } from "./OperationsPanel";
import { JobIntel } from "./JobIntel";
import { RunnerGrid, CommFeed, RunnerStatus, useComm } from "../comm";

function OperationsBoardContent() {
  const { state, runSalvage, compactData, refreshOps, selectJob } = useOps();
  const [salvageResult, setSalvageResult] = useState<{
    abandoned: number;
    restarted: number;
    total: number;
  } | null>(null);
  const [showCommFeed, setShowCommFeed] = useState(false);
  const [hasCommContext, setHasCommContext] = useState(false);

  // Check if CommContext is available (safe way without throwing)
  React.useEffect(() => {
    try {
      // We can assume CommContext is available since parent wraps with CommProvider
      setHasCommContext(true);
    } catch {
      setHasCommContext(false);
    }
  }, []);

  const handleSalvage = async () => {
    const result = await runSalvage();
    if (result) {
      setSalvageResult({
        abandoned: result.abandoned,
        restarted: result.restarted,
        total: result.total_actions,
      });
      setTimeout(() => setSalvageResult(null), 5000);
    }
  };

  // Handle runner click to select job
  const handleRunnerClick = (runner: RunnerStatus) => {
    selectJob(runner.jobId);
  };

  return (
    <div className="ops-board">
      {/* Header */}
      <header className="ops-board__header">
        <div className="ops-board__title">
          <span className="ops-board__eyebrow">◈ OPERATIONS BOARD</span>
        </div>
        <div className="ops-board__actions">
          <button
            className="admin-btn"
            onClick={handleSalvage}
            title="Run salvage recovery"
          >
            Salvage
          </button>
          <button
            className="admin-btn"
            onClick={compactData}
            title="Compact ledger data"
          >
            Compact
          </button>
          <button
            className="admin-btn admin-btn--primary"
            onClick={refreshOps}
            disabled={state.isLoading}
          >
            {state.isLoading ? "..." : "Refresh"}
          </button>
        </div>
      </header>

      {/* Salvage notification */}
      {salvageResult && (
        <div className="ops-board__notification">
          Salvage complete: {salvageResult.total} actions
          ({salvageResult.restarted} restarted, {salvageResult.abandoned} abandoned)
        </div>
      )}

      {/* Error state */}
      {state.error && (
        <div className="ops-board__error">
          <span>Matrix error: {state.error}</span>
          <button onClick={refreshOps}>Retry</button>
        </div>
      )}

      {/* Stats row */}
      <div className="ops-board__stats">
        <RunnerPoolCard />
        <JobBoardCards />
      </div>

      {/* Main content */}
      <div className="ops-board__main">
        {/* Left column: Operations + Job Board */}
        <div className="ops-board__primary">
          <OperationsPanel />
          <JobBoard />
        </div>

        {/* Right column: Street Feed + Job Intel */}
        <div className="ops-board__secondary">
          {/* Runner Grid - only show if CommContext is available */}
          {hasCommContext && (
            <RunnerGrid
              maxSlots={5}
              onRunnerClick={handleRunnerClick}
            />
          )}

          <StreetFeed />

          {/* Toggle between Job Intel and Comm Feed */}
          {hasCommContext && (
            <div className="ops-board__panel-toggle">
              <button
                className={`ops-panel-tab ${!showCommFeed ? "ops-panel-tab--active" : ""}`}
                onClick={() => setShowCommFeed(false)}
              >
                Job Intel
              </button>
              <button
                className={`ops-panel-tab ${showCommFeed ? "ops-panel-tab--active" : ""}`}
                onClick={() => setShowCommFeed(true)}
              >
                Comm Feed
              </button>
            </div>
          )}

          {showCommFeed && hasCommContext ? (
            <CommFeed maxMessages={30} showTabs={true} />
          ) : (
            <JobIntel />
          )}

          <FixerStatusCard />
        </div>
      </div>

      {/* Footer status */}
      <footer className="ops-board__footer">
        <span className="ops-board__status">
          {state.lastRefreshAt && (
            <>
              Last refresh: {state.lastRefreshAt.toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
              })}
            </>
          )}
        </span>
        <span className="ops-board__matrix">
          Matrix: {state.error ? "UNSTABLE" : "STABLE"}
        </span>
      </footer>
    </div>
  );
}

export function OperationsBoard() {
  return (
    <OpsProvider pollInterval={5000}>
      <OperationsBoardContent />
    </OpsProvider>
  );
}
