// src/app/world/HubCyberdeckFrame.tsx
// Cyberdeck frame overlay for hub board scenes
// Uses a 2D HUD overlay approach for isometric view compatibility

import React from "react";
import { Html } from "@react-three/drei";

type HubCyberdeckFrameProps = {
  /** Location name to display (e.g., "Hub Plaza") */
  locationName: string;

  /** Optional subtitle (e.g., "Urban District") */
  locationSubtitle?: string;

  /** Whether to show the frame */
  visible?: boolean;

  /** Optional current time string */
  timeDisplay?: string;

  /** Optional alert/notification text */
  alertText?: string;
};

/**
 * HubCyberdeckFrame - Shows cyberdeck-styled HUD overlay for hub board view
 *
 * Uses a fullscreen HTML overlay positioned at world origin,
 * designed to frame the isometric hub board view with cyberdeck aesthetics.
 * The center is transparent to allow viewing the diorama.
 */
const HubCyberdeckFrame = ({
  locationName,
  locationSubtitle,
  visible = true,
  timeDisplay,
  alertText,
}: HubCyberdeckFrameProps) => {
  if (!visible) return null;

  return (
    <Html
      fullscreen
      zIndexRange={[100, 0]}
      style={{ pointerEvents: "none" }}
    >
      <div className="hub-frame">
        {/* Top HUD bar */}
        <div className="hub-frame__top">
          <div className="hub-frame__location">
            <span className="hub-frame__location-icon">◆</span>
            <div className="hub-frame__location-text">
              <span className="hub-frame__location-name">{locationName}</span>
              {locationSubtitle && (
                <span className="hub-frame__location-subtitle">
                  {locationSubtitle}
                </span>
              )}
            </div>
          </div>
          {timeDisplay && (
            <div className="hub-frame__time">{timeDisplay}</div>
          )}
          <div className="hub-frame__mode">
            <span className="hub-frame__mode-label">HUB MODE</span>
          </div>
        </div>

        {/* Bottom HUD bar */}
        <div className="hub-frame__bottom">
          {alertText && (
            <div className="hub-frame__alert">
              <span className="hub-frame__alert-icon">⚠</span>
              {alertText}
            </div>
          )}
          <div className="hub-frame__status">
            <span className="hub-frame__status-dot">●</span>
            <span>GRID LINK ACTIVE</span>
          </div>
          <div className="hub-frame__controls-hint">
            <span>Arrows</span> Move
            <span className="hub-frame__controls-sep">|</span>
            <span>WASD</span> Camera
            <span className="hub-frame__controls-sep">|</span>
            <span>Click</span> Interact
            <span className="hub-frame__controls-sep">|</span>
            <span>M</span> Map
          </div>
        </div>

        {/* Corner frame decorations */}
        <div className="hub-frame__corner hub-frame__corner--tl">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2 46V8L8 2H46" stroke="currentColor" strokeWidth="2" />
            <path d="M2 40V14L8 8H40" stroke="currentColor" strokeWidth="1" opacity="0.4" />
          </svg>
        </div>
        <div className="hub-frame__corner hub-frame__corner--tr">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M46 46V8L40 2H2" stroke="currentColor" strokeWidth="2" />
            <path d="M46 40V14L40 8H8" stroke="currentColor" strokeWidth="1" opacity="0.4" />
          </svg>
        </div>
        <div className="hub-frame__corner hub-frame__corner--bl">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2 2V40L8 46H46" stroke="currentColor" strokeWidth="2" />
            <path d="M2 8V34L8 40H40" stroke="currentColor" strokeWidth="1" opacity="0.4" />
          </svg>
        </div>
        <div className="hub-frame__corner hub-frame__corner--br">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M46 2V40L40 46H2" stroke="currentColor" strokeWidth="2" />
            <path d="M46 8V34L40 40H8" stroke="currentColor" strokeWidth="1" opacity="0.4" />
          </svg>
        </div>

        {/* Scanlines effect */}
        <div className="hub-frame__scanlines" />

        {/* Vignette effect */}
        <div className="hub-frame__vignette" />
      </div>
    </Html>
  );
};

export default HubCyberdeckFrame;
