import { QuestTemplate, RiskTier } from "./schemas/questTemplate";
import { QuestInstance } from "../tauri/types";

const generateId = (): string => {
  return crypto.randomUUID();
};

const nowIso = (): string => new Date().toISOString();

export function createQuestInstance(
  template: QuestTemplate,
  riskTier: RiskTier = "medium"
): QuestInstance {
  const objectives = template.objectives.map((objTemplate) => ({
    id: generateId(),
    template_id: objTemplate.id,
    status: objTemplate.ordered_index === 0 ? "active" : "pending",
    progress_current: 0,
    progress_required: objTemplate.target_count,
  }));

  return {
    id: generateId(),
    template_id: template.id,
    title: template.title,
    status: "active",
    risk_tier: riskTier,
    reward_state: "pending",
    started_at: nowIso(),
    completed_at: null,
    location_id: template.location_tags[0] ?? null,
    npc_giver_id: template.npc_giver_id,
    objectives,
  };
}

export function calculateRewards(
  template: QuestTemplate,
  riskTier: RiskTier
): {
  xp: number;
  creds: number;
  items: Array<{ id: string; count: number }>;
  programs: Array<{ id: string; count: number }>;
} {
  const bundle = template.reward_bundle;
  const multipliers = bundle.risk_multipliers ?? {
    low: 1.0,
    medium: 1.2,
    high: 1.5,
  };
  const multiplier = multipliers[riskTier] ?? 1.0;

  return {
    xp: Math.round(bundle.base_xp * multiplier),
    creds: Math.round(bundle.base_creds * multiplier),
    items: bundle.items ?? [],
    programs: bundle.programs ?? [],
  };
}

export function getObjectiveHint(template: QuestTemplate, objectiveIndex: number): string | null {
  const objective = template.objectives[objectiveIndex];
  if (!objective) return null;
  return objective.diegetic_text;
}

export function getNextObjectiveIndex(
  quest: QuestInstance
): number | null {
  const objectives = (quest.objectives ?? []) as Array<{ status: string }>;
  for (let i = 0; i < objectives.length; i++) {
    const obj = objectives[i];
    if (obj.status === "active" || obj.status === "pending") {
      return i;
    }
  }
  return null;
}
