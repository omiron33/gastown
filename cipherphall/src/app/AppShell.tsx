import { ReactNode, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import DevDiagnosticsPanel from "./debug/DevDiagnosticsPanel";
import HudShell from "./hud/HudShell";
import { resolveEnabledWidgets } from "./hud/config";
import { hudMockViewModel } from "./hud/mock";
import { createOnboardingQuest } from "./gameplay/quests";
import { selectHudViewModel } from "./state/selectors";
import { defaultProgression } from "./state/defaults";
import { useAppDispatch, useAppState } from "./state/store";
import { useGameBootstrap } from "./state/useGameBootstrap";
import { updatePlayerProgression } from "./tauri/client";
import { useTauriBridge } from "./tauri/useTauriBridge";

type AppShellProps = {
  children: ReactNode;
};

const AppShell = ({ children }: AppShellProps) => {
  const appState = useAppState();
  const dispatch = useAppDispatch();
  const location = useLocation();
  const hudVariant = "full";
  const useHudMock =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get("hud") === "mock";
  const [testPreset, setTestPreset] = useState<string>("none");
  const isAdminRoute = location.pathname.startsWith("/admin");

  useGameBootstrap();

  useTauriBridge();

  const hudViewModel = useMemo(
    () => (useHudMock ? hudMockViewModel() : selectHudViewModel(appState)),
    [appState, useHudMock]
  );

  const progression = appState.progression.stats ?? defaultProgression();
  const hudEnabledWidgets = resolveEnabledWidgets(
    progression.deck.deckTier,
    progression.deck.hud
  );
  const agentSummary = {
    status: appState.agent.status,
    summary: appState.agent.events[0]?.summary ?? null,
  };
  const worldSummary = {
    scanStatus: appState.world.scanStatus,
    modifiers: appState.world.modifiers,
    district: progression.lastHubLocation ?? progression.deck.worldState?.lastPoi ?? null,
  };
  const dangerScore =
    (appState.world.layout?.entities.filter((entity) => entity.activityTier === "high")
      .length ?? 0) +
    appState.world.modifiers.length +
    (appState.agent.status === "running" ? 1 : 0);
  const dangerSummary = {
    tier: dangerScore >= 4 ? "high" : dangerScore >= 2 ? "medium" : "low",
    label:
      dangerScore >= 4
        ? "high activity + active modifiers"
        : dangerScore >= 2
        ? "moderate grid pressure"
        : "baseline patrols",
  };

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "h") {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      const nextEnabled = !(progression.deck.hud?.enabled ?? false);
      const next = {
        ...progression,
        deck: {
          ...progression.deck,
          hud: {
            enabled: nextEnabled,
            widgets: progression.deck.hud?.widgets ?? [],
            presets: progression.deck.hud?.presets ?? [],
          },
        },
      };
      dispatch({ type: "PROGRESSION_SNAPSHOT", payload: next });
      updatePlayerProgression(next.playerId, { deck: next.deck });
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [dispatch, progression]);

  const applyProgressPreset = async (presetId: string) => {
    if (!import.meta.env.DEV || presetId === "none") {
      return;
    }

    const base = defaultProgression();
    const resetPatch = {
      xp_delta: base.xpTotal - progression.xpTotal,
      creds_delta: base.creds - progression.creds,
      class_archetype: base.classArchetype,
      quest_flags: base.questFlags,
      stats: base.stats,
      deck: base.deck,
      inventory: base.inventory,
      skills: base.skills,
      loadout: base.loadout,
    };

    if (presetId === "reset") {
      dispatch({ type: "PROGRESSION_SNAPSHOT", payload: base });
      dispatch({ type: "QUESTS_SNAPSHOT", payload: [] });
      dispatch({ type: "WORLD_RESET" });
      await updatePlayerProgression(base.playerId, resetPatch);
      return;
    }

    if (presetId === "walkthrough-start") {
      const quest = createOnboardingQuest();
      const next = {
        ...base,
        questFlags: { ...base.questFlags, walkthrough_started: true },
      };
      dispatch({ type: "PROGRESSION_SNAPSHOT", payload: next });
      dispatch({ type: "QUESTS_SNAPSHOT", payload: [quest] });
      await updatePlayerProgression(next.playerId, {
        ...resetPatch,
        quest_flags: next.questFlags,
      });
      return;
    }

    if (presetId === "streetdeck-owned") {
      const next = {
        ...base,
        deck: { ...base.deck, streetdeckOwned: true, deckTier: 1 },
        questFlags: { ...base.questFlags, walkthrough_started: true },
      };
      dispatch({ type: "PROGRESSION_SNAPSHOT", payload: next });
      dispatch({ type: "QUESTS_SNAPSHOT", payload: [createOnboardingQuest()] });
      await updatePlayerProgression(next.playerId, {
        ...resetPatch,
        deck: next.deck,
        quest_flags: next.questFlags,
      });
    }
  };

  useEffect(() => {
    if (testPreset === "none") {
      return;
    }
    applyProgressPreset(testPreset)
      .catch(() => null)
      .finally(() => setTestPreset("none"));
  }, [testPreset]);

  return (
    <div className="app-shell">
      {import.meta.env.DEV && !isAdminRoute ? (
        <div className="dev-progress-control">
          <label htmlFor="dev-progress-select">Test Progress</label>
          <select
            id="dev-progress-select"
            value={testPreset}
            onChange={(event) => setTestPreset(event.target.value)}
          >
            <option value="none">Select preset…</option>
            <option value="reset">Wipe progress</option>
            <option value="walkthrough-start">Walkthrough: mission accepted</option>
            <option value="streetdeck-owned">Walkthrough: streetdeck owned</option>
          </select>
        </div>
      ) : null}
      <HudShell
        variant={hudVariant}
        viewModel={hudViewModel}
        widgets={hudEnabledWidgets}
        agentSummary={agentSummary}
        worldSummary={worldSummary}
        dangerSummary={dangerSummary}
      />

      <main className="screen-frame screen-frame--diegetic">{children}</main>

      {import.meta.env.DEV && progression.deck.streetdeckOwned && !isAdminRoute ? (
        <DevDiagnosticsPanel
          route="world"
          hudVariant={hudVariant}
          hud={hudViewModel}
          appState={appState}
        />
      ) : null}
    </div>
  );
};

export default AppShell;
