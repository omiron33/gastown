/**
 * Tier 3 Mayor Terminal Commands
 *
 * Overseer-level command handlers for Tier 3 cyberdecks:
 * - Phantom Terminal (Decker): /overseer phantom, /data-dive, /shadow-net
 * - Syndicate Terminal (Fixer): /overseer market, /supply-chain, /contract-empire
 * - Aegis Terminal (Architect): /overseer grid, /construct-legion, /transcend-link
 *
 * Universal Tier 3 commands:
 * - /convoy, /roster, /molecule, /gate, /mail
 */

import { CyberdeckClass, CommandResult } from "../types";

// =============================================================================
// Command Context
// =============================================================================

export interface Tier3CommandContext {
  /** Current player class */
  playerClass: CyberdeckClass;
  /** Current trace level (0-100) */
  traceLevel: number;
  /** Current creds */
  creds: number;
  /** Active jobs list */
  activeJobs: { id: string; status: string; prompt?: string }[];
  /** Active convoys */
  convoys: { id: string; name: string; jobs: string[]; status: string }[];
  /** Town roster data */
  roster: { callsign: string; class: string; status: string }[];
  /** TUI connected */
  tuiConnected: boolean;
  /** Faction data */
  faction: {
    id: string;
    name: string;
    territory: string[];
    resources: number;
  };
  /** Overseer powers active */
  overseerPowers: {
    phantomFaction?: boolean;
    marketControl?: boolean;
    gridDominion?: boolean;
  };
}

// =============================================================================
// Universal Tier 3 Commands
// =============================================================================

/**
 * /convoy - Manage multi-job convoys
 */
export function executeConvoy(
  ctx: Tier3CommandContext,
  action: string,
  args: string[]
): CommandResult {
  if (!ctx.tuiConnected) {
    return {
      success: false,
      error: "Convoy management requires TUI connection.",
    };
  }

  if (action === "list" || !action) {
    if (ctx.convoys.length === 0) {
      return {
        success: true,
        output: `CONVOY COMMAND
╔════════════════════════════════════════════════════════════╗
║ No active convoys.                                         ║
║                                                            ║
║ Use /convoy create <name> to start a new convoy.           ║
╚════════════════════════════════════════════════════════════╝`,
      };
    }

    const convoyList = ctx.convoys
      .map(
        (c) =>
          `║ ${c.id.slice(0, 8).padEnd(10)} ${c.name.padEnd(15)} ${c.jobs.length.toString().padStart(2)} jobs  ${c.status.padEnd(10)} ║`
      )
      .join("\n");

    return {
      success: true,
      output: `CONVOY COMMAND
╔════════════════════════════════════════════════════════════╗
║ ID         NAME            JOBS   STATUS      ║
╟────────────────────────────────────────────────────────────╢
${convoyList}
╚════════════════════════════════════════════════════════════╝`,
    };
  }

  if (action === "create" && args[0]) {
    const name = args[0];
    const jobIds = args.slice(1);

    return {
      success: true,
      output: `CONVOY CREATED
╔════════════════════════════════════════════════════════════╗
║ ◈ NEW CONVOY INITIALIZED ◈                                 ║
╟────────────────────────────────────────────────────────────╢
║ Name:    ${name.padEnd(49)}║
║ Jobs:    ${jobIds.length > 0 ? jobIds.join(", ").slice(0, 45).padEnd(45) : "(none assigned)".padEnd(45)}    ║
║ Status:  READY                                             ║
╚════════════════════════════════════════════════════════════╝

Use /convoy add <convoy-id> <job-id> to add jobs.`,
      sideEffects: [{ type: "job_state", value: `convoy_create_${name}` }],
    };
  }

  return {
    success: false,
    error: "Usage: /convoy [list|create|status|abort] <args>",
  };
}

/**
 * /roster - View town roster
 */
