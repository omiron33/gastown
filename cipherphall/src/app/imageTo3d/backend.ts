export type ImageGenBackend = "openai" | "comfyui" | "gemini";
export type NsfwLevel = "sfw" | "nsfw" | "xnsfw" | "xxnsfw";

// Feature flag: set to true to enable NSFW functionality.
// When false (default), all NSFW options are hidden and generation is forced to SFW.
export const ENABLE_NSFW = false;

const STORAGE_KEY = "image_gen_backend";
const NSFW_LEVEL_KEY = "image_gen_nsfw_level";
export const DEFAULT_IMAGE_BACKEND: ImageGenBackend = "openai";
export const DEFAULT_NSFW_LEVEL: NsfwLevel = "sfw";

// NSFW level persistence:
// sfw = safe for work
// nsfw = artful nude (tasteful, sensual)
// xnsfw = explicit (hardcore, penetration)
// xxnsfw = maximum degeneracy (extreme fetish, multi-hole, ahegao)
export const loadNsfwLevel = (): NsfwLevel => {
  if (!ENABLE_NSFW) return DEFAULT_NSFW_LEVEL;
  if (typeof window === "undefined") return DEFAULT_NSFW_LEVEL;
  try {
    const stored = window.localStorage.getItem(NSFW_LEVEL_KEY);
    if (stored === "sfw" || stored === "nsfw" || stored === "xnsfw" || stored === "xxnsfw") return stored;
  } catch {
    // ignore
  }
  return DEFAULT_NSFW_LEVEL;
};

export const saveNsfwLevel = (level: NsfwLevel) => {
  if (!ENABLE_NSFW) return;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(NSFW_LEVEL_KEY, level);
  } catch {
    // ignore
  }
};

// Legacy compatibility - convert boolean to level
export const loadNaughtyMode = (): boolean => {
  return loadNsfwLevel() !== "sfw";
};

export const saveNaughtyMode = (enabled: boolean) => {
  saveNsfwLevel(enabled ? "nsfw" : "sfw");
};

export const loadImageGenBackend = (): ImageGenBackend => {
  if (typeof window === "undefined") return DEFAULT_IMAGE_BACKEND;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "openai" || stored === "comfyui" || stored === "gemini") return stored;
  } catch {
    // ignore
  }
  return DEFAULT_IMAGE_BACKEND;
};

export const saveImageGenBackend = (backend: ImageGenBackend) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, backend);
  } catch {
    // ignore
  }
};

export const applyBackendToSettings = <T extends { model: string }>(
  settings: T,
  backend: ImageGenBackend
): T & { backend: ImageGenBackend; model: string } => {
  let model: string;
  switch (backend) {
    case "comfyui":
      model = "flux1-schnell";
      break;
    case "gemini":
      model = "gemini-3-pro-image-preview";
      break;
    default:
      model = "gpt-image-1.5";
  }
  return {
    ...settings,
    backend,
    model,
  };
};
