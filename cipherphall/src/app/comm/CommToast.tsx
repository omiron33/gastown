// src/app/comm/CommToast.tsx
// Comm Toast - Corner popup notifications for new chatter

import React, { useEffect, useState, useRef } from "react";
import {
  useComm,
  CommMessage,
  getChannelColor,
  getChannelIcon,
  getPriorityColor,
} from "./CommContext";

// =============================================================================
// Types
// =============================================================================

interface ToastItem {
  message: CommMessage;
  id: string;
  exiting: boolean;
}

interface ToastCardProps {
  message: CommMessage;
  onDismiss: () => void;
  isExiting: boolean;
}

// =============================================================================
// Toast Card
// =============================================================================

function ToastCard({ message, onDismiss, isExiting }: ToastCardProps) {
  const [isEntering, setIsEntering] = useState(true);
  const channelColor = getChannelColor(message.channel);
  const channelIcon = getChannelIcon(message.channel);
  const priorityColor = message.priority !== "normal" ? getPriorityColor(message.priority) : undefined;

  // Entry animation
  useEffect(() => {
    const timer = setTimeout(() => setIsEntering(false), 300);
    return () => clearTimeout(timer);
  }, []);

  const timeStr = message.timestamp.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const isCritical = message.priority === "critical";

  return (
    <div
      className={`comm-toast ${isEntering ? "comm-toast--entering" : ""} ${isExiting ? "comm-toast--exiting" : ""} ${isCritical ? "comm-toast--critical" : ""}`}
      style={{ borderColor: priorityColor ?? channelColor }}
    >
      <div className="comm-toast__header">
        <span className="comm-toast__channel" style={{ color: channelColor }}>
          {channelIcon}
        </span>
        <span className="comm-toast__sender" style={{ color: priorityColor ?? channelColor }}>
          {message.sender}
        </span>
        <span className="comm-toast__time">{timeStr}</span>
        <button className="comm-toast__close" onClick={onDismiss}>
          ×
        </button>
      </div>
      <div className="comm-toast__content">
        {message.content}
      </div>

      {/* Glitch effect for critical */}
      {isCritical && <div className="comm-toast__glitch" />}
    </div>
  );
}

// =============================================================================
// Comm Toast Stack
// =============================================================================

interface CommToastProps {
  maxToasts?: number;
  autoHideDelay?: number;
  position?: "top-right" | "top-left" | "bottom-right" | "bottom-left";
  filterPriority?: ("low" | "normal" | "high" | "critical")[];
}

export function CommToast({
  maxToasts = 3,
  autoHideDelay = 5000,
  position = "bottom-right",
  filterPriority,
}: CommToastProps) {
  const { state } = useComm();
  const { messages } = state;
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initialRenderRef = useRef(true);

  // Watch for new messages
  useEffect(() => {
    // Skip initial render to avoid showing all existing messages
    if (initialRenderRef.current) {
      initialRenderRef.current = false;
      // Mark existing messages as seen
      messages.forEach((m) => seenIdsRef.current.add(m.id));
      return;
    }

    // Find new messages we haven't seen
    const newMessages = messages.filter((m) => {
      if (seenIdsRef.current.has(m.id)) return false;
      seenIdsRef.current.add(m.id);

      // Apply priority filter if specified
      if (filterPriority && !filterPriority.includes(m.priority)) return false;

      return true;
    });

    if (newMessages.length === 0) return;

    // Add new toasts
    const newToasts: ToastItem[] = newMessages.map((m) => ({
      message: m,
      id: m.id,
      exiting: false,
    }));

    setToasts((prev) => [...newToasts, ...prev].slice(0, maxToasts));
  }, [messages, filterPriority, maxToasts]);

  // Auto-hide toasts
  useEffect(() => {
    if (autoHideDelay <= 0) return;

    const timers: ReturnType<typeof setTimeout>[] = [];

    toasts.forEach((toast) => {
      if (toast.exiting) return;

      const age = Date.now() - toast.message.timestamp.getTime();
      const remaining = autoHideDelay - age;

      if (remaining > 0) {
        timers.push(
          setTimeout(() => {
            dismissToast(toast.id);
          }, remaining)
        );
      } else {
        // Already expired
        dismissToast(toast.id);
      }
    });

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [toasts, autoHideDelay]);

  const dismissToast = (id: string) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, exiting: true } : t))
    );

    // Remove after animation
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 200);
  };

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div className={`comm-toast-stack comm-toast-stack--${position}`}>
      {toasts.map((toast) => (
        <ToastCard
          key={toast.id}
          message={toast.message}
          isExiting={toast.exiting}
          onDismiss={() => dismissToast(toast.id)}
        />
      ))}
    </div>
  );
}

export default CommToast;
