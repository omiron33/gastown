// src/app/comm/CommFeed.tsx
// Comm Feed - Real-time message stream with channel filtering

import React, { useRef, useEffect, useState } from "react";
import {
  useComm,
  CommMessage,
  CommChannel,
  getChannelColor,
  getChannelIcon,
  getPriorityColor,
} from "./CommContext";

// =============================================================================
// Time Formatting
// =============================================================================

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);

  if (diffSec < 5) return "now";
  if (diffSec < 60) return `${diffSec}s`;
  if (diffMin < 60) return `${diffMin}m`;
  if (diffHour < 24) return `${diffHour}h`;

  // Older than a day - show date
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

interface MessageRowProps {
  message: CommMessage;
  onClick?: () => void;
  useRelativeTime?: boolean;
}

function MessageRow({ message, onClick, useRelativeTime = true }: MessageRowProps) {
  const channelColor = getChannelColor(message.channel);
  const channelIcon = getChannelIcon(message.channel);
  const priorityColor = message.priority !== "normal" ? getPriorityColor(message.priority) : undefined;

  const timeStr = useRelativeTime
    ? formatRelativeTime(message.timestamp)
    : message.timestamp.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      });

  const fullTimeStr = message.timestamp.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  return (
    <div
      className={`comm-message comm-message--${message.channel} comm-message--${message.priority}`}
      onClick={onClick}
      style={{ cursor: onClick ? "pointer" : "default" }}
    >
      <span className="comm-message__time" title={fullTimeStr}>{timeStr}</span>
      <span className="comm-message__channel" style={{ color: channelColor }}>
        {channelIcon}
      </span>
      <span className="comm-message__sender" style={{ color: priorityColor ?? channelColor }}>
        [{message.sender}]
      </span>
      <span className="comm-message__content">{message.content}</span>
      {message.priority === "critical" && (
        <span className="comm-message__priority-badge">!</span>
      )}
    </div>
  );
}

interface ChannelTabProps {
  channel: CommChannel | "all";
  label: string;
  isActive: boolean;
  unreadCount?: number;
  onClick: () => void;
}

function ChannelTab({ channel, label, isActive, unreadCount, onClick }: ChannelTabProps) {
  const color = channel === "all" ? "#888" : getChannelColor(channel as CommChannel);

  return (
    <button
      className={`comm-tab ${isActive ? "comm-tab--active" : ""}`}
      onClick={onClick}
      style={{ borderColor: isActive ? color : undefined }}
    >
      <span className="comm-tab__label">{label}</span>
      {unreadCount != null && unreadCount > 0 && (
        <span className="comm-tab__badge">{unreadCount}</span>
      )}
    </button>
  );
}

interface CommFeedProps {
  maxMessages?: number;
  showTabs?: boolean;
  autoScroll?: boolean;
  onMessageClick?: (message: CommMessage) => void;
}

export function CommFeed({
  maxMessages = 50,
  showTabs = true,
  autoScroll = true,
  onMessageClick,
}: CommFeedProps) {
  const { state, setChannel, markRead } = useComm();
  const { messages, activeChannel, unreadCount } = state;
  const feedRef = useRef<HTMLDivElement>(null);

  // Filter messages by channel
  const filteredMessages =
    activeChannel === "all"
      ? messages
      : messages.filter((m) => m.channel === activeChannel);

  // Limit displayed messages
  const displayMessages = filteredMessages.slice(0, maxMessages);

  // Auto-scroll
  useEffect(() => {
    if (autoScroll && feedRef.current) {
      feedRef.current.scrollTop = 0; // Scroll to top (newest messages)
    }
  }, [messages, autoScroll]);

  // Mark channel read when viewing
  useEffect(() => {
    if (activeChannel !== "all") {
      markRead(activeChannel);
    }
  }, [activeChannel, markRead]);

  const totalUnread = Object.values(unreadCount).reduce((a, b) => a + b, 0);

  return (
    <div className="comm-feed">
      {showTabs && (
        <div className="comm-feed__tabs">
          <ChannelTab
            channel="all"
            label="ALL"
            isActive={activeChannel === "all"}
            unreadCount={totalUnread}
            onClick={() => setChannel("all")}
          />
          <ChannelTab
            channel="fixer"
            label="FIX"
            isActive={activeChannel === "fixer"}
            unreadCount={unreadCount.fixer}
            onClick={() => setChannel("fixer")}
          />
          <ChannelTab
            channel="runner"
            label="RUN"
            isActive={activeChannel === "runner"}
            unreadCount={unreadCount.runner}
            onClick={() => setChannel("runner")}
          />
          <ChannelTab
            channel="matrix"
            label="MTX"
            isActive={activeChannel === "matrix"}
            unreadCount={unreadCount.matrix}
            onClick={() => setChannel("matrix")}
          />
          <ChannelTab
            channel="corp"
            label="CRP"
            isActive={activeChannel === "corp"}
            unreadCount={unreadCount.corp}
            onClick={() => setChannel("corp")}
          />
          <ChannelTab
            channel="priority"
            label="!"
            isActive={activeChannel === "priority"}
            unreadCount={unreadCount.priority}
            onClick={() => setChannel("priority")}
          />
        </div>
      )}

      <div className="comm-feed__content" ref={feedRef}>
        {displayMessages.length === 0 ? (
          <div className="comm-feed__empty">
            <span className="comm-feed__empty-icon">◌</span>
            <span className="comm-feed__empty-text">
              {activeChannel === "all"
                ? "Comm channels quiet. No traffic."
                : `No messages on ${activeChannel.toUpperCase()} channel.`}
            </span>
          </div>
        ) : (
          displayMessages.map((msg) => (
            <MessageRow
              key={msg.id}
              message={msg}
              onClick={onMessageClick ? () => onMessageClick(msg) : undefined}
            />
          ))
        )}
      </div>

      <div className="comm-feed__footer">
        <span className="comm-feed__count">
          {displayMessages.length} messages
        </span>
        <span className="comm-feed__status">
          {state.isMuted ? "🔇 MUTED" : state.isConnected ? "◉ LIVE" : "○ OFFLINE"}
        </span>
      </div>
    </div>
  );
}

export default CommFeed;
