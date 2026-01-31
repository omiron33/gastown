// src/app/screens/ImageCompareScreen.tsx
// Multi-backend image comparison - side-by-side view for OpenAI vs ComfyUI vs Gemini

import React, { useState, useCallback } from "react";
import { generateImage } from "../tauri/client";
import type { ImageGenBackend } from "../imageTo3d/backend";
import type { ImageGenerationSettings } from "../imageTo3d/types";

type CompareSlot = {
  backend: ImageGenBackend;
  imageBase64: string | null;
  imagePath: string | null;
  isLoading: boolean;
  error: string | null;
  generationTime: number | null;
  rating: "thumbs_up" | "thumbs_down" | null;
  ratingReason: string | null;
};

type RatingReason = {
  value: string;
  label: string;
};

const DEFAULT_SETTINGS: Omit<ImageGenerationSettings, "backend" | "model"> = {
  size: "1024x1024",
  quality: "high",
  background: "opaque",
  outputFormat: "png",
};

const BACKEND_LABELS: Record<ImageGenBackend, string> = {
  openai: "OpenAI (gpt-image-1.5)",
  comfyui: "ComfyUI (Flux)",
  gemini: "Gemini (gemini-3-pro)",
};

const BACKEND_COLORS: Record<ImageGenBackend, string> = {
  openai: "#10a37f",
  comfyui: "#ff6b35",
  gemini: "#4285f4",
};

const THUMBS_UP_REASONS: RatingReason[] = [
  { value: "quality", label: "High Quality" },
  { value: "accuracy", label: "Prompt Accuracy" },
  { value: "composition", label: "Good Composition" },
  { value: "colors", label: "Color Palette" },
  { value: "details", label: "Rich Details" },
  { value: "style", label: "Art Style" },
];

const THUMBS_DOWN_REASONS: RatingReason[] = [
  { value: "quality", label: "Low Quality" },
  { value: "inaccurate", label: "Missed Prompt" },
  { value: "composition", label: "Poor Composition" },
  { value: "colors", label: "Bad Colors" },
  { value: "artifacts", label: "Artifacts/Glitches" },
  { value: "boring", label: "Uninspired" },
];

