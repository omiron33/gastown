// src/app/dialog/components/SkillCheckDisplay.tsx
// Skill check result display

import React from "react";
import type { SkillCheck, SkillCheckResult } from "../types";

type SkillCheckDisplayProps = {
  result: {
    check: SkillCheck;
    roll: number;
    result: SkillCheckResult;
    statValue: number;
  };
};

export function SkillCheckDisplay({ result }: SkillCheckDisplayProps) {
  const { check, roll, result: outcome, statValue } = result;
  const total = roll + statValue;
  const success = outcome === "success" || outcome === "critical_success";
  const critical = outcome === "critical_success" || outcome === "critical_fail";

  return (
    <div
      className={`skill-check-display ${success ? "skill-check-display--success" : "skill-check-display--fail"} ${critical ? "skill-check-display--critical" : ""}`}
    >
      <div className="skill-check-display__header">
        <span className="skill-check-display__stat">
          {capitalize(check.stat)} Check
        </span>
        <span className="skill-check-display__difficulty">
          DC {check.difficulty}
        </span>
      </div>

      <div className="skill-check-display__roll">
        <span className="skill-check-display__dice">
          <span className="skill-check-display__dice-value">{roll}</span>
          <span className="skill-check-display__dice-label">d20</span>
        </span>
        <span className="skill-check-display__plus">+</span>
        <span className="skill-check-display__modifier">
          <span className="skill-check-display__modifier-value">{statValue}</span>
          <span className="skill-check-display__modifier-label">{check.stat}</span>
        </span>
        <span className="skill-check-display__equals">=</span>
        <span className="skill-check-display__total">{total}</span>
      </div>

      <div className="skill-check-display__result">
        {outcome === "critical_success" && (
          <span className="skill-check-display__result-text skill-check-display__result-text--crit-success">
            CRITICAL SUCCESS!
          </span>
        )}
        {outcome === "success" && (
          <span className="skill-check-display__result-text skill-check-display__result-text--success">
            SUCCESS
          </span>
        )}
        {outcome === "fail" && (
          <span className="skill-check-display__result-text skill-check-display__result-text--fail">
            FAILED
          </span>
        )}
        {outcome === "critical_fail" && (
          <span className="skill-check-display__result-text skill-check-display__result-text--crit-fail">
            CRITICAL FAILURE!
          </span>
        )}
      </div>
    </div>
  );
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
