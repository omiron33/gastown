//! Core types for the Cipherphall Engine
//!
//! All the data structures used throughout the engine, following cyberpunk terminology:
//! - Jobs (work units / runs / contracts)
//! - Runners (agents / deckers)
//! - Operations (convoys)
//! - Checkpoints (data caches)

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use uuid::Uuid;

// ============================================================================
// ID Types (newtype wrappers for type safety)
// ============================================================================

/// Unique identifier for a Job
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(transparent)]
pub struct JobId(pub String);

impl JobId {
    pub fn new() -> Self {
        Self(format!("job-{}", Uuid::new_v4().to_string()[..8].to_string()))
    }

    pub fn from_str(s: &str) -> Self {
        Self(s.to_string())
    }
}

impl Default for JobId {
    fn default() -> Self {
        Self::new()
    }
}

impl std::fmt::Display for JobId {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.0)
    }
}

/// Unique identifier for a Runner
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(transparent)]
pub struct RunnerId(pub String);

impl RunnerId {
    pub fn new() -> Self {
        Self(format!("runner-{}", Uuid::new_v4().to_string()[..8].to_string()))
    }

    pub fn from_str(s: &str) -> Self {
        Self(s.to_string())
    }
}

impl Default for RunnerId {
    fn default() -> Self {
        Self::new()
    }
}

impl std::fmt::Display for RunnerId {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.0)
    }
}

/// Unique identifier for an Operation
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(transparent)]
pub struct OperationId(pub String);

impl OperationId {
    pub fn new(codename: &str) -> Self {
        Self(codename.to_uppercase().replace(' ', "_"))
    }

    pub fn from_str(s: &str) -> Self {
        Self(s.to_string())
    }
}

impl std::fmt::Display for OperationId {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.0)
    }
}

/// Unique identifier for a Checkpoint
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(transparent)]
pub struct CheckpointId(pub String);

impl CheckpointId {
    pub fn new(job_id: &JobId, step: u32) -> Self {
        Self(format!("{}-step{}", job_id.0, step))
    }
}

impl std::fmt::Display for CheckpointId {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.0)
    }
}

// ============================================================================
// Provider (Fixer)
// ============================================================================

/// AI provider that can execute work (Fixer in cyberpunk terms)
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Provider {
    /// Ms. Claude - Claude Code CLI
    Claude,
    /// Mr. Codex - Codex CLI
    Codex,
    /// Custom provider with command
    Custom(String),
}

impl Provider {
    pub fn fixer_name(&self) -> &str {
        match self {
            Provider::Claude => "Ms. Claude",
            Provider::Codex => "Mr. Codex",
            Provider::Custom(name) => name,
        }
    }

    pub fn from_env() -> Option<Self> {
        let value = std::env::var("AGENT_PROVIDER").ok()?;
        let trimmed = value.trim();
        if trimmed.is_empty() {
            return None;
        }
        Some(Self::from_str(trimmed))
    }

    pub fn detect_default() -> Self {
        if let Some(provider) = Self::from_env() {
            return provider;
        }
        if let Some(provider) = Self::from_cli_context() {
            return provider;
        }
        let claude_available = Self::command_available("claude");
        let codex_available = Self::command_available("codex");
        match (claude_available, codex_available) {
            (true, false) => Provider::Claude,
            (false, true) => Provider::Codex,
            (true, true) => Provider::Claude,
            (false, false) => Provider::Claude,
        }
    }

    pub fn from_cli_context() -> Option<Self> {
        if Self::has_env_prefix("CODEX_") {
            return Some(Provider::Codex);
        }
        if Self::has_env_prefix("CLAUDE_") {
            return Some(Provider::Claude);
        }
        None
    }

    pub fn from_str(value: &str) -> Self {
        match value.trim().to_lowercase().as_str() {
            "claude" => Provider::Claude,
            "codex" => Provider::Codex,
            other => Provider::Custom(other.to_string()),
        }
    }