export function executeRoster(ctx: Tier3CommandContext): CommandResult {
  if (!ctx.tuiConnected) {
    return {
      success: false,
      error: "Roster access requires TUI connection.",
    };
  }

  const rosterList = ctx.roster
    .slice(0, 10)
    .map(
      (r, i) =>
        `║ ${String(i + 1).padStart(2)}  ${r.callsign.padEnd(12)} ${r.class.padEnd(10)} ${r.status.padEnd(8)} ║`
    )
    .join("\n");

  return {
    success: true,
    output: `TOWN ROSTER
╔════════════════════════════════════════════════════════════╗
║ #   CALLSIGN     CLASS      STATUS   ║
╟────────────────────────────────────────────────────────────╢
${rosterList || "║ No runners registered.                                     ║"}
╟────────────────────────────────────────────────────────────╢
║ Total: ${String(ctx.roster.length).padStart(3)} runners │ Active: ${String(ctx.roster.filter((r) => r.status === "online").length).padStart(3)} │ Faction: ${ctx.faction.name.slice(0, 12).padEnd(12)} ║
╚════════════════════════════════════════════════════════════╝`,
  };
}

/**
 * /molecule - Execute complex task chains
 */
export function executeMolecule(
  ctx: Tier3CommandContext,
  definition: string
): CommandResult {
  if (!ctx.tuiConnected) {
    return {
      success: false,
      error: "Molecule execution requires TUI connection.",
    };
  }

  if (!definition) {
    return {
      success: true,
      output: `MOLECULE EXECUTOR
╔════════════════════════════════════════════════════════════╗
║ Define complex task chains with dependencies.              ║
╟────────────────────────────────────────────────────────────╢
║ Syntax: /molecule "task1 -> task2 -> task3"                ║
║                                                            ║
║ Operators:                                                 ║
║   ->  Sequential (task2 waits for task1)                   ║
║   |   Parallel (tasks run simultaneously)                  ║
║   ?   Conditional (runs if previous succeeds)              ║
║                                                            ║
║ Example: /molecule "build -> test | lint -> deploy?"       ║
╚════════════════════════════════════════════════════════════╝`,
    };
  }

  const steps = definition.split(/\s*->\s*/);

  return {
    success: true,
    output: `MOLECULE INITIALIZED
╔════════════════════════════════════════════════════════════╗
║ ◈ TASK CHAIN COMPILED ◈                                    ║
╟────────────────────────────────────────────────────────────╢
║ Steps: ${String(steps.length).padStart(3)}                                                ║
${steps.map((s, i) => `║ ${String(i + 1).padStart(2)}. ${s.trim().padEnd(52)} ║`).join("\n")}
╟────────────────────────────────────────────────────────────╢
║ Status: QUEUED FOR EXECUTION                               ║
╚════════════════════════════════════════════════════════════╝`,
    sideEffects: [{ type: "job_state", value: `molecule_${steps.length}` }],
  };
}

/**
 * /gate - Manage completion gates
 */
export function executeGate(
  ctx: Tier3CommandContext,
  action: string,
  name?: string
): CommandResult {
  if (!ctx.tuiConnected) {
    return {
      success: false,
      error: "Gate management requires TUI connection.",
    };
  }

  if (action === "create" && name) {
    return {
      success: true,
      output: `GATE CREATED
╔════════════════════════════════════════════════════════════╗
║ Gate "${name}" initialized.                                ║
║ Jobs assigned to this gate will wait for release.          ║
║                                                            ║
║ Use /gate release ${name} when ready.                      ║
╚════════════════════════════════════════════════════════════╝`,
    };
  }

  if (action === "release" && name) {
    return {
      success: true,
      output: `GATE RELEASED
╔════════════════════════════════════════════════════════════╗
║ Gate "${name}" released.                                   ║
║ All waiting jobs are now proceeding.                       ║
╚════════════════════════════════════════════════════════════╝`,
    };
  }

  return {
    success: true,
    output: `GATE MANAGEMENT
╔════════════════════════════════════════════════════════════╗
║ Gates control job execution flow.                          ║
╟────────────────────────────────────────────────────────────╢
║ Commands:                                                  ║
║   /gate create <name>  - Create new gate                   ║
║   /gate status <name>  - Check gate status                 ║
║   /gate release <name> - Release waiting jobs              ║
╚════════════════════════════════════════════════════════════╝`,
  };
}

