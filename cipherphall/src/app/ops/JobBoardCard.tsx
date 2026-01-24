// src/app/ops/JobBoardCard.tsx
// Job board stat cards - queued, extracted, flatlined counts

import React from "react";
import { useOps } from "./OpsContext";

interface StatCardProps {
  label: string;
  value: number;
  sublabel: string;
  variant?: "default" | "success" | "danger" | "warning";
}

function StatCard({ label, value, sublabel, variant = "default" }: StatCardProps) {
  return (
    <div className={`ops-stat-card ops-stat-card--${variant}`}>
      <div className="ops-stat-card__header">
        <span className="ops-stat-card__label">{label}</span>
      </div>
      <div className="ops-stat-card__content">
        <div className="ops-stat-card__value">
          <span className="ops-stat-card__number">{value}</span>
        </div>
        <div className="ops-stat-card__sublabel">{sublabel}</div>
      </div>
    </div>
  );
}

export function JobBoardCards() {
  const { state } = useOps();
  const stats = state.queueStats;

  const queued = stats?.queued ?? 0;
  const running = stats?.running ?? 0;
  const checkpointed = stats?.checkpointed ?? 0;
  const done = stats?.done ?? 0;
  const failed = stats?.failed ?? 0;
  const cancelled = stats?.cancelled ?? 0;
  const abandoned = stats?.abandoned ?? 0;

  const totalOnBoard = queued + running + checkpointed;
  const totalFlatlined = failed + abandoned;

  return (
    <>
      <StatCard
        label="JOB BOARD"
        value={totalOnBoard}
        sublabel="contracts"
        variant="default"
      />
      <StatCard
        label="PAYDAY"
        value={done}
        sublabel="extracted"
        variant="success"
      />
      <StatCard
        label="FLATLINED"
        value={totalFlatlined}
        sublabel="burned"
        variant="danger"
      />
    </>
  );
}
