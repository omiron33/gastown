// src/app/mail/MessageThread.tsx
// Message Thread - Conversation view for a mail thread

import React, { useState, useRef, useEffect } from "react";
import type { MailThread, MailMessage, Fixer } from "./mailTypes";
import { DEFAULT_FIXERS, FIXER_STYLES } from "./mailTypes";

// =============================================================================
// Message Bubble
// =============================================================================

interface MessageBubbleProps {
  message: MailMessage;
  fixer?: Fixer;
  isPlayer: boolean;
}

function formatTimestamp(date: Date): string {
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function MessageBubble({ message, fixer, isPlayer }: MessageBubbleProps) {
  const [expanded, setExpanded] = useState(false);

  const senderName = isPlayer ? "You" : fixer?.name ?? "Unknown";
  const senderHandle = isPlayer ? "RUNNER" : fixer?.handle ?? "???";

  return (
    <div className={`msg-bubble ${isPlayer ? "msg-bubble--player" : "msg-bubble--fixer"}`}>
      <div className="msg-bubble__header">
        <span className="msg-bubble__sender">{senderName}</span>
        <span className="msg-bubble__handle">[{senderHandle}]</span>
        <span className="msg-bubble__time">{formatTimestamp(message.timestamp)}</span>
        {message.encrypted && (
          <span className="msg-bubble__encrypted" title="Encrypted">🔒</span>
        )}
      </div>

      <div className="msg-bubble__body">
        {message.body.split("\n").map((line, i) => (
          <p key={i} className="msg-bubble__line">
            {line || <br />}
          </p>
        ))}
      </div>

      {message.attachments && message.attachments.length > 0 && (
        <div className="msg-bubble__attachments">
          {message.attachments.map((att) => (
            <div key={att.id} className="msg-attachment">
              <span className="msg-attachment__icon">📎</span>
              <span className="msg-attachment__name">{att.name}</span>
              <span className="msg-attachment__type">[{att.type.toUpperCase()}]</span>
              {att.encrypted && <span className="msg-attachment__lock">🔒</span>}
            </div>
          ))}
        </div>
      )}

      {message.metadata?.jobId && (
        <div className="msg-bubble__meta">
          <span className="msg-bubble__meta-label">Contract:</span>
          <code className="msg-bubble__meta-value">{message.metadata.jobId.slice(0, 8)}</code>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Quick Reply
// =============================================================================

interface QuickReplyProps {
  onSend: (content: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

function QuickReply({ onSend, placeholder = "Send message...", disabled }: QuickReplyProps) {
  const [content, setContent] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = () => {
    if (!content.trim() || disabled) return;
    onSend(content.trim());
    setContent("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="quick-reply">
      <textarea
        ref={textareaRef}
        className="quick-reply__input"
        placeholder={placeholder}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        rows={2}
      />
      <button
        className="quick-reply__send"
        onClick={handleSend}
        disabled={disabled || !content.trim()}
      >
        Send
      </button>
    </div>
  );
}

// =============================================================================
// Message Thread
// =============================================================================

interface MessageThreadProps {
  thread: MailThread;
  messages: MailMessage[];
  onBack?: () => void;
  onSendReply?: (content: string) => void;
  onPin?: () => void;
  onArchive?: () => void;
}

export function MessageThread({
  thread,
  messages,
  onBack,
  onSendReply,
  onPin,
  onArchive,
}: MessageThreadProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fixers = DEFAULT_FIXERS;

  // Get the fixer for this thread
  const fixerId = thread.participants.find((p) => p !== "player");
  const fixer = fixers.find((f) => f.id === fixerId);

  // Sort messages by timestamp (oldest first for display)
  const sortedMessages = [...messages].sort(
    (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
  );

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleReply = (content: string) => {
    onSendReply?.(content);
  };

  return (
    <div className="msg-thread">
      {/* Header */}
      <div className="msg-thread__header">
        <div className="msg-thread__nav">
          {onBack && (
            <button className="msg-thread__back" onClick={onBack}>
              ← Back
            </button>
          )}
        </div>

        <div className="msg-thread__info">
          <div className="msg-thread__subject">{thread.subject}</div>
          <div className="msg-thread__participants">
            with <strong>{fixer?.name ?? "Unknown"}</strong>
            {fixer?.isOnline && (
              <span className="msg-thread__online">◉ Online</span>
            )}
          </div>
        </div>

        <div className="msg-thread__actions">
          <button
            className={`msg-thread__action ${thread.pinned ? "msg-thread__action--active" : ""}`}
            onClick={onPin}
            title={thread.pinned ? "Unpin" : "Pin"}
          >
            📌
          </button>
          <button
            className="msg-thread__action"
            onClick={onArchive}
            title="Archive"
          >
            📥
          </button>
        </div>
      </div>

      {/* Encryption Notice */}
      {thread.encrypted && (
        <div className="msg-thread__encrypted-notice">
          🔒 This conversation is end-to-end encrypted
        </div>
      )}

      {/* Messages */}
      <div className="msg-thread__messages">
        {sortedMessages.length === 0 ? (
          <div className="msg-thread__empty">
            <span className="msg-thread__empty-icon">◌</span>
            <span className="msg-thread__empty-text">No messages yet.</span>
          </div>
        ) : (
          sortedMessages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              fixer={fixer}
              isPlayer={msg.from === "player"}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Reply */}
      <div className="msg-thread__footer">
        <QuickReply
          onSend={handleReply}
          placeholder={`Reply to ${fixer?.handle ?? "fixer"}...`}
          disabled={!onSendReply}
        />
      </div>
    </div>
  );
}

export default MessageThread;
