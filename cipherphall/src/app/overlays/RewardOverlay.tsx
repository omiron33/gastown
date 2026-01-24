import { QuestView, ProgressionView } from "../state/types";

type RewardOverlayProps = {
  quest: QuestView | null;
  progression: ProgressionView | null;
  lastQuestEventAt: string | null;
};

const formatDelta = (value: number) =>
  value >= 0 ? `+${value.toLocaleString()}` : value.toLocaleString();

const RewardOverlay = ({
  quest,
  progression,
  lastQuestEventAt,
}: RewardOverlayProps) => {
  if (!quest || quest.status !== "success" || quest.rewardState !== "granted") {
    return (
      <section className="reward-panel reward-panel--empty">
        <div>
          <span className="reward-panel__kicker">Reward Surface</span>
          <h3>Quest rewards render here.</h3>
          <p>Complete a run to see payout, unlocks, and world modifiers.</p>
        </div>
        <div className="reward-panel__meta">
          <span>Status</span>
          <strong>Standing by</strong>
        </div>
      </section>
    );
  }

  const xpDelta = 120 + (quest.riskTier === "high" ? 60 : 0);
  const credsDelta = 180 + (quest.riskTier === "medium" ? 40 : 0);
  const modifierLabel =
    quest.riskTier === "high"
      ? "District agitation rises +2"
      : "Trace growth dampened -8%";

  return (
    <section className="reward-panel">
      <div>
        <span className="reward-panel__kicker">Quest Complete</span>
        <h3>{quest.title}</h3>
        <p>
          Rewards released{" "}
          {lastQuestEventAt ? `· ${new Date(lastQuestEventAt).toLocaleTimeString()}` : null}
        </p>
        <div className="reward-panel__row">
          <div>
            <span>XP</span>
            <strong>{formatDelta(xpDelta)}</strong>
          </div>
          <div>
            <span>Creds</span>
            <strong>{formatDelta(credsDelta)}</strong>
          </div>
          <div>
            <span>Risk Tier</span>
            <strong>{quest.riskTier.toUpperCase()}</strong>
          </div>
        </div>
      </div>
      <div className="reward-panel__aside">
        <div className="reward-panel__badge">World Modifier</div>
        <p>{modifierLabel}</p>
        <div className="reward-panel__meta">
          <span>Deck Status</span>
          <strong>
            {progression?.deck.streetdeckOwned ? "Streetdeck live" : "Awaiting Streetdeck"}
          </strong>
        </div>
      </div>
    </section>
  );
};

export default RewardOverlay;