    pub fn command(&self) -> &str {
        match self {
            Provider::Claude => "claude",
            Provider::Codex => "codex",
            Provider::Custom(cmd) => cmd,
        }
    }

    fn command_available(command: &str) -> bool {
        std::process::Command::new(command)
            .arg("--version")
            .output()
            .map(|output| output.status.success())
            .unwrap_or(false)
    }

    fn has_env_prefix(prefix: &str) -> bool {
        std::env::vars().any(|(key, _)| key.starts_with(prefix))
    }
}

impl std::fmt::Display for Provider {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.fixer_name())
    }
}

// ============================================================================
// Runner (Agent / Decker)
// ============================================================================

/// Callsign for a runner (e.g., RAZOR, GHOST, SPIKE)
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(transparent)]
pub struct Callsign(pub String);

impl Callsign {
    pub fn new(name: &str) -> Self {
        Self(name.to_uppercase())
    }
}

impl std::fmt::Display for Callsign {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.0)
    }
}

/// Cyberpunk metatype for thematic flavor
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Metatype {
    Human,
    Elf,
    Dwarf,
    Ork,
    Troll,
}

impl Metatype {
    pub fn icon(&self) -> char {
        match self {
            Metatype::Human => 'H',
            Metatype::Elf => 'E',
            Metatype::Dwarf => 'D',
            Metatype::Ork => 'O',
            Metatype::Troll => 'T',
        }
    }
}

impl Default for Metatype {
    fn default() -> Self {
        Metatype::Human
    }
}

/// Runner status
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RunnerStatus {
    /// Available for work
    Available,
    /// Executing a job
    Running { job_id: JobId },
    /// Connected but idle
    Idle,
    /// Disconnected
    Offline,
    /// Runner crashed or flatlined
    Flatlined { reason: String },
}

impl RunnerStatus {
    pub fn is_available(&self) -> bool {
        matches!(self, RunnerStatus::Available | RunnerStatus::Idle)
    }

    pub fn icon(&self) -> char {
        match self {
            RunnerStatus::Available => '◉',
            RunnerStatus::Running { .. } => '▶',
            RunnerStatus::Idle => '◎',
            RunnerStatus::Offline => '○',
            RunnerStatus::Flatlined { .. } => '✗',
        }
    }
}

/// A runner (agent) that can execute work
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Runner {
    pub id: RunnerId,
    pub callsign: Callsign,
    pub provider: Provider,
    pub metatype: Metatype,
    pub status: RunnerStatus,
    pub capabilities: Vec<String>,
    pub jacked_in_at: DateTime<Utc>,
    pub last_heartbeat: DateTime<Utc>,
    /// Total jobs completed
    pub extractions: u32,
    /// Total jobs failed
    pub flatlines: u32,
}

impl Runner {
    pub fn new(callsign: Callsign, provider: Provider, capabilities: Vec<String>) -> Self {
        let now = Utc::now();
        Self {
            id: RunnerId::new(),
            callsign,
            provider,
            metatype: Metatype::default(),
            status: RunnerStatus::Available,
            capabilities,
            jacked_in_at: now,
            last_heartbeat: now,
            extractions: 0,
            flatlines: 0,
        }
    }

    pub fn with_metatype(mut self, metatype: Metatype) -> Self {
        self.metatype = metatype;
        self
    }
}

// ============================================================================
// Job (Work Unit / Run / Contract)
// ============================================================================

/// Job type categorization
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum JobType {
    /// Implement code based on a plan task
    Implementation,
    /// Review code or a PR
    Review,
    /// Run tests and report results
    Test,
    /// Research / exploration task
    Research,
    /// Custom job type
    Custom(String),
}

impl JobType {
    pub fn icon(&self) -> char {
        match self {
            JobType::Implementation => '⚙',
            JobType::Review => '👁',
            JobType::Test => '✓',
            JobType::Research => '🔍',
            JobType::Custom(_) => '◆',
        }
    }
}

impl Default for JobType {
    fn default() -> Self {
        JobType::Implementation
    }
}

