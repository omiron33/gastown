export type ImageGenBackend = "openai" | "comfyui";

const STORAGE_KEY = "image_gen_backend";
export const DEFAULT_IMAGE_BACKEND: ImageGenBackend = "openai";

export const loadImageGenBackend = (): ImageGenBackend => {
  if (typeof window === "undefined") return DEFAULT_IMAGE_BACKEND;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "openai" || stored === "comfyui") return stored;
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
  const model = backend === "comfyui" ? "flux1-schnell" : "gpt-image-1.5";
  return {
    ...settings,
    backend,
    model,
  };
};
