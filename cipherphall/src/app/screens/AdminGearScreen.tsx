// src/app/screens/AdminGearScreen.tsx
// Full-screen gear management UI

import React, { useState } from "react";
import {
  GearProvider,
  useGear,
  InventoryGrid,
  EquipmentPanel,
  StatsPanel,
  PaperDoll,
} from "../gear";

// Inner content component that uses the gear context
function GearScreenContent() {
  const { state, loadPlayerGear, grantItem } = useGear();
  const [playerName] = useState("Runner_Alpha");
  const [playerLevel] = useState(3);
  const [playerClass] = useState("Decker");

  // For demo: grant starter gear if inventory is empty
  const handleGrantStarterGear = async () => {
    const starterTemplates = [
      "worn-neural-jack",
      "street-runner-vest",
      "data-gloves",
      "utility-belt",
      "runner-boots",
      "basic-sidearm",
    ];

    for (const slug of starterTemplates) {
      await grantItem(slug);
    }
  };

  return (
    <div className="admin-screen">
      <header className="admin-screen__header">
        <div className="admin-screen__title">
          <span className="admin-screen__eyebrow">Cipherphall Systems</span>
          <h1>Gear Management</h1>
        </div>
        <div className="admin-screen__status">
          <div className="admin-status-chip" data-status={state.isLoading ? "pending" : state.error ? "error" : "ok"}>
            <span className="admin-status-chip__dot" />
            <span>{state.isLoading ? "Loading" : state.error ? "Error" : "Ready"}</span>
          </div>
          <div className="admin-status-chip" data-status="ok">
            <span className="admin-status-chip__dot" />
            <span>{state.inventory.length} Items</span>
          </div>
        </div>
      </header>

      {/* Error state */}
      {state.error && (
        <div className="admin-error">
          <span>Error: {state.error}</span>
          <button onClick={() => loadPlayerGear(state.playerId ?? "player-01")}>
            Retry
          </button>
        </div>
      )}

      <div className="admin-screen__main">
        <div className="admin-screen__content">
          <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: "24px" }}>
            {/* Left panel: Equipment + Paper Doll */}
            <div>
              <div className="admin-screen__section">
                <h2>Equipment</h2>
                <EquipmentPanel
                  showHeader={false}
                  showCharacterInfo
                  playerName={playerName}
                  playerLevel={playerLevel}
                  playerClass={playerClass}
                />
              </div>
            </div>

            {/* Center panel: Inventory */}
            <div>
              <div className="admin-screen__section">
                <h2>Inventory</h2>
                <InventoryGrid showHeader={false} showSortControls />

                {/* Debug controls */}
                {state.inventory.length === 0 && !state.isLoading && (
                  <div className="admin-empty">
                    <div className="admin-empty__icon">📦</div>
                    <p>Your inventory is empty.</p>
                    <button
                      className="admin-btn admin-btn--primary"
                      onClick={handleGrantStarterGear}
                      style={{ marginTop: "12px" }}
                    >
                      Grant Starter Gear
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right panel: Stats + Paper Doll Preview */}
        <div className="admin-screen__sidebar">
          <div className="admin-screen__section">
            <h2>Stats</h2>
            <StatsPanel showHeader={false} showDerivedStats compactMode={false} />
          </div>

          <div className="admin-screen__section" style={{ marginTop: "16px" }}>
            <h2>Preview</h2>
            <div style={{ display: "flex", justifyContent: "center", padding: "16px 0" }}>
              <PaperDoll width={180} height={300} showEffects />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Main component with provider
function AdminGearScreen() {
  // Use a fixed player ID for now - in production this would come from auth
  const playerId = "player-01";

  return (
    <GearProvider playerId={playerId}>
      <GearScreenContent />
    </GearProvider>
  );
}

export default AdminGearScreen;
