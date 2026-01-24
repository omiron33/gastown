/**
 * Tier 2 Rig Console Commands
 *
 * Advanced command handlers for Tier 2 cyberdecks:
 * - Breach Console (Decker): /phantom, /breach, /ghost, /mask
 * - Smuggler Console (Fixer): /route, /fence, /contract, /bribe
 * - Construct Console (Architect): /construct, /fortify, /stabilize, /grid-shape
 *
 * Also includes universal Tier 2 commands:
 * - /team, /formula, /cache, /retry, /abort
 */

import { CyberdeckClass, CommandResult, CommandSideEffect } from "../types";

// =============================================================================
// Command Context
// =============================================================================

export interface Tier2CommandContext {
  /** Current player class */
  playerClass: CyberdeckClass;
  /** Current trace level (0-100) */
  traceLevel: number;
  /** Current creds */
  creds: number;
  /** Active jobs list */
  activeJobs: { id: string; status: string; prompt?: string }[];
  /** Number of concurrent jobs */
  concurrentJobs: number;
  /** Max concurrent jobs for this deck */
  maxConcurrentJobs: number;
  /** Cooldowns for programs (program ID -> expires timestamp) */
  cooldowns: Map<string, number>;
  /** Active buffs */
  buffs: Map<string, { expiresAt: number; value: number }>;
  /** Faction integration data */
  faction?: {
    id: string;
    mayorContact: string;
    reputation: number;
  };
  /** Available formulas */
  formulas: { name: string; description: string }[];
  /** Cached checkpoints */
  checkpoints: { jobId: string; progress: number; timestamp: Date }[];
}

// =============================================================================
// Universal Tier 2 Commands
// =============================================================================

/**
 * /team <count> - Assemble a runner team
 */
export function executeTeam(
  ctx: Tier2CommandContext,
  count: number
): CommandResult {
  if (count < 1 || count > 5) {
    return {
      success: false,
      error: "Team size must be between 1 and 5 runners.",
    };
  }

  const availableSlots = ctx.maxConcurrentJobs - ctx.concurrentJobs;
  if (count > availableSlots) {
    return {
      success: false,
      error: `Only ${availableSlots} job slots available. Reduce team size or wait for jobs to complete.`,
    };
  }

  return {
    success: true,
    output: `TEAM ASSEMBLY
╔════════════════════════════════════════╗
║ ASSEMBLING RUNNER TEAM                 ║
╟────────────────────────────────────────╢
║ Team Size:      ${String(count).padStart(3)} runners             ║
║ Available Slots: ${String(availableSlots).padStart(3)}                     ║
║ Status:         READY                  ║
╚════════════════════════════════════════╝

Team assembled. Use /run <prompt> to deploy.`,
    sideEffects: [{ type: "job_state", value: `team_size_${count}` }],
  };
}

/**
 * /formula [list|run <name>|create] - Manage workflow formulas
 */
export function executeFormula(
  ctx: Tier2CommandContext,
  action: string,
  name?: string
): CommandResult {
  if (action === "list" || !action) {
    if (ctx.formulas.length === 0) {
      return {
        success: true,
        output: `FORMULA LIBRARY
╔════════════════════════════════════════╗
║ No formulas saved.                     ║
║                                        ║
║ Use /formula create to define a new    ║
║ reusable workflow template.            ║
╚════════════════════════════════════════╝`,
      };
    }

    const formulaList = ctx.formulas
      .map((f, i) => `║ ${String(i + 1).padStart(2)}. ${f.name.padEnd(20)} ${f.description.slice(0, 15).padEnd(15)}║`)
      .join("\n");

    return {
      success: true,
      output: `FORMULA LIBRARY
╔════════════════════════════════════════╗
║ # NAME                 DESC            ║
╟────────────────────────────────────────╢
${formulaList}
╚════════════════════════════════════════╝

Use /formula run <name> to execute.`,
    };
  }

  if (action === "run" && name) {
    const formula = ctx.formulas.find(
      (f) => f.name.toLowerCase() === name.toLowerCase()
    );
    if (!formula) {
      return {
        success: false,
        error: `Formula "${name}" not found. Use /formula list to see available formulas.`,
      };
    }

    return {
      success: true,
      output: `EXECUTING FORMULA: ${formula.name}
├─ Loading workflow template...
├─ Validating parameters...
└─ Deploying...

Formula "${formula.name}" queued for execution.`,
      sideEffects: [{ type: "job_state", value: `formula_${formula.name}` }],
    };
  }

  if (action === "create") {
    return {
      success: true,
      output: `FORMULA CREATOR
╔════════════════════════════════════════╗
║ Define a new workflow formula:         ║
╟────────────────────────────────────────╢
║ 1. Name your formula                   ║
║ 2. Define the prompt template          ║
║ 3. Set parameters (optional)           ║
║ 4. Save to library                     ║
╚════════════════════════════════════════╝

Enter formula details in the next command.`,
    };
  }

  return {
    success: false,
    error: "Usage: /formula [list|run <name>|create]",
  };
}

