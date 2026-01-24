// src/app/comm/RunLedger.tsx
// Run Ledger - Paginated history view for Matrix chatter

import React, { useState, useEffect, useCallback } from "react";
import {
  CommMessage,
  CommChannel,
  getChannelColor,
  getChannelIcon,
  getPriorityColor,
} from "./CommContext";
import {
  loadMessages,
  getMessageCount,
  cleanOldMessages,
  downloadChatterExport,
  clearAllMessages,
  getSettings,
  updateSettings,
} from "./chatterStore";

// =============================================================================
// Types
// =============================================================================

interface LedgerFilters {
  channel: CommChannel | "all";
  search: string;
  dateFrom?: Date;
  dateTo?: Date;
}

// =============================================================================
// Ledger Entry
// =============================================================================

interface LedgerEntryProps {
  message: CommMessage;
  expanded?: boolean;
  onToggle?: () => void;
}

function formatFullDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function LedgerEntry({ message, expanded, onToggle }: LedgerEntryProps) {
  const channelColor = getChannelColor(message.channel);
  const channelIcon = getChannelIcon(message.channel);
  const priorityColor = message.priority !== "normal" ? getPriorityColor(message.priority) : undefined;
  const isCritical = message.priority === "critical" || message.priority === "high";

  return (
    <div
      className={`ledger-entry ${isCritical ? "ledger-entry--priority" : ""} ${expanded ? "ledger-entry--expanded" : ""}`}
      onClick={onToggle}
    >
      <div className="ledger-entry__row">
        <span className="ledger-entry__time">{formatFullDate(message.timestamp)}</span>
        <span className="ledger-entry__channel" style={{ color: channelColor }}>
          {channelIcon} {message.channel.toUpperCase()}
        </span>
        <span className="ledger-entry__sender" style={{ color: priorityColor ?? channelColor }}>
          {message.sender}
        </span>
        <span className="ledger-entry__content">
          {message.content.length > 60 && !expanded
            ? message.content.slice(0, 60) + "..."
            : message.content}
        </span>
        {message.jobId && (
          <span className="ledger-entry__job">
            <code>{message.jobId.slice(0, 8)}</code>
          </span>
        )}
      </div>

      {expanded && (
        <div className="ledger-entry__details">
          <div className="ledger-entry__detail">
            <span className="ledger-entry__label">Full Message:</span>
            <span className="ledger-entry__value">{message.content}</span>
          </div>
          <div className="ledger-entry__detail">
            <span className="ledger-entry__label">ID:</span>
            <span className="ledger-entry__value"><code>{message.id}</code></span>
          </div>
          {message.jobId && (
            <div className="ledger-entry__detail">
              <span className="ledger-entry__label">Job ID:</span>
              <span className="ledger-entry__value"><code>{message.jobId}</code></span>
            </div>
          )}
          <div className="ledger-entry__detail">
            <span className="ledger-entry__label">Priority:</span>
            <span className="ledger-entry__value" style={{ color: priorityColor }}>
              {message.priority.toUpperCase()}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Filter Bar
// =============================================================================

interface FilterBarProps {
  filters: LedgerFilters;
  onFiltersChange: (filters: LedgerFilters) => void;
  onSearch: () => void;
}

function FilterBar({ filters, onFiltersChange, onSearch }: FilterBarProps) {
  const channels: (CommChannel | "all")[] = ["all", "street", "fixer", "runner", "matrix", "corp", "priority"];

  return (
    <div className="ledger-filters">
      <div className="ledger-filters__row">
        <div className="ledger-filters__group">
          <label className="ledger-filters__label">Channel:</label>
          <select
            className="ledger-filters__select"
            value={filters.channel}
            onChange={(e) => onFiltersChange({ ...filters, channel: e.target.value as CommChannel | "all" })}
          >
            {channels.map((ch) => (
              <option key={ch} value={ch}>
                {ch.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <div className="ledger-filters__group ledger-filters__group--search">
          <label className="ledger-filters__label">Search:</label>
          <input
            type="text"
            className="ledger-filters__input"
            placeholder="Search messages..."
            value={filters.search}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && onSearch()}
          />
        </div>

        <button className="ledger-filters__btn" onClick={onSearch}>
          Search
        </button>
      </div>
    </div>
  );
}

// =============================================================================
// Run Ledger
// =============================================================================

interface RunLedgerProps {
  pageSize?: number;
  onClose?: () => void;
}

export function RunLedger({ pageSize = 50, onClose }: RunLedgerProps) {
  const [messages, setMessages] = useState<CommMessage[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filters, setFilters] = useState<LedgerFilters>({
    channel: "all",
    search: "",
  });
  const [retentionDays, setRetentionDays] = useState(7);
  const [showSettings, setShowSettings] = useState(false);

  // Load messages
  const loadPage = useCallback(async () => {
    setLoading(true);
    try {
      const channel = filters.channel === "all" ? undefined : filters.channel;
      const result = await loadMessages({
        limit: pageSize,
        offset: currentPage * pageSize,
        channel,
      });

      // Client-side search filter
      const filtered = filters.search
        ? result.filter((m) =>
            m.content.toLowerCase().includes(filters.search.toLowerCase()) ||
            m.sender.toLowerCase().includes(filters.search.toLowerCase())
          )
        : result;

      setMessages(filtered);

      const count = await getMessageCount(channel);
      setTotalCount(count);
    } catch (err) {
      console.error("[RunLedger] Failed to load messages:", err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, filters]);

  // Initial load and settings
  useEffect(() => {
    loadPage();
    getSettings().then((s) => setRetentionDays(s.retentionDays));
  }, [loadPage]);

  // Pagination
  const totalPages = Math.ceil(totalCount / pageSize);

  const handleSearch = () => {
    setCurrentPage(0);
    loadPage();
  };

  const handleExport = async () => {
    try {
      await downloadChatterExport();
    } catch (err) {
      console.error("[RunLedger] Export failed:", err);
    }
  };

  const handleClean = async () => {
    if (!confirm(`Delete messages older than ${retentionDays} days?`)) return;
    try {
      const deleted = await cleanOldMessages(retentionDays);
      alert(`Cleaned ${deleted} old messages.`);
      loadPage();
    } catch (err) {
      console.error("[RunLedger] Clean failed:", err);
    }
  };

  const handleClearAll = async () => {
    if (!confirm("Delete ALL messages? This cannot be undone.")) return;
    try {
      await clearAllMessages();
      setMessages([]);
      setTotalCount(0);
    } catch (err) {
      console.error("[RunLedger] Clear failed:", err);
    }
  };

  const handleRetentionChange = async (days: number) => {
    setRetentionDays(days);
    await updateSettings({ retentionDays: days });
  };

  return (
    <div className="run-ledger">
      {/* Header */}
      <div className="run-ledger__header">
        <div className="run-ledger__title">
          <span className="run-ledger__icon">◈</span>
          <span className="run-ledger__title-text">RUN LEDGER</span>
          <span className="run-ledger__count">{totalCount.toLocaleString()} entries</span>
        </div>
        <div className="run-ledger__actions">
          <button className="run-ledger__btn" onClick={handleExport} title="Export to JSON">
            ↓ Export
          </button>
          <button className="run-ledger__btn" onClick={() => setShowSettings(!showSettings)} title="Settings">
            ⚙
          </button>
          {onClose && (
            <button className="run-ledger__btn run-ledger__btn--close" onClick={onClose}>
              ×
            </button>
          )}
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="run-ledger__settings">
          <div className="run-ledger__setting">
            <label>Retention (days):</label>
            <input
              type="number"
              min={1}
              max={365}
              value={retentionDays}
              onChange={(e) => handleRetentionChange(parseInt(e.target.value) || 7)}
            />
          </div>
          <button className="run-ledger__btn run-ledger__btn--danger" onClick={handleClean}>
            Clean Old
          </button>
          <button className="run-ledger__btn run-ledger__btn--danger" onClick={handleClearAll}>
            Clear All
          </button>
        </div>
      )}

      {/* Filters */}
      <FilterBar filters={filters} onFiltersChange={setFilters} onSearch={handleSearch} />

      {/* Content */}
      <div className="run-ledger__content">
        {loading ? (
          <div className="run-ledger__loading">
            <span className="run-ledger__spinner">◌</span>
            <span>Loading ledger...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="run-ledger__empty">
            <span className="run-ledger__empty-icon">◌</span>
            <span className="run-ledger__empty-text">No entries in the ledger.</span>
          </div>
        ) : (
          <div className="run-ledger__entries">
            {messages.map((msg) => (
              <LedgerEntry
                key={msg.id}
                message={msg}
                expanded={expandedId === msg.id}
                onToggle={() => setExpandedId(expandedId === msg.id ? null : msg.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="run-ledger__pagination">
          <button
            className="run-ledger__page-btn"
            disabled={currentPage === 0}
            onClick={() => setCurrentPage(0)}
          >
            ««
          </button>
          <button
            className="run-ledger__page-btn"
            disabled={currentPage === 0}
            onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
          >
            «
          </button>
          <span className="run-ledger__page-info">
            Page {currentPage + 1} of {totalPages}
          </span>
          <button
            className="run-ledger__page-btn"
            disabled={currentPage >= totalPages - 1}
            onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
          >
            »
          </button>
          <button
            className="run-ledger__page-btn"
            disabled={currentPage >= totalPages - 1}
            onClick={() => setCurrentPage(totalPages - 1)}
          >
            »»
          </button>
        </div>
      )}
    </div>
  );
}

export default RunLedger;
