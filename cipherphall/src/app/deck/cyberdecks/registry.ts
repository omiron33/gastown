/**
 * Cyberdeck Registry
 *
 * Complete configuration for all 9 deck variants.
 * Each variant has unique capabilities, themes, commands, and faction integration.
 */

import {
  CyberdeckClass,
  CyberdeckConfig,
  CyberdeckTier,
  DeckCommand,
  DeckVariant,
  Module,
  Program,
  TierCapabilities,
} from "./types";

// =============================================================================
// Tier Capability Definitions
// =============================================================================

const TIER_1_CAPABILITIES: TierCapabilities = {
  maxConcurrentJobs: 1,
  canCreateTeams: false,
  canUseFormulas: false,
  hasUnrestrictedPrompts: false,
  hasTUIAccess: false,
  maxFixerContacts: 1,
  canManageConvoys: false,
  hasOverseerPowers: false,
};

const TIER_2_CAPABILITIES: TierCapabilities = {
  maxConcurrentJobs: 3,
  canCreateTeams: true,
  canUseFormulas: true,
  hasUnrestrictedPrompts: true,
  hasTUIAccess: false,
  maxFixerContacts: 2,
  canManageConvoys: false,
  hasOverseerPowers: false,
};

const TIER_3_CAPABILITIES: TierCapabilities = {
  maxConcurrentJobs: Infinity, // Unlimited
  canCreateTeams: true,
  canUseFormulas: true,
  hasUnrestrictedPrompts: true,
  hasTUIAccess: true,
  maxFixerContacts: Infinity, // All contacts
  canManageConvoys: true,
  hasOverseerPowers: true,
};

// =============================================================================
// Theme Definitions
// =============================================================================

const DECKER_THEMES = {
  tier1: {
    primary: "#00d4ff",
    accent: "#0a1628",
    background: "#0a0f18",
    text: "#e0f7ff",
    className: "deck-shadow",
  },
  tier2: {
    primary: "#00ffcc",
    accent: "#0a2820",
    background: "#080f14",
    text: "#d0fff0",
    className: "deck-breach",
  },
  tier3: {
    primary: "#00ff88",
    accent: "#0a3020",
    background: "#050a08",
    text: "#c0ffe0",
    className: "deck-phantom",
  },
};

const FIXER_THEMES = {
  tier1: {
    primary: "#ffaa00",
    accent: "#281a0a",
    background: "#18140a",
    text: "#fff0d0",
    className: "deck-trade",
  },
  tier2: {
    primary: "#ff8800",
    accent: "#30200a",
    background: "#141008",
    text: "#ffe8c0",
    className: "deck-smuggler",
  },
  tier3: {
    primary: "#ffd700",
    accent: "#382a0a",
    background: "#100c05",
    text: "#fff8d0",
    className: "deck-syndicate",
  },
};

const ARCHITECT_THEMES = {
  tier1: {
    primary: "#ff4444",
    accent: "#280a0a",
    background: "#180a0a",
    text: "#ffd0d0",
    className: "deck-grid",
  },
  tier2: {
    primary: "#ff6666",
    accent: "#301010",
    background: "#140808",
    text: "#ffe0e0",
    className: "deck-construct",
  },
  tier3: {
    primary: "#ff8888",
    accent: "#381818",
    background: "#100505",
    text: "#fff0f0",
    className: "deck-aegis",
  },
};

// =============================================================================
// Program Definitions
// =============================================================================

export const PROGRAMS: Record<string, Program> = {
  // Tier 1 Decker
  veil: {
    id: "veil",
    name: "veil.exe",
    description: "Basic stealth module - reduces trace visibility",
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Decker,
    effect: { type: "trace_reduction", value: 10 },
  },
  trace_shear: {
    id: "trace_shear",
    name: "trace-shear.exe",
    description: "Trace reduction tool - cuts accumulated trace",
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Decker,
    effect: { type: "trace_reduction", value: 15 },
    cooldown: 60,
  },

  // Tier 1 Fixer
  smuggle: {
    id: "smuggle",
    name: "smuggle.exe",
    description: "Temporary extra job slot activator",
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Fixer,
    effect: { type: "extra_slot", value: 1, duration: 300 },
    uses: 3,
  },
  ledger: {
    id: "ledger",
    name: "ledger.exe",
    description: "Economy tracker - detailed cred breakdown",
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Fixer,
    effect: { type: "economy", value: 0 },
  },

  // Tier 1 Architect
  aegis: {
    id: "aegis",
    name: "aegis.exe",
    description: "Construct deployer - reduces next trace spike",
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Architect,
    effect: { type: "defense", value: 25 },
    cooldown: 120,
  },
  stabilize: {
    id: "stabilize",
    name: "stabilize.exe",
    description: "Grid stabilization - prevents cascading failures",
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Architect,
    effect: { type: "failure_protection", value: 1 },
    uses: 1,
  },
};

