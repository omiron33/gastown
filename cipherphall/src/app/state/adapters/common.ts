export const isRecord = (
  value: unknown
): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const scrubKeySet = new Set([
  "prompt",
  "raw_prompt",
  "system_prompt",
  "messages",
]);

export const scrubPromptKeys = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map((entry) => scrubPromptKeys(entry));
  }
  if (!isRecord(value)) {
    return value;
  }
  const output: Record<string, unknown> = {};
  Object.entries(value).forEach(([key, entry]) => {
    if (scrubKeySet.has(key)) {
      return;
    }
    output[key] = scrubPromptKeys(entry);
  });
  return output;
};

export const getString = (
  value: unknown,
  fallback: string | null = null
): string | null => {
  if (typeof value === "string") {
    return value;
  }
  return fallback;
};

export const getNumber = (value: unknown, fallback = 0): number => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
};

export const getRecord = (
  value: unknown
): Record<string, unknown> | null => {
  if (isRecord(value)) {
    return value;
  }
  return null;
};

export const getArray = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [];