/**
 * /cache - View cached checkpoints
 */
export function executeCache(ctx: Tier2CommandContext): CommandResult {
  if (ctx.checkpoints.length === 0) {
    return {
      success: true,
      output: `CHECKPOINT CACHE
╔════════════════════════════════════════╗
║ No checkpoints cached.                 ║
║                                        ║
║ Checkpoints are automatically saved    ║
║ during long-running operations.        ║
╚════════════════════════════════════════╝`,
    };
  }

  const checkpointList = ctx.checkpoints
    .slice(0, 10)
    .map((cp) => {
      const progress = Math.round(cp.progress * 100);
      const time = cp.timestamp.toLocaleTimeString();
      return `║ ${cp.jobId.slice(0, 8)} │ ${String(progress).padStart(3)}% │ ${time.padEnd(10)} ║`;
    })
    .join("\n");

  return {
    success: true,
    output: `CHECKPOINT CACHE
╔════════════════════════════════════════╗
║ JOB ID   │ PROG │ TIME       ║
╟────────────────────────────────────────╢
${checkpointList}
╚════════════════════════════════════════╝

Use /retry <job-id> to resume from checkpoint.`,
  };
}

/**
 * /retry <job-id> - Retry a failed job from checkpoint
 */
export function executeRetry(
  ctx: Tier2CommandContext,
  jobId: string
): CommandResult {
  const checkpoint = ctx.checkpoints.find((cp) =>
    cp.jobId.startsWith(jobId)
  );

  if (!checkpoint) {
    return {
      success: false,
      error: `No checkpoint found for job "${jobId}". Use /cache to see available checkpoints.`,
    };
  }

  const progress = Math.round(checkpoint.progress * 100);

  return {
    success: true,
    output: `RETRY FROM CHECKPOINT
├─ Job ID: ${checkpoint.jobId.slice(0, 8)}
├─ Progress: ${progress}%
├─ Restoring state...
└─ Resuming execution...

Job resumed from ${progress}% checkpoint.`,
    sideEffects: [
      { type: "job_state", value: `retry_${checkpoint.jobId}` },
    ],
  };
}

// =============================================================================
// Decker Commands (Breach Console)
// =============================================================================

/**
 * /phantom - Run job in phantom mode (invisible to faction trace)
 */
export function executePhantom(
  ctx: Tier2CommandContext,
  prompt?: string
): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Decker) {
    return {
      success: false,
      error: "Phantom mode requires Decker class training.",
    };
  }

  if (!prompt) {
    return {
      success: false,
      error: "Usage: /phantom <job prompt>",
    };
  }

  const cooldown = ctx.cooldowns.get("phantom");
  if (cooldown && Date.now() < cooldown) {
    const remaining = Math.ceil((cooldown - Date.now()) / 1000);
    return {
      success: false,
      error: `Phantom mode on cooldown. ${remaining}s remaining.`,
    };
  }

  return {
    success: true,
    output: `PHANTOM MODE ACTIVATED
╔════════════════════════════════════════╗
║ ◈ PHANTOM PROTOCOL ENGAGED ◈           ║
╟────────────────────────────────────────╢
║ Status:     INVISIBLE                  ║
║ Trace:      MASKED                     ║
║ Detection:  0%                         ║
╟────────────────────────────────────────╢
║ Job queued in phantom mode.            ║
║ Faction trace systems bypassed.        ║
╚════════════════════════════════════════╝

"You're a ghost. They'll never see you coming."`,
    sideEffects: [
      { type: "buff", value: "phantom_mode", target: "job" },
      { type: "trace", value: -50 },
    ],
  };
}

