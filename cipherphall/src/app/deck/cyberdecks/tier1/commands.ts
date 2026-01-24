/**
 * Tier 1 Streetdeck Commands
 *
 * Command handlers for Tier 1 cyberdecks:
 * - Shadow Deck (Decker): /veil, /trace
 * - Trade Deck (Fixer): /smuggle, /creds
 * - Grid Deck (Architect): /aegis, /grid
 */

import { CyberdeckClass, CommandResult, CommandSideEffect } from "../types";

// =============================================================================
// Command Context
// =============================================================================

export interface Tier1CommandContext {
  /** Current player class */
  playerClass: CyberdeckClass;
  /** Current trace level (0-100) */
  traceLevel: number;
  /** Current creds */
  creds: number;
  /** Whether player has active jobs */
  hasActiveJobs: boolean;
  /** Number of concurrent jobs */
  concurrentJobs: number;
  /** Cooldowns for programs (program ID -> expires timestamp) */
  cooldowns: Map<string, number>;
  /** Program uses remaining (program ID -> uses left) */
  usesRemaining: Map<string, number>;
  /** Construct status (for Architect) */
  constructActive: boolean;
  /** Smuggle slot active (for Fixer) */
  smuggleSlotActive: boolean;
  /** Veil active (for Decker) */
  veilActive: boolean;
}

// =============================================================================
// Decker Commands (Shadow Deck)
// =============================================================================

/**
 * /veil - Activate Veil Protocol
 * Reduces trace visibility for current job by 10%
 */
export function executeVeil(ctx: Tier1CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Decker) {
    return {
      success: false,
      error: "Veil Protocol requires Decker class training.",
    };
  }

  if (ctx.veilActive) {
    return {
      success: false,
      error: "Veil Protocol already active. Wait for cooldown.",
    };
  }

  const cooldown = ctx.cooldowns.get("veil");
  if (cooldown && Date.now() < cooldown) {
    const remaining = Math.ceil((cooldown - Date.now()) / 1000);
    return {
      success: false,
      error: `Veil Protocol on cooldown. ${remaining}s remaining.`,
    };
  }

  const traceReduction = Math.floor(ctx.traceLevel * 0.1);

  return {
    success: true,
    output: `VEIL PROTOCOL ACTIVATED
├─ Trace signature reduced by ${traceReduction}%
├─ Current trace: ${ctx.traceLevel}% → ${ctx.traceLevel - traceReduction}%
└─ Duration: 60 seconds

"Stay in the shadows, runner."`,
    sideEffects: [
      { type: "trace", value: -traceReduction },
      { type: "buff", value: "veil_active", target: "60s" },
    ],
  };
}

/**
 * /trace - Show detailed trace analysis
 * Displays trace breakdown and sources
 */
export function executeTrace(ctx: Tier1CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Decker) {
    return {
      success: false,
      error: "Trace analysis requires Decker class training.",
    };
  }

  const threatLevel =
    ctx.traceLevel < 25
      ? "LOW"
      : ctx.traceLevel < 50
        ? "MODERATE"
        : ctx.traceLevel < 75
          ? "HIGH"
          : "CRITICAL";

  const veilStatus = ctx.veilActive ? "ACTIVE (-10%)" : "INACTIVE";

  return {
    success: true,
    output: `TRACE ANALYSIS
╔════════════════════════════════════════╗
║ THREAT LEVEL: ${threatLevel.padEnd(25)}║
╟────────────────────────────────────────╢
║ Current Trace:  ${String(ctx.traceLevel).padStart(3)}%                    ║
║ Veil Status:    ${veilStatus.padEnd(23)}║
║ Active Jobs:    ${String(ctx.concurrentJobs).padStart(3)}                     ║
╟────────────────────────────────────────╢
║ TRACE SOURCES:                         ║
║ ├─ Base activity:     ${String(Math.floor(ctx.traceLevel * 0.3)).padStart(3)}%             ║
║ ├─ Job signatures:    ${String(Math.floor(ctx.traceLevel * 0.5)).padStart(3)}%             ║
║ └─ Network noise:     ${String(Math.floor(ctx.traceLevel * 0.2)).padStart(3)}%             ║
╚════════════════════════════════════════╝

Tip: Use /veil to reduce trace visibility.`,
  };
}