// =============================================================================
// Module Definitions (Tier 2+)
// =============================================================================

export const MODULES: Record<string, Module> = {
  // Tier 2 Decker
  phantom_net: {
    id: "phantom_net",
    name: "phantom-net.mod",
    description: "Parallel stealth orchestration system",
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Decker,
    capabilities: [
      { command: "/phantom", description: "Run job in phantom mode" },
      { command: "/breach", description: "Execute parallel stealth extractions" },
    ],
    passive: {
      type: "concurrent_jobs",
      value: 2,
      description: "+2 max concurrent jobs (5 total)",
    },
  },
  breach_vector: {
    id: "breach_vector",
    name: "breach-vector.mod",
    description: "Multi-target extraction system",
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Decker,
    capabilities: [
      { command: "/mask", description: "Apply identity mask to all jobs" },
    ],
  },
  ghost_protocol: {
    id: "ghost_protocol",
    name: "ghost-protocol.mod",
    description: "Emergency abort system with minimal trace",
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Decker,
    capabilities: [
      { command: "/ghost", description: "Emergency extraction - abort all jobs" },
    ],
  },

  // Tier 2 Fixer
  smuggle_net: {
    id: "smuggle_net",
    name: "smuggle-net.mod",
    description: "Logistics orchestration system",
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Fixer,
    capabilities: [
      { command: "/route", description: "Optimize job routing" },
      { command: "/contract", description: "Negotiate custom job terms" },
    ],
    passive: {
      type: "loadout_slots",
      value: 2,
      description: "+2 loadout slots",
    },
  },
  fence_link: {
    id: "fence_link",
    name: "fence-link.mod",
    description: "Underground economy access",
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Fixer,
    capabilities: [
      { command: "/fence", description: "Access underground economy" },
    ],
  },
  bribe_protocol: {
    id: "bribe_protocol",
    name: "bribe-protocol.mod",
    description: "Economic manipulation system",
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Fixer,
    capabilities: [
      { command: "/bribe", description: "Reduce job difficulty via economic pressure" },
    ],
  },

  // Tier 2 Architect
  construct_array: {
    id: "construct_array",
    name: "construct-array.mod",
    description: "Multi-construct deployment system",
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Architect,
    capabilities: [
      { command: "/construct", description: "Deploy specialized constructs" },
    ],
    passive: {
      type: "construct_persistence",
      value: 1,
      description: "Constructs persist across job boundaries",
    },
  },
  grid_forge: {
    id: "grid_forge",
    name: "grid-forge.mod",
    description: "Matrix topology manipulation system",
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Architect,
    capabilities: [
      { command: "/grid-shape", description: "Reshape local Matrix topology" },
      { command: "/stabilize", description: "Reduce trace spikes in target zone" },
    ],
  },
  aegis_prime: {
    id: "aegis_prime",
    name: "aegis-prime.mod",
    description: "Advanced defensive systems",
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Architect,
    capabilities: [
      { command: "/fortify", description: "Boost all jobs' defensive rating" },
    ],
  },
};

// =============================================================================
// Command Definitions
// =============================================================================

