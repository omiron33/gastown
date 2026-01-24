// src/app/comm/chatterStore.ts
// Chatter Store - IndexedDB persistence for Matrix chatter history

import type { CommMessage, CommAlert } from "./CommContext";

// =============================================================================
// Database Configuration
// =============================================================================

const DB_NAME = "cipherphall_comm";
const DB_VERSION = 1;

const STORES = {
  MESSAGES: "messages",
  ALERTS: "alerts",
  SETTINGS: "settings",
} as const;

// Default retention: 7 days
const DEFAULT_RETENTION_DAYS = 7;

// =============================================================================
// Database Initialization
// =============================================================================

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error("[ChatterStore] Failed to open database:", request.error);
      reject(request.error);
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Messages store
      if (!db.objectStoreNames.contains(STORES.MESSAGES)) {
        const msgStore = db.createObjectStore(STORES.MESSAGES, { keyPath: "id" });
        msgStore.createIndex("timestamp", "timestamp", { unique: false });
        msgStore.createIndex("channel", "channel", { unique: false });
        msgStore.createIndex("sender", "sender", { unique: false });
        msgStore.createIndex("jobId", "jobId", { unique: false });
      }

      // Alerts store
      if (!db.objectStoreNames.contains(STORES.ALERTS)) {
        const alertStore = db.createObjectStore(STORES.ALERTS, { keyPath: "id" });
        alertStore.createIndex("timestamp", "timestamp", { unique: false });
        alertStore.createIndex("type", "type", { unique: false });
      }

      // Settings store
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: "key" });
      }
    };
  });

  return dbPromise;
}

// =============================================================================
// Message Operations
// =============================================================================

/**
 * Save a message to IndexedDB
 */
export async function saveMessage(message: CommMessage): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.MESSAGES, "readwrite");
    const store = tx.objectStore(STORES.MESSAGES);

    // Serialize date to ISO string
    const serialized = {
      ...message,
      timestamp: message.timestamp.toISOString(),
    };

    const request = store.put(serialized);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * Save multiple messages to IndexedDB
 */
export async function saveMessages(messages: CommMessage[]): Promise<void> {
  if (messages.length === 0) return;

  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.MESSAGES, "readwrite");
    const store = tx.objectStore(STORES.MESSAGES);

    for (const message of messages) {
      const serialized = {
        ...message,
        timestamp: message.timestamp.toISOString(),
      };
      store.put(serialized);
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Load messages from IndexedDB with optional filtering
 */
export async function loadMessages(options?: {
  since?: Date;
  limit?: number;
  offset?: number;
  channel?: string;
}): Promise<CommMessage[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.MESSAGES, "readonly");
    const store = tx.objectStore(STORES.MESSAGES);
    const index = store.index("timestamp");

    const messages: CommMessage[] = [];
    const limit = options?.limit ?? 1000;
    const offset = options?.offset ?? 0;
    const since = options?.since?.getTime() ?? 0;
    const channel = options?.channel;

    let skipped = 0;

    // Iterate in reverse order (newest first)
    const request = index.openCursor(null, "prev");

    request.onsuccess = () => {
      const cursor = request.result;

      if (!cursor || messages.length >= limit) {
        resolve(messages);
        return;
      }

      const record = cursor.value;
      const timestamp = new Date(record.timestamp).getTime();

      // Apply filters
      if (timestamp < since) {
        // Past our date range, stop
        resolve(messages);
        return;
      }

      if (channel && record.channel !== channel) {
        cursor.continue();
        return;
      }

      // Apply offset
      if (skipped < offset) {
        skipped++;
        cursor.continue();
        return;
      }

      // Deserialize and add
      messages.push({
        ...record,
        timestamp: new Date(record.timestamp),
      });

      cursor.continue();
    };

    request.onerror = () => reject(request.error);
  });
}

/**
 * Get total message count
 */
