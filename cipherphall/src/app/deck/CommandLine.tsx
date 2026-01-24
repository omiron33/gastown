// src/app/deck/CommandLine.tsx
// Neural input command line with history and tab completion support

import React, { useState, useRef, useEffect, KeyboardEvent } from "react";
import { useDeck } from "./DeckContext";

// =============================================================================
// Tab Completion
// =============================================================================

const COMMANDS = [
  { cmd: "/run", aliases: ["/job", "/slot"], desc: "Slot a new job" },
  { cmd: "/team", aliases: ["/crew", "/squad"], desc: "Assemble runner team" },
  { cmd: "/fixer", aliases: ["/contact"], desc: "Switch fixer contact" },
  { cmd: "/target", aliases: ["/corp", "/mark"], desc: "Set target system" },
  { cmd: "/board", aliases: ["/jobs", "/queue"], desc: "Show job board" },
  { cmd: "/abort", aliases: ["/kill", "/ghost"], desc: "Abort a run" },
  { cmd: "/mail", aliases: ["/send"], desc: "Send mail to mayor/rigs" },
  { cmd: "/status", aliases: ["/sitrep"], desc: "Show deck status" },
  { cmd: "/clear", aliases: ["/wipe"], desc: "Clear matrix stream" },
  { cmd: "/jack", aliases: [], desc: "Jack in/out of Matrix" },
  { cmd: "/help", aliases: ["/wtf"], desc: "Show help" },
  { cmd: "/refresh", aliases: [], desc: "Refresh Matrix data" },
];

function getCompletions(input: string): string[] {
  if (!input.startsWith("/")) return [];
  const lower = input.toLowerCase();
  const matches: string[] = [];

  for (const { cmd, aliases } of COMMANDS) {
    if (cmd.startsWith(lower)) {
      matches.push(cmd);
    }
    for (const alias of aliases) {
      if (alias.startsWith(lower)) {
        matches.push(alias);
      }
    }
  }

  return matches.sort();
}

// =============================================================================
// Types
// =============================================================================

interface CommandLineProps {
  disabled?: boolean;
  placeholder?: string;
}

// =============================================================================
// Component
// =============================================================================

export function CommandLine({
  disabled = false,
  placeholder = "Enter command or query...",
}: CommandLineProps) {
  const { state, executeCommand, setHistoryIndex, addLine } = useDeck();
  const [input, setInput] = useState("");
  const [tabIndex, setTabIndex] = useState(-1);
  const [tabCompletions, setTabCompletions] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input on mount
  useEffect(() => {
    if (inputRef.current && !disabled) {
      inputRef.current.focus();
    }
  }, [disabled]);

  // Handle keyboard events
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case "Enter":
        if (input.trim()) {
          executeCommand(input);
          setInput("");
        }
        break;

      case "ArrowUp":
        e.preventDefault();
        navigateHistory(-1);
        break;

      case "ArrowDown":
        e.preventDefault();
        navigateHistory(1);
        break;

      case "Tab":
        e.preventDefault();
        handleTabCompletion();
        break;

      case "l":
        // Ctrl+L to clear
        if (e.ctrlKey) {
          e.preventDefault();
          executeCommand("/clear");
        }
        break;

      case "c":
        // Ctrl+C to abort (if in combat)
        if (e.ctrlKey && state.jackStatus === "combat") {
          e.preventDefault();
          executeCommand("/abort");
        }
        break;

      case "Escape":
        // Reset tab completion state
        setTabIndex(-1);
        setTabCompletions([]);
        break;
    }
  };

  // Handle tab completion
  const handleTabCompletion = () => {
    // Get the command part (first word)
    const parts = input.split(/\s+/);
    const cmdPart = parts[0] || "";

    if (tabCompletions.length === 0 || tabIndex < 0) {
      // Start new completion
      const completions = getCompletions(cmdPart);
      if (completions.length === 0) return;

      setTabCompletions(completions);

      if (completions.length === 1) {
        // Single match - complete and add space
        const rest = parts.slice(1).join(" ");
        setInput(completions[0] + (rest ? " " + rest : " "));
        setTabCompletions([]);
        setTabIndex(-1);
      } else {
        // Multiple matches - show first and notify
        setTabIndex(0);
        const rest = parts.slice(1).join(" ");
        setInput(completions[0] + (rest ? " " + rest : ""));
        addLine({
          type: "system",
          content: `Completions: ${completions.join(" ")}`,
        });
      }
    } else {
      // Cycle through completions
      const nextIndex = (tabIndex + 1) % tabCompletions.length;
      setTabIndex(nextIndex);
      const rest = parts.slice(1).join(" ");
      setInput(tabCompletions[nextIndex] + (rest ? " " + rest : ""));
    }
  };

  // Reset tab completion when input changes manually
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    setTabIndex(-1);
    setTabCompletions([]);
  };

  // Navigate command history
  const navigateHistory = (direction: number) => {
    const history = state.commandHistory;
    if (history.length === 0) return;

    let newIndex = state.historyIndex;

    if (direction < 0) {
      // Going back in history
      if (newIndex < 0) {
        newIndex = history.length - 1;
      } else if (newIndex > 0) {
        newIndex = newIndex - 1;
      }
    } else {
      // Going forward in history
      if (newIndex >= 0 && newIndex < history.length - 1) {
        newIndex = newIndex + 1;
      } else {
        newIndex = -1;
        setInput("");
        setHistoryIndex(-1);
        return;
      }
    }

    setHistoryIndex(newIndex);
    if (newIndex >= 0 && newIndex < history.length) {
      setInput(history[newIndex]);
    }
  };

  // Get prompt based on jack status
  const getPrompt = () => {
    switch (state.jackStatus) {
      case "combat":
        return ">>>";
      case "online":
        return ">>";
      case "offline":
      default:
        return ">";
    }
  };

  // Get status indicator color class
  const getStatusClass = () => {
    switch (state.jackStatus) {
      case "combat":
        return "command-line--combat";
      case "online":
        return "command-line--online";
      case "offline":
      default:
        return "command-line--offline";
    }
  };

  return (
    <div className={`command-line ${getStatusClass()}`}>
      <span className="command-line__prompt">{getPrompt()}</span>
      <input
        ref={inputRef}
        type="text"
        className="command-line__input"
        value={input}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        placeholder={disabled ? "OFFLINE" : placeholder}
        disabled={disabled}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
      />
      <span className="command-line__cursor" />
    </div>
  );
}

export default CommandLine;
