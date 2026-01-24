// src/app/cyberspace/hud/TraceMeter.tsx
// Trace meter HUD component - shows detection level

import { useMemo } from "react";
import { getTraceLevel, getTraceColor, TRACE_THRESHOLDS } from "../types";

type TraceMeterProps = {
  trace: number;
  traceResistance: number;
  forcedJackoutTurns: number | null;
};

export function TraceMeter({ trace, traceResistance, forcedJackoutTurns }: TraceMeterProps) {
  const traceLevel = getTraceLevel(trace);
  const traceColor = getTraceColor(trace);

  const levelLabel = useMemo(() => {
    switch (traceLevel) {
      case "normal": return "SECURE";
      case "elevated": return "DETECTED";
      case "critical": return "ALERT";
      case "maximum": return "LOCKDOWN";
    }
  }, [traceLevel]);

  return (
    <div className="trace-meter">
      <div className="trace-meter__header">
        <span className="trace-meter__label">TRACE</span>
        <span
          className="trace-meter__level"
          style={{ color: traceColor }}
        >
          {levelLabel}
        </span>
      </div>

      {/* Main bar */}
      <div className="trace-meter__bar-container">
        <div className="trace-meter__bar-bg">
          {/* Threshold markers */}
          <div
            className="trace-meter__threshold"
            style={{ left: `${TRACE_THRESHOLDS.normal}%` }}
          />
          <div
            className="trace-meter__threshold"
            style={{ left: `${TRACE_THRESHOLDS.elevated}%` }}
          />
          <div
            className="trace-meter__threshold"
            style={{ left: `${TRACE_THRESHOLDS.critical}%` }}
          />

          {/* Fill */}
          <div
            className="trace-meter__bar-fill"
            style={{
              width: `${Math.min(trace, 100)}%`,
              backgroundColor: traceColor,
              boxShadow: `0 0 10px ${traceColor}`,
            }}
          />
        </div>

        {/* Value display */}
        <div className="trace-meter__value">
          <span style={{ color: traceColor }}>{trace}</span>
          <span className="trace-meter__max">/100</span>
        </div>
      </div>

      {/* Trace resistance indicator */}
      <div className="trace-meter__resistance">
        <span className="trace-meter__resistance-label">Resistance:</span>
        <span className="trace-meter__resistance-value">-{traceResistance}%</span>
      </div>

      {/* Forced jackout warning */}
      {forcedJackoutTurns !== null && (
        <div className="trace-meter__warning">
          <span className="trace-meter__warning-icon">!</span>
          <span className="trace-meter__warning-text">
            FORCED JACKOUT IN {forcedJackoutTurns} TURN{forcedJackoutTurns !== 1 ? "S" : ""}
          </span>
        </div>
      )}

      <style>{`
        .trace-meter {
          background: rgba(0, 0, 0, 0.85);
          border: 1px solid #333;
          border-radius: 4px;
          padding: 12px;
          width: 250px;
          font-family: 'Courier New', monospace;
        }

        .trace-meter__header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }

        .trace-meter__label {
          color: #888;
          font-size: 12px;
          font-weight: bold;
          letter-spacing: 2px;
        }

        .trace-meter__level {
          font-size: 14px;
          font-weight: bold;
          letter-spacing: 1px;
        }

        .trace-meter__bar-container {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .trace-meter__bar-bg {
          flex: 1;
          height: 16px;
          background: #111;
          border: 1px solid #333;
          border-radius: 2px;
          position: relative;
          overflow: hidden;
        }

        .trace-meter__threshold {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 1px;
          background: rgba(255, 255, 255, 0.2);
        }

        .trace-meter__bar-fill {
          position: absolute;
          top: 0;
          left: 0;
          bottom: 0;
          transition: width 0.3s ease, background-color 0.3s ease;
        }

        .trace-meter__value {
          font-size: 14px;
          white-space: nowrap;
        }

        .trace-meter__max {
          color: #555;
        }

        .trace-meter__resistance {
          display: flex;
          justify-content: space-between;
          margin-top: 8px;
          font-size: 11px;
        }

        .trace-meter__resistance-label {
          color: #666;
        }

        .trace-meter__resistance-value {
          color: #00ffff;
        }

        .trace-meter__warning {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 8px;
          padding: 8px;
          background: rgba(255, 0, 0, 0.2);
          border: 1px solid #ff3333;
          border-radius: 2px;
          animation: pulse 0.5s infinite alternate;
        }

        .trace-meter__warning-icon {
          color: #ff3333;
          font-size: 18px;
          font-weight: bold;
        }

        .trace-meter__warning-text {
          color: #ff3333;
          font-size: 11px;
          font-weight: bold;
          letter-spacing: 1px;
        }

        @keyframes pulse {
          from { opacity: 0.8; }
          to { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