// =============================================================================
// Fixer Commands (Trade Deck)
// =============================================================================

/**
 * /smuggle - Activate Smuggler Slot
 * Grants temporary extra job slot for 5 minutes (3 uses per session)
 */
export function executeSmuggle(ctx: Tier1CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Fixer) {
    return {
      success: false,
      error: "Smuggler Slot requires Fixer class training.",
    };
  }

  if (ctx.smuggleSlotActive) {
    return {
      success: false,
      error: "Smuggler Slot already active. One job at a time, chummer.",
    };
  }

  const usesLeft = ctx.usesRemaining.get("smuggle") ?? 3;
  if (usesLeft <= 0) {
    return {
      success: false,
      error: "Smuggler Slot depleted. Resets next session.",
    };
  }

  return {
    success: true,
    output: `SMUGGLER SLOT ACTIVATED
├─ Extra job slot available: +1
├─ Duration: 5 minutes
├─ Uses remaining: ${usesLeft - 1}/3
└─ "Time is money. Let's move."

You can now run 2 jobs concurrently.`,
    sideEffects: [
      { type: "buff", value: "smuggle_slot", target: "300s" },
      { type: "job_state", value: "max_jobs_+1" },
    ],
  };
}

/**
 * /creds - Show detailed nuyen breakdown
 * Displays income sources and economic bonuses
 */
export function executeCreds(ctx: Tier1CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Fixer) {
    return {
      success: false,
      error: "Ledger access requires Fixer class training.",
    };
  }

  const fixerBonus = Math.floor(ctx.creds * 0.15);

  return {
    success: true,
    output: `LEDGER REPORT
╔════════════════════════════════════════╗
║ CURRENT BALANCE: ¥${ctx.creds.toLocaleString().padStart(18)} ║
╟────────────────────────────────────────╢
║ FIXER CLASS BONUSES:                   ║
║ ├─ Extraction bonus:    +15%           ║
║ ├─ Est. bonus value:    ¥${fixerBonus.toLocaleString().padStart(13)} ║
║ └─ Barter advantage:    Active         ║
╟────────────────────────────────────────╢
║ INCOME SOURCES:                        ║
║ ├─ Completed runs:      Primary        ║
║ ├─ Data sales:          Secondary      ║
║ └─ Finder's fees:       Tertiary       ║
╚════════════════════════════════════════╝

Tip: Use /smuggle for an extra job slot.`,
  };
}

// =============================================================================
// Architect Commands (Grid Deck)
// =============================================================================

/**
 * /aegis - Deploy Aegis Construct
 * Absorbs next trace spike, 2 minute cooldown
 */
export function executeAegis(ctx: Tier1CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Architect) {
    return {
      success: false,
      error: "Aegis Construct requires Architect class training.",
    };
  }

  if (ctx.constructActive) {
    return {
      success: false,
      error: "Aegis Construct already deployed. One construct at a time.",
    };
  }

  const cooldown = ctx.cooldowns.get("aegis");
  if (cooldown && Date.now() < cooldown) {
    const remaining = Math.ceil((cooldown - Date.now()) / 1000);
    return {
      success: false,
      error: `Aegis on cooldown. ${remaining}s remaining.`,
    };
  }

  return {
    success: true,
    output: `AEGIS CONSTRUCT DEPLOYED
╔════════════════════════════════════════╗
║ ◈ CONSTRUCT ONLINE ◈                   ║
╟────────────────────────────────────────╢
║ Type:     Defensive Shield             ║
║ Effect:   Absorbs next trace spike     ║
║ Duration: Until triggered              ║
║ Cooldown: 120 seconds (after trigger)  ║
╚════════════════════════════════════════╝

"The grid protects its own."

Next trace spike will be nullified.`,
    sideEffects: [
      { type: "buff", value: "aegis_construct", target: "triggered" },
      { type: "defense", value: 100 },
    ],
  };
}

