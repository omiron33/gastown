// src/app/deck/DeckPopup.tsx
// DeckPopup - In-world terminal popup for The Deck
// Opens when player interacts with dataterms and street terminals

import React, { useEffect, useCallback, useRef } from "react";
import { TheDeck } from "./TheDeck";
import { useDeck } from "./DeckContext";

// =============================================================================
// Types
// =============================================================================

export interface DeckPopupProps {
  /** Whether the popup is open */
  isOpen: boolean;
  /** Callback when popup should close */
  onClose: () => void;
  /** Optional target repo to set on open */
  targetRepo?: string;
  /** Optional initial command to run */
  initialCommand?: string;
  /** Position hint for popup placement */
  position?: "center" | "bottom-right" | "terminal";
  /** Title to show in popup header */
  terminalName?: string;
}

// =============================================================================
// Component
// =============================================================================

export function DeckPopup({
  isOpen,
  onClose,
  targetRepo,
  initialCommand,
  position = "center",
  terminalName = "STREET TERMINAL",
}: DeckPopupProps) {
  const { setTarget, executeCommand, jackIn, state } = useDeck();
  const popupRef = useRef<HTMLDivElement>(null);
  const hasInitialized = useRef(false);

  // Handle escape key to close
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    },
    [onClose]
  );

  // Set up escape key listener
  useEffect(() => {
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }
  }, [isOpen, handleKeyDown]);

  // Initialize on open
  useEffect(() => {
    if (isOpen && !hasInitialized.current) {
      hasInitialized.current = true;

      // Set target if provided
      if (targetRepo) {
        setTarget(targetRepo);
      }

      // Jack in if offline
      if (state.jackStatus === "offline") {
        jackIn();
      }

      // Run initial command after a short delay
      if (initialCommand) {
        setTimeout(() => {
          executeCommand(initialCommand);
        }, 500);
      }
    }
  }, [isOpen, targetRepo, initialCommand, setTarget, executeCommand, jackIn, state.jackStatus]);

  // Reset initialization flag when closed
  useEffect(() => {
    if (!isOpen) {
      hasInitialized.current = false;
    }
  }, [isOpen]);

  // Handle click outside to close
  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) {
        onClose();
      }
    },
    [onClose]
  );

  // Get position classes
  const getPositionClass = () => {
    switch (position) {
      case "bottom-right":
        return "deck-popup--bottom-right";
      case "terminal":
        return "deck-popup--terminal";
      default:
        return "deck-popup--center";
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="deck-popup-overlay" onClick={handleBackdropClick}>
      <div
        ref={popupRef}
        className={`deck-popup ${getPositionClass()}`}
        role="dialog"
        aria-modal="true"
        aria-label="Cyberdeck Terminal"
      >
        {/* Terminal frame header */}
        <div className="deck-popup__frame">
          <div className="deck-popup__frame-left">
            <span className="deck-popup__frame-icon">◈</span>
            <span className="deck-popup__frame-name">{terminalName}</span>
          </div>
          <div className="deck-popup__frame-right">
            <span className="deck-popup__frame-status">
              {state.jackStatus === "online" ? "◉ CONNECTED" : "○ OFFLINE"}
            </span>
            <button
              className="deck-popup__close"
              onClick={onClose}
              aria-label="Close terminal"
            >
              ✕
            </button>
          </div>
        </div>

        {/* The Deck content */}
        <div className="deck-popup__content">
          <TheDeck initialJackIn={true} />
        </div>

        {/* Terminal frame footer */}
        <div className="deck-popup__footer">
          <span className="deck-popup__footer-hint">ESC to jack out</span>
          <span className="deck-popup__footer-id">
            NODE: {Math.random().toString(36).substring(2, 8).toUpperCase()}
          </span>
        </div>

        {/* CRT glow effect */}
        <div className="deck-popup__glow" />
      </div>
    </div>
  );
}

export default DeckPopup;