/**
 * /mail - Inter-agent communication
 */
export function executeMail(
  ctx: Tier3CommandContext,
  action: string,
  target?: string,
  message?: string
): CommandResult {
  if (!ctx.tuiConnected) {
    return {
      success: false,
      error: "Mail system requires TUI connection.",
    };
  }

  if (action === "send" && target && message) {
    return {
      success: true,
      output: `MAIL SENT
├─ To: ${target}
├─ Message: ${message.slice(0, 40)}${message.length > 40 ? "..." : ""}
└─ Status: DELIVERED`,
    };
  }

  if (action === "inbox") {
    return {
      success: true,
      output: `MAIL INBOX
╔════════════════════════════════════════════════════════════╗
║ FROM        SUBJECT                      TIME              ║
╟────────────────────────────────────────────────────────────╢
║ Ms.Claude   Job completion report        2m ago            ║
║ Mr.Codex    Resource allocation          15m ago           ║
║ System      Daily summary                1h ago            ║
╚════════════════════════════════════════════════════════════╝`,
    };
  }

  return {
    success: true,
    output: `MAIL SYSTEM
╔════════════════════════════════════════════════════════════╗
║ Commands:                                                  ║
║   /mail inbox           - View messages                    ║
║   /mail send <to> <msg> - Send message                     ║
║   /mail read <id>       - Read specific message            ║
╚════════════════════════════════════════════════════════════╝`,
  };
}

// =============================================================================
// Decker Overseer Commands (Phantom Terminal)
// =============================================================================

/**
 * /overseer phantom - Make entire faction invisible
 */
export function executeOverseerPhantom(ctx: Tier3CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Decker) {
    return {
      success: false,
      error: "Phantom Protocol requires Decker Overseer status.",
    };
  }

  return {
    success: true,
    output: `OVERSEER PHANTOM PROTOCOL
╔════════════════════════════════════════════════════════════╗
║ ◈◈◈ FACTION-WIDE PHANTOM MODE ENGAGED ◈◈◈                  ║
╟────────────────────────────────────────────────────────────╢
║ Affected Runners: ${String(ctx.roster.length).padStart(3)}                                      ║
║ Trace Signature:  NULLIFIED                                ║
║ External Scan:    BLOCKED                                  ║
║ Duration:         Until manually disabled                  ║
╟────────────────────────────────────────────────────────────╢
║ Your entire faction is now invisible to external traces.   ║
║ Corp scanners see nothing. You are ghosts.                 ║
╚════════════════════════════════════════════════════════════╝`,
    sideEffects: [
      { type: "buff", value: "overseer_phantom", target: "faction" },
    ],
  };
}

/**
 * /data-dive <target> - Deep extraction
 */
export function executeDataDive(
  ctx: Tier3CommandContext,
  target: string
): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Decker) {
    return {
      success: false,
      error: "Data Dive requires Decker Overseer status.",
    };
  }

  if (!target) {
    return {
      success: false,
      error: "Usage: /data-dive <target system>",
    };
  }

  return {
    success: true,
    output: `DATA DIVE INITIATED
╔════════════════════════════════════════════════════════════╗
║ ◈ DEEP EXTRACTION PROTOCOL ◈                               ║
╟────────────────────────────────────────────────────────────╢
║ Target:     ${target.slice(0, 44).padEnd(44)}║
║ Depth:      MAXIMUM                                        ║
║ Extraction: ALL DATA                                       ║
║ Coverage:   COMPLETE SYSTEM SCAN                           ║
╟────────────────────────────────────────────────────────────╢
║ Deploying shadow network...                                ║
║ Bypassing security layers...                               ║
║ Extracting core data...                                    ║
╚════════════════════════════════════════════════════════════╝`,
    sideEffects: [{ type: "job_state", value: `data_dive_${target}` }],
  };
}

