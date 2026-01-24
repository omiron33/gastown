import { ImageGenerationSettings, ImageCost, ImageCandidate } from "./types";
import { generateImage as generateImageViaTauri } from "../tauri/client";

export type OpenAIImageResult = {
  imageBase64: string;
  revisedPrompt?: string | null;
  requestId?: string | null;
  imagePath?: string | null;
  metadataPath?: string | null;
  /** All generated image candidates when n > 1 */
  imageCandidates?: ImageCandidate[] | null;
  multiviewImages?: {
    view: string;
    imageBase64: string;
    imagePath: string;
    metadataPath: string;
    requestId?: string | null;
    revisedPrompt?: string | null;
  }[] | null;
  multiviewBase64?: string | null;
  multiviewRevisedPrompt?: string | null;
  multiviewRequestId?: string | null;
  multiviewPath?: string | null;
  multiviewMetadataPath?: string | null;
  multiviewError?: string | null;
  cost?: ImageCost | null;
};

export type GenerateImageOptions = {
  /** Number of images to generate (1-4, default 4) */
  n?: number;
};

export class OpenAIImageError extends Error {
  status: number;
  payload?: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

export const generateImage = async (
  apiKey: string,
  prompt: string,
  settings: ImageGenerationSettings,
  options: GenerateImageOptions = {}
): Promise<OpenAIImageResult> => {
  const tauriAvailable =
    typeof window !== "undefined" && Boolean(window.__TAURI__);
  if (tauriAvailable) {
    const n = options.n ?? 4; // Default to 4 candidates
    const result = await generateImageViaTauri({
      prompt,
      size: settings.size,
      quality: settings.quality,
      background: settings.background,
      output_format: settings.outputFormat,
      output_compression: settings.outputCompression ?? null,
      backend: settings.backend,
      n,
    });
    if (!result.ok || !result.data) {
      const detail = result.error?.detail
        ? ` ${result.error.detail}`
        : "";
      throw new OpenAIImageError(
        `${result.error?.message ?? "Tauri image generation failed."}${detail}`,
        500,
        result.error
      );
    }
    // Map cost data from Tauri response
    const cost: ImageCost | null = result.data.cost
      ? {
          usdCost: result.data.cost.usd_cost,
          size: result.data.cost.size,
          quality: result.data.cost.quality,
          model: result.data.cost.model,
          imageCount: result.data.cost.image_count,
        }
      : null;

    // Map multiple images to candidates
    const now = new Date().toISOString();
    let imageCandidates: ImageCandidate[] | null = null;

    if (result.data.images && result.data.images.length > 0) {
      // Multiple images returned
      imageCandidates = result.data.images.map((img, idx) => ({
        id: `candidate-${Date.now()}-${idx}`,
        index: img.index,
        imageBase64: img.image_base64,
        imagePath: img.image_path,
        metadataPath: img.metadata_path,
        requestId: img.request_id ?? null,
        revisedPrompt: img.revised_prompt ?? null,
        selected: idx === 0, // First one selected by default
        createdAt: now,
      }));
    } else {
      // Single image (backwards compatibility)
      imageCandidates = [{
        id: `candidate-${Date.now()}-0`,
        index: 0,
        imageBase64: result.data.image_base64,
        imagePath: result.data.image_path,
        metadataPath: result.data.metadata_path,
        requestId: result.data.request_id ?? null,
        revisedPrompt: result.data.revised_prompt ?? null,
        selected: true,
        createdAt: now,
      }];
    }

    return {
      imageBase64: result.data.image_base64,
      revisedPrompt: result.data.revised_prompt,
      requestId: result.data.request_id,
      imagePath: result.data.image_path,
      metadataPath: result.data.metadata_path,
      imageCandidates,
      multiviewImages: result.data.multiview_images
        ? result.data.multiview_images.map((entry) => ({
            view: entry.view,
            imageBase64: entry.image_base64,
            imagePath: entry.image_path,
            metadataPath: entry.metadata_path,
            requestId: entry.request_id ?? null,
            revisedPrompt: entry.revised_prompt ?? null,
          }))
        : null,
      multiviewBase64: result.data.multiview_base64 ?? null,
      multiviewRevisedPrompt: result.data.multiview_revised_prompt ?? null,
      multiviewRequestId: result.data.multiview_request_id ?? null,
      multiviewPath: result.data.multiview_path ?? null,
      multiviewMetadataPath: result.data.multiview_metadata_path ?? null,
      multiviewError: result.data.multiview_error ?? null,
      cost,
    };
  }

  throw new OpenAIImageError(
    "OpenAI requests are only supported in the desktop app (Tauri).",
    400
  );
};
