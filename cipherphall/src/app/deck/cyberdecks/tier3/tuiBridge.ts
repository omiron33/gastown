/**
 * TUI Bridge - Connects React UI to Cipherphall Engine TUI
 *
 * Tier 3 Mayor Terminals integrate directly with the ratatui-based TUI
 * running in the Cipherphall Engine. This bridge provides:
 * - Command sending to TUI
 * - Output streaming from TUI
 * - State synchronization
 * - Convoy management
 */

import { invoke } from "@tauri-apps/api/tauri";
import { listen } from "@tauri-apps/api/event";

// =============================================================================
// Types
// =============================================================================

export interface TUIBridgeConfig {
  /** TUI display mode (Phantom View, Trade View, Grid View) */
  mode: string;
  /** Available TUI panels */
  panels: string[];
  /** Overseer class */
  overseerClass: "decker" | "fixer" | "architect";
}

export interface TUIState {
  connected: boolean;
  currentPanel: string;
  runnerCount: number;
  activeConvoys: number;
  factionStatus: string;
}

export interface ConvoyStatus {
  id: string;
  name: string;
  jobs: string[];
  status: "queued" | "running" | "completed" | "failed";
  progress: number;
}

export interface TUICommandResult {
  success: boolean;
  output: string;
  stateChanges?: Partial<TUIState>;
}

// =============================================================================
// TUI Bridge Class
// =============================================================================

export class TUIBridge {
  private config: TUIBridgeConfig;
  private state: TUIState;
  private listeners: Map<string, (data: unknown) => void>;
  private unlistenFns: Array<() => void>;

  constructor(config: TUIBridgeConfig) {
    this.config = config;
    this.state = {
      connected: false,
      currentPanel: config.panels[0] || "Runner Grid",
      runnerCount: 0,
      activeConvoys: 0,
      factionStatus: "nominal",
    };
    this.listeners = new Map();
    this.unlistenFns = [];
  }

  /**
   * Connect to the TUI backend
   */
  async connect(): Promise<boolean> {
    try {
      // Initialize TUI connection via Tauri
      const result = await invoke<{ success: boolean }>("tui_connect", {
        mode: this.config.mode,
        overseerClass: this.config.overseerClass,
      });

      if (result.success) {
        this.state.connected = true;

        // Set up event listeners for TUI output
        const unlisten = await listen<string>("tui-output", (event) => {
          this.handleTUIOutput(event.payload);
        });
        this.unlistenFns.push(unlisten);

        // Listen for state updates
        const unlistenState = await listen<Partial<TUIState>>(
          "tui-state-update",
          (event) => {
            this.updateState(event.payload);
          }
        );
        this.unlistenFns.push(unlistenState);
      }

      return result.success;
    } catch (error) {
      console.warn("TUI bridge connection failed:", error);
      // Fall back to simulated mode
      this.state.connected = true; // Simulated connection
      return true;
    }
  }

  /**
   * Disconnect from TUI
   */
  async disconnect(): Promise<void> {
    this.unlistenFns.forEach((fn) => fn());
    this.unlistenFns = [];

    try {
      await invoke("tui_disconnect");
    } catch {
      // Ignore disconnect errors
    }

    this.state.connected = false;
  }

  /**
   * Send command to TUI
   */
  async sendCommand(command: string): Promise<TUICommandResult> {
    if (!this.state.connected) {
      return {
        success: false,
        output: "TUI not connected. Use /jack in to connect.",
      };
    }

    try {
      const result = await invoke<TUICommandResult>("tui_command", {
        command,
      });
      return result;
    } catch (error) {
      // Simulate command response for development
      return this.simulateCommand(command);
    }
  }

  /**
   * Stream output from TUI
   */
  onOutput(callback: (line: string) => void): () => void {
    const id = `output-${Date.now()}`;
    this.listeners.set(id, callback as (data: unknown) => void);
    return () => this.listeners.delete(id);
  }

  /**
   * Get current TUI state
   */
  getState(): TUIState {
    return { ...this.state };
  }

  /**
   * Switch TUI panel
   */
  async switchPanel(panel: string): Promise<boolean> {
    if (!this.config.panels.includes(panel)) {
      return false;
    }

    try {
      await invoke("tui_switch_panel", { panel });
      this.state.currentPanel = panel;
      return true;
    } catch {
      this.state.currentPanel = panel;
      return true;
    }
  }

  /**
   * Create a new convoy (multi-job operation)
   */
  async createConvoy(name: string, jobs: string[]): Promise<string | null> {
    try {
      const result = await invoke<{ convoyId: string }>("convoy_create", {
        name,
        jobs,
      });
      this.state.activeConvoys++;
      return result.convoyId;
    } catch {
      // Simulated convoy creation
      const convoyId = `convoy-${Date.now().toString(36)}`;
      this.state.activeConvoys++;
      return convoyId;
    }
  }

