import { useMemo, useState } from "react";
import { HudViewModel, HudVariant } from "../hud/types";
import { AppState } from "../state/types";

type DevDiagnosticsPanelProps = {
  route: string;
  hudVariant: HudVariant;
  hud: HudViewModel;
  appState: AppState;
};

const DevDiagnosticsPanel = ({
  route,
  hudVariant,
  hud,
  appState,
}: DevDiagnosticsPanelProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const snapshot = useMemo(
    () =>
      JSON.stringify(
        {
          route,
          hudVariant,
          hudStatus: hud.status,
          hudError: hud.error,
          system: appState.system,
          world: appState.world,
          quests: appState.quests,
          progression: appState.progression,
          agent: appState.agent,
        },
        null,
        2
      ),
    [appState, hud.error, hud.status, hudVariant, route]
  );

  const nextStep = useMemo(() => {
    const progression = appState.progression.stats;
    if (!progression?.deck?.streetdeckOwned) {
      return null;
    }
    const quest = appState.quests.active[0] ?? appState.quests.offered[0] ?? null;
    if (!quest) {
      return "Visit Mission Board → run `mission accept onboarding` to start the walkthrough.";
    }
    const objective = quest.objectives[0] ?? null;
    if (quest.id === "quest-onboarding-signal") {
      if (quest.status === "success" || objective?.status === "success") {
        return "Return to Mission Board → run `mission claim` to collect rewards.";
      }
      return "Head to City Scan terminal → run `scan` (repeat until progress reaches 3/3).";
    }
    return "Check Mission Board for the next objective.";
  }, [appState]);

  return (
    <section className="dev-panel" aria-live="polite">
      <div className="dev-panel__header">
        <span className="dev-panel__title">Diagnostics</span>
        <button
          className="dev-panel__toggle"
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
        >
          {isOpen ? "Hide" : "Show"}
        </button>
      </div>
      {nextStep ? (
        <div className="dev-panel__next">
          <span className="dev-panel__label">Next Step</span>
          <span>{nextStep}</span>
        </div>
      ) : null}
      {isOpen ? (
        <div className="dev-panel__body">
          <div className="dev-panel__grid">
            <div>
              <span className="dev-panel__label">Route</span>
              <span>{route}</span>
            </div>
            <div>
              <span className="dev-panel__label">HUD</span>
              <span>
                {hud.status} · {hudVariant}
              </span>
            </div>
            <div>
              <span className="dev-panel__label">World</span>
              <span>{appState.world.scanStatus}</span>
            </div>
            <div>
              <span className="dev-panel__label">Quests</span>
              <span>{appState.quests.active.length} active</span>
            </div>
            <div>
              <span className="dev-panel__label">Agent</span>
              <span>{appState.agent.status}</span>
            </div>
          </div>
          <pre className="dev-panel__json">{snapshot}</pre>
        </div>
      ) : null}
    </section>
  );
};

export default DevDiagnosticsPanel;
