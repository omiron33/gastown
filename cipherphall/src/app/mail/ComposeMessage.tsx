// src/app/mail/ComposeMessage.tsx
// Compose Message - Create and send new mail to fixers, mayor, and rigs

import React, { useState, useMemo } from "react";
import type { Fixer, MailMessage, MailRecipient, AgentRecipient } from "./mailTypes";
import {
  DEFAULT_FIXERS,
  DEFAULT_AGENTS,
  getAllRecipients,
  getRecipientId,
  getRecipientHandle,
  getRecipientName,
  isRecipientOnline,
  getRecipientAddress,
} from "./mailTypes";

// =============================================================================
// Recipient Type Icons
// =============================================================================

/** Icon for recipient type */
function RecipientTypeIcon({ type }: { type: "fixer" | "agent" }) {
  if (type === "agent") {
    return <span className="compose-recipient__type-icon" title="Gas Town Agent">⚡</span>;
  }
  return <span className="compose-recipient__type-icon" title="Fixer">☎</span>;
}

/** Role badge for agents */
function RoleBadge({ role }: { role: AgentRecipient["role"] }) {
  const roleColors: Record<AgentRecipient["role"], string> = {
    mayor: "#ffd700",
    deacon: "#9370db",
    polecat: "#00ff88",
    crew: "#00bfff",
    witness: "#ff69b4",
    refinery: "#ff8c00",
    dog: "#dc143c",
  };
  return (
    <span
      className="compose-recipient__role-badge"
      style={{ backgroundColor: roleColors[role] || "#666" }}
    >
      {role.charAt(0).toUpperCase()}
    </span>
  );
}

// =============================================================================
// Recipient Selector
// =============================================================================

interface RecipientSelectorProps {
  recipients: MailRecipient[];
  selectedId: string | null;
  onSelect: (recipient: MailRecipient) => void;
}

