import { scrubPromptKeys } from "../state/adapters/common";
import { EventEnvelope } from "./types";

export const TauriEventNames = [
  "agent.run.started",
  "agent.run.progress",
  "agent.run.completed",
  "agent.run.failed",
  "quest.offered",
  "quest.accepted",
  "quest.updated",
  "quest.completed",
  "quest.failed",
  "reward.granted",
  "progression.updated",
  "world.scan.completed",
  "world.snapshot.saved",
  "system.health",
] as const;

export type TauriEventName = (typeof TauriEventNames)[number];

type UnlistenFn = () => void;

type TauriListen = <T>(
  event: string,
  handler: (event: { payload: T }) => void
) => Promise<UnlistenFn>;

const resolveListen = (): TauriListen | null => {
  if (typeof window === "undefined") {
    return null;
  }
  const tauri = window.__TAURI__;
  return tauri?.event?.listen ?? null;
};

const scrubPayload = (payload: unknown): Record<string, unknown> => {
  if (!payload || typeof payload !== "object") {
    return {};
  }
  if (Array.isArray(payload)) {
    return { items: scrubPromptKeys(payload) } as Record<string, unknown>;
  }

  const cloned = { ...(payload as Record<string, unknown>) };
  if ("prompt" in cloned) {
    delete cloned.prompt;
  }
  if ("messages" in cloned) {
    delete cloned.messages;
  }
  const scrubbed = scrubPromptKeys(cloned);
  return typeof scrubbed === "object" && scrubbed !== null && !Array.isArray(scrubbed)
    ? (scrubbed as Record<string, unknown>)
    : {};
};

export const subscribeToTauriEvents = async (
  handler: (event: EventEnvelope) => void
): Promise<UnlistenFn> => {
  const listen = resolveListen();
  if (!listen) {
    return () => {};
  }

  const unlistenFns = await Promise.all(
    TauriEventNames.map((name) =>
      listen(name, (event) => {
        handler({
          name,
          timestamp: new Date().toISOString(),
          payload: scrubPayload(event.payload),
          source: "tauri",
        });
      })
    )
  );

  return () => {
    unlistenFns.forEach((unlisten) => unlisten());
  };
};
