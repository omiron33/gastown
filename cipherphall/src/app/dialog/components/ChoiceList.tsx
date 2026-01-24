// src/app/dialog/components/ChoiceList.tsx
// Player choice selection list

import React from "react";
import type { DialogChoice } from "../types";
import { ChoiceButton } from "./ChoiceButton";

type ChoiceListProps = {
  choices: DialogChoice[];
  selectedIndex: number;
  onSelect: (choiceId: string) => void;
  canSelect: (choice: DialogChoice) => boolean;
};

export function ChoiceList({
  choices,
  selectedIndex,
  onSelect,
  canSelect,
}: ChoiceListProps) {
  if (choices.length === 0) {
    return (
      <div className="choice-list choice-list--empty">
        <button
          className="choice-button choice-button--end"
          onClick={() => onSelect("")}
        >
          [End conversation]
        </button>
      </div>
    );
  }

  return (
    <div className="choice-list" role="listbox">
      {choices.map((choice, index) => (
        <ChoiceButton
          key={choice.id}
          choice={choice}
          index={index}
          isSelected={index === selectedIndex}
          canSelect={canSelect(choice)}
          onSelect={() => onSelect(choice.id)}
        />
      ))}
    </div>
  );
}