/**
 * /breach <count> - Execute parallel stealth extractions
 */
export function executeBreach(
  ctx: Tier2CommandContext,
  count: number
): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Decker) {
    return {
      success: false,
      error: "Breach protocol requires Decker class training.",
    };
  }

  if (count < 2 || count > 5) {
    return {
      success: false,
      error: "Breach count must be between 2 and 5.",
    };
  }

  const availableSlots = ctx.maxConcurrentJobs - ctx.concurrentJobs;
  if (count > availableSlots) {
    return {
      success: false,
      error: `Only ${availableSlots} slots available for breach.`,
    };
  }

  return {
    success: true,
    output: `BREACH PROTOCOL
╔════════════════════════════════════════╗
║ ◈ MULTI-VECTOR BREACH INITIATED ◈      ║
╟────────────────────────────────────────╢
║ Vectors:    ${String(count).padStart(3)}                         ║
║ Mode:       PARALLEL STEALTH           ║
║ Sync:       COORDINATED                ║
╟────────────────────────────────────────╢
${Array.from({ length: count }, (_, i) => `║ Vector ${i + 1}: ▶ DEPLOYING...               ║`).join("\n")}
╚════════════════════════════════════════╝

${count} parallel extraction vectors deployed.`,
    sideEffects: [
      { type: "job_state", value: `breach_${count}` },
      { type: "trace", value: -10 * count },
    ],
  };
}

/**
 * /ghost - Emergency extraction (abort all jobs, minimal trace)
 */
export function executeGhost(ctx: Tier2CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Decker) {
    return {
      success: false,
      error: "Ghost protocol requires Decker class training.",
    };
  }

  if (ctx.concurrentJobs === 0) {
    return {
      success: false,
      error: "No active jobs to ghost. You're already invisible.",
    };
  }

  return {
    success: true,
    output: `GHOST PROTOCOL
╔════════════════════════════════════════╗
║ ⚠ EMERGENCY EXTRACTION ⚠               ║
╟────────────────────────────────────────╢
║ Aborting ${String(ctx.concurrentJobs).padStart(2)} active jobs...              ║
║ Scrubbing trace signatures...          ║
║ Deploying countermeasures...           ║
╟────────────────────────────────────────╢
║ Status: GHOSTED                        ║
║ Trace:  MINIMAL                        ║
╚════════════════════════════════════════╝

All operations aborted. You've vanished.`,
    sideEffects: [
      { type: "job_state", value: "ghost_all" },
      { type: "trace", value: -ctx.traceLevel * 0.8 },
    ],
  };
}

/**
 * /mask - Apply identity mask to all running jobs
 */
export function executeMask(ctx: Tier2CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Decker) {
    return {
      success: false,
      error: "Identity mask requires Decker class training.",
    };
  }

  if (ctx.concurrentJobs === 0) {
    return {
      success: true,
      output: "No active jobs to mask.",
    };
  }

  const cooldown = ctx.cooldowns.get("mask");
  if (cooldown && Date.now() < cooldown) {
    const remaining = Math.ceil((cooldown - Date.now()) / 1000);
    return {
      success: false,
      error: `Identity mask on cooldown. ${remaining}s remaining.`,
    };
  }

  return {
    success: true,
    output: `IDENTITY MASK
╔════════════════════════════════════════╗
║ ◈ MASK PROTOCOL DEPLOYED ◈             ║
╟────────────────────────────────────────╢
║ Jobs Masked: ${String(ctx.concurrentJobs).padStart(3)}                       ║
║ Duration:    120 seconds               ║
║ Effect:      Trace signature scrambled ║
╚════════════════════════════════════════╝

All active jobs are now running under false identities.`,
    sideEffects: [
      { type: "buff", value: "identity_mask", target: "120s" },
      { type: "trace", value: -15 },
    ],
  };
}

