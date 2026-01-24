import { useEffect, useRef, useState } from "react";
import { dbHealthCheck } from "./client";
import { rollRewardDrops } from "../gameplay/rewards";
import { LootCrateView } from "../state/types";
import { subscribeToTauriEvents } from "./events";
import { CommandResult, EventEnvelope, HealthStatus } from "./types";
import { useAppDispatch } from "../state/store";

type TauriBridgeState = {
  health: CommandResult<HealthStatus> | null;
  lastEvent: EventEnvelope | null;
};

const logEvent = (event: EventEnvelope) => {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.info("[tauri:event]", event.name, event.payload);
  }
};

const buildAgentLootCrate = (): LootCrateView => {
  const drops = rollRewardDrops("medium");
  return {
    id: `crate-agent-${Date.now()}`,
    position: { x: 4, y: 0, z: -2 },
    items: drops.items ?? [],
    skills: drops.skills ?? [],
    source: "agent_run",
    spawnedAt: new Date().toISOString(),
  };
};

export const useTauriBridge = () => {
  const dispatch = useAppDispatch();
  const [state, setState] = useState<TauriBridgeState>({
    health: null,
    lastEvent: null,
  });
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    const runHealthCheck = async () => {
      const result = await dbHealthCheck();
      if (!mountedRef.current) {
        return;
      }
      setState((prev) => ({ ...prev, health: result }));
      if (result.data) {
        dispatch({
          type: "SYSTEM_HEALTH",
          payload: result.data,
          timestamp: result.meta?.timestamp ?? new Date().toISOString(),
        });
      }
    };

    runHealthCheck().catch((error: unknown) => {
      if (!mountedRef.current) {
        return;
      }
      const detail = error instanceof Error ? error.message : String(error);
      setState((prev) => ({
        ...prev,
        health: {
          ok: false,
          data: null,
          error: {
            code: "tauri_invoke_failed",
            message: "Failed to invoke db_health_check.",
            detail,
          },
          meta: null,
        },
      }));
      dispatch({
        type: "SYSTEM_HEALTH",
        payload: {
          ok: false,
          db_version: null,
          migrations_ok: false,
          message: detail,
        },
        timestamp: new Date().toISOString(),
      });
    });

    let cleanup: (() => void) | null = null;

    subscribeToTauriEvents((event) => {
      if (!mountedRef.current) {
        return;
      }
      logEvent(event);
      setState((prev) => ({ ...prev, lastEvent: event }));
      dispatch({ type: "EVENT_RECEIVED", payload: event });
      if (event.name === "agent.run.completed") {
        dispatch({ type: "WORLD_LOOT_SPAWN", payload: buildAgentLootCrate() });
      }
    })
      .then((unlisten) => {
        cleanup = unlisten;
      })
      .catch((error: unknown) => {
        if (!mountedRef.current) {
          return;
        }
        setState((prev) => ({
          ...prev,
          lastEvent: {
            name: "system.health",
            timestamp: new Date().toISOString(),
            payload: {
              error: error instanceof Error ? error.message : String(error),
            },
            source: "mock",
          },
        }));
      });

    return () => {
      mountedRef.current = false;
      cleanup?.();
    };
  }, []);

  return state;
};
