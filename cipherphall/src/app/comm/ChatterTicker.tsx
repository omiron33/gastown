// src/app/comm/ChatterTicker.tsx
// Chatter Ticker - Horizontal scrolling bar for compact Matrix presence

import React, { useMemo } from "react";
import {
  useComm,
  CommMessage,
  getChannelIcon,
  getStatusIcon,
} from "./CommContext";

// =============================================================================
// Types
// =============================================================================

interface TickerItemProps {
  message: CommMessage;
  onClick?: () => void;
}

// =============================================================================
// Ticker Item
// =============================================================================

function getTickerSymbol(message: CommMessage): string {
  // Map message content to status icons if possible
  const content = message.content.toLowerCase();
  if (content.includes("extraction") || content.includes("complete")) return "✓";
  if (content.includes("cached") || content.includes("checkpoint")) return "⏸";
  if (content.includes("jacked") || content.includes("jacking") || content.includes("running")) return "▶";
  if (content.includes("flatlined") || content.includes("failed")) return "✗";
  if (content.includes("ghosted") || content.includes("aborted")) return "⊘";
  if (content.includes("contract") || content.includes("posted")) return "+";
  return getChannelIcon(message.channel);
}

function TickerItem({ message, onClick }: TickerItemProps) {
  const symbol = getTickerSymbol(message);
  const isHighPriority = message.priority === "high" || message.priority === "critical";

  // Extract nuyen amount if present
  const nuyenMatch = message.content.match(/¥([\d,]+)/);
  const nuyen = nuyenMatch ? nuyenMatch[0] : null;

  // Short summary
  const summary = message.sender + " " + (
    message.content.length > 30
      ? message.content.slice(0, 30) + "..."
      : message.content
  );

  return (
    <span
      className={`ticker-item ${isHighPriority ? "ticker-item--priority" : ""}`}
      onClick={onClick}
      title={message.content}
    >
      <span className="ticker-item__symbol">{symbol}</span>
      <span className="ticker-item__text">{summary}</span>
      {nuyen && <span className="ticker-item__nuyen">{nuyen}</span>}
    </span>
  );
}

// =============================================================================
// Chatter Ticker
// =============================================================================

interface ChatterTickerProps {
  maxItems?: number;
  speed?: "slow" | "normal" | "fast";
  paused?: boolean;
  onMessageClick?: (message: CommMessage) => void;
}

export function ChatterTicker({
  maxItems = 10,
  speed = "normal",
  paused = false,
  onMessageClick,
}: ChatterTickerProps) {
  const { state } = useComm();
  const { messages, isConnected } = state;

  // Get recent messages
  const tickerMessages = useMemo(() => {
    return messages.slice(0, maxItems);
  }, [messages, maxItems]);

  // Speed to animation duration
  const speedDuration = {
    slow: "60s",
    normal: "30s",
    fast: "15s",
  };

  const totalUnread = Object.values(state.unreadCount).reduce((a, b) => a + b, 0);

  if (tickerMessages.length === 0) {
    return (
      <div className="chatter-ticker chatter-ticker--empty">
        <span className="chatter-ticker__icon">◌</span>
        <span className="chatter-ticker__status">
          {isConnected ? "Matrix quiet. No traffic." : "OFFLINE"}
        </span>
      </div>
    );
  }

  return (
    <div className={`chatter-ticker ${paused ? "chatter-ticker--paused" : ""}`}>
      {/* Left indicator */}
      <div className="chatter-ticker__indicator chatter-ticker__indicator--left">
        <span className="chatter-ticker__arrow">←</span>
        {totalUnread > 0 && (
          <span className="chatter-ticker__unread">{totalUnread}</span>
        )}
      </div>

      {/* Scrolling content */}
      <div className="chatter-ticker__track">
        <div
          className="chatter-ticker__content"
          style={{
            animationDuration: speedDuration[speed],
            animationPlayState: paused ? "paused" : "running",
          }}
        >
          {/* Duplicate for seamless loop */}
          {[...tickerMessages, ...tickerMessages].map((msg, i) => (
            <React.Fragment key={`${msg.id}-${i}`}>
              <TickerItem
                message={msg}
                onClick={onMessageClick ? () => onMessageClick(msg) : undefined}
              />
              <span className="ticker-separator">•</span>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Right indicator */}
      <div className="chatter-ticker__indicator chatter-ticker__indicator--right">
        <span className="chatter-ticker__arrow">→</span>
        <span className={`chatter-ticker__status-dot ${isConnected ? "chatter-ticker__status-dot--live" : ""}`}>
          {isConnected ? "◉" : "○"}
        </span>
      </div>
    </div>
  );
}

export default ChatterTicker;
