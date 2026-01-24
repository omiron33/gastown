/**
 * Debug Logger - Writes logs to localStorage for debugging
 * Logs can be retrieved via debugLog.getLogs()
 */

const STORAGE_KEY = "cipherphall_debug_log";
const MAX_ENTRIES = 500;

const getTimestamp = () => new Date().toISOString();

const formatLog = (level: string, tag: string, message: string, data?: unknown): string => {
  const dataStr = data !== undefined ? ` ${JSON.stringify(data)}` : "";
  return `[${getTimestamp()}] [${level}] [${tag}] ${message}${dataStr}`;
};

const appendLog = (line: string) => {
  try {
    const existing = localStorage.getItem(STORAGE_KEY) || "";
    const lines = existing.split("\n").filter(Boolean);
    lines.push(line);
    // Keep only last MAX_ENTRIES
    const trimmed = lines.slice(-MAX_ENTRIES);
    localStorage.setItem(STORAGE_KEY, trimmed.join("\n"));
  } catch (err) {
    // localStorage might be full, clear and retry
    try {
      localStorage.setItem(STORAGE_KEY, line);
    } catch {
      // Give up silently
    }
  }
};

export const debugLog = {
  info: (tag: string, message: string, data?: unknown) => {
    const line = formatLog("INFO", tag, message, data);
    console.log(`[${tag}] ${message}`, data ?? "");
    appendLog(line);
  },

  error: (tag: string, message: string, data?: unknown) => {
    const line = formatLog("ERROR", tag, message, data);
    console.error(`[${tag}] ${message}`, data ?? "");
    appendLog(line);
  },

  warn: (tag: string, message: string, data?: unknown) => {
    const line = formatLog("WARN", tag, message, data);
    console.warn(`[${tag}] ${message}`, data ?? "");
    appendLog(line);
  },

  // Get all logs as a string
  getLogs: (): string => {
    return localStorage.getItem(STORAGE_KEY) || "(no logs)";
  },

  // Clear the log
  clear: () => {
    localStorage.setItem(STORAGE_KEY, `--- Log cleared at ${getTimestamp()} ---`);
  },

  // Export logs to a downloadable file
  exportLogs: () => {
    const logs = localStorage.getItem(STORAGE_KEY) || "(no logs)";
    const blob = new Blob([logs], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `debug-log-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  },
};

// Expose to window for easy console access
if (typeof window !== "undefined") {
  (window as unknown as { debugLog: typeof debugLog }).debugLog = debugLog;
}

// Clear log on app start
if (typeof window !== "undefined") {
  debugLog.clear();
}