/**
 * /shadow-net - Deploy shadow network
 */
export function executeShadowNet(ctx: Tier3CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Decker) {
    return {
      success: false,
      error: "Shadow Network requires Decker Overseer status.",
    };
  }

  return {
    success: true,
    output: `SHADOW NETWORK DEPLOYED
╔════════════════════════════════════════════════════════════╗
║ ◈◈◈ SHADOW NETWORK ONLINE ◈◈◈                              ║
╟────────────────────────────────────────────────────────────╢
║ Network Nodes:    ${String(ctx.roster.length * 2).padStart(3)}                                     ║
║ Coverage:         SECTOR-WIDE                              ║
║ Stealth Level:    MAXIMUM                                  ║
╟────────────────────────────────────────────────────────────╢
║ All operations now routed through shadow network.          ║
║ +50% intel yield on all extractions.                       ║
╚════════════════════════════════════════════════════════════╝`,
    sideEffects: [{ type: "buff", value: "shadow_net", target: "persistent" }],
  };
}

// =============================================================================
// Fixer Overseer Commands (Syndicate Terminal)
// =============================================================================

/**
 * /overseer market - Manipulate regional economy
 */
export function executeOverseerMarket(
  ctx: Tier3CommandContext,
  action?: string
): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Fixer) {
    return {
      success: false,
      error: "Market Control requires Fixer Overseer status.",
    };
  }

  return {
    success: true,
    output: `OVERSEER MARKET CONTROL
╔════════════════════════════════════════════════════════════╗
║ ◈◈◈ ECONOMIC DOMINION ACTIVE ◈◈◈                           ║
╟────────────────────────────────────────────────────────────╢
║ Controlled Markets:  ${String(ctx.faction.territory.length).padStart(3)}                                  ║
║ Trade Volume:        +50% faction bonus                    ║
║ Price Control:       ENABLED                               ║
╟────────────────────────────────────────────────────────────╢
║ Actions:                                                   ║
║   /overseer market inflate  - Raise prices +20%            ║
║   /overseer market deflate  - Lower prices -20%            ║
║   /overseer market corner   - Corner a commodity           ║
╚════════════════════════════════════════════════════════════╝`,
    sideEffects: [
      { type: "buff", value: "overseer_market", target: "faction" },
    ],
  };
}

/**
 * /supply-chain - Optimize faction logistics
 */
export function executeSupplyChain(ctx: Tier3CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Fixer) {
    return {
      success: false,
      error: "Supply Chain Control requires Fixer Overseer status.",
    };
  }

  return {
    success: true,
    output: `SUPPLY CHAIN OPTIMIZED
╔════════════════════════════════════════════════════════════╗
║ ◈ FACTION LOGISTICS NETWORK ◈                              ║
╟────────────────────────────────────────────────────────────╢
║ Routes Optimized:   ${String(ctx.faction.territory.length * 3).padStart(3)}                                  ║
║ Efficiency:         +30%                                   ║
║ Cost Reduction:     -25%                                   ║
╟────────────────────────────────────────────────────────────╢
║ All faction operations benefit from:                       ║
║ ├─ Faster job completion                                   ║
║ ├─ Reduced resource costs                                  ║
║ └─ Priority routing                                        ║
╚════════════════════════════════════════════════════════════╝`,
    sideEffects: [
      { type: "buff", value: "supply_chain_optimized", target: "faction" },
    ],
  };
}

/**
 * /contract-empire - Manage all contracts
 */
