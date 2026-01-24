export type QuestStatus =
  | "offered"
  | "accepted"
  | "active"
  | "success"
  | "failed"
  | "abandoned"
  | "expired";

export interface QuestInstance {
  id: string;
  status: QuestStatus;
  riskTier: "low" | "medium" | "high";
}
