// src/app/dialog/components/ChoiceButton.tsx
// Individual choice button with skill check indicators

import React from "react";
import type { DialogChoice } from "../types";
import { SKILL_CHECK_THRESHOLDS } from "../constants";

type ChoiceButtonProps = {
  choice: DialogChoice;
  index: number;
  isSelected: boolean;
  canSelect: boolean;
  onSelect: () => void;
};

export function ChoiceButton({
  choice,
  index,
  isSelected,
  canSelect,
  onSelect,
}: ChoiceButtonProps) {
  const hasSkillCheck = !!choice.skillCheck;
  const difficulty = choice.skillCheck?.difficulty ?? 0;
  const difficultyLabel = getDifficultyLabel(difficulty);
  const difficultyColor = getDifficultyColor(difficulty);

  return (
    <button
      className={`choice-button ${isSelected ? "choice-button--selected" : ""} ${!canSelect ? "choice-button--disabled" : ""} ${hasSkillCheck ? "choice-button--skill-check" : ""}`}
      onClick={canSelect ? onSelect : undefined}
      disabled={!canSelect}
      role="option"
      aria-selected={isSelected}
    >
      {/* Keyboard shortcut indicator */}
      <span className="choice-button__key">{index + 1}</span>

      {/* Choice text */}
      <span className="choice-button__text">{choice.text}</span>

      {/* Skill check indicator */}
      {hasSkillCheck && choice.skillCheck && (
        <span
          className="choice-button__skill-check"
          style={{ "--skill-color": difficultyColor } as React.CSSProperties}
        >
          [{capitalize(choice.skillCheck.stat)}
          {choice.skillCheck.showDifficulty ? ` ${difficulty}` : ""}]
          <span className="choice-button__difficulty">{difficultyLabel}</span>
        </span>
      )}

      {/* Disabled reason */}
      {!canSelect && choice.disabledReason && (
        <span className="choice-button__disabled-reason">
          {choice.disabledReason}
        </span>
      )}
    </button>
  );
}

function getDifficultyLabel(difficulty: number): string {
  if (difficulty <= SKILL_CHECK_THRESHOLDS.trivial) return "Trivial";
  if (difficulty <= SKILL_CHECK_THRESHOLDS.easy) return "Easy";
  if (difficulty <= SKILL_CHECK_THRESHOLDS.medium) return "Medium";
  if (difficulty <= SKILL_CHECK_THRESHOLDS.hard) return "Hard";
  if (difficulty <= SKILL_CHECK_THRESHOLDS.veryHard) return "Very Hard";
  return "Legendary";
}

function getDifficultyColor(difficulty: number): string {
  if (difficulty <= SKILL_CHECK_THRESHOLDS.trivial) return "#4ade80";
  if (difficulty <= SKILL_CHECK_THRESHOLDS.easy) return "#22d3ee";
  if (difficulty <= SKILL_CHECK_THRESHOLDS.medium) return "#fbbf24";
  if (difficulty <= SKILL_CHECK_THRESHOLDS.hard) return "#f97316";
  if (difficulty <= SKILL_CHECK_THRESHOLDS.veryHard) return "#ef4444";
  return "#a855f7";
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