export const COMMANDS: Record<string, DeckCommand> = {
  // Universal Tier 1
  run: {
    name: "/run",
    aliases: ["/r"],
    tier: CyberdeckTier.Streetdeck,
    help: "Start a vibe-coding job",
    usage: "/run <prompt>",
  },
  status: {
    name: "/status",
    aliases: ["/s"],
    tier: CyberdeckTier.Streetdeck,
    help: "Show current job status",
    usage: "/status",
  },
  board: {
    name: "/board",
    aliases: ["/b"],
    tier: CyberdeckTier.Streetdeck,
    help: "View available jobs",
    usage: "/board",
  },
  jack: {
    name: "/jack",
    aliases: ["/j"],
    tier: CyberdeckTier.Streetdeck,
    help: "Jack in or out of the Matrix",
    usage: "/jack in | /jack out",
  },

  // Tier 1 Decker
  veil: {
    name: "/veil",
    aliases: [],
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Decker,
    help: "Activate Veil Protocol - reduce trace visibility",
    usage: "/veil",
  },
  trace: {
    name: "/trace",
    aliases: [],
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Decker,
    help: "Show detailed trace analysis",
    usage: "/trace",
  },

  // Tier 1 Fixer
  smuggle: {
    name: "/smuggle",
    aliases: [],
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Fixer,
    help: "Activate Smuggler Slot - temporary extra job slot",
    usage: "/smuggle",
  },
  creds: {
    name: "/creds",
    aliases: [],
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Fixer,
    help: "Show detailed nuyen breakdown",
    usage: "/creds",
  },

  // Tier 1 Architect
  aegis: {
    name: "/aegis",
    aliases: [],
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Architect,
    help: "Deploy Aegis Construct - reduce next trace spike",
    usage: "/aegis",
  },
  grid: {
    name: "/grid",
    aliases: [],
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Architect,
    help: "Show defensive grid status",
    usage: "/grid",
  },

  // Universal Tier 2
  team: {
    name: "/team",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    help: "Assemble a team for complex jobs",
    usage: "/team <size>",
  },
  formula: {
    name: "/formula",
    aliases: ["/f"],
    tier: CyberdeckTier.RigConsole,
    help: "Access reusable workflow templates",
    usage: "/formula [list|run <name>|create]",
  },
  cache: {
    name: "/cache",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    help: "View cached checkpoints",
    usage: "/cache",
  },
  retry: {
    name: "/retry",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    help: "Retry failed job",
    usage: "/retry <job-id>",
  },
  abort: {
    name: "/abort",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    help: "Abort running job",
    usage: "/abort <job-id>",
  },

  // Tier 2 Decker
  phantom: {
    name: "/phantom",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Decker,
    help: "Run job in phantom mode - invisible to faction trace",
    usage: "/phantom <prompt>",
  },
  breach: {
    name: "/breach",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Decker,
    help: "Execute parallel stealth extractions",
    usage: "/breach <count>",
  },
  ghost: {
    name: "/ghost",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Decker,
    help: "Emergency extraction - abort all jobs, minimal trace",
    usage: "/ghost",
  },
  mask: {
    name: "/mask",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Decker,
    help: "Apply identity mask to all running jobs",
    usage: "/mask",
  },

  // Tier 2 Fixer
  route: {
    name: "/route",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Fixer,
    help: "Optimize job routing for efficiency",
    usage: "/route",
  },
  fence: {
    name: "/fence",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Fixer,
    help: "Access underground economy",
    usage: "/fence [buy|sell] <item>",
  },
  contract: {
    name: "/contract",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Fixer,
    help: "Negotiate custom job terms",
    usage: "/contract <terms>",
  },
  bribe: {
    name: "/bribe",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Fixer,
    help: "Reduce job difficulty via economic pressure",
    usage: "/bribe <target> <amount>",
  },

  // Tier 2 Architect
  construct: {
    name: "/construct",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Architect,
    help: "Deploy specialized construct",
    usage: "/construct <type: shield|attack|support>",
  },
  fortify: {
    name: "/fortify",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Architect,
    help: "Boost all running jobs' defensive rating",
    usage: "/fortify",
  },
  stabilize: {
    name: "/stabilize",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Architect,
    help: "Reduce trace spikes in target zone",
    usage: "/stabilize <zone>",
  },
  gridShape: {
    name: "/grid-shape",
    aliases: [],
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Architect,
    help: "Reshape local Matrix topology",
    usage: "/grid-shape",
  },

  // Universal Tier 3
  convoy: {
    name: "/convoy",
    aliases: [],
    tier: CyberdeckTier.MayorTerminal,
    help: "Manage multi-job convoys",
    usage: "/convoy [create|list|status|abort] <name>",
    requiresTUI: true,
  },
  roster: {
    name: "/roster",
    aliases: [],
    tier: CyberdeckTier.MayorTerminal,
    help: "View town roster - all runners and rigs",
    usage: "/roster",
    requiresTUI: true,
  },
  molecule: {
    name: "/molecule",
    aliases: [],
    tier: CyberdeckTier.MayorTerminal,
    help: "Execute complex task chains",
    usage: "/molecule <definition>",
    requiresTUI: true,
  },
  gate: {
    name: "/gate",
    aliases: [],
    tier: CyberdeckTier.MayorTerminal,
    help: "Manage completion gates",
    usage: "/gate [create|status|release] <name>",
    requiresTUI: true,
  },
  mail: {
    name: "/mail",
    aliases: [],
    tier: CyberdeckTier.MayorTerminal,
    help: "Inter-agent communication",
    usage: "/mail [send|inbox|read] <agent>",
    requiresTUI: true,
  },

  // Tier 3 Decker
  overseerPhantom: {
    name: "/overseer phantom",
    aliases: [],
    tier: CyberdeckTier.MayorTerminal,
    class: CyberdeckClass.Decker,
    help: "Make entire faction invisible to external traces",
    usage: "/overseer phantom",
    requiresTUI: true,
  },
  dataDive: {
    name: "/data-dive",
    aliases: [],
    tier: CyberdeckTier.MayorTerminal,
    class: CyberdeckClass.Decker,
    help: "Deep extraction on any target system",
    usage: "/data-dive <target>",
    requiresTUI: true,
  },
  shadowNet: {
    name: "/shadow-net",
    aliases: [],
    tier: CyberdeckTier.MayorTerminal,
    class: CyberdeckClass.Decker,
    help: "Deploy shadow network across all operations",
    usage: "/shadow-net",
    requiresTUI: true,
  },

  // Tier 3 Fixer
  overseerMarket: {
    name: "/overseer market",
    aliases: [],
    tier: CyberdeckTier.MayorTerminal,
    class: CyberdeckClass.Fixer,
    help: "Manipulate regional economy",
    usage: "/overseer market <action>",
    requiresTUI: true,
  },
  supplyChain: {
    name: "/supply-chain",
    aliases: [],
    tier: CyberdeckTier.MayorTerminal,
    class: CyberdeckClass.Fixer,
    help: "Optimize entire faction logistics",
    usage: "/supply-chain",
    requiresTUI: true,
  },
  contractEmpire: {
    name: "/contract-empire",
    aliases: [],
    tier: CyberdeckTier.MayorTerminal,
    class: CyberdeckClass.Fixer,
    help: "Manage all active contracts",
    usage: "/contract-empire",
    requiresTUI: true,
  },

  // Tier 3 Architect
  overseerGrid: {
    name: "/overseer grid",
    aliases: [],
    tier: CyberdeckTier.MayorTerminal,
    class: CyberdeckClass.Architect,
    help: "Reshape entire sector topology",
    usage: "/overseer grid",
    requiresTUI: true,
  },
  constructLegion: {
    name: "/construct-legion",
    aliases: [],
    tier: CyberdeckTier.MayorTerminal,
    class: CyberdeckClass.Architect,
    help: "Deploy construct army",
    usage: "/construct-legion",
    requiresTUI: true,
  },
  transcendLink: {
    name: "/transcend-link",
    aliases: [],
    tier: CyberdeckTier.MayorTerminal,
    class: CyberdeckClass.Architect,
    help: "Temporary consciousness merge with grid",
    usage: "/transcend-link",
    requiresTUI: true,
  },
};

