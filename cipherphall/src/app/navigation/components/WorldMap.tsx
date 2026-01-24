// src/app/navigation/components/WorldMap.tsx
// Full-screen world map overlay

import React, { useRef, useEffect, useState, useCallback } from "react";
import { useNavigationOptional } from "../NavigationContext";
import { WORLDMAP_SIZE, WORLDMAP_ZOOM_RANGE, POI_ICONS, FOG_CELL_SIZE, WORLD_BOUNDS } from "../constants";
import type { MapPOI } from "../types";

export function WorldMap() {
  const nav = useNavigationOptional();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hoveredPOI, setHoveredPOI] = useState<MapPOI | null>(null);

  if (!nav || nav.state.mapMode !== "fullscreen") {
    return null;
  }

  const { playerPosition, pois, activeWaypoint, exploredCells, settings } = nav.state;

  // World to screen coordinate conversion
  const worldToScreen = useCallback(
    (worldX: number, worldZ: number) => {
      const centerX = WORLDMAP_SIZE.width / 2;
      const centerY = WORLDMAP_SIZE.height / 2;
      const scale = zoom * 2; // Base scale

      return {
        x: centerX + (worldX - playerPosition.x + pan.x) * scale,
        y: centerY + (worldZ - playerPosition.z + pan.y) * scale,
      };
    },
    [zoom, pan, playerPosition]
  );

  // Screen to world coordinate conversion
  const screenToWorld = useCallback(
    (screenX: number, screenY: number) => {
      const centerX = WORLDMAP_SIZE.width / 2;
      const centerY = WORLDMAP_SIZE.height / 2;
      const scale = zoom * 2;

      return {
        x: (screenX - centerX) / scale + playerPosition.x - pan.x,
        z: (screenY - centerY) / scale + playerPosition.z - pan.y,
      };
    },
    [zoom, pan, playerPosition]
  );

  // Handle mouse events
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    }

    // Check for POI hover
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const worldPos = screenToWorld(mouseX, mouseY);
      const hovered = pois.find((poi) => {
        const dx = poi.position.x - worldPos.x;
        const dz = poi.position.z - worldPos.z;
        return Math.sqrt(dx * dx + dz * dz) < 5 / zoom;
      });
      setHoveredPOI(hovered ?? null);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom((z) =>
      Math.max(WORLDMAP_ZOOM_RANGE.min, Math.min(WORLDMAP_ZOOM_RANGE.max, z + delta))
    );
  };

  const handleClick = (e: React.MouseEvent) => {
    if (isDragging) return;

    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const worldPos = screenToWorld(mouseX, mouseY);

      // Set waypoint on click
      nav.setWaypoint(worldPos.x, worldPos.z, "Custom Waypoint", "custom");
    }
  };

  const centerOnPlayer = () => {
    setPan({ x: 0, y: 0 });
  };

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = WORLDMAP_SIZE;

    // Clear
    ctx.fillStyle = "rgba(5, 5, 20, 0.95)";
    ctx.fillRect(0, 0, width, height);

    // Draw grid
    ctx.strokeStyle = "rgba(0, 255, 255, 0.1)";
    ctx.lineWidth = 0.5;
    const gridSize = 20 * zoom;
    const offsetX = (width / 2 + pan.x * zoom * 2) % gridSize;
    const offsetY = (height / 2 + pan.y * zoom * 2) % gridSize;

    for (let x = offsetX; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = offsetY; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Draw fog of war
    if (settings.fogOfWarEnabled) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
      const cellScreenSize = FOG_CELL_SIZE * zoom * 2;

      for (
        let worldX = WORLD_BOUNDS.minX;
        worldX < WORLD_BOUNDS.maxX;
        worldX += FOG_CELL_SIZE
      ) {
        for (
          let worldZ = WORLD_BOUNDS.minZ;
          worldZ < WORLD_BOUNDS.maxZ;
          worldZ += FOG_CELL_SIZE
        ) {
          const cellId = `${Math.floor(worldX / FOG_CELL_SIZE)},${Math.floor(worldZ / FOG_CELL_SIZE)}`;
          if (!exploredCells.has(cellId)) {
            const screen = worldToScreen(worldX + FOG_CELL_SIZE / 2, worldZ + FOG_CELL_SIZE / 2);
            ctx.fillRect(
              screen.x - cellScreenSize / 2,
              screen.y - cellScreenSize / 2,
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

      const screen = worldToScreen(poi.position.x, poi.position.z);

      // Skip if outside bounds
      if (screen.x < -20 || screen.x > width + 20 || screen.y < -20 || screen.y > height + 20) {
        return;
      }

      const iconConfig = POI_ICONS[poi.type];
      const isHovered = hoveredPOI?.id === poi.id;
      const radius = isHovered ? 8 : 6;

      // Glow
      ctx.shadowColor = iconConfig.color;
      ctx.shadowBlur = isHovered ? 15 : 8;

      ctx.fillStyle = iconConfig.color;
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;

      // Label
      if (zoom > 0.8) {
        ctx.fillStyle = "#ffffff";
        ctx.font = "10px monospace";
        ctx.textAlign = "center";
        ctx.fillText(poi.name, screen.x, screen.y + radius + 12);
      }
    });

    // Draw waypoint
    if (activeWaypoint) {
      const screen = worldToScreen(activeWaypoint.position.x, activeWaypoint.position.z);

      // Line from player to waypoint
      const playerScreen = worldToScreen(playerPosition.x, playerPosition.z);
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(playerScreen.x, playerScreen.y);
      ctx.lineTo(screen.x, screen.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Waypoint marker
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "12px monospace";
      ctx.textAlign = "center";
      ctx.fillText(activeWaypoint.label, screen.x, screen.y - 15);
    }

    // Draw player
    const playerScreen = worldToScreen(playerPosition.x, playerPosition.z);
    ctx.save();
    ctx.translate(playerScreen.x, playerScreen.y);
    ctx.rotate(nav.state.playerYaw * (Math.PI / 180));

    ctx.fillStyle = "#00ffff";
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(-8, 10);
    ctx.lineTo(8, 10);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }, [
    nav.state,
    zoom,
    pan,
    hoveredPOI,
    worldToScreen,
    playerPosition,
    pois,
    activeWaypoint,
    exploredCells,
    settings,
  ]);

  return (
    <div className="worldmap-overlay">
      <div className="worldmap">
        <div className="worldmap__header">
          <h2>World Map</h2>
          <div className="worldmap__controls">
            <button onClick={() => setZoom((z) => Math.min(WORLDMAP_ZOOM_RANGE.max, z + 0.25))}>
              +
            </button>
            <span>{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom((z) => Math.max(WORLDMAP_ZOOM_RANGE.min, z - 0.25))}>
              -
            </button>
            <button onClick={centerOnPlayer}>Center</button>
            <button onClick={() => nav.setMapMode("minimap")}>Close</button>
          </div>
        </div>

        <div
          ref={containerRef}
          className="worldmap__container"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          onClick={handleClick}
        >
          <canvas
            ref={canvasRef}
            width={WORLDMAP_SIZE.width}
            height={WORLDMAP_SIZE.height}
            className="worldmap__canvas"
          />
        </div>

        {hoveredPOI && (
          <div className="worldmap__tooltip">
            <strong>{hoveredPOI.name}</strong>
            <span>{hoveredPOI.type.replace("_", " ")}</span>
            {hoveredPOI.questRelated && <span className="quest-tag">Quest Related</span>}
          </div>
        )}

        <div className="worldmap__legend">
          <h3>Legend</h3>
          <div className="worldmap__legend-items">
            {Object.entries(POI_ICONS)
              .filter(([key]) => key !== "player" && key !== "waypoint")
              .slice(0, 8)
              .map(([key, icon]) => (
                <div key={key} className="worldmap__legend-item">
                  <span
                    className="worldmap__legend-dot"
                    style={{ backgroundColor: icon.color }}
                  />
                  <span>{key.replace("_", " ")}</span>
                </div>
              ))}
          </div>
        </div>

        <div className="worldmap__stats">
          <span>Explored: {nav.state.explorationPercent.toFixed(1)}%</span>
          <span>POIs: {pois.filter((p) => p.discovered).length}/{pois.length}</span>
        </div>
      </div>
    </div>
  );
}