/// Job status (work unit lifecycle)
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum JobStatus {
    /// Waiting in the queue (Job Board)
    Queued,
    /// Assigned to a runner
    Assigned { runner_id: RunnerId },
    /// Currently being executed
    Running {
        runner_id: RunnerId,
        progress: u8,
        message: Option<String>,
    },
    /// Successfully completed (Extracted / Payday)
    Extracted {
        runner_id: RunnerId,
        summary: String,
        artifacts: Vec<String>,
    },
    /// Failed (Flatlined / Burned)
    Flatlined {
        runner_id: Option<RunnerId>,
        error: String,
        recoverable: bool,
    },
    /// Manually aborted
    Aborted { reason: String },
    /// Waiting for retry
    PendingRetry { attempt: u32, max_attempts: u32 },
}

impl JobStatus {
    pub fn is_terminal(&self) -> bool {
        matches!(
            self,
            JobStatus::Extracted { .. } | JobStatus::Flatlined { .. } | JobStatus::Aborted { .. }
        )
    }

    pub fn is_active(&self) -> bool {
        matches!(
            self,
            JobStatus::Assigned { .. } | JobStatus::Running { .. }
        )
    }

    pub fn icon(&self) -> char {
        match self {
            JobStatus::Queued => '○',
            JobStatus::Assigned { .. } => '◐',
            JobStatus::Running { .. } => '▶',
            JobStatus::Extracted { .. } => '✓',
            JobStatus::Flatlined { .. } => '✗',
            JobStatus::Aborted { .. } => '⊘',
            JobStatus::PendingRetry { .. } => '↻',
        }
    }

    /// Get the attempt number if in a retry state
    pub fn attempt_number(&self) -> Option<u32> {
        match self {
            JobStatus::PendingRetry { attempt, .. } => Some(*attempt),
            _ => None,
        }
    }
}

/// Threat level for operations and jobs
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ThreatLevel {
    /// Easy job, minimal risk
    MilkRun,
    /// Standard difficulty
    Standard,
    /// Elevated risk
    Hot,
    /// Extreme danger
    Suicide,
}

impl ThreatLevel {
    pub fn icon(&self) -> &str {
        match self {
            ThreatLevel::MilkRun => "█░░░",
            ThreatLevel::Standard => "██░░",
            ThreatLevel::Hot => "███░",
            ThreatLevel::Suicide => "████",
        }
    }

    pub fn nuyen_multiplier(&self) -> f32 {
        match self {
            ThreatLevel::MilkRun => 1.0,
            ThreatLevel::Standard => 1.5,
            ThreatLevel::Hot => 2.5,
            ThreatLevel::Suicide => 5.0,
        }
    }
}

impl Default for ThreatLevel {
    fn default() -> Self {
        ThreatLevel::Standard
    }
}

/// A job (work unit) to be executed
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Job {
    pub id: JobId,
    pub job_type: JobType,
    pub status: JobStatus,
    pub threat_level: ThreatLevel,

    /// Source plan file (if from a plan)
    pub plan_file: Option<PathBuf>,
    /// Phase within the plan
    pub phase: Option<u32>,
    /// Task text (from plan checkbox)
    pub task_text: String,

    /// Generated prompt for the runner
    pub prompt: String,
    /// Working directory for the job
    pub working_dir: PathBuf,

    /// Parent operation (if part of one)
    pub operation_id: Option<OperationId>,

    /// Preferred provider (Fixer)
    pub preferred_provider: Option<Provider>,
    /// Required capabilities
    pub required_capabilities: Vec<String>,

    /// Priority (lower = higher priority)
    pub priority: u32,
    /// Maximum attempts before giving up
    pub max_attempts: u32,
    /// Current attempt number
    pub attempt: u32,

    /// Timestamps
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub started_at: Option<DateTime<Utc>>,
    pub completed_at: Option<DateTime<Utc>>,

    /// Nuyen reward (thematic)
    pub nuyen: u32,

    /// Arbitrary metadata
    pub metadata: HashMap<String, serde_json::Value>,
}

