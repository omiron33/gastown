// src/app/dialog/components/DialogText.tsx
// Dialog text display with typewriter effect

import React from "react";
import type { SpeakerType } from "../types";

type DialogTextProps = {
  text: string;
  isTyping: boolean;
  speaker: SpeakerType;
  onSkip?: () => void;
};

export function DialogText({ text, isTyping, speaker, onSkip }: DialogTextProps) {
  const isNarrator = speaker === "narrator";
  const isPlayer = speaker === "player";

  return (
    <div
      className={`dialog-text ${isNarrator ? "dialog-text--narrator" : ""} ${isPlayer ? "dialog-text--player" : ""}`}
      onClick={isTyping ? onSkip : undefined}
    >
      <p className="dialog-text__content">
        {text}
        {isTyping && <span className="dialog-text__cursor">|</span>}
      </p>
    </div>
  );
}
