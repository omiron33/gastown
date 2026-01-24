// src/app/screens/AdminOpsScreen.tsx
// Operations Board admin screen - Gastown agent orchestration UI

import React from "react";
import { OperationsBoard } from "../ops";
import { CommProvider, AlertStack, useComm } from "../comm";

function OpsScreenContent() {
  const { state } = useComm();

  return (
    <>
      <header className="admin-screen__header">
        <div className="admin-screen__title">
          <span className="admin-screen__eyebrow">Cipherphall Systems</span>
          <h1>Operations Board</h1>
        </div>
        <div className="admin-screen__status">
          <div
            className="admin-status-chip"
            data-status={state.isConnected ? "ok" : "pending"}
          >
            <span className="admin-status-chip__dot" />
            <span>{state.isConnected ? "Connected" : "Connecting..."}</span>
          </div>
          <div
            className="admin-status-chip"
            data-status={state.runners.length > 0 ? "ok" : "pending"}
          >
            <span className="admin-status-chip__dot" />
            <span>{state.runners.length} Active Runners</span>
          </div>
          {state.alerts.filter((a) => !a.dismissed).length > 0 && (
            <div className="admin-status-chip" data-status="error">
              <span className="admin-status-chip__dot" />
              <span>{state.alerts.filter((a) => !a.dismissed).length} Alerts</span>
            </div>
          )}
        </div>
      </header>
      <div className="admin-screen__ops-content">
        <OperationsBoard />
      </div>
      <AlertStack position="top-right" autoHideDelay={8000} />
    </>
  );
}

function AdminOpsScreen() {
  return (
    <div className="admin-screen admin-screen--ops">
      <CommProvider pollInterval={3000}>
        <OpsScreenContent />
      </CommProvider>
    </div>
  );
}

export default AdminOpsScreen;