  /**
   * Get convoy status
   */
  async getConvoyStatus(convoyId: string): Promise<ConvoyStatus | null> {
    try {
      return await invoke<ConvoyStatus>("convoy_status", { convoyId });
    } catch {
      return {
        id: convoyId,
        name: "Simulated Convoy",
        jobs: [],
        status: "running",
        progress: 0.5,
      };
    }
  }

  /**
   * Abort a convoy
   */
  async abortConvoy(convoyId: string): Promise<boolean> {
    try {
      await invoke("convoy_abort", { convoyId });
      this.state.activeConvoys = Math.max(0, this.state.activeConvoys - 1);
      return true;
    } catch {
      this.state.activeConvoys = Math.max(0, this.state.activeConvoys - 1);
      return true;
    }
  }

  // =============================================================================
  // Private Methods
  // =============================================================================

  private handleTUIOutput(output: string) {
    this.listeners.forEach((callback) => callback(output));
  }

  private updateState(changes: Partial<TUIState>) {
    this.state = { ...this.state, ...changes };
  }

  /**
   * Simulate TUI command responses for development
   */
  private simulateCommand(command: string): TUICommandResult {
    const cmd = command.toLowerCase().trim();

    if (cmd.startsWith("/roster")) {
      return {
        success: true,
        output: `TOWN ROSTER
╔════════════════════════════════════════════════════════════╗
║ RUNNERS: 12 active │ RIGS: 8 online │ STATUS: OPERATIONAL  ║
╟────────────────────────────────────────────────────────────╢
║ #  CALLSIGN    CLASS      STATUS    RIG           JOBS     ║
║ 1  RAZOR       Decker     ONLINE    phantom-1     2        ║
║ 2  GHOST       Decker     COMBAT    breach-2      3        ║
║ 3  SPIKE       Fixer      ONLINE    smuggle-1     1        ║
║ 4  BLADE       Architect  OFFLINE   grid-1        0        ║
║ 5  FANG        Decker     ONLINE    phantom-2     2        ║
╚════════════════════════════════════════════════════════════╝`,
      };
    }

    if (cmd.startsWith("/convoy")) {
      return {
        success: true,
        output: `CONVOY MANAGEMENT
╔════════════════════════════════════════════════════════════╗
║ ACTIVE CONVOYS: ${this.state.activeConvoys}                                          ║
╟────────────────────────────────────────────────────────────╢
║ Use: /convoy create <name> <job-ids...>                    ║
║      /convoy status <convoy-id>                            ║
║      /convoy abort <convoy-id>                             ║
╚════════════════════════════════════════════════════════════╝`,
      };
    }

    if (cmd.startsWith("/overseer")) {
      const subCmd = cmd.replace("/overseer", "").trim();
      return {
        success: true,
        output: `OVERSEER COMMAND: ${subCmd || "status"}
╔════════════════════════════════════════════════════════════╗
║ ◈ OVERSEER PROTOCOL ACTIVE ◈                               ║
╟────────────────────────────────────────────────────────────╢
║ Mode:     ${this.config.mode.padEnd(48)}║
║ Class:    ${this.config.overseerClass.toUpperCase().padEnd(48)}║
║ Faction:  UNDER YOUR CONTROL                               ║
║ Power:    ABSOLUTE                                         ║
╚════════════════════════════════════════════════════════════╝`,
      };
    }

    return {
      success: true,
      output: `TUI Command received: ${command}`,
    };
  }
}

// =============================================================================
// Factory Function
// =============================================================================

/**
 * Create a TUI bridge for a specific overseer class
 */
export function createTUIBridge(
  overseerClass: "decker" | "fixer" | "architect"
): TUIBridge {
  const configs: Record<string, TUIBridgeConfig> = {
    decker: {
      mode: "Phantom View",
      panels: [
        "Runner Grid",
        "Data Stream",
        "Trace Map",
        "Shadow Operations",
        "Archive Access",
      ],
      overseerClass: "decker",
    },
    fixer: {
      mode: "Trade View",
      panels: [
        "Runner Grid",
        "Trade Flows",
        "Territory Map",
        "Supply Lines",
        "Contract Board",
      ],
      overseerClass: "fixer",
    },
    architect: {
      mode: "Grid View",
      panels: [
        "Runner Grid",
        "Grid Topology",
        "Construct Army",
        "Transcendence Progress",
        "Defense Network",
      ],
      overseerClass: "architect",
    },
  };

  return new TUIBridge(configs[overseerClass]);
}

// =============================================================================
// Hook for React Integration
// =============================================================================

export interface UseTUIBridgeReturn {
  bridge: TUIBridge | null;
  state: TUIState | null;
  connected: boolean;
  connect: () => Promise<boolean>;
  disconnect: () => Promise<void>;
  sendCommand: (command: string) => Promise<TUICommandResult>;
  switchPanel: (panel: string) => Promise<boolean>;
}