impl Job {
    pub fn new(task_text: String, prompt: String, working_dir: PathBuf) -> Self {
        let now = Utc::now();
        Self {
            id: JobId::new(),
            job_type: JobType::default(),
            status: JobStatus::Queued,
            threat_level: ThreatLevel::default(),
            plan_file: None,
            phase: None,
            task_text,
            prompt,
            working_dir,
            operation_id: None,
            preferred_provider: None,
            required_capabilities: Vec::new(),
            priority: 100,
            max_attempts: 3,
            attempt: 0,
            created_at: now,
            updated_at: now,
            started_at: None,
            completed_at: None,
            nuyen: 1000,
            metadata: HashMap::new(),
        }
    }

    pub fn with_plan(mut self, plan_file: PathBuf, phase: u32) -> Self {
        self.plan_file = Some(plan_file);
        self.phase = Some(phase);
        self
    }

    pub fn with_operation(mut self, operation_id: OperationId) -> Self {
        self.operation_id = Some(operation_id);
        self
    }

    pub fn with_priority(mut self, priority: u32) -> Self {
        self.priority = priority;
        self
    }

    pub fn with_threat_level(mut self, threat_level: ThreatLevel) -> Self {
        self.nuyen = (self.nuyen as f32 * threat_level.nuyen_multiplier()) as u32;
        self.threat_level = threat_level;
        self
    }
}

// ============================================================================
// Operation (Convoy)
// ============================================================================

/// Operation status
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum OperationStatus {
    /// Planned but not started
    Planning,
    /// Currently in progress
    Active,
    /// Successfully completed
    Completed,
    /// Failed / burned
    Burned,
    /// On hold
    OnHold,
}

impl OperationStatus {
    pub fn icon(&self) -> char {
        match self {
            OperationStatus::Planning => '◇',
            OperationStatus::Active => '▶',
            OperationStatus::Completed => '✓',
            OperationStatus::Burned => '✗',
            OperationStatus::OnHold => '⏸',
        }
    }
}

/// An operation - a collection of related jobs
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Operation {
    pub id: OperationId,
    /// Display name (e.g., "SHADOW_AUTH")
    pub codename: String,
    pub status: OperationStatus,
    pub threat_level: ThreatLevel,

    /// Source plan file
    pub plan_file: PathBuf,
    /// Description of the operation
    pub description: String,

    /// Jobs in this operation
    pub job_ids: Vec<JobId>,

    /// Progress tracking
    pub total_jobs: u32,
    pub completed_jobs: u32,
    pub failed_jobs: u32,

    /// Timestamps
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub completed_at: Option<DateTime<Utc>>,

    /// Total nuyen for the operation
    pub total_nuyen: u32,
}

impl Operation {
    pub fn new(codename: String, plan_file: PathBuf, description: String) -> Self {
        let now = Utc::now();
        Self {
            id: OperationId::new(&codename),
            codename,
            status: OperationStatus::Planning,
            threat_level: ThreatLevel::default(),
            plan_file,
            description,
            job_ids: Vec::new(),
            total_jobs: 0,
            completed_jobs: 0,
            failed_jobs: 0,
            created_at: now,
            updated_at: now,
            completed_at: None,
            total_nuyen: 0,
        }
    }

    pub fn progress_percent(&self) -> f32 {
        if self.total_jobs == 0 {
            0.0
        } else {
            (self.completed_jobs as f32 / self.total_jobs as f32) * 100.0
        }
    }

    pub fn add_job(&mut self, job_id: JobId, nuyen: u32) {
        self.job_ids.push(job_id);
        self.total_jobs += 1;
        self.total_nuyen += nuyen;
        self.updated_at = Utc::now();
    }
}

// ============================================================================
// Checkpoint (Data Cache)
// ============================================================================

