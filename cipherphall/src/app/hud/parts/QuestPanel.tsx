import { HudQuestState, HudStatus } from "../types";

type QuestPanelProps = {
  status: HudStatus;
  quest: HudQuestState | null;
};

const QuestPanel = ({ status, quest }: QuestPanelProps) => {
  if (status === "loading") {
    return (
      <div className="hud-card hud-card--muted">
        <p className="hud-title">Quest Signal</p>
        <p className="hud-muted">Syncing Latchpoint feed...</p>
      </div>
    );
  }

  if (!quest) {
    return (
      <div className="hud-card hud-card--muted">
        <p className="hud-title">Quest Signal</p>
        <p className="hud-muted">No active contract.</p>
      </div>
    );
  }

  return (
    <div className="hud-card">
      <div className="hud-title-row">
        <p className="hud-title">{quest.title}</p>
        <span className="hud-chip">{quest.status}</span>
      </div>
      <p className="hud-subtitle">{quest.sourceLabel ?? "Unknown source"}</p>
      <p className="hud-body">{quest.objectiveHint ?? "Awaiting objective."}</p>
      <div className="hud-meta">
        <span>{quest.marker?.label ?? "Marker pending"}</span>
        <span>
          {quest.marker?.distanceMeters ? `${quest.marker.distanceMeters}m` : ""}
        </span>
        <span>
          Risk: {quest.risk.tier}
          {quest.risk.rewardMultiplier
            ? ` · x${quest.risk.rewardMultiplier.toFixed(1)}`
            : ""}
        </span>
      </div>
    </div>
  );
};

export default QuestPanel;
