import { QuestInstance } from "../../tauri/types";
import {
  getArray,
  getNumber,
  getRecord,
  getString,
  scrubPromptKeys,
} from "./common";
import { QuestObjectiveView, QuestView } from "../types";

const objectiveStatusSet = new Set([
  "pending",
  "active",
  "success",
  "failed",
  "skipped",
]);

const questStatusSet = new Set([
  "offered",
  "accepted",
  "active",
  "success",
  "failed",
  "abandoned",
  "expired",
]);

const riskTierSet = new Set(["low", "medium", "high"]);

const rewardStateSet = new Set(["pending", "granted", "revoked"]);

const outcomeSet = new Set(["success", "failure", "abandon"]);

const normalizeObjective = (objective: Record<string, unknown>): QuestObjectiveView => {
  const statusRaw = getString(objective.status, "pending") ?? "pending";
  const status = objectiveStatusSet.has(statusRaw)
    ? (statusRaw as QuestObjectiveView["status"])
    : "pending";

  const current = getNumber(
    objective.progress_current ?? objective.progressCurrent,
    0
  );
  const required = getNumber(
    objective.progress_required ?? objective.progressRequired,
    1
  );

  return {
    id: getString(objective.id, "unknown") ?? "unknown",
    templateId:
      getString(objective.template_id) ??
      getString(objective.templateId) ??
      "unknown",
    status,
    progress: {
      current,
      required,
    },
  };
};

export const normalizeQuest = (quest: QuestInstance): QuestView => {
  const cleaned = scrubPromptKeys(quest);
  const record = getRecord(cleaned) ?? {};

  const statusRaw = getString(record.status, "offered") ?? "offered";
  const status = questStatusSet.has(statusRaw)
    ? (statusRaw as QuestView["status"])
    : "offered";

  const riskRaw = getString(record.risk_tier) ?? getString(record.riskTier) ?? "unknown";
  const riskTier = riskTierSet.has(riskRaw)
    ? (riskRaw as QuestView["riskTier"])
    : "unknown";

  const rewardRaw =
    getString(record.reward_state) ??
    getString(record.rewardState) ??
    "pending";
  const rewardState = rewardStateSet.has(rewardRaw)
    ? (rewardRaw as QuestView["rewardState"])
    : "unknown";

  const outcomeRaw = getString(record.outcome) ?? null;
  const outcome = outcomeRaw && outcomeSet.has(outcomeRaw)
    ? (outcomeRaw as QuestView["outcome"])
    : null;

  const objectives = getArray(record.objectives)
    .map((objective) => getRecord(objective))
    .filter((objective): objective is Record<string, unknown> =>
      Boolean(objective)
    )
    .map((objective) => normalizeObjective(objective));

  return {
    id: getString(record.id, "unknown") ?? "unknown",
    templateId:
      getString(record.template_id) ?? getString(record.templateId) ?? "unknown",
    title: getString(record.title, "Unknown Contract") ?? "Unknown Contract",
    status,
    riskTier,
    objectives,
    rewardState,
    outcome,
    startedAt: getString(record.started_at) ?? getString(record.startedAt),
    completedAt: getString(record.completed_at) ?? getString(record.completedAt),
    locationId: getString(record.location_id) ?? getString(record.locationId),
    npcGiverId: getString(record.npc_giver_id) ?? getString(record.npcGiverId),
  };
};

export const normalizeQuestList = (quests: QuestInstance[]): QuestView[] =>
  quests.map((quest) => normalizeQuest(quest));
