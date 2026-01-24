import { HudProgressionState, HudStatus } from "../types";

type XpMeterProps = {
  status: HudStatus;
  progression: HudProgressionState;
};

const XpMeter = ({ status, progression }: XpMeterProps) => {
  const progress = Math.min(Math.max(progression.xp.progressRatio, 0), 1);
  const meterStyle = { width: `${Math.round(progress * 100)}%` };

  return (
    <div className="hud-card hud-card--compact hud-xp">
      <div className="hud-title-row">
        <p className="hud-title">Level {progression.level}</p>
        <span className="hud-muted">{progression.xp.toNext} to next</span>
      </div>
      <div className="trace-meter trace-meter--xp">
        <span className="trace-meter__fill" style={meterStyle} />
      </div>
      <p className="hud-muted">
        {status === "loading"
          ? "--"
          : `${progression.xp.total.toLocaleString()} XP`}
      </p>
    </div>
  );
};

export default XpMeter;
