// Quest templating system - public exports

export { questRegistry } from "./registry";
export { QuestTemplateLoader } from "./loader";
export {
  createQuestInstance,
  calculateRewards,
  getObjectiveHint,
  getNextObjectiveIndex,
} from "./factory";

// Re-export types and schemas
export type {
  RiskTier,
  ObjectiveType,
  QuestCategory,
  QuestArchetype,
  ObjectiveTemplate,
  RewardBundle,
  UnlockGate,
  DialogueLine,
  PlayerChoice,
  Dialogue,
  Presentation,
  FailForwardRules,
  QuestTemplate,
  QuestIndexEntry,
  QuestChain,
  QuestIndex,
} from "./schemas/questTemplate";

export {
  RiskTierSchema,
  ObjectiveTypeSchema,
  QuestCategorySchema,
  QuestArchetypeSchema,
  ObjectiveTemplateSchema,
  RewardBundleSchema,
  UnlockGateSchema,
  DialogueLineSchema,
  PlayerChoiceSchema,
  DialogueSchema,
  PresentationSchema,
  FailForwardRulesSchema,
  QuestTemplateSchema,
  QuestIndexEntrySchema,
  QuestChainSchema,
  QuestIndexSchema,
} from "./schemas/questTemplate";
