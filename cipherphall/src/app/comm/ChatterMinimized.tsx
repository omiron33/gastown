// src/app/comm/ChatterMinimized.tsx
// Chatter Minimized - Icon with pulse indicator for minimal Matrix presence

import React, { useState, useEffect, useMemo } from "react";
import { useComm, CommMessage } from "./CommContext";

// =============================================================================
// Types
// =============================================================================

interface ChatterMinimizedProps {
  onClick?: () => void;
  showPreview?: boolean;
  previewDuration?: number;
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right" | "inline";
  size?: "small" | "medium" | "large";
  holographic?: boolean;
}

// =============================================================================
// Preview Popup
// =============================================================================

interface PreviewPopupProps {
  message: CommMessage;
  onExpire: () => void;
  duration: number;
}

function PreviewPopup({ message, onExpire, duration }: PreviewPopupProps) {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const exitTimer = setTimeout(() => {
      setIsExiting(true);
    }, duration - 300);

    const removeTimer = setTimeout(onExpire, duration);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(removeTimer);
    };
  }, [duration, onExpire]);

  return (
    <div className={`minimized-preview ${isExiting ? "minimized-preview--exiting" : ""}`}>
      <span className="minimized-preview__sender">{message.sender}</span>
      <span className="minimized-preview__text">
        {message.content.length > 50 ? message.content.slice(0, 50) + "..." : message.content}
      </span>
    </div>
  );
}

// =============================================================================
// Chatter Minimized
// =============================================================================

export function ChatterMinimized({
  onClick,
  showPreview = true,
  previewDuration = 3000,
  position = "bottom-right",
  size = "medium",
  holographic = false,
}: ChatterMinimizedProps) {
  const { state } = useComm();
  const { messages, isConnected, unreadCount } = state;
  const [previewMessage, setPreviewMessage] = useState<CommMessage | null>(null);
  const [lastSeenId, setLastSeenId] = useState<string | null>(null);

  const totalUnread = useMemo(() => {
    return Object.values(unreadCount).reduce((a, b) => a + b, 0);
  }, [unreadCount]);

  // Watch for new messages to show preview
  useEffect(() => {
    if (!showPreview || messages.length === 0) return;

    const latestMessage = messages[0];

    // Skip if we've already seen this message
    if (lastSeenId === latestMessage.id) return;
    setLastSeenId(latestMessage.id);

    // Show preview for new message
    setPreviewMessage(latestMessage);
  }, [messages, showPreview, lastSeenId]);

  const clearPreview = () => {
    setPreviewMessage(null);
  };

  // Determine pulse state
  const hasPulse = totalUnread > 0;
  const hasCritical = messages.some((m) => m.priority === "critical");
  const hasNewMessage = previewMessage !== null;

  const sizeClass = `minimized--${size}`;
  const positionClass = position !== "inline" ? `minimized--${position}` : "";

  return (
    <div
      className={`chatter-minimized ${sizeClass} ${positionClass} ${holographic ? "chatter-minimized--holographic" : ""}`}
      onClick={onClick}
      style={{ cursor: onClick ? "pointer" : "default" }}
    >
      {/* Main icon */}
      <div
        className={`minimized__icon ${hasPulse ? "minimized__icon--pulse" : ""} ${hasCritical ? "minimized__icon--critical" : ""}`}
      >
        <span className="minimized__symbol">◈</span>

        {/* Unread badge */}
        {totalUnread > 0 && (
          <span className="minimized__badge">
            {totalUnread > 99 ? "99+" : totalUnread}
          </span>
        )}

        {/* Status dot */}
        <span className={`minimized__status ${isConnected ? "minimized__status--live" : ""}`}>
          {isConnected ? "◉" : "○"}
        </span>

        {/* Pulse rings */}
        {hasPulse && (
          <>
            <span className={`minimized__ring minimized__ring--1 ${hasCritical ? "minimized__ring--critical" : ""}`} />
            <span className={`minimized__ring minimized__ring--2 ${hasCritical ? "minimized__ring--critical" : ""}`} />
          </>
        )}
      </div>

      {/* Preview popup */}
      {previewMessage && (
        <PreviewPopup
          message={previewMessage}
          duration={previewDuration}
          onExpire={clearPreview}
        />
      )}

      {/* Holographic effect */}
      {holographic && (
        <div className="minimized__hologram">
          <span className="minimized__hologram-line" />
          <span className="minimized__hologram-line" />
          <span className="minimized__hologram-line" />
        </div>
      )}
    </div>
  );
}

export default ChatterMinimized;
