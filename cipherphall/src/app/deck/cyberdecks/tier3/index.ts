/**
 * Tier 3 Mayor Terminal Exports
 *
 * Three variants for the three player classes:
 * - PhantomTerminal (Decker): Total information control, invisible omnipresence
 * - SyndicateTerminal (Fixer): Trade empire control, supply chain mastery
 * - AegisTerminal (Architect): Grid transcendence, construct armies
 */

// Components
export { PhantomTerminal } from "./PhantomTerminal";
export type { PhantomTerminalProps } from "./PhantomTerminal";

export { SyndicateTerminal } from "./SyndicateTerminal";
export type { SyndicateTerminalProps } from "./SyndicateTerminal";

export { AegisTerminal } from "./AegisTerminal";
export type { AegisTerminalProps } from "./AegisTerminal";

// Base component
export { MayorTerminalBase, useMayorTerminalState } from "./MayorTerminalBase";
export type { MayorTerminalBaseProps, MayorTerminalState } from "./MayorTerminalBase";

// TUI Bridge
export {
  TUIBridge,
  createTUIBridge,
} from "./tuiBridge";
export type {
  TUIBridgeConfig,
  TUIState,
  ConvoyStatus,
  TUICommandResult,
  UseTUIBridgeReturn,
} from "./tuiBridge";

// Commands
export {
  executeTier3Command,
  executeConvoy,
  executeRoster,
  executeMolecule,
  executeGate,
  executeMail,
  executeOverseerPhantom,
  executeDataDive,
  executeShadowNet,
  executeOverseerMarket,
  executeSupplyChain,
  executeContractEmpire,
  executeOverseerGrid,
  executeConstructLegion,
  executeTranscendLink,
  getTier3HelpText,
} from "./commands";
export type { Tier3CommandContext, Tier3Command } from "./commands";