// =============================================================================
// Fixer Commands (Smuggler Console)
// =============================================================================

/**
 * /route - Optimize job routing for maximum efficiency
 */
export function executeRoute(ctx: Tier2CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Fixer) {
    return {
      success: false,
      error: "Route optimization requires Fixer class training.",
    };
  }

  const efficiency = 85 + Math.floor(Math.random() * 15);
  const savings = Math.floor(ctx.creds * 0.05);

  return {
    success: true,
    output: `ROUTE OPTIMIZATION
╔════════════════════════════════════════╗
║ ◈ LOGISTICS ANALYSIS COMPLETE ◈        ║
╟────────────────────────────────────────╢
║ Current Routes:  ${String(ctx.concurrentJobs).padStart(3)} active            ║
║ Efficiency:      ${String(efficiency).padStart(3)}%                   ║
║ Est. Savings:    ¥${savings.toLocaleString().padStart(10)}          ║
╟────────────────────────────────────────╢
║ OPTIMIZATIONS APPLIED:                 ║
║ ├─ Parallel routing enabled            ║
║ ├─ Redundant hops eliminated           ║
║ └─ Priority lanes secured              ║
╚════════════════════════════════════════╝

Routes optimized. Efficiency boost active.`,
    sideEffects: [
      { type: "buff", value: "route_optimized", target: "300s" },
      { type: "creds", value: savings },
    ],
  };
}

/**
 * /fence [buy|sell] <item> - Access underground economy
 */
export function executeFence(
  ctx: Tier2CommandContext,
  action: string,
  item?: string
): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Fixer) {
    return {
      success: false,
      error: "Fence access requires Fixer class training.",
    };
  }

  if (!action || action === "list") {
    return {
      success: true,
      output: `UNDERGROUND FENCE
╔════════════════════════════════════════╗
║ ◈ BLACK MARKET ACCESS ◈                ║
╟────────────────────────────────────────╢
║ AVAILABLE FOR PURCHASE:                ║
║ ├─ Intel Package      ¥500             ║
║ ├─ Trace Scrubber     ¥1,000           ║
║ ├─ Priority Lane      ¥2,500           ║
║ └─ Fixer Contact      ¥5,000           ║
╟────────────────────────────────────────╢
║ SELL YOUR DATA:                        ║
║ ├─ Raw Data           ¥100-500         ║
║ ├─ Corp Secrets       ¥1,000-5,000     ║
║ └─ Zero-Day Exploits  ¥10,000+         ║
╚════════════════════════════════════════╝

Use /fence buy <item> or /fence sell <item>`,
    };
  }

  if (action === "buy" && item) {
    const prices: Record<string, number> = {
      intel: 500,
      scrubber: 1000,
      lane: 2500,
      contact: 5000,
    };

    const price = prices[item.toLowerCase()];
    if (!price) {
      return {
        success: false,
        error: `Unknown item: ${item}. Use /fence to see available items.`,
      };
    }

    if (ctx.creds < price) {
      return {
        success: false,
        error: `Insufficient creds. Need ¥${price}, have ¥${ctx.creds}.`,
      };
    }

    return {
      success: true,
      output: `PURCHASE COMPLETE
├─ Item: ${item}
├─ Cost: ¥${price}
└─ Status: ACQUIRED

Item added to your loadout.`,
      sideEffects: [{ type: "creds", value: -price }],
    };
  }

  if (action === "sell" && item) {
    const value = 100 + Math.floor(Math.random() * 400);
    return {
      success: true,
      output: `SALE COMPLETE
├─ Item: ${item}
├─ Value: ¥${value}
└─ Status: SOLD

Credits transferred to your account.`,
      sideEffects: [{ type: "creds", value: value }],
    };
  }

  return {
    success: false,
    error: "Usage: /fence [buy|sell] <item>",
  };
}

