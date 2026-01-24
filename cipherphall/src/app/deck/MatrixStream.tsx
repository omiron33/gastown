// src/app/deck/MatrixStream.tsx
// Matrix data stream - scrolling output feed with cyberpunk styling

import React, { useEffect, useRef } from "react";
import { MatrixLine, MatrixLineType } from "./DeckContext";

// =============================================================================
// Types
// =============================================================================

interface MatrixStreamProps {
  lines: MatrixLine[];
  autoScroll?: boolean;
}

// =============================================================================
// Line Icon Mapping
// =============================================================================

function getLineIcon(type: MatrixLineType): string {
  switch (type) {
    case "input":
      return ">";
    case "output":
      return "<";
    case "system":
      return "*";
    case "ice":
      return "!";
    case "trace":
      return "~";
    case "cache":
      return "#";
    case "loot":
      return "$";
    case "divider":
      return "-";
    default:
      return " ";
  }
}

// =============================================================================
// Component
// =============================================================================

export function MatrixStream({ lines, autoScroll = true }: MatrixStreamProps) {
  const streamRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new lines are added
  useEffect(() => {
    if (autoScroll && endRef.current) {
      endRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [lines, autoScroll]);

  if (lines.length === 0) {
    return (
      <div className="matrix-stream matrix-stream--empty" ref={streamRef}>
        <div className="matrix-stream__placeholder">
          <span className="matrix-stream__placeholder-icon">&#9632;</span>
          <span className="matrix-stream__placeholder-text">
            AWAITING NEURAL INPUT...
          </span>
          <span className="matrix-stream__placeholder-hint">
            Type /help for commands or enter a query
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="matrix-stream" ref={streamRef}>
      {lines.map((line) => (
        <MatrixLineComponent key={line.id} line={line} />
      ))}
      <div ref={endRef} />
    </div>
  );
}

// =============================================================================
// Matrix Line Component
// =============================================================================

interface MatrixLineComponentProps {
  line: MatrixLine;
}

function MatrixLineComponent({ line }: MatrixLineComponentProps) {
  const icon = getLineIcon(line.type);
  const timestamp = formatTimestamp(line.timestamp);

  return (
    <div className={`matrix-line matrix-line--${line.type}`}>
      <span className="matrix-line__timestamp">{timestamp}</span>
      <span className="matrix-line__icon">{icon}</span>
      <span className="matrix-line__content">
        {line.type === "divider" ? (
          <span className="matrix-line__divider">
            {"─".repeat(60)}
          </span>
        ) : (
          formatContent(line)
        )}
      </span>
      {line.metadata?.progress !== undefined && (
        <span className="matrix-line__progress">
          [{line.metadata.progress}%]
        </span>
      )}
    </div>
  );
}

// =============================================================================
// Helpers
// =============================================================================

function formatTimestamp(date: Date): string {
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  const seconds = date.getSeconds().toString().padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

function formatContent(line: MatrixLine): React.ReactNode {
  const content = line.content;

  // Handle multi-line content (like status output)
  if (content.includes("\n")) {
    return (
      <span className="matrix-line__multiline">
        {content.split("\n").map((text, i) => (
          <span key={i} className="matrix-line__row">
            {text}
          </span>
        ))}
      </span>
    );
  }

  return content;
}

export default MatrixStream;