export default function ImageCompareScreen() {
  const [prompt, setPrompt] = useState("");
  const [selectedBackends, setSelectedBackends] = useState<ImageGenBackend[]>(["openai", "gemini"]);
  const [slots, setSlots] = useState<CompareSlot[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedImageModal, setSelectedImageModal] = useState<{
    imageBase64: string;
    backend: ImageGenBackend;
    index: number;
  } | null>(null);
  const [ratingModalIndex, setRatingModalIndex] = useState<number | null>(null);
  const [tempRating, setTempRating] = useState<"thumbs_up" | "thumbs_down" | null>(null);
  const [tempRatingReason, setTempRatingReason] = useState<string | null>(null);

  const toggleBackend = (backend: ImageGenBackend) => {
    setSelectedBackends((prev) => {
      if (prev.includes(backend)) {
        return prev.filter((b) => b !== backend);
      }
      if (prev.length >= 3) return prev; // Max 3 backends
      return [...prev, backend];
    });
  };

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim() || selectedBackends.length === 0) return;

    setIsGenerating(true);

    // Initialize slots for each selected backend
    const initialSlots: CompareSlot[] = selectedBackends.map((backend) => ({
      backend,
      imageBase64: null,
      imagePath: null,
      isLoading: true,
      error: null,
      generationTime: null,
      rating: null,
      ratingReason: null,
    }));
    setSlots(initialSlots);

    // Generate images in parallel for all selected backends
    const promises = selectedBackends.map(async (backend, index) => {
      const startTime = Date.now();
      try {
        const result = await generateImage({
          prompt,
          size: DEFAULT_SETTINGS.size,
          quality: DEFAULT_SETTINGS.quality,
          background: DEFAULT_SETTINGS.background,
          output_format: DEFAULT_SETTINGS.outputFormat,
          backend,
          n: 1,
        });

        const endTime = Date.now();

        if (!result.ok || !result.data) {
          throw new Error(result.error?.message ?? "Image generation failed");
        }

        setSlots((prev) =>
          prev.map((slot, i) =>
            i === index
              ? {
                  ...slot,
                  imageBase64: result.data!.image_base64,
                  imagePath: result.data!.image_path,
                  isLoading: false,
                  generationTime: endTime - startTime,
                }
              : slot
          )
        );
      } catch (err) {
        const endTime = Date.now();
        setSlots((prev) =>
          prev.map((slot, i) =>
            i === index
              ? {
                  ...slot,
                  isLoading: false,
                  error: err instanceof Error ? err.message : String(err),
                  generationTime: endTime - startTime,
                }
              : slot
          )
        );
      }
    });

    await Promise.allSettled(promises);
    setIsGenerating(false);
  }, [prompt, selectedBackends]);

  const handleImageClick = (slot: CompareSlot, index: number) => {
    if (slot.imageBase64 && !slot.isLoading && !slot.error) {
      setSelectedImageModal({
        imageBase64: slot.imageBase64,
        backend: slot.backend,
        index,
      });
    }
  };

  const handleSelectWinner = (index: number) => {
    // Mark this slot as the winner
    setSlots((prev) =>
      prev.map((slot, i) => ({
        ...slot,
        rating: i === index ? "thumbs_up" : slot.rating,
      }))
    );
  };

  const handleRatingClick = (index: number, rating: "thumbs_up" | "thumbs_down") => {
    setRatingModalIndex(index);
    setTempRating(rating);
    setTempRatingReason(null);
  };

  const handleSaveRating = () => {
    if (ratingModalIndex !== null && tempRating) {
      setSlots((prev) =>
        prev.map((slot, i) =>
          i === ratingModalIndex
            ? {
                ...slot,
                rating: tempRating,
                ratingReason: tempRatingReason,
              }
            : slot
        )
      );
      setRatingModalIndex(null);
      setTempRating(null);
      setTempRatingReason(null);
    }
  };

  const handleCancelRating = () => {
    setRatingModalIndex(null);
    setTempRating(null);
    setTempRatingReason(null);
  };

  return (
    <div className="admin-screen">
      <header className="admin-screen__header">
        <div className="admin-screen__title">
          <span className="admin-screen__eyebrow">Image Generation</span>
          <h1>Backend Comparison</h1>
        </div>
        <div className="admin-screen__status">
          <div
            className="admin-status-chip"
            data-status={isGenerating ? "pending" : "ok"}
          >
            <span className="admin-status-chip__dot" />
            <span>{isGenerating ? "Generating..." : "Ready"}</span>
          </div>
        </div>
      </header>

      <div className="admin-screen__main">
        <div className="admin-screen__content">
          {/* Controls Section */}
          <div className="admin-screen__section" style={{ marginBottom: "24px" }}>
            <h2>Generate Comparison</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Prompt Input */}
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "8px",
                    color: "var(--color-text-secondary)",
                    fontSize: "13px",
                  }}
                >
                  Prompt
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Enter your image generation prompt..."
                  rows={3}
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid var(--color-border)",
                    background: "var(--color-surface)",
                    color: "var(--color-text)",
                    fontSize: "14px",
                    resize: "vertical",
                  }}
                />
              </div>

              {/* Backend Selection */}
              <div>
                <label
                  style={{
                    display: "block",
                    marginBottom: "8px",
                    color: "var(--color-text-secondary)",
                    fontSize: "13px",
                  }}
                >
                  Backends to Compare (select 2-3)
                </label>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {(Object.keys(BACKEND_LABELS) as ImageGenBackend[]).map((backend) => (
                    <button
                      key={backend}
                      onClick={() => toggleBackend(backend)}
                      style={{
                        padding: "8px 16px",
                        borderRadius: "6px",
                        border: selectedBackends.includes(backend)
                          ? `2px solid ${BACKEND_COLORS[backend]}`
                          : "1px solid var(--color-border)",
                        background: selectedBackends.includes(backend)
                          ? `${BACKEND_COLORS[backend]}20`
                          : "var(--color-surface)",
                        color: selectedBackends.includes(backend)
                          ? BACKEND_COLORS[backend]
                          : "var(--color-text-secondary)",
                        cursor: "pointer",
                        fontWeight: selectedBackends.includes(backend) ? 600 : 400,
                        transition: "all 0.15s ease",
                      }}
                    >
                      {BACKEND_LABELS[backend]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate Button */}
              <button
                onClick={handleGenerate}
                disabled={isGenerating || !prompt.trim() || selectedBackends.length < 2}
                style={{
                  padding: "12px 24px",
                  borderRadius: "8px",
                  border: "none",
                  background:
                    isGenerating || !prompt.trim() || selectedBackends.length < 2
                      ? "var(--color-border)"
                      : "var(--color-accent)",
                  color: "white",
                  fontSize: "14px",
                  fontWeight: 600,
                  cursor:
                    isGenerating || !prompt.trim() || selectedBackends.length < 2
                      ? "not-allowed"
                      : "pointer",
                  alignSelf: "flex-start",
                }}
              >
                {isGenerating ? "Generating..." : "Compare Backends"}
              </button>
            </div>
          </div>

          {/* Results Grid */}
          {slots.length > 0 && (
            <div className="admin-screen__section">
              <h2>Results</h2>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${slots.length}, 1fr)`,
                  gap: "16px",
                }}
              >
                {slots.map((slot, index) => (
                  <div
                    key={`${slot.backend}-${index}`}
                    style={{
                      borderRadius: "12px",
                      border: `2px solid ${BACKEND_COLORS[slot.backend]}40`,
                      background: "var(--color-surface)",
                      overflow: "hidden",
                    }}
                  >
                    {/* Header */}
                    <div
                      style={{
                        padding: "12px 16px",
                        background: `${BACKEND_COLORS[slot.backend]}15`,
                        borderBottom: `1px solid ${BACKEND_COLORS[slot.backend]}30`,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 600,
                          color: BACKEND_COLORS[slot.backend],
                        }}
                      >
                        {BACKEND_LABELS[slot.backend]}
                      </span>
                      {slot.generationTime && (
                        <span
                          style={{
                            fontSize: "12px",
                            color: "var(--color-text-secondary)",
                          }}
                        >
                          {(slot.generationTime / 1000).toFixed(1)}s
                        </span>
                      )}
                    </div>

                    {/* Image Container */}
                    <div
                      onClick={() => handleImageClick(slot, index)}
                      style={{
                        aspectRatio: "1",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "16px",
                        background: "var(--color-background)",
                        cursor: slot.imageBase64 && !slot.isLoading && !slot.error ? "pointer" : "default",
                        transition: "transform 0.15s ease",
                      }}
                      onMouseEnter={(e) => {
                        if (slot.imageBase64 && !slot.isLoading && !slot.error) {
                          e.currentTarget.style.transform = "scale(1.02)";
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = "scale(1)";
                      }}
                    >
                      {slot.isLoading ? (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            gap: "12px",
                            color: "var(--color-text-secondary)",
                          }}
                        >
                          <div
                            style={{
                              width: "32px",
                              height: "32px",
                              border: "3px solid var(--color-border)",
                              borderTopColor: BACKEND_COLORS[slot.backend],
                              borderRadius: "50%",
                              animation: "spin 1s linear infinite",
                            }}
                          />
                          <span>Generating...</span>
                        </div>
                      ) : slot.error ? (
                        <div
                          style={{
                            textAlign: "center",
                            color: "var(--color-error)",
                            padding: "16px",
                          }}
                        >
                          <div style={{ marginBottom: "8px", fontSize: "24px" }}>⚠️</div>
                          <div style={{ fontSize: "13px" }}>{slot.error}</div>
                        </div>
                      ) : slot.imageBase64 ? (
                        <img
                          src={`data:image/png;base64,${slot.imageBase64}`}
                          alt={`Generated by ${slot.backend}`}
                          style={{
                            maxWidth: "100%",
                            maxHeight: "100%",
                            objectFit: "contain",
                            borderRadius: "8px",
                          }}
                        />
                      ) : null}
                    </div>

                    {/* Rating & Actions */}
                    {slot.imageBase64 && !slot.isLoading && !slot.error && (
                      <div
                        style={{
                          padding: "12px 16px",
                          borderTop: "1px solid var(--color-border)",
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                        }}
                      >
                        {/* Rating Buttons */}
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            onClick={() => handleRatingClick(index, "thumbs_up")}
                            style={{
                              flex: 1,
                              padding: "8px",
                              borderRadius: "6px",
                              border: slot.rating === "thumbs_up" ? "2px solid #10a37f" : "1px solid var(--color-border)",
                              background: slot.rating === "thumbs_up" ? "#10a37f20" : "var(--color-surface)",
                              color: slot.rating === "thumbs_up" ? "#10a37f" : "var(--color-text-secondary)",
                              cursor: "pointer",
                              fontSize: "18px",
                              transition: "all 0.15s ease",
                            }}
                          >
                            👍
                          </button>
                          <button
                            onClick={() => handleRatingClick(index, "thumbs_down")}
                            style={{
                              flex: 1,
                              padding: "8px",
                              borderRadius: "6px",
                              border: slot.rating === "thumbs_down" ? "2px solid #ef4444" : "1px solid var(--color-border)",
                              background: slot.rating === "thumbs_down" ? "#ef444420" : "var(--color-surface)",
                              color: slot.rating === "thumbs_down" ? "#ef4444" : "var(--color-text-secondary)",
                              cursor: "pointer",
                              fontSize: "18px",
                              transition: "all 0.15s ease",
                            }}
                          >
                            👎
                          </button>
                        </div>

                        {/* Rating Reason */}
                        {slot.ratingReason && (
                          <div
                            style={{
                              fontSize: "12px",
                              color: "var(--color-text-secondary)",
                              fontStyle: "italic",
                            }}
                          >
                            {THUMBS_UP_REASONS.concat(THUMBS_DOWN_REASONS).find(
                              (r) => r.value === slot.ratingReason
                            )?.label}
                          </div>
                        )}

                        {/* Select Winner Button */}
                        <button
                          onClick={() => handleSelectWinner(index)}
                          style={{
                            padding: "8px 12px",
                            borderRadius: "6px",
                            border: "none",
                            background: BACKEND_COLORS[slot.backend],
                            color: "white",
                            fontSize: "13px",
                            fontWeight: 600,
                            cursor: "pointer",
                            transition: "opacity 0.15s ease",
                            opacity: slot.rating === "thumbs_up" ? 1 : 0.7,
                          }}
                        >
                          {slot.rating === "thumbs_up" ? "✓ Winner" : "Select Winner"}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {slots.length === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: "64px 32px",
                color: "var(--color-text-secondary)",
              }}
            >
              <div style={{ fontSize: "48px", marginBottom: "16px" }}>🖼️</div>
              <h3 style={{ marginBottom: "8px", color: "var(--color-text)" }}>
                Compare Image Backends
              </h3>
              <p>
                Enter a prompt and select 2-3 backends to generate side-by-side
                comparisons.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Full-Size Image Modal */}
      {selectedImageModal && (
        <div
          onClick={() => setSelectedImageModal(null)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.9)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "40px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "relative",
              maxWidth: "90vw",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            {/* Header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "12px 16px",
                background: `${BACKEND_COLORS[selectedImageModal.backend]}20`,
                borderRadius: "8px",
              }}
            >
              <span
                style={{
                  fontWeight: 600,
                  color: BACKEND_COLORS[selectedImageModal.backend],
                }}
              >
                {BACKEND_LABELS[selectedImageModal.backend]}
              </span>
              <button
                onClick={() => setSelectedImageModal(null)}
                style={{
                  padding: "4px 12px",
                  borderRadius: "6px",
                  border: "none",
                  background: "var(--color-surface)",
                  color: "var(--color-text)",
                  cursor: "pointer",
                  fontSize: "14px",
                }}
              >
                Close
              </button>
            </div>

            {/* Image */}
            <img
              src={`data:image/png;base64,${selectedImageModal.imageBase64}`}
              alt={`Generated by ${selectedImageModal.backend}`}
              style={{
                maxWidth: "100%",
                maxHeight: "calc(90vh - 100px)",
                objectFit: "contain",
                borderRadius: "8px",
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.5)",
              }}
            />
          </div>
        </div>
      )}

      {/* Rating Reason Modal */}
      {ratingModalIndex !== null && tempRating && (
        <div
          onClick={handleCancelRating}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "var(--color-surface)",
              borderRadius: "12px",
              padding: "24px",
              maxWidth: "400px",
              width: "90%",
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
            }}
          >
            {/* Header */}
            <h3
              style={{
                margin: "0 0 16px 0",
                fontSize: "18px",
                color: "var(--color-text)",
              }}
            >
              {tempRating === "thumbs_up" ? "👍 What did you like?" : "👎 What went wrong?"}
            </h3>

            {/* Reason Options */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "20px" }}>
              {(tempRating === "thumbs_up" ? THUMBS_UP_REASONS : THUMBS_DOWN_REASONS).map((reason) => (
                <button
                  key={reason.value}
                  onClick={() => setTempRatingReason(reason.value)}
                  style={{
                    padding: "12px 16px",
                    borderRadius: "8px",
                    border: tempRatingReason === reason.value ? "2px solid var(--color-accent)" : "1px solid var(--color-border)",
                    background: tempRatingReason === reason.value ? "var(--color-accent)20" : "var(--color-background)",
                    color: tempRatingReason === reason.value ? "var(--color-accent)" : "var(--color-text)",
                    cursor: "pointer",
                    textAlign: "left",
                    fontSize: "14px",
                    fontWeight: tempRatingReason === reason.value ? 600 : 400,
                    transition: "all 0.15s ease",
                  }}
                >
                  {reason.label}
                </button>
              ))}
            </div>

            {/* Actions */}
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button
                onClick={handleCancelRating}
                style={{
                  padding: "8px 16px",
                  borderRadius: "6px",
                  border: "1px solid var(--color-border)",
                  background: "var(--color-background)",
                  color: "var(--color-text)",
                  cursor: "pointer",
                  fontSize: "14px",
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveRating}
                disabled={!tempRatingReason}
                style={{
                  padding: "8px 16px",
                  borderRadius: "6px",
                  border: "none",
                  background: tempRatingReason ? "var(--color-accent)" : "var(--color-border)",
                  color: "white",
                  cursor: tempRatingReason ? "pointer" : "not-allowed",
                  fontSize: "14px",
                  fontWeight: 600,
                }}
              >
                Save Rating
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSS for spinner animation */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
