/**
 * Tier 2 Rig Console Exports
 *
 * Three variants for the three player classes:
 * - BreachConsole (Decker): Multi-vector infiltration
 * - SmugglerConsole (Fixer): Logistics optimization
 * - ConstructConsole (Architect): Grid shaping, defensive orchestration
 */

// Components
export { BreachConsole } from "./BreachConsole";
export type { BreachConsoleProps } from "./BreachConsole";

export { SmugglerConsole } from "./SmugglerConsole";
export type { SmugglerConsoleProps } from "./SmugglerConsole";

export { ConstructConsole } from "./ConstructConsole";
export type { ConstructConsoleProps } from "./ConstructConsole";

// Base component
export { RigConsoleBase, useRigConsoleState } from "./RigConsoleBase";
export type { RigConsoleBaseProps, RigConsoleState } from "./RigConsoleBase";

// Commands
export {
  executeTier2Command,
  executeTeam,
  executeFormula,
  executeCache,
  executeRetry,
  executePhantom,
  executeBreach,
  executeGhost,
  executeMask,
  executeRoute,
  executeFence,
  executeContract,
  executeBribe,
  executeConstruct,
  executeFortify,
  executeStabilize,
  executeGridShape,
  getTier2HelpText,
} from "./commands";
export type { Tier2CommandContext, Tier2Command } from "./commands";
