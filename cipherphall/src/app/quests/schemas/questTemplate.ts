import { z } from "zod";

// Core enums
export const RiskTierSchema = z.enum(["low", "medium", "high"]);

export const ObjectiveTypeSchema = z.enum([
  "scout",
  "reach",
  "talk",
  "collect",
  "retrieve",
  "hack",
  "clear",
  "sabotage",
  "choose",
  "verify",
  "return",
  "present",
  "defend",
  "escort",
]);

export const QuestCategorySchema = z.enum([
  "onboarding",
  "vibework",
  "midgame",
  "act2",
  "side",
  "faction",
]);

export const QuestArchetypeSchema = z.enum([
  "clear",
  "collect",
  "retrieve",
  "escort",
  "hack",
  "stabilize",
  "sabotage",
  "decode",
  "favor",
  "contract",
  "verify",
  "choose",
  "scout",
  "defend",
  "talk",
]);

export const UnlockGateTypeSchema = z.enum([
  "flag",
  "quest_complete",
  "item",
  "level",
  "reputation",
]);

// Sub-schemas
const ClassVariantSchema = z
  .object({
    description: z.string().optional(),
    modifiers: z.record(z.string(), z.unknown()).optional(),
  })
  .optional();

export const ObjectiveTemplateSchema = z.object({
  id: z.string(),
  type: ObjectiveTypeSchema,
  diegetic_text: z.string(),
  target_tags: z.array(z.string()).optional(),
  target_count: z.number().int().positive().default(1),
  spawn_rules: z
    .object({
      district: z.string().optional(),
      density: z.string().optional(),
      props: z.array(z.string()).optional(),
    })
    .optional(),
  success_criteria: z
    .object({
      type: z.string(),
      value: z.unknown(),
    })
    .optional(),
  failure_criteria: z
    .object({
      type: z.string(),
      value: z.unknown(),
    })
    .optional(),
  ordered_index: z.number().int().nonnegative(),
  class_variants: z
    .object({
      decker: ClassVariantSchema,
      fixer: ClassVariantSchema,
      architect: ClassVariantSchema,
    })
    .optional(),
});

export const RewardBundleSchema = z.object({
  base_xp: z.number().int().nonnegative(),
  base_creds: z.number().int().nonnegative(),
  items: z
    .array(
      z.object({
        id: z.string(),
        count: z.number().int().positive().default(1),
      })
    )
    .optional(),
  programs: z
    .array(
      z.object({
        id: z.string(),
        count: z.number().int().positive().default(1),
      })
    )
    .optional(),
  modules: z.array(z.string()).optional(),
  quest_evidence: z.array(z.string()).optional(),
  rep_delta: z.record(z.string(), z.number().int()).optional(),
  risk_multipliers: z
    .object({
      low: z.number().default(1.0),
      medium: z.number().default(1.2),
      high: z.number().default(1.5),
    })
    .optional(),
});

export const UnlockGateSchema = z.object({
  type: UnlockGateTypeSchema,
  key: z.string(),
  value: z.unknown(),
});

export const DialogueLineSchema = z.object({
  speaker: z.string(),
  lines: z.array(z.string()),
});

export const PlayerChoiceSchema = z.object({
  id: z.string(),
  text: z.string(),
  action: z.string(),
});

export const DialogueSchema = z.object({
  quest_start: z.array(DialogueLineSchema).optional(),
  quest_complete_success: z.array(DialogueLineSchema).optional(),
  quest_complete_failure: z.array(DialogueLineSchema).optional(),
  player_choices: z.array(PlayerChoiceSchema).optional(),
});

export const PresentationSchema = z.object({
  ui_tagline: z.string().optional(),
  rumor_sources: z.array(z.string()).optional(),
  ambient_cues: z.array(z.string()).optional(),
  mission_board_text: z.string().optional(),
});

export const FailForwardRulesSchema = z.object({
  enabled: z.boolean().default(true),
  alternate_lead: z.string().nullable().optional(),
  modifier_on_failure: z.string().nullable().optional(),
});

// Main quest template schema
export const QuestTemplateSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string(),
  category: QuestCategorySchema,
  archetype: QuestArchetypeSchema,
  description: z.string(),
  narrative_beats: z.array(z.string()).optional(),
  npc_giver_id: z.string().nullable(),
  location_tags: z.array(z.string()),
  risk_tiers_allowed: z.array(RiskTierSchema).default(["low", "medium", "high"]),
  objectives: z.array(ObjectiveTemplateSchema),
  reward_bundle: RewardBundleSchema,
  unlock_gates: z.array(UnlockGateSchema).optional(),
  unlocks_on_complete: z.array(z.string()).optional(),
  fail_forward_rules: FailForwardRulesSchema.optional(),
  world_modifiers_on_success: z.array(z.string()).optional(),
  world_modifiers_on_failure: z.array(z.string()).optional(),
  repeatable: z.boolean().default(false),
  cooldown_minutes: z.number().int().nullable().optional(),
  dialogue: DialogueSchema.optional(),
  presentation: PresentationSchema.optional(),
});

// Index manifest schema
export const QuestIndexEntrySchema = z.object({
  slug: z.string(),
  path: z.string(),
  category: QuestCategorySchema,
});

export const QuestChainSchema = z.object({
  id: z.string(),
  quests: z.array(z.string()),
});

export const QuestIndexSchema = z.object({
  version: z.string(),
  templates: z.array(QuestIndexEntrySchema),
  chains: z.array(QuestChainSchema).optional(),
});

// Export inferred types
export type RiskTier = z.infer<typeof RiskTierSchema>;
export type ObjectiveType = z.infer<typeof ObjectiveTypeSchema>;
export type QuestCategory = z.infer<typeof QuestCategorySchema>;
export type QuestArchetype = z.infer<typeof QuestArchetypeSchema>;
export type ObjectiveTemplate = z.infer<typeof ObjectiveTemplateSchema>;
export type RewardBundle = z.infer<typeof RewardBundleSchema>;
export type UnlockGate = z.infer<typeof UnlockGateSchema>;
export type DialogueLine = z.infer<typeof DialogueLineSchema>;
export type PlayerChoice = z.infer<typeof PlayerChoiceSchema>;
export type Dialogue = z.infer<typeof DialogueSchema>;
export type Presentation = z.infer<typeof PresentationSchema>;
export type FailForwardRules = z.infer<typeof FailForwardRulesSchema>;
export type QuestTemplate = z.infer<typeof QuestTemplateSchema>;
export type QuestIndexEntry = z.infer<typeof QuestIndexEntrySchema>;
export type QuestChain = z.infer<typeof QuestChainSchema>;
export type QuestIndex = z.infer<typeof QuestIndexSchema>;
