// src/app/ops/FixerStatusCard.tsx
// Shows fixer (provider) availability status

import React from "react";
import { useOps } from "./OpsContext";

export function FixerStatusCard() {
  const { state } = useOps();
  const { providers } = state;

  const availableCount = providers.filter(p => p.available).length;
  const totalCount = providers.length;

  return (
    <div className="ops-fixer-card">
      <div className="ops-fixer-card__header">
        <span className="ops-fixer-card__label">FIXERS</span>
      </div>
      <div className="ops-fixer-card__content">
        {providers.length === 0 ? (
          <div className="ops-fixer-card__empty">No fixers detected</div>
        ) : (
          <div className="ops-fixer-list">
            {providers.map(provider => (
              <div
                key={provider.provider}
                className={`ops-fixer-item ${provider.available ? "ops-fixer-item--online" : "ops-fixer-item--offline"}`}
              >
                <span className="ops-fixer-item__dot">
                  {provider.available ? "◉" : "○"}
                </span>
                <span className="ops-fixer-item__name">
                  {provider.provider === "claude" ? "Claude" : "Codex"}
                </span>
                <span className="ops-fixer-item__status">
                  {provider.available ? "online" : "offline"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
