import { HudProgressionState, HudStatus } from "../types";

type CredsChipProps = {
  status: HudStatus;
  progression: HudProgressionState;
};

const CredsChip = ({ status, progression }: CredsChipProps) => {
  return (
    <div className="hud-card hud-card--compact">
      <p className="hud-title">Creds</p>
      <p className="hud-metric">
        {status === "loading" ? "--" : progression.creds.toLocaleString()}
      </p>
    </div>
  );
};

export default CredsChip;
