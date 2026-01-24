// src/app/comm/index.ts
// Comm Channels - Real-time messaging and alerts

export { CommProvider, useComm, getCallsign } from "./CommContext";
export type {
  CommChannel,
  CommPriority,
  CommMessage,
  CommAlert,
  RunnerStatus,
  CommState,
} from "./CommContext";
export {
  getChannelColor,
  getChannelIcon,
  getPriorityColor,
  getStatusIcon,
  getStatusColor,
} from "./CommContext";

// Components
export { RunnerGrid } from "./RunnerGrid";
export { CommFeed } from "./CommFeed";
export { AlertStack } from "./AlertStack";

// Phase 5: Compact Display Modes
export { ChatterTicker } from "./ChatterTicker";
export { CommToast } from "./CommToast";
export { ChatterSidebar } from "./ChatterSidebar";
export { ChatterMinimized } from "./ChatterMinimized";

// Phase 6: Run Ledger & Persistence
export { RunLedger } from "./RunLedger";
export {
  saveMessage,
  saveMessages,
  loadMessages,
  getMessageCount,
  cleanOldMessages,
  clearAllMessages,
  saveAlert,
  loadAlerts,
  exportChatter,
  downloadChatterExport,
  getSettings,
  updateSettings,
} from "./chatterStore";
export type { ChatterExport } from "./chatterStore";