// =============================================================================
// Deck Configurations
// =============================================================================

export const CYBERDECK_REGISTRY: Record<DeckVariant, CyberdeckConfig> = {
  // =========================================================================
  // TIER 1: STREETDECKS
  // =========================================================================

  [DeckVariant.ShadowDeck]: {
    variant: DeckVariant.ShadowDeck,
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Decker,
    name: "Shadow Deck",
    flavorText: "Street-level shadow running. Stay quiet, stay alive.",
    theme: DECKER_THEMES.tier1,
    capabilities: TIER_1_CAPABILITIES,
    passives: {
      traceModifier: -10,
      credModifier: 0,
      failureProtection: 0,
      extraSlots: 0,
      special: "Stealth-oriented prompt suggestions",
    },
    startingPrograms: ["veil", "trace_shear"],
    uniqueModules: [],
    uniqueCommands: ["/veil", "/trace"],
  },

  [DeckVariant.TradeDeck]: {
    variant: DeckVariant.TradeDeck,
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Fixer,
    name: "Trade Deck",
    flavorText: "Every run has a price. Make sure you're paid.",
    theme: FIXER_THEMES.tier1,
    capabilities: TIER_1_CAPABILITIES,
    passives: {
      traceModifier: 0,
      credModifier: 15,
      failureProtection: 0,
      extraSlots: 0,
      special: "Barter-oriented prompt suggestions",
    },
    startingPrograms: ["smuggle", "ledger"],
    uniqueModules: [],
    uniqueCommands: ["/smuggle", "/creds"],
  },

  [DeckVariant.GridDeck]: {
    variant: DeckVariant.GridDeck,
    tier: CyberdeckTier.Streetdeck,
    class: CyberdeckClass.Architect,
    name: "Grid Deck",
    flavorText: "Build the walls. Shape the grid. Control the flow.",
    theme: ARCHITECT_THEMES.tier1,
    capabilities: {
      ...TIER_1_CAPABILITIES,
    },
    passives: {
      traceModifier: 0,
      credModifier: 0,
      failureProtection: 1,
      extraSlots: 0,
      special: "Defensive prompt suggestions, +1 retry on job failures",
    },
    startingPrograms: ["aegis", "stabilize"],
    uniqueModules: [],
    uniqueCommands: ["/aegis", "/grid"],
  },

  // =========================================================================
  // TIER 2: RIG CONSOLES
  // =========================================================================

  [DeckVariant.BreachConsole]: {
    variant: DeckVariant.BreachConsole,
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Decker,
    name: "Breach Console",
    flavorText:
      "You see the Matrix differently now. Multiple threads, parallel paths, invisible footprints.",
    theme: DECKER_THEMES.tier2,
    capabilities: {
      ...TIER_2_CAPABILITIES,
      maxConcurrentJobs: 5, // Decker bonus
    },
    passives: {
      traceModifier: -25,
      credModifier: 0,
      failureProtection: 0,
      extraSlots: 0,
      special: "Access to Syndicate data fence, stealth checkpoints",
    },
    startingPrograms: ["veil", "trace_shear"],
    uniqueModules: ["phantom_net", "breach_vector", "ghost_protocol"],
    uniqueCommands: ["/phantom", "/breach", "/ghost", "/mask"],
    factionIntegration: {
      factionId: "syndicate",
      mayorContact: "Kira Tanaka",
      refineryAccess: "Vex Lumen's Refinery",
      witnessReports: "Silas Grey's observations",
      dogsNetwork: "Sato's operatives",
    },
  },

  [DeckVariant.SmugglerConsole]: {
    variant: DeckVariant.SmugglerConsole,
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Fixer,
    name: "Smuggler Console",
    flavorText: "Credits talk. You've learned to make them sing.",
    theme: FIXER_THEMES.tier2,
    capabilities: TIER_2_CAPABILITIES,
    passives: {
      traceModifier: 0,
      credModifier: 30,
      failureProtection: 0,
      extraSlots: 2,
      special: "Access to black market vendors, route-skip options",
    },
    startingPrograms: ["smuggle", "ledger"],
    uniqueModules: ["smuggle_net", "fence_link", "bribe_protocol"],
    uniqueCommands: ["/route", "/fence", "/contract", "/bribe"],
    factionIntegration: {
      factionId: "iron_hand",
      mayorContact: "Kade 'Ironjaw' Morrow",
      refineryAccess: "Senna's Refinery",
      witnessReports: "Ledger's economic intel",
      dogsNetwork: "Supply line runners",
    },
  },

  [DeckVariant.ConstructConsole]: {
    variant: DeckVariant.ConstructConsole,
    tier: CyberdeckTier.RigConsole,
    class: CyberdeckClass.Architect,
    name: "Construct Console",
    flavorText:
      "The grid bends to your will. Constructs answer your call. The Matrix itself is your shield.",
    theme: ARCHITECT_THEMES.tier2,
    capabilities: TIER_2_CAPABILITIES,
    passives: {
      traceModifier: 0,
      credModifier: 0,
      failureProtection: 50, // +50% failure resistance
      extraSlots: 0,
      special: "Constructs persist across job boundaries, grid manipulation",
    },
    startingPrograms: ["aegis", "stabilize"],
    uniqueModules: ["construct_array", "grid_forge", "aegis_prime"],
    uniqueCommands: ["/construct", "/fortify", "/stabilize", "/grid-shape"],
    factionIntegration: {
      factionId: "circuit",
      mayorContact: "Vesper Thorne",
      refineryAccess: "Pulse's Refinery",
      witnessReports: "Echo's predictions",
      dogsNetwork: "Trace's hybrids",
    },
  },

  // =========================================================================
  // TIER 3: MAYOR TERMINALS
  // =========================================================================

  [DeckVariant.PhantomTerminal]: {
    variant: DeckVariant.PhantomTerminal,
    tier: CyberdeckTier.MayorTerminal,
    class: CyberdeckClass.Decker,
    name: "Phantom Terminal",
    flavorText:
      "You are the ghost in the machine. The Syndicate moves at your command, invisible, unstoppable.",
    theme: DECKER_THEMES.tier3,
    capabilities: {
      ...TIER_3_CAPABILITIES,
      maxConcurrentJobs: 10, // Decker limit even at Tier 3
    },
    passives: {
      traceModifier: -100, // Complete trace immunity
      credModifier: 0,
      failureProtection: 0,
      extraSlots: 0,
      special: "Complete trace immunity, +50% intel yield, Syndicate archives access",
    },
    startingPrograms: ["veil", "trace_shear"],
    uniqueModules: ["phantom_net", "breach_vector", "ghost_protocol"],
    uniqueCommands: [
      "/overseer phantom",
      "/data-dive",
      "/shadow-net",
      "/witness-tap",
      "/refinery-flood",
      "/dogs-deploy",
    ],
    factionIntegration: {
      factionId: "syndicate",
      mayorContact: "Kira Tanaka",
      refineryAccess: "Vex Lumen's Refinery",
      witnessReports: "Silas Grey's total observation network",
      dogsNetwork: "Sato's full operative network",
      personalCrew: ["Nyx", "Coda"],
    },
    tuiMode: "Phantom View",
    tuiPanels: [
      "Runner Grid",
      "Data Stream",
      "Trace Map",
      "Shadow Operations",
      "Archive Access",
    ],
  },

  [DeckVariant.SyndicateTerminal]: {
    variant: DeckVariant.SyndicateTerminal,
    tier: CyberdeckTier.MayorTerminal,
    class: CyberdeckClass.Fixer,
    name: "Syndicate Terminal",
    flavorText:
      "The Iron Hand grips the market. Every credit flows through your fingers.",
    theme: FIXER_THEMES.tier3,
    capabilities: TIER_3_CAPABILITIES,
    passives: {
      traceModifier: 0,
      credModifier: 50,
      failureProtection: 0,
      extraSlots: Infinity, // Unlimited loadout slots
      special: "Unlimited loadout slots, route-skip on any job, exclusive black market",
    },
    startingPrograms: ["smuggle", "ledger"],
    uniqueModules: ["smuggle_net", "fence_link", "bribe_protocol"],
    uniqueCommands: [
      "/overseer market",
      "/supply-chain",
      "/contract-empire",
      "/witness-ledger",
      "/refinery-forge",
      "/dogs-supply",
    ],
    factionIntegration: {
      factionId: "iron_hand",
      mayorContact: "Kade 'Ironjaw' Morrow",
      refineryAccess: "Forge's production lines",
      witnessReports: "Ledger's complete financial intel",
      dogsNetwork: "Full supply network",
      personalCrew: ["Katya", "Pavel"],
    },
    tuiMode: "Trade View",
    tuiPanels: [
      "Runner Grid",
      "Trade Flows",
      "Territory Map",
      "Supply Lines",
      "Contract Board",
    ],
  },

  [DeckVariant.AegisTerminal]: {
    variant: DeckVariant.AegisTerminal,
    tier: CyberdeckTier.MayorTerminal,
    class: CyberdeckClass.Architect,
    name: "Aegis Terminal",
    flavorText:
      "The grid is yours. Constructs legion answer. Reality bends. You have transcended.",
    theme: ARCHITECT_THEMES.tier3,
    capabilities: TIER_3_CAPABILITIES,
    passives: {
      traceModifier: 0,
      credModifier: 0,
      failureProtection: 100, // Complete failure immunity
      extraSlots: 0,
      special:
        "Complete failure immunity, sector-wide grid manipulation, consciousness research access",
    },
    startingPrograms: ["aegis", "stabilize"],
    uniqueModules: ["construct_array", "grid_forge", "aegis_prime"],
    uniqueCommands: [
      "/overseer grid",
      "/construct-legion",
      "/transcend-link",
      "/witness-echo",
      "/refinery-pulse",
      "/dogs-trace",
    ],
    factionIntegration: {
      factionId: "circuit",
      mayorContact: "Vesper Thorne",
      refineryAccess: "Pulse's consciousness processing",
      witnessReports: "Echo's full predictive network",
      dogsNetwork: "Trace's complete hybrid fleet",
      personalCrew: ["Yuki", "Cipher"],
    },
    tuiMode: "Grid View",
    tuiPanels: [
      "Runner Grid",
      "Grid Topology",
      "Construct Army",
      "Transcendence Progress",
      "Defense Network",
    ],
  },
};