/**
 * /contract <terms> - Negotiate custom job terms
 */
export function executeContract(
  ctx: Tier2CommandContext,
  terms: string
): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Fixer) {
    return {
      success: false,
      error: "Contract negotiation requires Fixer class training.",
    };
  }

  if (!terms) {
    return {
      success: false,
      error: "Usage: /contract <terms description>",
    };
  }

  const bonus = 10 + Math.floor(Math.random() * 20);

  return {
    success: true,
    output: `CONTRACT NEGOTIATION
╔════════════════════════════════════════╗
║ ◈ CUSTOM CONTRACT TERMS ◈              ║
╟────────────────────────────────────────╢
║ Terms: ${terms.slice(0, 32).padEnd(32)}║
╟────────────────────────────────────────╢
║ NEGOTIATION RESULT:                    ║
║ ├─ Base Rate:        Standard          ║
║ ├─ Fixer Bonus:      +${String(bonus).padStart(2)}%              ║
║ └─ Final Terms:      ACCEPTED          ║
╚════════════════════════════════════════╝

Custom contract locked in. +${bonus}% on completion.`,
    sideEffects: [
      { type: "buff", value: `contract_bonus_${bonus}`, target: "job" },
    ],
  };
}

/**
 * /bribe <target> <amount> - Reduce job difficulty via economic pressure
 */
export function executeBribe(
  ctx: Tier2CommandContext,
  target: string,
  amount: number
): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Fixer) {
    return {
      success: false,
      error: "Bribe protocol requires Fixer class training.",
    };
  }

  if (!target || !amount) {
    return {
      success: false,
      error: "Usage: /bribe <target> <amount>",
    };
  }

  if (amount > ctx.creds) {
    return {
      success: false,
      error: `Insufficient creds. Need ¥${amount}, have ¥${ctx.creds}.`,
    };
  }

  const effectiveness = Math.min(100, Math.floor(amount / 100) * 10);

  return {
    success: true,
    output: `BRIBE DEPLOYED
╔════════════════════════════════════════╗
║ ◈ ECONOMIC PRESSURE APPLIED ◈          ║
╟────────────────────────────────────────╢
║ Target:        ${target.slice(0, 20).padEnd(20)}    ║
║ Amount:        ¥${amount.toLocaleString().padStart(10)}            ║
║ Effectiveness: ${String(effectiveness).padStart(3)}%                   ║
╟────────────────────────────────────────╢
║ Result: Target cooperation increased   ║
╚════════════════════════════════════════╝

Palms greased. Difficulty reduced by ${effectiveness}%.`,
    sideEffects: [
      { type: "creds", value: -amount },
      { type: "buff", value: `bribe_${effectiveness}`, target: "job" },
    ],
  };
}

// =============================================================================
// Architect Commands (Construct Console)
// =============================================================================

/**
 * /construct <type> - Deploy specialized construct
 */
export function executeConstruct(
  ctx: Tier2CommandContext,
  type: string
): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Architect) {
    return {
      success: false,
      error: "Construct deployment requires Architect class training.",
    };
  }

  const validTypes = ["shield", "attack", "support"];
  if (!type || !validTypes.includes(type.toLowerCase())) {
    return {
      success: false,
      error: `Usage: /construct <shield|attack|support>`,
    };
  }

  const constructType = type.toLowerCase();
  const constructData: Record<string, { effect: string; bonus: string }> = {
    shield: { effect: "Absorbs damage", bonus: "+50% failure resistance" },
    attack: { effect: "Boosts extraction", bonus: "+25% job speed" },
    support: { effect: "Enhances team", bonus: "+1 concurrent job" },
  };

  const data = constructData[constructType];

  return {
    success: true,
    output: `CONSTRUCT DEPLOYED
╔════════════════════════════════════════╗
║ ◈ ${constructType.toUpperCase()} CONSTRUCT ONLINE ◈${" ".repeat(20 - constructType.length)}║
╟────────────────────────────────────────╢
║ Type:    ${constructType.toUpperCase().padEnd(30)}║
║ Effect:  ${data.effect.padEnd(30)}║
║ Bonus:   ${data.bonus.padEnd(30)}║
║ Status:  ACTIVE                        ║
╚════════════════════════════════════════╝

Construct deployed and linked to your operations.`,
    sideEffects: [
      { type: "construct", value: constructType },
      { type: "buff", value: `construct_${constructType}`, target: "persistent" },
    ],
  };
}

