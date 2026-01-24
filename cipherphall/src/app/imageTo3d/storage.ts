import { ImageRunRecord, ImageRunStore } from "./types";

const STORAGE_KEY = "cipherphall.imageTo3d.runs";

const safeParse = (raw: string | null): ImageRunStore => {
  if (!raw) {
    return { runs: [] };
  }
  try {
    const parsed = JSON.parse(raw) as ImageRunStore;
    if (!Array.isArray(parsed?.runs)) {
      return { runs: [] };
    }
    return { runs: parsed.runs };
  } catch {
    return { runs: [] };
  }
};

export const loadImageRuns = (): ImageRunRecord[] => {
  if (typeof window === "undefined") {
    return [];
  }
  const store = safeParse(window.localStorage.getItem(STORAGE_KEY));

  // Recover stuck "generating" states - if generating for more than 10 minutes, mark as failed
  const now = Date.now();
  const TEN_MINUTES = 10 * 60 * 1000;
  let needsSave = false;

  const runs = store.runs.map((run) => {
    if (run.meshStatus === "mesh_generating") {
      const updatedAt = new Date(run.updatedAt).getTime();
      if (now - updatedAt > TEN_MINUTES) {
        console.warn(`[storage] Recovering stuck run ${run.id} - was generating for too long`);
        needsSave = true;
        return {
          ...run,
          meshStatus: "mesh_failed" as const,
          meshError: "Generation timed out or was interrupted. Try again.",
        };
      }
    }
    if (run.status === "image_generating") {
      const updatedAt = new Date(run.updatedAt).getTime();
      if (now - updatedAt > TEN_MINUTES) {
        console.warn(`[storage] Recovering stuck image run ${run.id}`);
        needsSave = true;
        return {
          ...run,
          status: "image_failed" as const,
          error: "Generation timed out or was interrupted. Try again.",
        };
      }
    }
    return run;
  });

  if (needsSave) {
    saveImageRuns(runs);
  }

  return [...runs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

export const saveImageRuns = (runs: ImageRunRecord[]) => {
  if (typeof window === "undefined") {
    return;
  }
  const payload: ImageRunStore = { runs };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
};

export const upsertImageRun = (run: ImageRunRecord) => {
  const runs = loadImageRuns();
  const index = runs.findIndex((entry) => entry.id === run.id);
  if (index === -1) {
    const next = [run, ...runs];
    saveImageRuns(next);
    return next;
  }
  const next = runs.map((entry) => (entry.id === run.id ? run : entry));
  saveImageRuns(next);
  return next;
};

export const removeImageRun = (id: string) => {
  const runs = loadImageRuns().filter((entry) => entry.id !== id);
  saveImageRuns(runs);
  return runs;
};
