// src/app/ops/RunnerPoolCard.tsx
// Runner pool status card - shows deployed vs available runners

import React from "react";
import { useOps } from "./OpsContext";

export function RunnerPoolCard() {
  const { state } = useOps();
  const { swarmStats, runnerSlots } = state;

  const maxConcurrent = swarmStats?.max_concurrent ?? 5;
  const deployed = swarmStats?.currently_running ?? 0;
  const available = swarmStats?.available_slots ?? maxConcurrent;

  return (
    <div className="ops-stat-card">
      <div className="ops-stat-card__header">
        <span className="ops-stat-card__label">RUNNER POOL</span>
      </div>
      <div className="ops-stat-card__content">
        <div className="ops-runner-dots">
          {runnerSlots.map((slot, i) => (
            <span
              key={slot.id}
              className={`ops-runner-dot ${slot.status === "deployed" ? "ops-runner-dot--active" : ""}`}
              title={slot.callsign ?? `Slot ${i + 1}`}
            >
              {slot.status === "deployed" ? "◉" : "○"}
            </span>
          ))}
        </div>
        <div className="ops-stat-card__value">
          <span className="ops-stat-card__number">{deployed}</span>
          <span className="ops-stat-card__divider">/</span>
          <span className="ops-stat-card__total">{maxConcurrent}</span>
        </div>
        <div className="ops-stat-card__sublabel">
          {deployed === 0 ? "all idle" : `${deployed} deployed`}
        </div>
      </div>
    </div>
  );
}