/**
 * /fortify - Boost all running jobs' defensive rating
 */
export function executeFortify(ctx: Tier2CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Architect) {
    return {
      success: false,
      error: "Fortify protocol requires Architect class training.",
    };
  }

  if (ctx.concurrentJobs === 0) {
    return {
      success: true,
      output: "No active jobs to fortify. Deploy jobs first.",
    };
  }

  const cooldown = ctx.cooldowns.get("fortify");
  if (cooldown && Date.now() < cooldown) {
    const remaining = Math.ceil((cooldown - Date.now()) / 1000);
    return {
      success: false,
      error: `Fortify on cooldown. ${remaining}s remaining.`,
    };
  }

  return {
    success: true,
    output: `FORTIFY PROTOCOL
╔════════════════════════════════════════╗
║ ◈ DEFENSIVE BOOST DEPLOYED ◈           ║
╟────────────────────────────────────────╢
║ Jobs Fortified: ${String(ctx.concurrentJobs).padStart(3)}                    ║
║ Defense Boost:  +50%                   ║
║ Duration:       180 seconds            ║
╟────────────────────────────────────────╢
║ All operations now have enhanced       ║
║ failure resistance.                    ║
╚════════════════════════════════════════╝

Your constructs form a defensive matrix.`,
    sideEffects: [
      { type: "buff", value: "fortified", target: "180s" },
      { type: "defense", value: 50 },
    ],
  };
}

/**
 * /stabilize <zone> - Reduce trace spikes in target zone
 */
export function executeStabilize(
  ctx: Tier2CommandContext,
  zone?: string
): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Architect) {
    return {
      success: false,
      error: "Grid stabilization requires Architect class training.",
    };
  }

  const targetZone = zone || "local";
  const reduction = 15 + Math.floor(Math.random() * 10);

  return {
    success: true,
    output: `GRID STABILIZATION
╔════════════════════════════════════════╗
║ ◈ STABILIZING ZONE: ${targetZone.toUpperCase().padEnd(17)} ◈║
╟────────────────────────────────────────╢
║ Analyzing grid topology...             ║
║ Identifying instabilities...           ║
║ Deploying stabilizers...               ║
╟────────────────────────────────────────╢
║ Trace Reduction: -${String(reduction).padStart(2)}%                  ║
║ Grid Status:     STABLE                ║
╚════════════════════════════════════════╝

Zone "${targetZone}" stabilized. Trace spikes dampened.`,
    sideEffects: [{ type: "trace", value: -reduction }],
  };
}

/**
 * /grid-shape - Reshape local Matrix topology
 */
export function executeGridShape(ctx: Tier2CommandContext): CommandResult {
  if (ctx.playerClass !== CyberdeckClass.Architect) {
    return {
      success: false,
      error: "Grid shaping requires Architect class training.",
    };
  }

  const cooldown = ctx.cooldowns.get("grid-shape");
  if (cooldown && Date.now() < cooldown) {
    const remaining = Math.ceil((cooldown - Date.now()) / 1000);
    return {
      success: false,
      error: `Grid shaping on cooldown. ${remaining}s remaining.`,
    };
  }

  return {
    success: true,
    output: `GRID RESHAPE
╔════════════════════════════════════════╗
║ ◈ MATRIX TOPOLOGY MANIPULATION ◈       ║
╟────────────────────────────────────────╢
║ Analyzing current topology...          ║
║                                        ║
║   [■][■][■][■][■]                      ║
║   [■][◈][◈][◈][■]                      ║
║   [■][◈][★][◈][■]  → RESHAPING         ║
║   [■][◈][◈][◈][■]                      ║
║   [■][■][■][■][■]                      ║
║                                        ║
╟────────────────────────────────────────╢
║ New pathways created                   ║
║ Hostile nodes rerouted                 ║
║ Efficiency: +30%                       ║
╚════════════════════════════════════════╝

Grid reshaped to your advantage.`,
    sideEffects: [
      { type: "buff", value: "grid_shaped", target: "300s" },
    ],
  };
}

