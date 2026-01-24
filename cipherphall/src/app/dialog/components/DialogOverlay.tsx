// src/app/dialog/components/DialogOverlay.tsx
// Main dialog overlay component

import React, { useEffect, useCallback } from "react";
import { useDialogOptional } from "../DialogContext";
import { DIALOG_KEYBINDINGS, EMOTION_COLORS } from "../constants";
import { NpcPortrait } from "./NpcPortrait";
import { DialogText } from "./DialogText";
import { ChoiceList } from "./ChoiceList";
import { SkillCheckDisplay } from "./SkillCheckDisplay";

export function DialogOverlay() {
  const dialog = useDialogOptional();

  // Keyboard handling
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!dialog?.isDialogActive) return;

      switch (e.key) {
        case DIALOG_KEYBINDINGS.skipTypewriter:
        case DIALOG_KEYBINDINGS.skipTypewriterAlt:
          if (dialog.state.isTyping) {
            dialog.skipTypewriter();
          } else {
            dialog.confirmChoice();
          }
          e.preventDefault();
          break;

        case DIALOG_KEYBINDINGS.closeDialog:
          dialog.endDialog();
          e.preventDefault();
          break;

        case DIALOG_KEYBINDINGS.nextChoice:
          dialog.selectNextChoice();
          e.preventDefault();
          break;

        case DIALOG_KEYBINDINGS.prevChoice:
          dialog.selectPrevChoice();
          e.preventDefault();
          break;

        case DIALOG_KEYBINDINGS.selectChoice1:
        case DIALOG_KEYBINDINGS.selectChoice2:
        case DIALOG_KEYBINDINGS.selectChoice3:
        case DIALOG_KEYBINDINGS.selectChoice4:
          const index = parseInt(e.key) - 1;
          if (index < dialog.state.availableChoices.length) {
            dialog.selectChoice(dialog.state.availableChoices[index].id);
          }
          e.preventDefault();
          break;
      }
    },
    [dialog]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  if (!dialog?.isDialogActive || !dialog.state.currentNode) {
    return null;
  }

  const { currentNode, speakingNpc, lastSkillCheckResult, presentationMode } =
    dialog.state;
  const emotion = currentNode.emotion ?? speakingNpc?.defaultEmotion ?? "neutral";
  const accentColor = EMOTION_COLORS[emotion];

  // Don't render overlay mode if using terminal/bubble
  if (presentationMode !== "overlay" && presentationMode !== "hologram") {
    return null;
  }

  return (
    <div
      className={`dialog-overlay dialog-overlay--${presentationMode}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          if (dialog.state.isTyping) {
            dialog.skipTypewriter();
          }
        }
      }}
    >
      <div
        className="dialog-box"
        style={{ "--accent-color": accentColor } as React.CSSProperties}
      >
        {/* NPC Portrait (left side) */}
        {speakingNpc && currentNode.speaker === "npc" && (
          <div className="dialog-box__portrait">
            <NpcPortrait npc={speakingNpc} emotion={emotion} />
          </div>
        )}

        {/* Main content */}
        <div className="dialog-box__content">
          {/* Speaker name */}
          <div className="dialog-box__speaker">
            {currentNode.speaker === "npc" && speakingNpc ? (
              <>
                <span className="dialog-box__speaker-name">
                  {speakingNpc.name}
                </span>
                {speakingNpc.title && (
                  <span className="dialog-box__speaker-title">
                    {speakingNpc.title}
                  </span>
                )}
              </>
            ) : currentNode.speaker === "narrator" ? (
              <span className="dialog-box__speaker-name dialog-box__speaker-name--narrator">
                Narrator
              </span>
            ) : currentNode.speaker === "player" ? (
              <span className="dialog-box__speaker-name dialog-box__speaker-name--player">
                You
              </span>
            ) : null}
          </div>

          {/* Dialog text with typewriter effect */}
          <DialogText
            text={dialog.state.displayedText}
            isTyping={dialog.state.isTyping}
            speaker={currentNode.speaker}
            onSkip={dialog.skipTypewriter}
          />

          {/* Skill check result display */}
          {lastSkillCheckResult && (
            <SkillCheckDisplay result={lastSkillCheckResult} />
          )}

          {/* Choices */}
          {!dialog.state.isTyping && !lastSkillCheckResult && (
            <ChoiceList
              choices={dialog.state.availableChoices}
              selectedIndex={dialog.state.selectedChoiceIndex}
              onSelect={dialog.selectChoice}
              canSelect={dialog.canSelectChoice}
            />
          )}
        </div>

        {/* Close button */}
        <button
          className="dialog-box__close"
          onClick={() => dialog.endDialog()}
          aria-label="Close dialog"
        >
          &times;
        </button>
      </div>

      {/* Skip hint */}
      {dialog.state.isTyping && (
        <div className="dialog-hint">Press SPACE to skip</div>
      )}
    </div>
  );
}
