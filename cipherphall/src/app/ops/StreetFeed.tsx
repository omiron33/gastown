// src/app/ops/StreetFeed.tsx
// Real-time activity feed - street chatter with priority signals

import React, { useEffect, useRef, useState } from "react";
import { useOps, StreetEvent, StreetEventType } from "./OpsContext";

function getEventIcon(type: StreetEventType): string {
  switch (type) {
    case "contract_posted": return "+";
    case "runner_jacked": return "▶";
    case "matrix_trace": return "~";
    case "data_cached": return "⏸";
    case "extraction_complete": return "✓";
    case "flatlined": return "✗";
    case "run_aborted": return "⊘";
    case "salvage_run": return "⚙";
    case "fixer_online": return "◉";
    case "fixer_offline": return "○";
    case "payday": return "¥";
    default: return "•";
  }
}

function getEventColor(type: StreetEventType): string {
  switch (type) {
    case "contract_posted": return "#00d4ff";
    case "runner_jacked": return "#00ffff";
    case "matrix_trace": return "#888";
    case "data_cached": return "#bf00ff";
    case "extraction_complete": return "#ffd700";
    case "flatlined": return "#ff0040";
    case "run_aborted": return "#ff6600";
    case "salvage_run": return "#00ff88";
    case "fixer_online": return "#00ff88";
    case "fixer_offline": return "#ff6600";
    case "payday": return "#ffd700";
    default: return "#888";
  }
}

function getEventPriority(type: StreetEventType): "low" | "normal" | "high" | "critical" {
  switch (type) {
    case "flatlined": return "critical";
    case "payday": return "high";
    case "extraction_complete": return "high";
    case "data_cached": return "high";
    case "runner_jacked": return "normal";
    case "contract_posted": return "normal";
    default: return "low";
  }
}

interface StreetEventRowProps {
  event: StreetEvent;
  onClick?: () => void;
  isNew?: boolean;
}

function StreetEventRow({ event, onClick, isNew }: StreetEventRowProps) {
  const icon = getEventIcon(event.type);
  const color = getEventColor(event.type);
  const priority = getEventPriority(event.type);

  const timeStr = event.timestamp.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const priorityClass = priority === "critical" ? "ops-street-event--critical" :
                        priority === "high" ? "ops-street-event--high" : "";

  return (
    <div
      className={`ops-street-event ${priorityClass} ${isNew ? "ops-street-event--new" : ""}`}
      onClick={onClick}
      style={{ cursor: onClick ? "pointer" : "default" }}
    >
      <span className="ops-street-event__time">{timeStr}</span>
      <span
        className="ops-street-event__icon"
        style={{ color }}
      >
        {icon}
      </span>
      <span className="ops-street-event__message">
        {event.runner && (
          <span className="ops-street-event__runner">{event.runner}</span>
        )}
        {event.message}
        {event.nuyen != null && (
          <span className="ops-street-event__nuyen"> — ¥{event.nuyen.toLocaleString()}</span>
        )}
      </span>
      {priority === "critical" && (
        <span className="ops-street-event__priority">!</span>
      )}
    </div>
  );
}

export function StreetFeed() {
  const { state, selectJob } = useOps();
  const { streetFeed } = state;
  const feedRef = useRef<HTMLDivElement>(null);
  const [newEventIds, setNewEventIds] = useState<Set<string>>(new Set());
  const prevFeedLengthRef = useRef(streetFeed.length);

  // Track new events for highlight animation
  useEffect(() => {
    if (streetFeed.length > prevFeedLengthRef.current) {
      const newIds = new Set<string>();
      for (let i = 0; i < streetFeed.length - prevFeedLengthRef.current; i++) {
        newIds.add(streetFeed[i].id);
      }
      setNewEventIds(newIds);

      // Clear "new" status after animation
      const timer = setTimeout(() => {
        setNewEventIds(new Set());
      }, 2000);

      prevFeedLengthRef.current = streetFeed.length;
      return () => clearTimeout(timer);
    }
    prevFeedLengthRef.current = streetFeed.length;
  }, [streetFeed]);

  // Count critical events
  const criticalCount = streetFeed.filter(
    (e) => getEventPriority(e.type) === "critical"
  ).length;

  return (
    <div className="ops-street-feed">
      <div className="ops-street-feed__header">
        <h3 className="ops-street-feed__title">STREET FEED</h3>
        {criticalCount > 0 && (
          <span className="ops-street-feed__alert-count">
            {criticalCount} alert{criticalCount > 1 ? "s" : ""}
          </span>
        )}
      </div>
      <div className="ops-street-feed__content" ref={feedRef}>
        {streetFeed.length === 0 ? (
          <div className="ops-street-feed__empty">
            <span className="ops-street-feed__empty-icon">◌</span>
            <span>Matrix quiet. No chatter.</span>
          </div>
        ) : (
          streetFeed.map((event) => (
            <StreetEventRow
              key={event.id}
              event={event}
              isNew={newEventIds.has(event.id)}
              onClick={event.jobId ? () => selectJob(event.jobId!) : undefined}
            />
          ))
        )}
      </div>
      <div className="ops-street-feed__footer">
        <span className="ops-street-feed__count">{streetFeed.length} events</span>
        <span className="ops-street-feed__status">
          {state.isLoading ? "◌ SYNCING" : "◉ LIVE"}
        </span>
      </div>
    </div>
  );
}
