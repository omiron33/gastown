use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Work mode - game (quest-driven) or vibe coding (direct interaction)
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum WorkMode {
    Game,
    VibeCoding,
}

impl Default for WorkMode {
    fn default() -> Self {
        WorkMode::Game
    }
}

/// Work unit type
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum WorkType {
    AgentRun,
    QuestTask,
    Contract,
    Vibe,
}

impl Default for WorkType {
    fn default() -> Self {
        WorkType::AgentRun
    }
}

/// Work unit status following Gastown patterns
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum WorkStatus {
    Queued,
    Running,
    Checkpointed,
    Done,
    Failed,
    Cancelled,
    Abandoned,
}

impl Default for WorkStatus {
    fn default() -> Self {
        WorkStatus::Queued
    }
}

impl WorkStatus {
    pub fn is_terminal(&self) -> bool {
        matches!(
            self,
            WorkStatus::Done | WorkStatus::Failed | WorkStatus::Cancelled | WorkStatus::Abandoned
        )
    }

    pub fn is_resumable(&self) -> bool {
        matches!(self, WorkStatus::Running | WorkStatus::Checkpointed)
    }
}

/// Checkpoint state for crash recovery
#[derive(Clone, Debug, Serialize, Deserialize, Default)]
pub struct Checkpoint {
    pub step: u32,
    pub progress: f32,
    #[serde(default)]
    pub state: CheckpointState,
    pub checkpoint_at: DateTime<Utc>,
}

/// State captured in a checkpoint
#[derive(Clone, Debug, Serialize, Deserialize, Default)]
pub struct CheckpointState {
    #[serde(default)]
    pub files_modified: Vec<String>,
    pub last_output: Option<String>,
    pub context_summary: Option<String>,
}

/// Work unit - the atomic unit of work in the orchestration system
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct WorkUnit {
    pub id: String,
    #[serde(rename = "type")]
    pub work_type: WorkType,
    pub mode: WorkMode,
    pub status: WorkStatus,
    pub provider: String,
    pub prompt: Option<String>,
    pub repo_path: Option<String>,
    pub quest_id: Option<String>,
    pub contract_id: Option<String>,
    pub checkpoint: Option<Checkpoint>,
    pub error: Option<String>,
    pub created_at: DateTime<Utc>,
    pub started_at: Option<DateTime<Utc>>,
    pub completed_at: Option<DateTime<Utc>>,
}

impl WorkUnit {
    pub fn new_agent_run(provider: &str, repo_path: &str, quest_id: Option<&str>) -> Self {
        Self {
            id: Uuid::new_v4().to_string(),
            work_type: WorkType::AgentRun,
            mode: WorkMode::Game,
            status: WorkStatus::Queued,
            provider: provider.to_string(),
            prompt: None,
            repo_path: Some(repo_path.to_string()),
            quest_id: quest_id.map(|s| s.to_string()),
            contract_id: None,
            checkpoint: None,
            error: None,
            created_at: Utc::now(),
            started_at: None,
            completed_at: None,
        }
    }

    pub fn new_vibe(provider: &str, prompt: &str, repo_path: Option<&str>) -> Self {
        Self {
            id: Uuid::new_v4().to_string(),
            work_type: WorkType::Vibe,
            mode: WorkMode::VibeCoding,
            status: WorkStatus::Queued,
            provider: provider.to_string(),
            prompt: Some(prompt.to_string()),
            repo_path: repo_path.map(|s| s.to_string()),
            quest_id: None,
            contract_id: None,
            checkpoint: None,
            error: None,
            created_at: Utc::now(),
            started_at: None,
            completed_at: None,
        }
    }

    pub fn mark_running(&mut self) {
        self.status = WorkStatus::Running;
        self.started_at = Some(Utc::now());
    }

    pub fn mark_checkpointed(&mut self, checkpoint: Checkpoint) {
        self.status = WorkStatus::Checkpointed;
        self.checkpoint = Some(checkpoint);
    }

    pub fn mark_done(&mut self) {
        self.status = WorkStatus::Done;
        self.completed_at = Some(Utc::now());
    }

