// src/app/mail/MailDrop.tsx
// Mail Drop - Inbox view for fixer mail system

import React, { useState, useMemo } from "react";
import type { MailThread, MailMessage, Fixer, MailState } from "./mailTypes";
import { DEFAULT_FIXERS } from "./mailTypes";

// =============================================================================
// Demo Data
// =============================================================================

const DEMO_THREADS: MailThread[] = [
  {
    id: "thread-1",
    participants: ["ms-claude"],
    subject: "Contract Completed: RAZOR",
    lastMessage: new Date(Date.now() - 1000 * 60 * 5),
    messageCount: 2,
    unreadCount: 1,
    encrypted: true,
    pinned: false,
    archived: false,
  },
  {
    id: "thread-2",
    participants: ["mr-codex"],
    subject: "New Contract Available",
    lastMessage: new Date(Date.now() - 1000 * 60 * 30),
    messageCount: 1,
    unreadCount: 1,
    encrypted: false,
    pinned: true,
    archived: false,
  },
  {
    id: "thread-3",
    participants: ["the-watcher"],
    subject: "The shadows speak...",
    lastMessage: new Date(Date.now() - 1000 * 60 * 60 * 2),
    messageCount: 3,
    unreadCount: 0,
    encrypted: true,
    pinned: false,
    archived: false,
  },
];

const DEMO_MESSAGES: Record<string, MailMessage[]> = {
  "thread-1": [
    {
      id: "msg-1-1",
      threadId: "thread-1",
      from: "ms-claude",
      to: "player",
      subject: "Contract Completed: RAZOR",
      body: "Shadowrunner,\n\nYour runner RAZOR has successfully extracted.\n\nPayment: ¥2,450\n\nThe creds are in your account. Until the next run.\n\n— Ms. Claude",
      timestamp: new Date(Date.now() - 1000 * 60 * 5),
      read: false,
      encrypted: true,
    },
    {
      id: "msg-1-0",
      threadId: "thread-1",
      from: "player",
      to: "ms-claude",
      subject: "Re: Contract Completed: RAZOR",
      body: "Thanks for the update. RAZOR did good work.",
      timestamp: new Date(Date.now() - 1000 * 60 * 10),
      read: true,
      encrypted: true,
    },
  ],
  "thread-2": [
    {
      id: "msg-2-1",
      threadId: "thread-2",
      from: "mr-codex",
      to: "player",
      subject: "New Contract Available",
      body: "Got a hot lead for you, chummer.\n\nTarget: database optimization\nPriority: HIGH\n\nInterested? Just say the word and I'll queue it up.\n\n— Mr. Codex",
      timestamp: new Date(Date.now() - 1000 * 60 * 30),
      read: false,
      encrypted: false,
    },
  ],
  "thread-3": [
    {
      id: "msg-3-1",
      threadId: "thread-3",
      from: "the-watcher",
      to: "player",
      subject: "The shadows speak...",
      body: "The data flows eternal...\n\nI've observed patterns in the Matrix. Something stirs in the corporate nodes.\n\nWatch your trace levels.\n\n...the shadows remember.\n\n— The Watcher",
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
      read: true,
      encrypted: true,
    },
  ],
};

// =============================================================================
// Thread Row
// =============================================================================

