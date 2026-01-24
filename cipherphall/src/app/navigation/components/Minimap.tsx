// src/app/navigation/components/Minimap.tsx
// Corner minimap display

import React, { useRef, useEffect, useMemo } from "react";
import { useNavigationOptional } from "../NavigationContext";
import { MINIMAP_SIZES, MINIMAP_WORLD_SCALE, POI_ICONS, FOG_CELL_SIZE } from "../constants";
import type { MapPOI } from "../types";

export function Minimap() {
  const nav = useNavigationOptional();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { settings, mapMode } = nav?.state ?? {
    settings: { minimapEnabled: true, minimapSize: "medium" as const, minimapOpacity: 0.85, minimapRotation: "player-up" as const },
    mapMode: "minimap" as const,
  };

  const size = MINIMAP_SIZES[settings.minimapSize];
  const scale = MINIMAP_WORLD_SCALE[settings.minimapSize];

  // Don't render if disabled or in fullscreen mode
  if (!settings.minimapEnabled || mapMode === "fullscreen" || mapMode === "hidden") {
    return null;
  }

  return (
    <div
      className="minimap"
      style={{
        width: size.width,
        height: size.height,
        opacity: settings.minimapOpacity,
      }}
    >
      <MinimapCanvas
        width={size.width}
        height={size.height}
        scale={scale}
      />
      <div className="minimap__frame" />
      <div className="minimap__compass">
        <span className="minimap__compass-n">N</span>
      </div>
      <MinimapZoomControls />
    </div>
  );
}

// ============================================================================
// Canvas Renderer
// ============================================================================

type MinimapCanvasProps = {
  width: number;
  height: number;
  scale: number;
};

function MinimapCanvas({ width, height, scale }: MinimapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nav = useNavigationOptional();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !nav) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { playerPosition, playerYaw, pois, activeWaypoint, exploredCells, settings, zoom } =
      nav.state;

    const centerX = width / 2;
    const centerY = height / 2;
    const effectiveScale = scale * zoom;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Background
    ctx.fillStyle = "rgba(10, 10, 30, 0.9)";
    ctx.fillRect(0, 0, width, height);

    // Save context for rotation
    ctx.save();
    ctx.translate(centerX, centerY);

    // Rotate map if player-up mode
    if (settings.minimapRotation === "player-up") {
      ctx.rotate(-playerYaw * (Math.PI / 180));
    }

    // Draw grid
    ctx.strokeStyle = "rgba(0, 255, 255, 0.1)";
    ctx.lineWidth = 0.5;
    const gridSize = 10 * effectiveScale;
    for (let x = -width; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, -height);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = -height; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(-width, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Draw fog of war
    if (settings.fogOfWarEnabled) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
      const cellScreenSize = FOG_CELL_SIZE * effectiveScale;

      for (let x = -20; x <= 20; x++) {
        for (let z = -20; z <= 20; z++) {
          const worldX = playerPosition.x + x * FOG_CELL_SIZE;
          const worldZ = playerPosition.z + z * FOG_CELL_SIZE;
          const cellId = `${Math.floor(worldX / FOG_CELL_SIZE)},${Math.floor(worldZ / FOG_CELL_SIZE)}`;

          if (!exploredCells.has(cellId)) {
            const screenX = x * cellScreenSize;
            const screenY = z * cellScreenSize;
            ctx.fillRect(
              screenX - cellScreenSize / 2,
              screenY - cellScreenSize / 2,
              cellScreenSize,
              cellScreenSize
            );
          }
        }
      }
    }

    // Draw POIs
    pois.forEach((poi) => {
      if (!poi.discovered && settings.fogOfWarEnabled && !settings.showAllPOIs) return;

      const dx = poi.position.x - playerPosition.x;
      const dz = poi.position.z - playerPosition.z;
      const screenX = dx * effectiveScale;
      const screenY = dz * effectiveScale;

      // Skip if outside minimap bounds
      if (Math.abs(screenX) > width / 2 || Math.abs(screenY) > height / 2) return;

      const iconConfig = POI_ICONS[poi.type];
      ctx.fillStyle = iconConfig.color;
      ctx.beginPath();
      ctx.arc(screenX, screenY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Draw glow for quest-related
      if (poi.questRelated) {
        ctx.strokeStyle = iconConfig.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(screenX, screenY, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    });

    // Draw waypoint line
    if (activeWaypoint) {
      const dx = activeWaypoint.position.x - playerPosition.x;
      const dz = activeWaypoint.position.z - playerPosition.z;
      const screenX = Math.max(-width / 2, Math.min(width / 2, dx * effectiveScale));
      const screenY = Math.max(-height / 2, Math.min(height / 2, dz * effectiveScale));

      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(screenX, screenY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Waypoint marker
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.arc(screenX, screenY, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Draw player (always at center, always points up in player-up mode)
    ctx.save();
    ctx.translate(centerX, centerY);

    if (settings.minimapRotation === "north-up") {
      ctx.rotate(playerYaw * (Math.PI / 180));
    }

    // Player triangle
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(-5, 6);
    ctx.lineTo(5, 6);
    ctx.closePath();
    ctx.fill();

    // Player glow
    ctx.strokeStyle = "rgba(0, 255, 255, 0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }, [nav?.state, width, height, scale]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="minimap__canvas"
    />
  );
}

// ============================================================================
// Zoom Controls
// ============================================================================

function MinimapZoomControls() {
  const nav = useNavigationOptional();

  if (!nav) return null;

  return (
    <div className="minimap__zoom">
      <button
        className="minimap__zoom-btn"
        onClick={() => nav.zoomIn()}
        title="Zoom In"
      >
        +
      </button>
      <button
        className="minimap__zoom-btn"
        onClick={() => nav.zoomOut()}
        title="Zoom Out"
      >
        -
      </button>
    </div>
  );
}
