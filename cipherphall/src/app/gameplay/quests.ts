import { QuestInstance } from "../tauri/types";

export type RiskTier = "low" | "medium" | "high";

const nowIso = () => new Date().toISOString();

export const createOnboardingQuest = (): QuestInstance => ({
  id: "quest-onboarding-signal",
  template_id: "template-onboarding-signal",
  title: "Signal Spike",
  status: "active",
  risk_tier: "low",
  reward_state: "pending",
  started_at: nowIso(),
  objectives: [
    {
      id: "objective-scan",
      template_id: "objective-template-scan",
      status: "active",
      progress_current: 0,
      progress_required: 3,
    },
  ],
});

export const advanceObjective = (quest: QuestInstance): QuestInstance => {
  const objectives = Array.isArray(quest.objectives) ? quest.objectives : [];
  const updatedObjectives = objectives.map((objective, index) => {
    if (index > 0) {
      return objective;
    }
    const progress = (objective as { progress?: { current?: number; required?: number } }).progress ?? {};
    const current = Number(
      objective.progress_current ?? progress.current ?? 0
    );
    const required = Number(
      objective.progress_required ?? progress.required ?? 1
    );
    const next = Math.min(current + 1, required);
    return {
      ...objective,
      progress_current: next,
      progress_required: required,
      status: next >= required ? "success" : "active",
    };
  });

  const completed = updatedObjectives.every(
    (objective) => objective.status === "success"
  );

  return {
    ...quest,
    objectives: updatedObjectives,
    status: completed ? "success" : quest.status,
    reward_state: completed ? "pending" : quest.reward_state,
    completed_at: completed ? nowIso() : quest.completed_at,
  };
};