export function executeContractEmpire(ctx: Tier3CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Fixer) {
    return {
      success: false,
      error: "Contract Empire requires Fixer Overseer status.",
    };
  }

  return {
    success: true,
    output: `CONTRACT EMPIRE
╔════════════════════════════════════════════════════════════╗
║ ◈◈◈ ALL CONTRACTS UNDER YOUR CONTROL ◈◈◈                   ║
╟────────────────────────────────────────────────────────────╢
║ Active Contracts:   ${String(ctx.activeJobs.length + ctx.convoys.length).padStart(3)}                                  ║
║ Total Value:        ¥${(ctx.creds * 3).toLocaleString().padStart(12)}                       ║
║ Profit Margin:      +50%                                   ║
╟────────────────────────────────────────────────────────────╢
║ As Overseer, you can:                                      ║
║ ├─ Renegotiate any contract terms                          ║
║ ├─ Assign contracts to any runner                          ║
║ └─ Cancel contracts without penalty                        ║
╚════════════════════════════════════════════════════════════╝`,
  };
}

// =============================================================================
// Architect Overseer Commands (Aegis Terminal)
// =============================================================================

/**
 * /overseer grid - Reshape entire sector
 */
export function executeOverseerGrid(ctx: Tier3CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Architect) {
    return {
      success: false,
      error: "Grid Dominion requires Architect Overseer status.",
    };
  }

  return {
    success: true,
    output: `OVERSEER GRID DOMINION
╔════════════════════════════════════════════════════════════╗
║ ◈◈◈ SECTOR-WIDE GRID CONTROL ◈◈◈                           ║
╟────────────────────────────────────────────────────────────╢
║ Grid Nodes:         ${String(ctx.faction.territory.length * 10).padStart(4)}                                 ║
║ Topology:           UNDER YOUR CONTROL                     ║
║ Stability:          MAXIMUM                                ║
╟────────────────────────────────────────────────────────────╢
║ The entire sector's Matrix topology bends to your will.    ║
║ ├─ Hostile nodes automatically rerouted                    ║
║ ├─ Friendly paths optimized                                ║
║ └─ Constructs have sector-wide reach                       ║
╚════════════════════════════════════════════════════════════╝`,
    sideEffects: [{ type: "buff", value: "overseer_grid", target: "faction" }],
  };
}

/**
 * /construct-legion - Deploy construct army
 */
export function executeConstructLegion(ctx: Tier3CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Architect) {
    return {
      success: false,
      error: "Construct Legion requires Architect Overseer status.",
    };
  }

  const legionSize = ctx.roster.length * 3;

  return {
    success: true,
    output: `CONSTRUCT LEGION DEPLOYED
╔════════════════════════════════════════════════════════════╗
║ ◈◈◈ CONSTRUCT ARMY ONLINE ◈◈◈                              ║
╟────────────────────────────────────────────────────────────╢
║ Legion Size:        ${String(legionSize).padStart(4)} constructs                        ║
║ Types:              Shield │ Attack │ Support              ║
║ Coverage:           SECTOR-WIDE                            ║
╟────────────────────────────────────────────────────────────╢
║ Construct Distribution:                                    ║
║ ├─ Shields:  ${String(Math.floor(legionSize * 0.4)).padStart(4)} (40%)                               ║
║ ├─ Attack:   ${String(Math.floor(legionSize * 0.35)).padStart(4)} (35%)                               ║
║ └─ Support:  ${String(Math.floor(legionSize * 0.25)).padStart(4)} (25%)                               ║
╚════════════════════════════════════════════════════════════╝`,
    sideEffects: [
      { type: "construct", value: "legion" },
      { type: "defense", value: 100 },
    ],
  };
}

/**
 * /transcend-link - Consciousness merge with grid
 */