// =============================================================================
// Command Router
// =============================================================================

export type Tier2Command =
  // Universal
  | "team"
  | "formula"
  | "cache"
  | "retry"
  // Decker
  | "phantom"
  | "breach"
  | "ghost"
  | "mask"
  // Fixer
  | "route"
  | "fence"
  | "contract"
  | "bribe"
  // Architect
  | "construct"
  | "fortify"
  | "stabilize"
  | "grid-shape";

/**
 * Execute a Tier 2 command
 */
export function executeTier2Command(
  command: Tier2Command,
  ctx: Tier2CommandContext,
  args: string[] = []
): CommandResult {
  switch (command) {
    // Universal
    case "team":
      return executeTeam(ctx, parseInt(args[0], 10) || 1);
    case "formula":
      return executeFormula(ctx, args[0], args[1]);
    case "cache":
      return executeCache(ctx);
    case "retry":
      return executeRetry(ctx, args[0]);

    // Decker
    case "phantom":
      return executePhantom(ctx, args.join(" "));
    case "breach":
      return executeBreach(ctx, parseInt(args[0], 10) || 2);
    case "ghost":
      return executeGhost(ctx);
    case "mask":
      return executeMask(ctx);

    // Fixer
    case "route":
      return executeRoute(ctx);
    case "fence":
      return executeFence(ctx, args[0], args[1]);
    case "contract":
      return executeContract(ctx, args.join(" "));
    case "bribe":
      return executeBribe(ctx, args[0], parseInt(args[1], 10) || 0);

    // Architect
    case "construct":
      return executeConstruct(ctx, args[0]);
    case "fortify":
      return executeFortify(ctx);
    case "stabilize":
      return executeStabilize(ctx, args[0]);
    case "grid-shape":
      return executeGridShape(ctx);

    default:
      return {
        success: false,
        error: `Unknown Tier 2 command: ${command}`,
      };
  }
}

/**
 * Get help text for Tier 2 class commands
 */
export function getTier2HelpText(playerClass: CyberdeckClass): string {
  const universal = `UNIVERSAL TIER 2 COMMANDS:
  /team <n>         - Assemble runner team (1-5)
  /formula [action] - Manage workflow formulas
  /cache            - View cached checkpoints
  /retry <job-id>   - Retry from checkpoint`;

  const classSpecific: Record<CyberdeckClass, string> = {
    [CyberdeckClass.Decker]: `
BREACH CONSOLE COMMANDS:
  /phantom <prompt> - Run job invisible to trace
  /breach <n>       - Execute parallel extractions
  /ghost            - Emergency abort (minimal trace)
  /mask             - Apply identity mask to jobs`,

    [CyberdeckClass.Fixer]: `
SMUGGLER CONSOLE COMMANDS:
  /route            - Optimize job routing
  /fence [buy|sell] - Access underground market
  /contract <terms> - Negotiate custom terms
  /bribe <t> <amt>  - Reduce difficulty with creds`,

    [CyberdeckClass.Architect]: `
CONSTRUCT CONSOLE COMMANDS:
  /construct <type> - Deploy shield/attack/support
  /fortify          - Boost job defensive rating
  /stabilize [zone] - Reduce trace spikes
  /grid-shape       - Reshape Matrix topology`,
  };

  return universal + "\n" + classSpecific[playerClass];
}
