import { HudVariant, HudViewModel } from "./types";
import { HudWidgetId } from "./config";
import CredsChip from "./parts/CredsChip";
import QuestPanel from "./parts/QuestPanel";
import TraceMeter from "./parts/TraceMeter";
import XpMeter from "./parts/XpMeter";

import "./hud.css";

type HudShellProps = {
  variant: HudVariant;
  viewModel: HudViewModel;
  widgets: HudWidgetId[];
  agentSummary: { status: string; summary: string | null };
  worldSummary: { scanStatus: string; modifiers: string[]; district: string | null };
  dangerSummary: { tier: string; label: string };
};

const HudShell = ({
  variant,
  viewModel,
  widgets,
  agentSummary,
  worldSummary,
  dangerSummary,
}: HudShellProps) => {
  if (widgets.length === 0) {
    return null;
  }
  const hudClass = variant === "reduced" ? "hud hud--reduced" : "hud";
  const showCore = widgets.includes("core");
  const showQuest = widgets.includes("quest");
  const showAgent = widgets.includes("agent");
  const showWorld = widgets.includes("world");
  const showDanger = widgets.includes("danger");

  return (
    <section className={hudClass}>
      {showQuest ? (
        <div className="hud__quest">
          <QuestPanel status={viewModel.status} quest={viewModel.quest} />
        </div>
      ) : null}
      {showCore ? (
        <div className="hud__trace">
          <TraceMeter status={viewModel.status} trace={viewModel.trace} />
        </div>
      ) : null}
      {showCore ? (
        <div className="hud__progress">
          <CredsChip status={viewModel.status} progression={viewModel.progression} />
          <XpMeter status={viewModel.status} progression={viewModel.progression} />
        </div>
      ) : null}
      {showAgent ? (
        <div className="hud__agent">
          <div className="hud-card">
            <div className="hud-title-row">
              <h3 className="hud-title">Agent Ops</h3>
              <span className="hud-chip">{agentSummary.status}</span>
            </div>
            <p className="hud-body">
              {agentSummary.summary ?? "No agent runs yet."}
            </p>
          </div>
        </div>
      ) : null}
      {showWorld ? (
        <div className="hud__world">
          <div className="hud-card">
            <div className="hud-title-row">
              <h3 className="hud-title">World Feed</h3>
              <span className="hud-chip">{worldSummary.scanStatus}</span>
            </div>
            <p className="hud-body">
              {worldSummary.district ?? "Latchpoint Yard"}
            </p>
            <div className="hud-meta">
              <span className="hud-chip">{worldSummary.modifiers[0] ?? "stable grid"}</span>
            </div>
          </div>
        </div>
      ) : null}
      {showDanger ? (
        <div className="hud__danger">
          <div className="hud-card">
            <div className="hud-title-row">
              <h3 className="hud-title">Danger Estimate</h3>
              <span className="hud-chip hud-chip--warning">{dangerSummary.tier}</span>
            </div>
            <p className="hud-body">{dangerSummary.label}</p>
          </div>
        </div>
      ) : null}
    </section>
  );
};

export default HudShell;