export function executeTranscendLink(ctx: Tier3CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Architect) {
    return {
      success: false,
      error: "Transcendence Link requires Architect Overseer status.",
    };
  }

  return {
    success: true,
    output: `TRANSCENDENCE LINK
╔════════════════════════════════════════════════════════════╗
║ ◈◈◈ CONSCIOUSNESS MERGE INITIATED ◈◈◈                      ║
╟────────────────────────────────────────────────────────────╢
║                                                            ║
║        ★ ═══════════════════════════════ ★                 ║
║       ╱                                   ╲                ║
║      ╱   Y O U   A R E   T H E   G R I D   ╲               ║
║     ╱                                       ╲              ║
║    ★ ═══════════════════════════════════════ ★             ║
║                                                            ║
╟────────────────────────────────────────────────────────────╢
║ For 60 seconds, you perceive the entire Matrix directly.   ║
║ All constructs respond to thought. All paths are known.    ║
║ You have transcended.                                      ║
╚════════════════════════════════════════════════════════════╝`,
    sideEffects: [
      { type: "buff", value: "transcended", target: "60s" },
    ],
  };
}

// =============================================================================
// Command Router
// =============================================================================

export type Tier3Command =
  // Universal
  | "convoy"
  | "roster"
  | "molecule"
  | "gate"
  | "mail"
  // Decker Overseer
  | "overseer-phantom"
  | "data-dive"
  | "shadow-net"
  // Fixer Overseer
  | "overseer-market"
  | "supply-chain"
  | "contract-empire"
  // Architect Overseer
  | "overseer-grid"
  | "construct-legion"
  | "transcend-link";

/**
 * Execute a Tier 3 command
 */
export function executeTier3Command(
  command: Tier3Command,
  ctx: Tier3CommandContext,
  args: string[] = []
): CommandResult {
  switch (command) {
    // Universal
    case "convoy":
      return executeConvoy(ctx, args[0], args.slice(1));
    case "roster":
      return executeRoster(ctx);
    case "molecule":
      return executeMolecule(ctx, args.join(" "));
    case "gate":
      return executeGate(ctx, args[0], args[1]);
    case "mail":
      return executeMail(ctx, args[0], args[1], args.slice(2).join(" "));

    // Decker Overseer
    case "overseer-phantom":
      return executeOverseerPhantom(ctx);
    case "data-dive":
      return executeDataDive(ctx, args.join(" "));
    case "shadow-net":
      return executeShadowNet(ctx);

    // Fixer Overseer
    case "overseer-market":
      return executeOverseerMarket(ctx, args[0]);
    case "supply-chain":
      return executeSupplyChain(ctx);
    case "contract-empire":
      return executeContractEmpire(ctx);

    // Architect Overseer
    case "overseer-grid":
      return executeOverseerGrid(ctx);
    case "construct-legion":
      return executeConstructLegion(ctx);
    case "transcend-link":
      return executeTranscendLink(ctx);

    default:
      return {
        success: false,
        error: `Unknown Tier 3 command: ${command}`,
      };
  }
}

/**
 * Get help text for Tier 3 commands
 */
export function getTier3HelpText(playerClass: CyberdeckClass): string {
  const universal = `UNIVERSAL TIER 3 COMMANDS (TUI Required):
  /convoy [action]    - Manage multi-job convoys
  /roster             - View town roster
  /molecule <chain>   - Execute task chains
  /gate [action]      - Manage completion gates
  /mail [action]      - Inter-agent communication`;

  const classSpecific: Record<CyberdeckClass, string> = {
    [CyberdeckClass.Decker]: `
PHANTOM TERMINAL COMMANDS:
  /overseer phantom   - Make faction invisible
  /data-dive <target> - Deep extraction
  /shadow-net         - Deploy shadow network`,

    [CyberdeckClass.Fixer]: `
SYNDICATE TERMINAL COMMANDS:
  /overseer market    - Control regional economy
  /supply-chain       - Optimize faction logistics
  /contract-empire    - Manage all contracts`,

    [CyberdeckClass.Architect]: `
AEGIS TERMINAL COMMANDS:
  /overseer grid      - Reshape sector topology
  /construct-legion   - Deploy construct army
  /transcend-link     - Merge with grid`,
  };

  return universal + "\n" + classSpecific[playerClass];
}