/// A checkpoint (data cache) for crash recovery
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Checkpoint {
    pub id: CheckpointId,
    pub job_id: JobId,
    pub step: u32,
    pub total_steps: Option<u32>,

    /// Saved state (arbitrary JSON)
    pub state: serde_json::Value,

    /// What was accomplished up to this point
    pub summary: String,

    /// Files modified/created
    pub artifacts: Vec<String>,

    /// Timestamp
    pub created_at: DateTime<Utc>,
}

impl Checkpoint {
    pub fn new(job_id: JobId, step: u32, state: serde_json::Value, summary: String) -> Self {
        Self {
            id: CheckpointId::new(&job_id, step),
            job_id,
            step,
            total_steps: None,
            state,
            summary,
            artifacts: Vec::new(),
            created_at: Utc::now(),
        }
    }

    pub fn with_artifacts(mut self, artifacts: Vec<String>) -> Self {
        self.artifacts = artifacts;
        self
    }

    pub fn with_total_steps(mut self, total: u32) -> Self {
        self.total_steps = Some(total);
        self
    }
}

// ============================================================================
// Ledger Events
// ============================================================================

/// Events recorded in the JSONL ledger
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "event", rename_all = "snake_case")]
pub enum LedgerEvent {
    // Runner events
    RunnerJackedIn {
        runner: Runner,
    },
    RunnerJackedOut {
        runner_id: RunnerId,
        reason: Option<String>,
    },
    RunnerHeartbeat {
        runner_id: RunnerId,
    },

    // Job events
    JobQueued {
        job: Job,
    },
    JobAssigned {
        job_id: JobId,
        runner_id: RunnerId,
    },
    JobStarted {
        job_id: JobId,
        runner_id: RunnerId,
    },
    JobProgress {
        job_id: JobId,
        progress: u8,
        message: Option<String>,
    },
    JobExtracted {
        job_id: JobId,
        runner_id: RunnerId,
        summary: String,
        artifacts: Vec<String>,
    },
    JobFlatlined {
        job_id: JobId,
        runner_id: Option<RunnerId>,
        error: String,
        recoverable: bool,
    },
    JobAborted {
        job_id: JobId,
        reason: String,
    },
    JobRetryQueued {
        job_id: JobId,
        attempt: u32,
    },

    // Checkpoint events
    CheckpointSaved {
        checkpoint: Checkpoint,
    },
    CheckpointRestored {
        checkpoint_id: CheckpointId,
        job_id: JobId,
    },

    // Operation events
    OperationStarted {
        operation: Operation,
    },
    OperationUpdated {
        operation_id: OperationId,
        status: OperationStatus,
    },
    OperationCompleted {
        operation_id: OperationId,
        total_nuyen: u32,
    },
    OperationBurned {
        operation_id: OperationId,
        reason: String,
    },
}

impl LedgerEvent {
    pub fn timestamp(&self) -> DateTime<Utc> {
        Utc::now()
    }
}

/// A timestamped ledger entry
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LedgerEntry {
    pub timestamp: DateTime<Utc>,
    #[serde(flatten)]
    pub event: LedgerEvent,
}

impl LedgerEntry {
    pub fn new(event: LedgerEvent) -> Self {
        Self {
            timestamp: Utc::now(),
            event,
        }
    }
}

// ============================================================================
// Summary types for IPC responses
// ============================================================================

/// Summary of a job for IPC responses
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JobSummary {
    pub id: JobId,
    pub task_text: String,
    pub status: JobStatus,
    pub threat_level: ThreatLevel,
    pub nuyen: u32,
    pub operation_id: Option<OperationId>,
    #[serde(default)]
    pub issue_type: Option<String>,
    #[serde(default)]
    pub labels: Vec<String>,
    #[serde(default)]
    pub ephemeral: bool,
}

impl From<&Job> for JobSummary {
    fn from(job: &Job) -> Self {
        Self {
            id: job.id.clone(),
            task_text: job.task_text.clone(),
            status: job.status.clone(),
            threat_level: job.threat_level.clone(),
            nuyen: job.nuyen,
            operation_id: job.operation_id.clone(),
            issue_type: None,
            labels: Vec::new(),
            ephemeral: false,
        }
    }
}