export async function getMessageCount(channel?: string): Promise<number> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.MESSAGES, "readonly");
    const store = tx.objectStore(STORES.MESSAGES);

    if (channel) {
      const index = store.index("channel");
      const request = index.count(IDBKeyRange.only(channel));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    } else {
      const request = store.count();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }
  });
}

/**
 * Delete messages older than retention period
 */
export async function cleanOldMessages(retentionDays: number = DEFAULT_RETENTION_DAYS): Promise<number> {
  const db = await openDatabase();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - retentionDays);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.MESSAGES, "readwrite");
    const store = tx.objectStore(STORES.MESSAGES);
    const index = store.index("timestamp");

    let deleted = 0;
    const range = IDBKeyRange.upperBound(cutoff.toISOString());
    const request = index.openCursor(range);

    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        cursor.delete();
        deleted++;
        cursor.continue();
      }
    };

    tx.oncomplete = () => resolve(deleted);
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Clear all messages
 */
export async function clearAllMessages(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.MESSAGES, "readwrite");
    const store = tx.objectStore(STORES.MESSAGES);
    const request = store.clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

// =============================================================================
// Alert Operations
// =============================================================================

/**
 * Save an alert to IndexedDB
 */
export async function saveAlert(alert: CommAlert): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.ALERTS, "readwrite");
    const store = tx.objectStore(STORES.ALERTS);

    const serialized = {
      ...alert,
      timestamp: alert.timestamp.toISOString(),
    };

    const request = store.put(serialized);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * Load alerts from IndexedDB
 */
export async function loadAlerts(limit: number = 100): Promise<CommAlert[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.ALERTS, "readonly");
    const store = tx.objectStore(STORES.ALERTS);
    const index = store.index("timestamp");

    const alerts: CommAlert[] = [];
    const request = index.openCursor(null, "prev");

    request.onsuccess = () => {
      const cursor = request.result;

      if (!cursor || alerts.length >= limit) {
        resolve(alerts);
        return;
      }

      const record = cursor.value;
      alerts.push({
        ...record,
        timestamp: new Date(record.timestamp),
      });

      cursor.continue();
    };

    request.onerror = () => reject(request.error);
  });
}

// =============================================================================
// Export Functions
// =============================================================================

export interface ChatterExport {
  exportedAt: string;
  version: number;
  messageCount: number;
  messages: CommMessage[];
  alerts: CommAlert[];
}

/**
 * Export all chatter to JSON
 */
export async function exportChatter(): Promise<ChatterExport> {
  const messages = await loadMessages({ limit: 10000 });
  const alerts = await loadAlerts(1000);

  return {
    exportedAt: new Date().toISOString(),
    version: DB_VERSION,
    messageCount: messages.length,
    messages,
    alerts,
  };
}

/**
 * Download export as JSON file
 */
export async function downloadChatterExport(): Promise<void> {
  const data = await exportChatter();
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `cipherphall-chatter-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// =============================================================================
// Settings
// =============================================================================

interface ChatterSettings {
  retentionDays: number;
  autoCleanEnabled: boolean;
}

const DEFAULT_SETTINGS: ChatterSettings = {
  retentionDays: DEFAULT_RETENTION_DAYS,
  autoCleanEnabled: true,
};

/**
 * Get chatter settings
 */
export async function getSettings(): Promise<ChatterSettings> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.SETTINGS, "readonly");
    const store = tx.objectStore(STORES.SETTINGS);
    const request = store.get("chatter_settings");

    request.onsuccess = () => {
      resolve(request.result?.value ?? DEFAULT_SETTINGS);
    };
    request.onerror = () => reject(request.error);
  });
}

/**
 * Update chatter settings
 */
export async function updateSettings(settings: Partial<ChatterSettings>): Promise<void> {
  const current = await getSettings();
  const updated = { ...current, ...settings };

  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.SETTINGS, "readwrite");
    const store = tx.objectStore(STORES.SETTINGS);
    const request = store.put({ key: "chatter_settings", value: updated });

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
