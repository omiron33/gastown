import { HudStatus, HudTraceState } from "../types";

type TraceMeterProps = {
  status: HudStatus;
  trace: HudTraceState;
};

const TraceMeter = ({ status, trace }: TraceMeterProps) => {
  const ratio = Math.min(trace.current / trace.max, 1);
  const meterStyle = { width: `${Math.round(ratio * 100)}%` };

  return (
    <div className="hud-card hud-trace">
      <div className="hud-title-row">
        <p className="hud-title">Trace Exposure</p>
        <span className={`hud-chip hud-chip--${trace.tier}`}>{trace.tier}</span>
      </div>
      {status === "loading" ? (
        <p className="hud-muted">Calculating signal bleed...</p>
      ) : (
        <>
          <div className="trace-meter">
            <span className="trace-meter__fill" style={meterStyle} />
          </div>
          <div className="hud-meta">
            <span>
              {trace.current}/{trace.max}
            </span>
            <span>{trace.delta ? `+${trace.delta} surge` : "Stable"}</span>
          </div>
          {trace.warning ? (
            <div className="trace-warning">
              <strong>{trace.warning.title}</strong>
              {trace.warning.detail && <span>{trace.warning.detail}</span>}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
};

export default TraceMeter;