    pub fn mark_failed(&mut self, error: &str) {
        self.status = WorkStatus::Failed;
        self.error = Some(error.to_string());
        self.completed_at = Some(Utc::now());
    }

    pub fn mark_cancelled(&mut self) {
        self.status = WorkStatus::Cancelled;
        self.completed_at = Some(Utc::now());
    }

    pub fn mark_abandoned(&mut self) {
        self.status = WorkStatus::Abandoned;
        self.completed_at = Some(Utc::now());
    }

    pub fn has_checkpoint(&self) -> bool {
        self.checkpoint.is_some()
    }

    pub fn age_hours(&self) -> f64 {
        let now = Utc::now();
        let duration = now.signed_duration_since(self.created_at);
        duration.num_minutes() as f64 / 60.0
    }
}

/// Ledger entry - a single line in the JSONL ledger
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct LedgerEntry {
    pub work_unit: WorkUnit,
    pub entry_at: DateTime<Utc>,
}

impl LedgerEntry {
    pub fn new(work_unit: WorkUnit) -> Self {
        Self {
            work_unit,
            entry_at: Utc::now(),
        }
    }
}

/// Queue statistics
#[derive(Clone, Debug, Serialize, Deserialize, Default)]
pub struct QueueStats {
    pub queued: usize,
    pub running: usize,
    pub checkpointed: usize,
    pub done: usize,
    pub failed: usize,
    pub cancelled: usize,
    pub abandoned: usize,
}

impl QueueStats {
    pub fn total(&self) -> usize {
        self.queued
            + self.running
            + self.checkpointed
            + self.done
            + self.failed
            + self.cancelled
            + self.abandoned
    }

    pub fn active(&self) -> usize {
        self.queued + self.running + self.checkpointed
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_work_unit_new_agent_run() {
        let work = WorkUnit::new_agent_run("claude", "/path/to/repo", Some("Q001"));
        assert_eq!(work.work_type, WorkType::AgentRun);
        assert_eq!(work.mode, WorkMode::Game);
        assert_eq!(work.status, WorkStatus::Queued);
        assert_eq!(work.provider, "claude");
        assert_eq!(work.repo_path, Some("/path/to/repo".to_string()));
        assert_eq!(work.quest_id, Some("Q001".to_string()));
    }

    #[test]
    fn test_work_unit_new_vibe() {
        let work = WorkUnit::new_vibe("codex", "refactor auth module", Some("/repo"));
        assert_eq!(work.work_type, WorkType::Vibe);
        assert_eq!(work.mode, WorkMode::VibeCoding);
        assert_eq!(work.prompt, Some("refactor auth module".to_string()));
    }

    #[test]
    fn test_work_status_transitions() {
        let mut work = WorkUnit::new_agent_run("claude", "/repo", None);
        assert!(!work.status.is_terminal());
        assert!(!work.status.is_resumable());

        work.mark_running();
        assert_eq!(work.status, WorkStatus::Running);
        assert!(work.started_at.is_some());
        assert!(work.status.is_resumable());

        let checkpoint = Checkpoint {
            step: 3,
            progress: 0.5,
            state: CheckpointState::default(),
            checkpoint_at: Utc::now(),
        };
        work.mark_checkpointed(checkpoint);
        assert_eq!(work.status, WorkStatus::Checkpointed);
        assert!(work.has_checkpoint());
        assert!(work.status.is_resumable());

        work.mark_done();
        assert_eq!(work.status, WorkStatus::Done);
        assert!(work.completed_at.is_some());
        assert!(work.status.is_terminal());
    }

    #[test]
    fn test_work_status_failed() {
        let mut work = WorkUnit::new_vibe("claude", "test", None);
        work.mark_failed("Connection timeout");
        assert_eq!(work.status, WorkStatus::Failed);
        assert_eq!(work.error, Some("Connection timeout".to_string()));
        assert!(work.status.is_terminal());
    }

    #[test]
    fn test_queue_stats() {
        let stats = QueueStats {
            queued: 5,
            running: 2,
            checkpointed: 1,
            done: 10,
            failed: 2,
            cancelled: 1,
            abandoned: 0,
        };
        assert_eq!(stats.total(), 21);
        assert_eq!(stats.active(), 8);
    }
}