/**
 * /grid - Show defensive grid status
 * Displays construct status and defensive metrics
 */
export function executeGrid(ctx: Tier1CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Architect) {
    return {
      success: false,
      error: "Grid access requires Architect class training.",
    };
  }

  const constructStatus = ctx.constructActive ? "◈ ONLINE" : "○ OFFLINE";
  const defenseRating = ctx.constructActive ? "FORTIFIED" : "STANDARD";
  const failureProtection = ctx.constructActive ? "+1 retry" : "None";

  return {
    success: true,
    output: `GRID STATUS
╔════════════════════════════════════════╗
║ DEFENSIVE GRID REPORT                  ║
╟────────────────────────────────────────╢
║ Construct Status: ${constructStatus.padEnd(20)}║
║ Defense Rating:   ${defenseRating.padEnd(20)}║
║ Failure Protection: ${failureProtection.padEnd(18)}║
╟────────────────────────────────────────╢
║ ARCHITECT CLASS BONUSES:               ║
║ ├─ Job failure retry:   +1             ║
║ ├─ Defensive prompts:   Active         ║
║ └─ Construct cooldown:  120s           ║
╟────────────────────────────────────────╢
║ GRID TOPOLOGY:                         ║
║   [■][■][■][■][■]                      ║
║   [■][◈][◈][◈][■]                      ║
║   [■][◈][★][◈][■]  ← You are here     ║
║   [■][◈][◈][◈][■]                      ║
║   [■][■][■][■][■]                      ║
╚════════════════════════════════════════╝

Tip: Use /aegis to deploy protective construct.`,
  };
}

// =============================================================================
// Command Router
// =============================================================================

export type Tier1Command =
  | "veil"
  | "trace"
  | "smuggle"
  | "creds"
  | "aegis"
  | "grid";

/**
 * Execute a Tier 1 class-specific command
 */
export function executeTier1Command(
  command: Tier1Command,
  ctx: Tier1CommandContext
): CommandResult {
  switch (command) {
    // Decker
    case "veil":
      return executeVeil(ctx);
    case "trace":
      return executeTrace(ctx);

    // Fixer
    case "smuggle":
      return executeSmuggle(ctx);
    case "creds":
      return executeCreds(ctx);

    // Architect
    case "aegis":
      return executeAegis(ctx);
    case "grid":
      return executeGrid(ctx);

    default:
      return {
        success: false,
        error: `Unknown Tier 1 command: ${command}`,
      };
  }
}

/**
 * Check if a command is available for a given class
 */
export function isCommandAvailableForClass(
  command: string,
  playerClass: CyberdeckClass
): boolean {
  const deckerCommands = ["veil", "trace"];
  const fixerCommands = ["smuggle", "creds"];
  const architectCommands = ["aegis", "grid"];

  switch (playerClass) {
    case CyberdeckClass.Decker:
      return deckerCommands.includes(command);
    case CyberdeckClass.Fixer:
      return fixerCommands.includes(command);
    case CyberdeckClass.Architect:
      return architectCommands.includes(command);
    default:
      return false;
  }
}

/**
 * Get help text for Tier 1 class commands
 */
export function getTier1HelpText(playerClass: CyberdeckClass): string {
  switch (playerClass) {
    case CyberdeckClass.Decker:
      return `SHADOW DECK COMMANDS:
  /veil     - Activate Veil Protocol (reduce trace)
  /trace    - Show detailed trace analysis`;

    case CyberdeckClass.Fixer:
      return `TRADE DECK COMMANDS:
  /smuggle  - Activate Smuggler Slot (+1 job)
  /creds    - Show detailed nuyen breakdown`;

    case CyberdeckClass.Architect:
      return `GRID DECK COMMANDS:
  /aegis    - Deploy Aegis Construct (absorb spike)
  /grid     - Show defensive grid status`;

    default:
      return "No class-specific commands available.";
  }
}
