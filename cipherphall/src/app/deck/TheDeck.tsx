// src/app/deck/TheDeck.tsx
// The Deck - Cyberdeck Console UI
// Main component for the diegetic terminal interface

import React, { useEffect } from "react";
import { useDeck, FixerType } from "./DeckContext";
import { MatrixStream } from "./MatrixStream";
import { CommandLine } from "./CommandLine";

// =============================================================================
// Types
// =============================================================================

interface TheDeckProps {
  initialJackIn?: boolean;
}

// =============================================================================
// Sub-components
// =============================================================================

function DeckHeader() {
  const { state, setFixer, setTarget } = useDeck();

  const handleFixerClick = (fixer: FixerType) => {
    if (fixer !== state.activeFixer) {
      setFixer(fixer);
    }
  };

  return (
    <div className="deck-header">
      <div className="deck-header__brand">
        <span className="deck-header__logo">&#9670;</span>
        <span className="deck-header__title">THE DECK</span>
        <span className="deck-header__version">v2.77</span>
      </div>

      <div className="deck-header__fixers">
        <button
          className={`deck-header__fixer ${state.activeFixer === "claude" ? "deck-header__fixer--active" : ""}`}
          onClick={() => handleFixerClick("claude")}
          title="Ms. Claude"
        >
          Ms.Claude {state.activeFixer === "claude" ? "◉" : "○"}
        </button>
        <button
          className={`deck-header__fixer ${state.activeFixer === "codex" ? "deck-header__fixer--active" : ""}`}
          onClick={() => handleFixerClick("codex")}
          title="Mr. Codex"
        >
          Mr.Codex {state.activeFixer === "codex" ? "◉" : "○"}
        </button>
      </div>

      <div className="deck-header__target">
        <span className="deck-header__target-icon">&#8962;</span>
        <span className="deck-header__target-path">
          {state.targetRepo || "~/no-target"}
        </span>
      </div>
    </div>
  );
}

function DeckStatusBar() {
  const { state } = useDeck();

  // Get trace level indicator
  const getTraceDisplay = () => {
    const level = state.traceLevel;
    const filled = Math.floor(level / 20);
    const empty = 5 - filled;
    const bar = "▓".repeat(filled) + "░".repeat(empty);

    let status = "LOW";
    if (level >= 80) status = "CRITICAL";
    else if (level >= 60) status = "HIGH";
    else if (level >= 40) status = "MEDIUM";

    return { bar, status };
  };

  const trace = getTraceDisplay();

  // Get jack status class
  const getJackClass = () => {
    switch (state.jackStatus) {
      case "combat":
        return "deck-status__jack--combat";
      case "online":
        return "deck-status__jack--online";
      default:
        return "deck-status__jack--offline";
    }
  };

  return (
    <div className="deck-status">
      <div className={`deck-status__jack ${getJackClass()}`}>
        <span className="deck-status__icon">&#9670;</span>
        <span className="deck-status__label">
          {state.jackStatus === "combat"
            ? "IN COMBAT"
            : state.jackStatus === "online"
              ? "JACKED IN"
              : "OFFLINE"}
        </span>
      </div>

      <div className="deck-status__stats">
        <span className="deck-status__stat">
          Team: {state.activeRun ? "1" : "0"}/5
        </span>
        <span className="deck-status__stat">
          Jobs: {state.activeRun ? "1 active" : "0 active"}
        </span>
      </div>

      <div className="deck-status__trace">
        <span className="deck-status__trace-label">Trace:</span>
        <span className="deck-status__trace-bar">{trace.bar}</span>
        <span className="deck-status__trace-level">{trace.status}</span>
      </div>

      <div className="deck-status__nuyen">
        <span className="deck-status__nuyen-symbol">¥</span>
        <span className="deck-status__nuyen-value">
          {state.nuyen.toLocaleString()}
        </span>
      </div>
    </div>
  );
}

// =============================================================================
// Main Component
// =============================================================================

export function TheDeck({ initialJackIn = true }: TheDeckProps) {
  const { state, jackIn, addLine } = useDeck();

  // Auto jack-in on mount if requested
  useEffect(() => {
    if (initialJackIn && state.jackStatus === "offline") {
      jackIn();
    }
  }, [initialJackIn, jackIn, state.jackStatus]);

  // Add welcome message on first render
  useEffect(() => {
    if (state.dataStream.length === 0 && state.jackStatus === "online") {
      addLine({
        type: "divider",
        content: "",
      });
      addLine({
        type: "system",
        content: "THE DECK v2.77 - Neural Interface Terminal",
      });
      addLine({
        type: "output",
        content: `${state.activeFixer === "claude" ? "Ms. Claude" : "Mr. Codex"}: "Welcome back, runner. What's the play?"`,
        metadata: { fixer: state.activeFixer },
      });
      addLine({
        type: "divider",
        content: "",
      });
    }
  }, [state.jackStatus, state.dataStream.length, state.activeFixer, addLine]);

  return (
    <div className="the-deck">
      <DeckHeader />

      <div className="the-deck__border the-deck__border--top" />

      <div className="the-deck__main">
        <MatrixStream lines={state.dataStream} />
      </div>

      <div className="the-deck__border the-deck__border--bottom" />

      <div className="the-deck__input">
        <CommandLine
          disabled={state.jackStatus === "offline"}
          placeholder={
            state.jackStatus === "offline"
              ? "OFFLINE - Type /jack in to connect"
              : "Enter command or query..."
          }
        />
      </div>

      <div className="the-deck__border the-deck__border--status" />

      <DeckStatusBar />

      {/* Scanline overlay effect */}
      <div className="the-deck__scanlines" />
    </div>
  );
}

export default TheDeck;
