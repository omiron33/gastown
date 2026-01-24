// src/app/screens/AdminAtmosphereScreen.tsx
// Admin screen for atmosphere system testing and configuration

import React from "react";
import { AtmosphereProvider, AtmosphereSettings, AtmospherePreview } from "../atmosphere";

export default function AdminAtmosphereScreen() {
  return (
    <AtmosphereProvider>
      <div className="admin-screen" style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
        <header className="admin-screen__header" style={{ flexShrink: 0 }}>
          <div className="admin-screen__title">
            <span className="admin-screen__eyebrow">Cipherphall Systems</span>
            <h1>Atmosphere Control</h1>
          </div>
          <div className="admin-screen__status">
            <div className="admin-status-chip" data-status="ok">
              <span className="admin-status-chip__dot" />
              <span>Active</span>
            </div>
          </div>
        </header>

        <div style={{
          flex: 1,
          display: "flex",
          gap: "16px",
          padding: "16px",
          minHeight: 0,
          overflow: "hidden"
        }}>
          {/* Left side - Preview (fills remaining space) */}
          <div style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            minWidth: 0,
            minHeight: 0
          }}>
            <div style={{
              color: "#94a3b8",
              fontSize: "11px",
              marginBottom: "8px",
              textTransform: "uppercase",
              letterSpacing: "0.5px"
            }}>
              Live Preview
            </div>
            <p style={{
              color: "#64748b",
              fontSize: "12px",
              marginBottom: "12px",
              marginTop: 0
            }}>
              Real-time preview of weather, particles, and lighting effects. Drag to rotate, scroll to zoom.
            </p>
            <div style={{ flex: 1, minHeight: 0 }}>
              <AtmospherePreview height="100%" />
            </div>
          </div>

          {/* Right side - Controls (fixed width, scrollable) */}
          <div style={{
            width: "320px",
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            minHeight: 0
          }}>
            <div style={{
              color: "#94a3b8",
              fontSize: "11px",
              marginBottom: "8px",
              textTransform: "uppercase",
              letterSpacing: "0.5px"
            }}>
              Weather & Effects
            </div>
            <p style={{
              color: "#64748b",
              fontSize: "12px",
              marginBottom: "12px",
              marginTop: 0
            }}>
              Configure weather, mood, particles, and visual effects.
            </p>
            <div style={{
              flex: 1,
              overflow: "auto",
              paddingRight: "8px"
            }}>
              <AtmosphereSettings />
            </div>
          </div>
        </div>
      </div>
    </AtmosphereProvider>
  );
}
