// src/app/navigation/components/CompassBar.tsx
// Top-of-screen compass with directional indicators

import React, { useMemo } from "react";
import { useNavigationOptional } from "../NavigationContext";
import { COMPASS_WIDTH, COMPASS_HEIGHT, COMPASS_POI_MAX_DISTANCE, POI_ICONS, CARDINAL_DIRECTIONS } from "../constants";
import type { CompassMarker } from "../types";

export function CompassBar() {
  const nav = useNavigationOptional();

  if (!nav || !nav.state.settings.compassEnabled) {
    return null;
  }

  const { playerPosition, playerYaw, pois, activeWaypoint, settings } = nav.state;

  // Calculate compass markers for POIs
  const markers = useMemo((): CompassMarker[] => {
    const result: CompassMarker[] = [];

    // Add POI markers
    pois.forEach((poi) => {
      if (!poi.discovered && !settings.showAllPOIs) return;
      if (!settings.showNPCMarkers && poi.type === "npc") return;
      if (!settings.showQuestMarkers && poi.questRelated) return;

      const dx = poi.position.x - playerPosition.x;
      const dz = poi.position.z - playerPosition.z;
      const distance = Math.sqrt(dx * dx + dz * dz);

      if (distance > COMPASS_POI_MAX_DISTANCE) return;

      const angle = Math.atan2(dx, dz) * (180 / Math.PI);
      const iconConfig = POI_ICONS[poi.type];

      result.push({
        id: poi.id,
        angle,
        distance,
        type: poi.type,
        label: poi.name,
        priority: iconConfig.priority,
      });
    });

    // Add waypoint marker
    if (activeWaypoint) {
      const dx = activeWaypoint.position.x - playerPosition.x;
      const dz = activeWaypoint.position.z - playerPosition.z;
      const distance = Math.sqrt(dx * dx + dz * dz);
      const angle = Math.atan2(dx, dz) * (180 / Math.PI);

      result.push({
        id: activeWaypoint.id,
        angle,
        distance,
        type: "waypoint",
        label: activeWaypoint.label,
        priority: 100,
      });
    }

    // Sort by priority
    return result.sort((a, b) => b.priority - a.priority);
  }, [pois, activeWaypoint, playerPosition, settings]);

  // Calculate screen position for an angle
  const angleToX = (angle: number): number => {
    // Normalize angle relative to player yaw
    let relativeAngle = angle - playerYaw;

    // Wrap to -180 to 180
    while (relativeAngle > 180) relativeAngle -= 360;
    while (relativeAngle < -180) relativeAngle += 360;

    // Map to compass width (90 degrees visible on each side)
    const visibleRange = 90;
    const x = (relativeAngle / visibleRange) * (COMPASS_WIDTH / 2) + COMPASS_WIDTH / 2;

    return x;
  };

  const isVisible = (angle: number): boolean => {
    let relativeAngle = angle - playerYaw;
    while (relativeAngle > 180) relativeAngle -= 360;
    while (relativeAngle < -180) relativeAngle += 360;
    return Math.abs(relativeAngle) <= 90;
  };

  return (
    <div className="compass-bar" style={{ width: COMPASS_WIDTH }}>
      <div className="compass-bar__track">
        {/* Cardinal directions */}
        {CARDINAL_DIRECTIONS.map(({ dir, angle }) => {
          if (!isVisible(angle)) return null;
          const x = angleToX(angle);

          return (
            <div
              key={dir}
              className={`compass-bar__cardinal ${dir === "N" ? "compass-bar__cardinal--north" : ""}`}
              style={{ left: x }}
            >
              {dir}
            </div>
          );
        })}

        {/* POI markers */}
        {markers.map((marker) => {
          if (!isVisible(marker.angle)) return null;
          const x = angleToX(marker.angle);
          const iconConfig = POI_ICONS[marker.type];

          // Opacity based on distance
          const opacity = Math.max(0.4, 1 - marker.distance / COMPASS_POI_MAX_DISTANCE);

          return (
            <div
              key={marker.id}
              className={`compass-bar__marker compass-bar__marker--${marker.type}`}
              style={{
                left: x,
                opacity,
              }}
              title={`${marker.label} (${Math.round(marker.distance)}m)`}
            >
              <span
                className="compass-bar__marker-dot"
                style={{ backgroundColor: iconConfig.color }}
              />
              {marker.type === "waypoint" && (
                <span className="compass-bar__marker-distance">
                  {Math.round(marker.distance)}m
                </span>
              )}
            </div>
          );
        })}

        {/* Center indicator */}
        <div className="compass-bar__center" />
      </div>
    </div>
  );
}
