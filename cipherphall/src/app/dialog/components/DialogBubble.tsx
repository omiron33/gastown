// src/app/dialog/components/DialogBubble.tsx
// 3D speech bubble above NPC (for bubble presentation mode)

import React from "react";
import { Html } from "@react-three/drei";
import { useDialogOptional } from "../DialogContext";
import { EMOTION_COLORS } from "../constants";

type DialogBubbleProps = {
  position: [number, number, number];
};

export function DialogBubble({ position }: DialogBubbleProps) {
  const dialog = useDialogOptional();

  if (!dialog?.isDialogActive || dialog.state.presentationMode !== "bubble") {
    return null;
  }

  const { currentNode, speakingNpc, displayedText, isTyping, availableChoices } =
    dialog.state;

  if (!currentNode || currentNode.speaker !== "npc") return null;

  const emotion = currentNode.emotion ?? speakingNpc?.defaultEmotion ?? "neutral";
  const accentColor = EMOTION_COLORS[emotion];

  return (
    <Html
      position={[position[0], position[1] + 2.5, position[2]]}
      center
      distanceFactor={10}
      style={{
        pointerEvents: "auto",
      }}
    >
      <div
        className="dialog-bubble"
        style={{ "--accent-color": accentColor } as React.CSSProperties}
      >
        {/* Speaker name */}
        <div className="dialog-bubble__speaker">{speakingNpc?.name}</div>

        {/* Text */}
        <div className="dialog-bubble__text">
          {displayedText}
          {isTyping && <span className="dialog-bubble__cursor">|</span>}
        </div>

        {/* Choices (compact) */}
        {!isTyping && availableChoices.length > 0 && (
          <div className="dialog-bubble__choices">
            {availableChoices.slice(0, 3).map((choice, i) => (
              <button
                key={choice.id}
                className="dialog-bubble__choice"
                onClick={() => dialog.selectChoice(choice.id)}
              >
                {i + 1}. {truncate(choice.text, 30)}
              </button>
            ))}
          </div>
        )}

        {/* Continue indicator */}
        {!isTyping && availableChoices.length === 0 && (
          <div className="dialog-bubble__continue">
            Click to continue...
          </div>
        )}

        {/* Bubble tail */}
        <div className="dialog-bubble__tail" />
      </div>
    </Html>
  );
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + "...";
}
