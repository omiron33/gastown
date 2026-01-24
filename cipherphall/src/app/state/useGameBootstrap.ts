import { useEffect } from "react";
import { defaultProgression } from "./defaults";
import { useAppDispatch } from "./store";
import { getPlayerProgression, listActiveQuests, listAgentEvents } from "../tauri/client";

const defaultPlayerId = "player-01";

export const useGameBootstrap = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    let active = true;

    const load = async () => {
      const progressionResult = await getPlayerProgression(defaultPlayerId);
      if (!active) {
        return;
      }
      if (progressionResult.ok && progressionResult.data) {
        dispatch({
          type: "PROGRESSION_SNAPSHOT",
          payload: progressionResult.data,
        });
      } else {
        dispatch({
          type: "PROGRESSION_SNAPSHOT",
          payload: defaultProgression(),
        });
      }

      const questResult = await listActiveQuests(defaultPlayerId);
      if (!active) {
        return;
      }
      if (questResult.ok && questResult.data) {
        dispatch({
          type: "QUESTS_SNAPSHOT",
          payload: questResult.data,
        });
      }

      const agentResult = await listAgentEvents();
      if (!active) {
        return;
      }
      if (agentResult.ok && agentResult.data) {
        const ordered = [...agentResult.data].reverse();
        ordered.forEach((event) => {
          dispatch({
            type: "EVENT_RECEIVED",
            payload: {
              name: event.event_type,
              timestamp: event.timestamp,
              payload: {
                run_id: event.run_id,
                repo_id: event.repo_id,
                status: event.status,
                summary: event.summary,
                error: event.error ?? null,
              },
              source: "tauri",
            },
          });
        });
      }
    };

    load().catch(() => {
      dispatch({
        type: "PROGRESSION_SNAPSHOT",
        payload: defaultProgression(),
      });
    });

    return () => {
      active = false;
    };
  }, [dispatch]);
};