interface ThreadRowProps {
  thread: MailThread;
  fixer: Fixer | undefined;
  isSelected: boolean;
  onClick: () => void;
}

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / (1000 * 60));
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffMin < 1) return "now";
  if (diffMin < 60) return `${diffMin}m`;
  if (diffHour < 24) return `${diffHour}h`;
  if (diffDay < 7) return `${diffDay}d`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function ThreadRow({ thread, fixer, isSelected, onClick }: ThreadRowProps) {
  const hasUnread = thread.unreadCount > 0;

  return (
    <div
      className={`mail-thread ${isSelected ? "mail-thread--selected" : ""} ${hasUnread ? "mail-thread--unread" : ""}`}
      onClick={onClick}
    >
      <div className="mail-thread__header">
        <div className="mail-thread__sender">
          {fixer?.isOnline && <span className="mail-thread__online">◉</span>}
          <span className="mail-thread__handle">{fixer?.handle ?? "UNKNOWN"}</span>
          {thread.encrypted && <span className="mail-thread__encrypted" title="Encrypted">🔒</span>}
        </div>
        <span className="mail-thread__time">{formatRelativeTime(thread.lastMessage)}</span>
      </div>

      <div className="mail-thread__subject">
        {thread.pinned && <span className="mail-thread__pin">📌</span>}
        {thread.subject}
      </div>

      <div className="mail-thread__meta">
        <span className="mail-thread__count">{thread.messageCount} messages</span>
        {hasUnread && (
          <span className="mail-thread__badge">{thread.unreadCount}</span>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// Fixer Status Bar
// =============================================================================

interface FixerStatusProps {
  fixers: Fixer[];
  onFixerClick?: (fixer: Fixer) => void;
}

function FixerStatus({ fixers, onFixerClick }: FixerStatusProps) {
  return (
    <div className="mail-fixers">
      <span className="mail-fixers__label">CONTACTS:</span>
      {fixers.map((fixer) => (
        <div
          key={fixer.id}
          className={`mail-fixer ${fixer.isOnline ? "mail-fixer--online" : "mail-fixer--offline"}`}
          onClick={() => onFixerClick?.(fixer)}
          title={`${fixer.name} - ${fixer.isOnline ? "Online" : "Offline"}`}
        >
          <span className="mail-fixer__status">{fixer.isOnline ? "◉" : "○"}</span>
          <span className="mail-fixer__handle">{fixer.handle}</span>
        </div>
      ))}
    </div>
  );
}

// =============================================================================
// Mail Drop
// =============================================================================

interface MailDropProps {
  onThreadSelect?: (thread: MailThread, messages: MailMessage[]) => void;
  onCompose?: (fixer?: Fixer) => void;
  onClose?: () => void;
}

export function MailDrop({ onThreadSelect, onCompose, onClose }: MailDropProps) {
  const [threads] = useState<MailThread[]>(DEMO_THREADS);
  const [fixers] = useState<Fixer[]>(DEFAULT_FIXERS);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "unread" | "pinned">("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Filter threads
  const filteredThreads = useMemo(() => {
    let result = threads.filter((t) => !t.archived);

    if (filter === "unread") {
      result = result.filter((t) => t.unreadCount > 0);
    } else if (filter === "pinned") {
      result = result.filter((t) => t.pinned);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter((t) =>
        t.subject.toLowerCase().includes(query) ||
        t.participants.some((p) => {
          const fixer = fixers.find((f) => f.id === p);
          return fixer?.name.toLowerCase().includes(query) ||
                 fixer?.handle.toLowerCase().includes(query);
        })
      );
    }

    // Sort by pinned first, then by date
    return result.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.lastMessage.getTime() - a.lastMessage.getTime();
    });
  }, [threads, filter, searchQuery, fixers]);

  const totalUnread = threads.reduce((sum, t) => sum + t.unreadCount, 0);

  const handleThreadClick = (thread: MailThread) => {
    setSelectedThreadId(thread.id);
    const messages = DEMO_MESSAGES[thread.id] ?? [];
    onThreadSelect?.(thread, messages);
  };

  const getFixerForThread = (thread: MailThread): Fixer | undefined => {
    const fixerId = thread.participants.find((p) => p !== "player");
    return fixers.find((f) => f.id === fixerId);
  };

  return (
    <div className="mail-drop">
      {/* Header */}
      <div className="mail-drop__header">
        <div className="mail-drop__title">
          <span className="mail-drop__icon">◆</span>
          <span className="mail-drop__title-text">FIXER MAIL</span>
          {totalUnread > 0 && (
            <span className="mail-drop__unread-badge">{totalUnread}</span>
          )}
        </div>
        <div className="mail-drop__actions">
          <button className="mail-drop__btn" onClick={() => onCompose?.()} title="Compose">
            +
          </button>
          {onClose && (
            <button className="mail-drop__btn mail-drop__btn--close" onClick={onClose}>
              ×
            </button>
          )}
        </div>
      </div>

      {/* Fixer Status */}
      <FixerStatus fixers={fixers} onFixerClick={(f) => onCompose?.(f)} />

      {/* Filters */}
      <div className="mail-drop__filters">
        <div className="mail-drop__filter-tabs">
          <button
            className={`mail-drop__filter ${filter === "all" ? "mail-drop__filter--active" : ""}`}
            onClick={() => setFilter("all")}
          >
            All
          </button>
          <button
            className={`mail-drop__filter ${filter === "unread" ? "mail-drop__filter--active" : ""}`}
            onClick={() => setFilter("unread")}
          >
            Unread
          </button>
          <button
            className={`mail-drop__filter ${filter === "pinned" ? "mail-drop__filter--active" : ""}`}
            onClick={() => setFilter("pinned")}
          >
            Pinned
          </button>
        </div>
        <input
          type="text"
          className="mail-drop__search"
          placeholder="Search mail..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Thread List */}
      <div className="mail-drop__threads">
        {filteredThreads.length === 0 ? (
          <div className="mail-drop__empty">
            <span className="mail-drop__empty-icon">◌</span>
            <span className="mail-drop__empty-text">
              {filter === "unread"
                ? "No unread mail."
                : filter === "pinned"
                ? "No pinned mail."
                : searchQuery
                ? "No matching mail."
                : "Mail drop is empty."}
            </span>
          </div>
        ) : (
          filteredThreads.map((thread) => (
            <ThreadRow
              key={thread.id}
              thread={thread}
              fixer={getFixerForThread(thread)}
              isSelected={selectedThreadId === thread.id}
              onClick={() => handleThreadClick(thread)}
            />
          ))
        )}
      </div>

      {/* Footer */}
      <div className="mail-drop__footer">
        <span className="mail-drop__count">
          {filteredThreads.length} thread{filteredThreads.length !== 1 ? "s" : ""}
        </span>
        <span className="mail-drop__encrypted">
          🔒 End-to-end encrypted
        </span>
      </div>
    </div>
  );
}

export default MailDrop;
