// src/app/dialog/components/DialogTerminal.tsx
// Terminal-style dialog presentation (for remote communications)

import React from "react";
import { useDialogOptional } from "../DialogContext";
import { EMOTION_COLORS } from "../constants";

export function DialogTerminal() {
  const dialog = useDialogOptional();

  if (!dialog?.isDialogActive || dialog.state.presentationMode !== "terminal") {
    return null;
  }

  const {
    currentNode,
    speakingNpc,
    displayedText,
    isTyping,
    availableChoices,
    dialogHistory,
  } = dialog.state;

  if (!currentNode) return null;

  const emotion = currentNode.emotion ?? speakingNpc?.defaultEmotion ?? "neutral";
  const accentColor = EMOTION_COLORS[emotion];

  // Get recent history for this dialog
  const recentHistory = dialogHistory.slice(-5);

  return (
    <div
      className="dialog-terminal"
      style={{ "--accent-color": accentColor } as React.CSSProperties}
    >
      <div className="dialog-terminal__header">
        <span className="dialog-terminal__title">
          COMM CHANNEL: {speakingNpc?.name?.toUpperCase() ?? "UNKNOWN"}
        </span>
        <button
          className="dialog-terminal__close"
          onClick={() => dialog.endDialog()}
        >
          [X]
        </button>
      </div>

      <div className="dialog-terminal__content">
        {/* History */}
        {recentHistory.map((entry, i) => (
          <div key={i} className="dialog-terminal__history-entry">
            <span className="dialog-terminal__timestamp">
              [{new Date(entry.timestamp).toLocaleTimeString()}]
            </span>
            <span className="dialog-terminal__history-text">
              {entry.choiceId ? `> ${entry.choiceId}` : "..."}
            </span>
          </div>
        ))}

        {/* Current message */}
        <div className="dialog-terminal__message">
          <span className="dialog-terminal__prompt">
            {currentNode.speaker === "npc"
              ? `${speakingNpc?.name ?? "NPC"}>`
              : currentNode.speaker === "player"
                ? "YOU>"
                : "SYS>"}
          </span>
          <span className="dialog-terminal__text">
            {displayedText}
            {isTyping && <span className="dialog-terminal__cursor">_</span>}
          </span>
        </div>

        {/* Choices */}
        {!isTyping && availableChoices.length > 0 && (
          <div className="dialog-terminal__choices">
            <div className="dialog-terminal__choices-header">
              SELECT RESPONSE:
            </div>
            {availableChoices.map((choice, i) => (
              <button
                key={choice.id}
                className={`dialog-terminal__choice ${!dialog.canSelectChoice(choice) ? "dialog-terminal__choice--disabled" : ""}`}
                onClick={() => dialog.selectChoice(choice.id)}
                disabled={!dialog.canSelectChoice(choice)}
              >
                [{i + 1}] {choice.text}
                {choice.skillCheck && (
                  <span className="dialog-terminal__skill">
                    [{choice.skillCheck.stat.toUpperCase()}{" "}
                    {choice.skillCheck.showDifficulty
                      ? choice.skillCheck.difficulty
                      : "?"}
                    ]
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="dialog-terminal__footer">
        <span>SIGNAL: STRONG</span>
        <span>ENCRYPTION: ACTIVE</span>
        <span>TRACE: BLOCKED</span>
      </div>
    </div>
  );
}
