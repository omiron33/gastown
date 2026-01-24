// src/app/comm/AlertStack.tsx
// Alert Stack - Priority notifications overlay

import React, { useEffect, useState } from "react";
import { useComm, CommAlert } from "./CommContext";

interface AlertCardProps {
  alert: CommAlert;
  onDismiss: () => void;
}

function getAlertColor(type: CommAlert["type"]): string {
  switch (type) {
    case "ice": return "#ff0040";
    case "flatline": return "#ff0040";
    case "extraction": return "#ffd700";
    case "trace": return "#ff6600";
    case "system": return "#00d4ff";
    default: return "#888";
  }
}

function getAlertIcon(type: CommAlert["type"]): string {
  switch (type) {
    case "ice": return "⚡";
    case "flatline": return "✗";
    case "extraction": return "✓";
    case "trace": return "~";
    case "system": return "◈";
    default: return "!";
  }
}

function AlertCard({ alert, onDismiss }: AlertCardProps) {
  const [isEntering, setIsEntering] = useState(true);
  const [isExiting, setIsExiting] = useState(false);
  const color = getAlertColor(alert.type);
  const icon = getAlertIcon(alert.type);

  // Entry animation
  useEffect(() => {
    const timer = setTimeout(() => setIsEntering(false), 300);
    return () => clearTimeout(timer);
  }, []);

  // Handle dismiss with exit animation
  const handleDismiss = () => {
    setIsExiting(true);
    setTimeout(onDismiss, 200);
  };

  const timeStr = alert.timestamp.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return (
    <div
      className={`alert-card alert-card--${alert.type} ${isEntering ? "alert-card--entering" : ""} ${isExiting ? "alert-card--exiting" : ""}`}
      style={{ borderColor: color }}
    >
      <div className="alert-card__header">
        <span className="alert-card__icon" style={{ color }}>
          {icon}
        </span>
        <span className="alert-card__title">{alert.title}</span>
        <button className="alert-card__close" onClick={handleDismiss}>
          ×
        </button>
      </div>
      <div className="alert-card__body">
        <p className="alert-card__message">{alert.message}</p>
        {alert.jobId && (
          <span className="alert-card__job">
            Contract: <code>{alert.jobId.slice(0, 8)}</code>
          </span>
        )}
      </div>
      <div className="alert-card__footer">
        <span className="alert-card__time">{timeStr}</span>
      </div>

      {/* Glitch effect for critical alerts */}
      {(alert.type === "ice" || alert.type === "flatline") && (
        <div className="alert-card__glitch" />
      )}
    </div>
  );
}

interface AlertStackProps {
  maxAlerts?: number;
  autoHideDelay?: number; // ms, 0 = no auto-hide
  position?: "top-right" | "top-left" | "bottom-right" | "bottom-left";
}

export function AlertStack({
  maxAlerts = 5,
  autoHideDelay = 10000,
  position = "top-right",
}: AlertStackProps) {
  const { state, dismissAlert } = useComm();
  const { alerts } = state;

  // Filter undismissed alerts
  const activeAlerts = alerts.filter((a) => !a.dismissed).slice(0, maxAlerts);

  // Auto-dismiss after delay
  useEffect(() => {
    if (autoHideDelay <= 0) return;

    const timers: ReturnType<typeof setTimeout>[] = [];

    activeAlerts.forEach((alert) => {
      const age = Date.now() - alert.timestamp.getTime();
      const remaining = autoHideDelay - age;

      if (remaining > 0) {
        timers.push(
          setTimeout(() => {
            dismissAlert(alert.id);
          }, remaining)
        );
      }
    });

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [activeAlerts, autoHideDelay, dismissAlert]);

  if (activeAlerts.length === 0) {
    return null;
  }

  return (
    <div className={`alert-stack alert-stack--${position}`}>
      {activeAlerts.map((alert) => (
        <AlertCard
          key={alert.id}
          alert={alert}
          onDismiss={() => dismissAlert(alert.id)}
        />
      ))}
    </div>
  );
}

export default AlertStack;
