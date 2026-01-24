// src/app/combat/gadgets/index.ts
// Barrel exports for gadget system

export {
  GADGET_CATALOG,
  OFFENSIVE_GADGETS,
  DEFENSIVE_GADGETS,
  UTILITY_GADGETS,
  getGadgetTemplate,
  getGadgetsByType,
  createGadgetInstance,
  canUseGadget,
  calculateGadgetDamage,
  calculateGadgetHeal,
  tickGadgetCooldowns,
  getStarterGadgets,
} from "./gadgetCatalog";

export type { GadgetExecutionResult } from "./gadgetExecutor";

export {
  executeGadget,
  processDeployables,
  processHazards,
} from "./gadgetExecutor";