// =============================================================================
// Registry Access Functions
// =============================================================================

/**
 * Get deck configuration by variant
 */
export function getDeckConfig(variant: DeckVariant): CyberdeckConfig {
  return CYBERDECK_REGISTRY[variant];
}

/**
 * Get deck configuration by tier and class
 */
export function getDeckConfigByTierAndClass(
  tier: CyberdeckTier,
  deckClass: CyberdeckClass
): CyberdeckConfig {
  const configs = Object.values(CYBERDECK_REGISTRY);
  const config = configs.find((c) => c.tier === tier && c.class === deckClass);
  if (!config) {
    throw new Error(`No deck config found for tier ${tier} and class ${deckClass}`);
  }
  return config;
}

/**
 * Get all commands available for a deck variant
 */
export function getAvailableCommands(variant: DeckVariant): DeckCommand[] {
  const config = getDeckConfig(variant);
  const allCommands = Object.values(COMMANDS);

  return allCommands.filter((cmd) => {
    // Check tier requirement
    const tierOrder = [
      CyberdeckTier.Streetdeck,
      CyberdeckTier.RigConsole,
      CyberdeckTier.MayorTerminal,
    ];
    const cmdTierIndex = tierOrder.indexOf(cmd.tier);
    const deckTierIndex = tierOrder.indexOf(config.tier);

    if (cmdTierIndex > deckTierIndex) return false;

    // Check class requirement
    if (cmd.class && cmd.class !== config.class) return false;

    return true;
  });
}

/**
 * Get all decks for a specific tier
 */
export function getDecksByTier(tier: CyberdeckTier): CyberdeckConfig[] {
  return Object.values(CYBERDECK_REGISTRY).filter((c) => c.tier === tier);
}

/**
 * Get all decks for a specific class
 */
export function getDecksByClass(deckClass: CyberdeckClass): CyberdeckConfig[] {
  return Object.values(CYBERDECK_REGISTRY).filter((c) => c.class === deckClass);
}

/**
 * Get program by ID
 */
export function getProgram(id: string): Program | undefined {
  return PROGRAMS[id];
}

/**
 * Get module by ID
 */
export function getModule(id: string): Module | undefined {
  return MODULES[id];
}

/**
 * Get command by name
 */
export function getCommand(name: string): DeckCommand | undefined {
  return COMMANDS[name.replace("/", "")];
}