function RecipientSelector({ recipients, selectedId, onSelect }: RecipientSelectorProps) {
  // Group recipients by type
  const agents = recipients.filter((r) => r.type === "agent");
  const fixers = recipients.filter((r) => r.type === "fixer");

  return (
    <div className="compose-recipients">
      <span className="compose-recipients__label">To:</span>
      <div className="compose-recipients__list">
        {/* Agents section */}
        {agents.length > 0 && (
          <div className="compose-recipients__group">
            <span className="compose-recipients__group-label">Agents</span>
            <div className="compose-recipients__group-items">
              {agents.map((recipient) => {
                const id = getRecipientId(recipient);
                const handle = getRecipientHandle(recipient);
                const online = isRecipientOnline(recipient);
                const agent = recipient.data as AgentRecipient;
                return (
                  <button
                    key={id}
                    className={`compose-recipient compose-recipient--agent ${selectedId === id ? "compose-recipient--selected" : ""} ${online ? "compose-recipient--online" : ""}`}
                    onClick={() => onSelect(recipient)}
                  >
                    <RoleBadge role={agent.role} />
                    <span className="compose-recipient__status">
                      {online ? "◉" : "○"}
                    </span>
                    <span className="compose-recipient__handle">{handle}</span>
                    {agent.hasWork && (
                      <span className="compose-recipient__busy" title="Has active work">⚙</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Fixers section */}
        {fixers.length > 0 && (
          <div className="compose-recipients__group">
            <span className="compose-recipients__group-label">Fixers</span>
            <div className="compose-recipients__group-items">
              {fixers.map((recipient) => {
                const id = getRecipientId(recipient);
                const handle = getRecipientHandle(recipient);
                const online = isRecipientOnline(recipient);
                return (
                  <button
                    key={id}
                    className={`compose-recipient compose-recipient--fixer ${selectedId === id ? "compose-recipient--selected" : ""} ${online ? "compose-recipient--online" : ""}`}
                    onClick={() => onSelect(recipient)}
                  >
                    <RecipientTypeIcon type="fixer" />
                    <span className="compose-recipient__status">
                      {online ? "◉" : "○"}
                    </span>
                    <span className="compose-recipient__handle">{handle}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// Compose Message
// =============================================================================

/**
 * Mail send payload with recipient metadata
 */
export interface MailSendPayload {
  /** The composed message */
  message: Omit<MailMessage, "id" | "timestamp" | "read">;
  /** Recipient metadata for routing */
  recipient: MailRecipient;
  /** Target address for sending */
  address: string;
}

interface ComposeMessageProps {
  /** Initial recipient (can be a fixer or wrapped in MailRecipient) */
  initialRecipient?: MailRecipient | Fixer;
  initialSubject?: string;
  /** Additional agents to show beyond defaults (from town roster) */
  agents?: AgentRecipient[];
  /** Callback when message is sent - receives full payload with recipient info */
  onSend?: (payload: MailSendPayload) => void;
  /** Legacy callback - receives just the message */
  onSendMessage?: (message: Omit<MailMessage, "id" | "timestamp" | "read">) => void;
  onCancel?: () => void;
}

export function ComposeMessage({
  initialRecipient,
  initialSubject = "",
  agents = [],
  onSend,
  onSendMessage,
  onCancel,
}: ComposeMessageProps) {
  // Combine default agents with any additional agents from roster
  const allAgents = useMemo(() => {
    const combined = [...DEFAULT_AGENTS];
    for (const agent of agents) {
      if (!combined.some((a) => a.id === agent.id)) {
        combined.push(agent);
      }
    }
    return combined;
  }, [agents]);

  // Get all recipients
  const recipients = useMemo(
    () => getAllRecipients(DEFAULT_FIXERS, allAgents),
    [allAgents]
  );

  // Normalize initial recipient to MailRecipient
  const normalizedInitial = useMemo(() => {
    if (!initialRecipient) return null;
    if ("type" in initialRecipient) return initialRecipient;
    // It's a raw Fixer, wrap it
    return { type: "fixer" as const, data: initialRecipient };
  }, [initialRecipient]);

  const [recipient, setRecipient] = useState<MailRecipient | null>(normalizedInitial);
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState("");
  const [encrypted, setEncrypted] = useState(true);
  const [sending, setSending] = useState(false);

  const selectedId = recipient ? getRecipientId(recipient) : null;

  const canSend = useMemo(() => {
    return recipient && subject.trim() && body.trim() && !sending;
  }, [recipient, subject, body, sending]);

  const handleSend = async () => {
    if (!canSend || !recipient) return;

    setSending(true);

    const address = getRecipientAddress(recipient);
    const message: Omit<MailMessage, "id" | "timestamp" | "read"> = {
      threadId: `thread-${Date.now()}`,
      from: "player",
      to: address,
      subject: subject.trim(),
      body: body.trim(),
      encrypted,
      metadata: {
        // Include recipient type for routing decisions
        ...(recipient.type === "agent" && {
          priority: recipient.data.role === "mayor" ? "urgent" : "normal",
        }),
      },
    };

    try {
      // Call the new callback with full payload
      if (onSend) {
        onSend({ message, recipient, address });
      }
      // Also call legacy callback if provided
      if (onSendMessage) {
        onSendMessage(message);
      }
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSend();
    }
    if (e.key === "Escape") {
      onCancel?.();
    }
  };

  const characterCount = body.length;
  const maxCharacters = 5000;

  return (
    <div className="compose-message" onKeyDown={handleKeyDown}>
      {/* Header */}
      <div className="compose-message__header">
        <div className="compose-message__title">
          <span className="compose-message__icon">✉</span>
          <span className="compose-message__title-text">COMPOSE MESSAGE</span>
        </div>
        <div className="compose-message__actions">
          <button
            className={`compose-message__encrypt ${encrypted ? "compose-message__encrypt--active" : ""}`}
            onClick={() => setEncrypted(!encrypted)}
            title={encrypted ? "Encryption ON" : "Encryption OFF"}
          >
            {encrypted ? "🔒" : "🔓"}
          </button>
          {onCancel && (
            <button className="compose-message__cancel" onClick={onCancel}>
              ×
            </button>
          )}
        </div>
      </div>

      {/* Recipient */}
      <RecipientSelector
        recipients={recipients}
        selectedId={selectedId}
        onSelect={setRecipient}
      />

      {/* Subject */}
      <div className="compose-field">
        <label className="compose-field__label">Subject:</label>
        <input
          type="text"
          className="compose-field__input"
          placeholder="Message subject..."
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          maxLength={200}
        />
      </div>

      {/* Body */}
      <div className="compose-body">
        <textarea
          className="compose-body__input"
          placeholder="Write your message..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={maxCharacters}
          rows={10}
        />
        <div className="compose-body__footer">
          <span className="compose-body__count">
            {characterCount} / {maxCharacters}
          </span>
          <span className="compose-body__hint">
            Ctrl+Enter to send
          </span>
        </div>
      </div>

      {/* Encryption notice */}
      <div className={`compose-encryption ${encrypted ? "compose-encryption--enabled" : "compose-encryption--disabled"}`}>
        {encrypted ? (
          <>🔒 Message will be encrypted end-to-end</>
        ) : (
          <>⚠️ Message will be sent unencrypted</>
        )}
      </div>

      {/* Actions */}
      <div className="compose-actions">
        <button
          className="compose-actions__btn compose-actions__btn--secondary"
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          className="compose-actions__btn compose-actions__btn--primary"
          onClick={handleSend}
          disabled={!canSend}
        >
          {sending ? "Sending..." : "Send Message"}
        </button>
      </div>

      {/* Selected recipient info */}
      {recipient && (
        <div className="compose-recipient-info">
          <span className="compose-recipient-info__type">
            {recipient.type === "agent" ? "⚡ Agent" : "☎ Fixer"}
          </span>
          <span className="compose-recipient-info__name">
            {getRecipientName(recipient)}
          </span>
          <span className={`compose-recipient-info__status ${isRecipientOnline(recipient) ? "compose-recipient-info__status--online" : ""}`}>
            {isRecipientOnline(recipient) ? "◉ Online" : "○ Offline"}
          </span>
          {recipient.type === "fixer" && (
            <span className="compose-recipient-info__trust">
              Trust: {recipient.data.trustLevel}%
            </span>
          )}
          {recipient.type === "agent" && (
            <span className="compose-recipient-info__address">
              @{getRecipientAddress(recipient)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default ComposeMessage;
