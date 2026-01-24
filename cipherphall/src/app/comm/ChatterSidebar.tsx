// src/app/comm/ChatterSidebar.tsx
// Chatter Sidebar - Persistent collapsible side panel for Matrix chatter

import React, { useState } from "react";
import {
  useComm,
  CommMessage,
  CommChannel,
  getChannelColor,
  getChannelIcon,
  getPriorityColor,
} from "./CommContext";

// =============================================================================
// Sidebar Message
// =============================================================================

interface SidebarMessageProps {
  message: CommMessage;
  compact?: boolean;
  onClick?: () => void;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function SidebarMessage({ message, compact = false, onClick }: SidebarMessageProps) {
  const channelColor = getChannelColor(message.channel);
  const channelIcon = getChannelIcon(message.channel);
  const priorityColor = message.priority !== "normal" ? getPriorityColor(message.priority) : undefined;
  const isCritical = message.priority === "critical";

  if (compact) {
    return (
      <div
        className={`sidebar-msg sidebar-msg--compact ${isCritical ? "sidebar-msg--critical" : ""}`}
        onClick={onClick}
        style={{ cursor: onClick ? "pointer" : "default" }}
      >
        <span className="sidebar-msg__icon" style={{ color: channelColor }}>
          {channelIcon}
        </span>
        <span className="sidebar-msg__sender" style={{ color: priorityColor ?? channelColor }}>
          {message.sender}
        </span>
        <span className="sidebar-msg__text">
          {message.content.length > 40 ? message.content.slice(0, 40) + "..." : message.content}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`sidebar-msg ${isCritical ? "sidebar-msg--critical" : ""}`}
      onClick={onClick}
      style={{ cursor: onClick ? "pointer" : "default" }}
    >
      <div className="sidebar-msg__header">
        <span className="sidebar-msg__icon" style={{ color: channelColor }}>
          {channelIcon}
        </span>
        <span className="sidebar-msg__sender" style={{ color: priorityColor ?? channelColor }}>
          {message.sender}
        </span>
        <span className="sidebar-msg__time">{formatTime(message.timestamp)}</span>
      </div>
      <div className="sidebar-msg__content">{message.content}</div>
    </div>
  );
}

// =============================================================================
// Quick Filter Pills
// =============================================================================

interface FilterPillProps {
  label: string;
  channel: CommChannel | "all";
  isActive: boolean;
  count?: number;
  onClick: () => void;
}

function FilterPill({ label, channel, isActive, count, onClick }: FilterPillProps) {
  const color = channel === "all" ? "#00d4ff" : getChannelColor(channel as CommChannel);

  return (
    <button
      className={`filter-pill ${isActive ? "filter-pill--active" : ""}`}
      onClick={onClick}
      style={{ borderColor: isActive ? color : undefined }}
    >
      {label}
      {count != null && count > 0 && (
        <span className="filter-pill__count">{count}</span>
      )}
    </button>
  );
}

// =============================================================================
// Chatter Sidebar
// =============================================================================

interface ChatterSidebarProps {
  defaultCollapsed?: boolean;
  maxMessages?: number;
  position?: "left" | "right";
  width?: number;
  compactMode?: boolean;
  onMessageClick?: (message: CommMessage) => void;
}

export function ChatterSidebar({
  defaultCollapsed = false,
  maxMessages = 50,
  position = "right",
  width = 320,
  compactMode = false,
  onMessageClick,
}: ChatterSidebarProps) {
  const { state, setChannel, markRead } = useComm();
  const { messages, activeChannel, unreadCount, isConnected } = state;
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);
  const [localFilter, setLocalFilter] = useState<CommChannel | "all">("all");

  // Use local filter for sidebar, not affecting global state
  const effectiveFilter = localFilter;

  // Filter messages
  const filteredMessages =
    effectiveFilter === "all"
      ? messages
      : messages.filter((m) => m.channel === effectiveFilter);