/// Summary of an operation for IPC responses
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OperationSummary {
    pub id: OperationId,
    pub codename: String,
    pub status: OperationStatus,
    pub threat_level: ThreatLevel,
    pub progress_percent: f32,
    pub total_jobs: u32,
    pub completed_jobs: u32,
    pub in_progress_jobs: u32,
    pub total_nuyen: u32,
}

impl From<&Operation> for OperationSummary {
    fn from(op: &Operation) -> Self {
        Self {
            id: op.id.clone(),
            codename: op.codename.clone(),
            status: op.status.clone(),
            threat_level: op.threat_level.clone(),
            progress_percent: op.progress_percent(),
            total_jobs: op.total_jobs,
            completed_jobs: op.completed_jobs,
            in_progress_jobs: 0,
            total_nuyen: op.total_nuyen,
        }
    }
}

/// Summary of a runner for IPC responses
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RunnerSummary {
    pub id: String,
    pub callsign: String,
    pub provider: String,
    pub status: String,
    pub current_job: Option<String>,
    pub completed_jobs: u32,
}

impl From<&Runner> for RunnerSummary {
    fn from(runner: &Runner) -> Self {
        Self {
            id: runner.id.to_string(),
            callsign: runner.callsign.0.clone(),
            provider: match &runner.provider {
                Provider::Claude => "claude".into(),
                Provider::Codex => "codex".into(),
                Provider::Custom(name) => name.clone(),
            },
            status: match &runner.status {
                RunnerStatus::Available => "available".into(),
                RunnerStatus::Running { job_id } => format!("running:{}", job_id),
                RunnerStatus::Idle => "idle".into(),
                RunnerStatus::Offline => "offline".into(),
                RunnerStatus::Flatlined { reason } => format!("flatlined:{}", reason),
            },
            current_job: match &runner.status {
                RunnerStatus::Running { job_id } => Some(job_id.to_string()),
                _ => None,
            },
            // Note: Runner doesn't track completed jobs currently
            completed_jobs: 0,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_job_id_generation() {
        let id1 = JobId::new();
        let id2 = JobId::new();
        assert_ne!(id1, id2);
        assert!(id1.0.starts_with("job-"));
    }

    #[test]
    fn test_runner_creation() {
        let runner = Runner::new(
            Callsign::new("RAZOR"),
            Provider::Claude,
            vec!["rust".into(), "typescript".into()],
        );
        assert_eq!(runner.callsign.0, "RAZOR");
        assert_eq!(runner.provider, Provider::Claude);
        assert!(runner.status.is_available());
    }

    #[test]
    fn test_job_creation() {
        let job = Job::new(
            "Implement authentication".into(),
            "Please implement...".into(),
            PathBuf::from("/project"),
        );
        assert!(matches!(job.status, JobStatus::Queued));
        assert_eq!(job.nuyen, 1000);
    }

    #[test]
    fn test_threat_level_nuyen_multiplier() {
        let job = Job::new("Test".into(), "...".into(), PathBuf::from("."))
            .with_threat_level(ThreatLevel::Hot);
        assert_eq!(job.nuyen, 2500); // 1000 * 2.5
    }

    #[test]
    fn test_operation_progress() {
        let mut op = Operation::new(
            "SHADOW_AUTH".into(),
            PathBuf::from("plans/auth.md"),
            "Authentication implementation".into(),
        );
        op.total_jobs = 4;
        op.completed_jobs = 1;
        assert!((op.progress_percent() - 25.0).abs() < 0.01);
    }

    #[test]
    fn test_checkpoint_id() {
        let job_id = JobId::from_str("job-abc123");
        let checkpoint_id = CheckpointId::new(&job_id, 3);
        assert_eq!(checkpoint_id.0, "job-abc123-step3");
    }
}
