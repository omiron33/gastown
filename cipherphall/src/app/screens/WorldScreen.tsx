import { useEffect, useRef, useState, useCallback } from "react";
import { useAppDispatch, useAppState } from "../state/store";
import { updatePlayerProgression } from "../tauri/client";
import WorldScene from "../world/WorldScene";
import { HUB_SPAWN, TerminalAppId } from "../world/poi";
import { defaultProgression } from "../state/defaults";

const PLAYER_POSITION_KEY = "cipherphall_player_position";

const loadSavedPosition = (): { x: number; y: number; z: number } | null => {
  try {
    const saved = localStorage.getItem(PLAYER_POSITION_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (typeof parsed.x === "number" && typeof parsed.z === "number") {
        return { x: parsed.x, y: parsed.y ?? 0.6, z: parsed.z };
      }
    }
  } catch {
    // Ignore parse errors
  }
  return null;
};

const savePositionToStorage = (position: { x: number; y: number; z: number }) => {
  try {
    localStorage.setItem(PLAYER_POSITION_KEY, JSON.stringify(position));
  } catch {
    // Ignore storage errors
  }
};

const WorldScreen = () => {
  const appState = useAppState();
  const dispatch = useAppDispatch();
  const layout = appState.world.layout;
  const progression = appState.progression.stats ?? defaultProgression();
  const [activeTerminal, setActiveTerminal] = useState<TerminalAppId | null>(null);
  const lootCrates = appState.world.lootCrates;
  const lastWorldStateRef = useRef<string>("");
  const onboardingQuestId = "quest-onboarding-signal";
  const walkthroughUnlocked =
    progression.questFlags?.walkthrough_started === true ||
    appState.quests.active.some((quest) => quest.id === onboardingQuestId);

  const hubSpawn = { x: HUB_SPAWN[0], y: HUB_SPAWN[1], z: HUB_SPAWN[2] };
  const isLikelyBlocked = (position: { x: number; y: number; z: number }) =>
    Math.abs(position.x) < 6 && Math.abs(position.z) < 6;
  const sanitizeInitialPosition = (position: { x: number; y: number; z: number } | null) => {
    if (!position) {
      return hubSpawn;
    }
    return isLikelyBlocked(position) ? hubSpawn : position;
  };

  // Priority: backend state > localStorage > default (sanitized to avoid spawning in hub center)
  const initialPlayerPosition = sanitizeInitialPosition(
    progression.deck.worldState?.position ?? loadSavedPosition() ?? hubSpawn
  );
  const [lastPlayerPosition, setLastPlayerPosition] = useState(initialPlayerPosition);
  const lastPlayerPositionRef = useRef(lastPlayerPosition);

  useEffect(() => {
    if (progression.deck.worldState) {
      lastWorldStateRef.current = JSON.stringify(progression.deck.worldState);
    }
  }, [progression.deck.worldState]);

  const mode = activeTerminal ? "terminal" : "world";

  const inventory = progression.inventory ?? [];
  const skills = progression.skills ?? [];

  const uniqueMerge = (base: string[], add: string[]) =>
    Array.from(new Set([...(base ?? []), ...(add ?? [])]));

  const persistWorldState = (
    position: { x: number; y: number; z: number },
    nextMode: "world" | "terminal",
    lastPoi: string | null
  ) => {
    const nextDeck = {
      ...progression.deck,
      worldState: {
        position,
        mode: nextMode,
        lastPoi,
      },
    };
    const serialized = JSON.stringify(nextDeck.worldState);
    if (serialized === lastWorldStateRef.current) {
      return;
    }
    lastWorldStateRef.current = serialized;
    const updated = { ...progression, deck: nextDeck };
    dispatch({ type: "PROGRESSION_SNAPSHOT", payload: updated });
    updatePlayerProgression(updated.playerId, { deck: nextDeck });
  };

  const handleOpenTerminal = (terminalApp: TerminalAppId) => {
    persistWorldState(lastPlayerPosition, "terminal", terminalApp);
    setActiveTerminal(terminalApp);
  };

  const handleCloseTerminal = () => {
    persistWorldState(lastPlayerPosition, "world", null);
    setActiveTerminal(null);
  };

  const handlePlayerPositionChange = useCallback((position: { x: number; y: number; z: number }) => {
    setLastPlayerPosition(position);
    lastPlayerPositionRef.current = position;
    savePositionToStorage(position);
    persistWorldState(position, mode, activeTerminal);
  }, [mode, activeTerminal]);

  // Save position on tab switch or page unload
  useEffect(() => {
    const saveOnHide = () => {
      if (document.visibilityState === "hidden") {
        savePositionToStorage(lastPlayerPositionRef.current);
      }
    };

    const saveOnUnload = () => {
      savePositionToStorage(lastPlayerPositionRef.current);
    };

    document.addEventListener("visibilitychange", saveOnHide);
    window.addEventListener("beforeunload", saveOnUnload);

    return () => {
      document.removeEventListener("visibilitychange", saveOnHide);
      window.removeEventListener("beforeunload", saveOnUnload);
    };
  }, []);

  const handlePickupLoot = (crateId: string) => {
    const crate = lootCrates.find((entry) => entry.id === crateId);
    if (!crate) {
      return;
    }
    const updated = {
      ...progression,
      inventory: uniqueMerge(inventory, crate.items),
      skills: uniqueMerge(skills, crate.skills),
    };
    dispatch({ type: "PROGRESSION_SNAPSHOT", payload: updated });
    dispatch({ type: "WORLD_LOOT_COLLECTED", payload: { id: crate.id } });
    dispatch({
      type: "EVENT_RECEIVED",
      payload: {
        name: "loot.crate.collected",
        timestamp: new Date().toISOString(),
        payload: { crate_id: crate.id, items: crate.items, skills: crate.skills },
        source: "mock",
      },
    });
    updatePlayerProgression(updated.playerId, {
      inventory: updated.inventory,
      skills: updated.skills,
    });
  };

  return (
    <section className="screen screen--world screen--diegetic">
      <div className="world-stage">
        <WorldScene
          layout={layout}
          progression={progression}
          mode={mode}
          lootCrates={lootCrates}
          onOpenTerminal={handleOpenTerminal}
          onPickupLoot={handlePickupLoot}
          activeTerminalApp={activeTerminal}
          onCloseTerminal={handleCloseTerminal}
          initialPlayerPosition={initialPlayerPosition}
          onPlayerPositionChange={handlePlayerPositionChange}
          restrictToMissionBoard={!walkthroughUnlocked}
        />
      </div>
    </section>
  );
};

export default WorldScreen;
