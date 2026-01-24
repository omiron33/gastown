// src/app/screens/AdminDialogScreen.tsx
// Admin screen for dialog system testing and editing

import React, { useState } from "react";
import { useDialog, SAMPLE_DIALOGS, SAMPLE_NPCS } from "../dialog";
import { DialogOverlay, DialogTerminal } from "../dialog/components";

export default function AdminDialogScreen() {
  const dialog = useDialog();
  const [selectedDialog, setSelectedDialog] = useState<string>("");
  const [selectedNpc, setSelectedNpc] = useState<string>("");

  const handleStartDialog = async () => {
    if (selectedDialog && selectedNpc) {
      await dialog.startDialog(selectedDialog, selectedNpc);
    }
  };

  return (
    <div className="admin-screen">
      <header className="admin-screen__header">
        <div className="admin-screen__title">
          <span className="admin-screen__eyebrow">Cipherphall Systems</span>
          <h1>Dialog Editor</h1>
        </div>
        <div className="admin-screen__status">
          <div className="admin-status-chip" data-status={dialog.isDialogActive ? "ok" : "pending"}>
            <span className="admin-status-chip__dot" />
            <span>{dialog.isDialogActive ? "Active" : "Idle"}</span>
          </div>
        </div>
      </header>

      <div className="admin-screen__main">
        <div className="admin-screen__content">
          {/* Dialog Tester */}
          <div className="admin-screen__section">
            <h2>Dialog Tester</h2>
            <div className="admin-filters">
              <select
                className="admin-select"
                value={selectedNpc}
                onChange={(e) => setSelectedNpc(e.target.value)}
              >
                <option value="">Select NPC...</option>
                {Object.values(SAMPLE_NPCS).map((npc) => (
                  <option key={npc.id} value={npc.id}>
                    {npc.name} - {npc.title}
                  </option>
                ))}
              </select>

              <select
                className="admin-select"
                value={selectedDialog}
                onChange={(e) => setSelectedDialog(e.target.value)}
              >
                <option value="">Select dialog...</option>
                {Object.values(SAMPLE_DIALOGS).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>

              <select
                className="admin-select"
                value={dialog.state.presentationMode}
                onChange={(e) =>
                  dialog.setPresentationMode(e.target.value as any)
                }
              >
                <option value="overlay">Overlay</option>
                <option value="terminal">Terminal</option>
                <option value="bubble">Bubble (3D)</option>
                <option value="hologram">Hologram</option>
              </select>

              <button
                className="admin-btn admin-btn--primary"
                onClick={handleStartDialog}
                disabled={!selectedDialog || !selectedNpc || dialog.isDialogActive}
              >
                Start Dialog
              </button>

              {dialog.isDialogActive && (
                <button
                  className="admin-btn admin-btn--danger"
                  onClick={() => dialog.endDialog()}
                >
                  End Dialog
                </button>
              )}
            </div>
          </div>

          {/* Current State */}
          <div className="admin-screen__section">
            <h2>Dialog State</h2>
            <pre style={{
              background: "rgba(0, 0, 0, 0.3)",
              padding: "12px",
              borderRadius: "6px",
              fontSize: "12px",
              color: "#94a3b8",
              overflow: "auto",
              maxHeight: "200px"
            }}>
              {JSON.stringify(
                {
                  isActive: dialog.isDialogActive,
                  currentNode: dialog.state.currentNode?.id,
                  speaker: dialog.state.currentNode?.speaker,
                  choices: dialog.state.availableChoices.map((c) => c.id),
                  isTyping: dialog.state.isTyping,
                  lastSkillCheck: dialog.state.lastSkillCheckResult
                    ? {
                        stat: dialog.state.lastSkillCheckResult.check.stat,
                        result: dialog.state.lastSkillCheckResult.result,
                      }
                    : null,
                  historyCount: dialog.state.dialogHistory.length,
                  seenDialogs: Array.from(dialog.state.seenDialogs),
                },
                null,
                2
              )}
            </pre>
          </div>

          {/* Dialog Trees Reference */}
          <div className="admin-screen__section">
            <h2>Available Dialogs</h2>
            <div className="admin-grid admin-grid--3">
              {Object.values(SAMPLE_DIALOGS).map((d) => (
                <div key={d.id} className="admin-card">
                  <h3 style={{ fontSize: "14px", marginBottom: "8px", color: "#e2e8f0" }}>{d.title}</h3>
                  <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0" }}>ID: {d.id}</p>
                  <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0" }}>NPC: {d.npcId}</p>
                  <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0" }}>Nodes: {Object.keys(d.nodes).length}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar: NPCs */}
        <div className="admin-screen__sidebar">
          <h2 style={{ fontSize: "14px", fontWeight: 600, color: "#94a3b8", marginBottom: "12px", textTransform: "uppercase", letterSpacing: "0.5px" }}>NPCs</h2>
          <div className="admin-grid">
            {Object.values(SAMPLE_NPCS).map((npc) => (
              <div key={npc.id} className="admin-card">
                <h3 style={{ fontSize: "13px", marginBottom: "4px", color: "#e2e8f0" }}>{npc.name}</h3>
                <p style={{ fontSize: "11px", color: "#64748b", margin: "2px 0" }}>{npc.title}</p>
                <p style={{ fontSize: "11px", color: "#64748b", margin: "2px 0" }}>Faction: {npc.faction ?? "none"}</p>
                <p style={{ fontSize: "10px", color: "#475569", margin: "4px 0", fontStyle: "italic" }}>
                  "{npc.greetingBark}"
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dialog UI (renders on top) */}
      <DialogOverlay />
      <DialogTerminal />
    </div>
  );
}