  const displayMessages = filteredMessages.slice(0, maxMessages);

  const totalUnread = Object.values(unreadCount).reduce((a, b) => a + b, 0);

  const handleFilterClick = (channel: CommChannel | "all") => {
    setLocalFilter(channel);
    if (channel !== "all") {
      markRead(channel);
    }
  };

  if (isCollapsed) {
    return (
      <div
        className={`chatter-sidebar chatter-sidebar--collapsed chatter-sidebar--${position}`}
        onClick={() => setIsCollapsed(false)}
      >
        <div className="chatter-sidebar__collapsed-content">
          <span className="chatter-sidebar__collapsed-icon">◈</span>
          <span className="chatter-sidebar__collapsed-label">FEED</span>
          {totalUnread > 0 && (
            <span className="chatter-sidebar__collapsed-badge">{totalUnread}</span>
          )}
          <span className={`chatter-sidebar__collapsed-status ${isConnected ? "chatter-sidebar__collapsed-status--live" : ""}`}>
            {isConnected ? "◉" : "○"}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`chatter-sidebar chatter-sidebar--${position}`}
      style={{ width }}
    >
      {/* Header */}
      <div className="chatter-sidebar__header">
        <div className="chatter-sidebar__title">
          <span className="chatter-sidebar__title-icon">◈</span>
          <span className="chatter-sidebar__title-text">STREET FEED</span>
          {totalUnread > 0 && (
            <span className="chatter-sidebar__title-badge">{totalUnread}</span>
          )}
        </div>
        <div className="chatter-sidebar__controls">
          <span className={`chatter-sidebar__status ${isConnected ? "chatter-sidebar__status--live" : ""}`}>
            {isConnected ? "◉ LIVE" : "○ OFFLINE"}
          </span>
          <button
            className="chatter-sidebar__collapse-btn"
            onClick={() => setIsCollapsed(true)}
            title="Collapse"
          >
            {position === "right" ? "→" : "←"}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="chatter-sidebar__filters">
        <FilterPill
          label="ALL"
          channel="all"
          isActive={effectiveFilter === "all"}
          count={totalUnread}
          onClick={() => handleFilterClick("all")}
        />
        <FilterPill
          label="FIX"
          channel="fixer"
          isActive={effectiveFilter === "fixer"}
          count={unreadCount.fixer}
          onClick={() => handleFilterClick("fixer")}
        />
        <FilterPill
          label="RUN"
          channel="runner"
          isActive={effectiveFilter === "runner"}
          count={unreadCount.runner}
          onClick={() => handleFilterClick("runner")}
        />
        <FilterPill
          label="MTX"
          channel="matrix"
          isActive={effectiveFilter === "matrix"}
          count={unreadCount.matrix}
          onClick={() => handleFilterClick("matrix")}
        />
        <FilterPill
          label="!"
          channel="priority"
          isActive={effectiveFilter === "priority"}
          count={unreadCount.priority}
          onClick={() => handleFilterClick("priority")}
        />
      </div>

      {/* Message List */}
      <div className="chatter-sidebar__messages">
        {displayMessages.length === 0 ? (
          <div className="chatter-sidebar__empty">
            <span className="chatter-sidebar__empty-icon">◌</span>
            <span className="chatter-sidebar__empty-text">
              {effectiveFilter === "all"
                ? "No traffic. Matrix quiet."
                : `No ${effectiveFilter} chatter.`}
            </span>
          </div>
        ) : (
          displayMessages.map((msg) => (
            <SidebarMessage
              key={msg.id}
              message={msg}
              compact={compactMode}
              onClick={onMessageClick ? () => onMessageClick(msg) : undefined}
            />
          ))
        )}
      </div>

      {/* Footer */}
      <div className="chatter-sidebar__footer">
        <span className="chatter-sidebar__count">
          {displayMessages.length} / {filteredMessages.length} messages
        </span>
      </div>
    </div>
  );
}

export default ChatterSidebar;
