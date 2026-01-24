export type AgentEventType =
  | "agent.run.started"
  | "agent.run.progress"
  | "agent.run.completed"
  | "agent.run.failed";

export interface AgentEvent {
  runId: string;
  repoId: string;
  timestamp: string;
  status: string;
  summary: string;
  error?: string;
}
