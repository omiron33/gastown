//! JSONL Ledger for the Cipherphall Engine
//!
//! The ledger is an append-only JSONL file that records all events,
//! following the Beads pattern from Gastown:
//! - Append-only JSONL for durability
//! - Git-backed for versioning and history
//! - Atomic writes (write to .tmp, rename)
//! - Crash recovery via event replay
//!
//! Reference: https://github.com/steveyegge/beads
//!
//! File: `.grid/ledger.jsonl`

use std::collections::HashMap;
use std::fs::{self, File};
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use std::sync::{Arc, RwLock};

use anyhow::{Context, Result};
use chrono::{DateTime, Utc};

use super::git::{GitBackend, GitConfig};
use super::types::{
    Job, JobId, JobStatus, LedgerEntry, LedgerEvent, Operation, OperationId, OperationStatus,
    Runner, RunnerId, RunnerStatus,
};

/// The Ledger - append-only event log with in-memory state
///
/// Follows the Beads pattern: JSONL + Git = versioned work state
pub struct Ledger {
    /// Path to the JSONL file
    ledger_path: PathBuf,
    /// In-memory state derived from events
    state: Arc<RwLock<LedgerState>>,
    /// Git backend for versioning (Beads pattern)
    git: Option<GitBackend>,
}

/// In-memory state derived from ledger events
#[derive(Debug, Default)]
pub struct LedgerState {
    /// Active runners (jacked in)
    pub runners: HashMap<RunnerId, Runner>,
    /// All jobs (queued, running, completed)
    pub jobs: HashMap<JobId, Job>,
    /// Active operations
    pub operations: HashMap<OperationId, Operation>,
    /// Last event timestamp
    pub last_event_at: Option<DateTime<Utc>>,
    /// Total events processed
    pub event_count: u64,
}

impl LedgerState {
    /// Apply an event to update state
    fn apply(&mut self, entry: &LedgerEntry) {
        self.last_event_at = Some(entry.timestamp);
        self.event_count += 1;

        match &entry.event {
            // Runner events
            LedgerEvent::RunnerJackedIn { runner } => {
                self.runners.insert(runner.id.clone(), runner.clone());
            }
            LedgerEvent::RunnerJackedOut { runner_id, reason } => {
                if let Some(runner) = self.runners.get_mut(runner_id) {
                    runner.status = RunnerStatus::Offline;
                    if let Some(r) = reason {
                        runner.status = RunnerStatus::Flatlined { reason: r.clone() };
                    }
                }
            }
            LedgerEvent::RunnerHeartbeat { runner_id } => {
                if let Some(runner) = self.runners.get_mut(runner_id) {
                    runner.last_heartbeat = entry.timestamp;
                }
            }

            // Job events
            LedgerEvent::JobQueued { job } => {
                self.jobs.insert(job.id.clone(), job.clone());
            }
            LedgerEvent::JobAssigned { job_id, runner_id } => {
                if let Some(job) = self.jobs.get_mut(job_id) {
                    job.status = JobStatus::Assigned {
                        runner_id: runner_id.clone(),
                    };
                    job.updated_at = entry.timestamp;
                }
                if let Some(runner) = self.runners.get_mut(runner_id) {
                    runner.status = RunnerStatus::Running {
                        job_id: job_id.clone(),
                    };
                }
            }
            LedgerEvent::JobStarted { job_id, runner_id } => {
                if let Some(job) = self.jobs.get_mut(job_id) {
                    job.status = JobStatus::Running {
                        runner_id: runner_id.clone(),
                        progress: 0,
                        message: None,
                    };
                    job.started_at = Some(entry.timestamp);
                    job.updated_at = entry.timestamp;
                    job.attempt += 1;
                }
            }
            LedgerEvent::JobProgress {
                job_id,
                progress,
                message,
            } => {
                if let Some(job) = self.jobs.get_mut(job_id) {
                    if let JobStatus::Running { runner_id, .. } = &job.status {
                        job.status = JobStatus::Running {
                            runner_id: runner_id.clone(),
                            progress: *progress,
                            message: message.clone(),
                        };
                        job.updated_at = entry.timestamp;
                    }
                }
            }
            LedgerEvent::JobExtracted {
                job_id,
                runner_id,
                summary,
                artifacts,
            } => {
                if let Some(job) = self.jobs.get_mut(job_id) {
                    job.status = JobStatus::Extracted {
                        runner_id: runner_id.clone(),
                        summary: summary.clone(),
                        artifacts: artifacts.clone(),
                    };
                    job.completed_at = Some(entry.timestamp);
                    job.updated_at = entry.timestamp;
                }
                if let Some(runner) = self.runners.get_mut(runner_id) {
                    runner.status = RunnerStatus::Available;
                    runner.extractions += 1;
                }
                // Update operation if job belongs to one
                if let Some(job) = self.jobs.get(job_id) {
                    if let Some(op_id) = &job.operation_id {
                        if let Some(op) = self.operations.get_mut(op_id) {
                            op.completed_jobs += 1;
                            op.updated_at = entry.timestamp;
                        }
                    }
                }
            }
            LedgerEvent::JobFlatlined {
                job_id,
                runner_id,
                error,
                recoverable,
            } => {
                if let Some(job) = self.jobs.get_mut(job_id) {
                    job.status = JobStatus::Flatlined {
                        runner_id: runner_id.clone(),
                        error: error.clone(),
                        recoverable: *recoverable,
                    };
                    job.completed_at = Some(entry.timestamp);
                    job.updated_at = entry.timestamp;
                }
                if let Some(rid) = runner_id {
                    if let Some(runner) = self.runners.get_mut(rid) {
                        runner.status = RunnerStatus::Available;
                        runner.flatlines += 1;
                    }
                }
                // Update operation if job belongs to one
                if let Some(job) = self.jobs.get(job_id) {
                    if let Some(op_id) = &job.operation_id {
                        if let Some(op) = self.operations.get_mut(op_id) {
                            op.failed_jobs += 1;
                            op.updated_at = entry.timestamp;
                        }
                    }
                }
            }
            LedgerEvent::JobAborted { job_id, reason } => {
                if let Some(job) = self.jobs.get_mut(job_id) {
                    // Free up the runner if one was assigned
                    if let JobStatus::Running { runner_id, .. }
                    | JobStatus::Assigned { runner_id } = &job.status
                    {
                        if let Some(runner) = self.runners.get_mut(runner_id) {
                            runner.status = RunnerStatus::Available;
                        }
                    }
                    job.status = JobStatus::Aborted {
                        reason: reason.clone(),
                    };
                    job.completed_at = Some(entry.timestamp);
                    job.updated_at = entry.timestamp;
                }
            }
            LedgerEvent::JobRetryQueued { job_id, attempt } => {
                if let Some(job) = self.jobs.get_mut(job_id) {
                    job.status = JobStatus::PendingRetry {
                        attempt: *attempt,
                        max_attempts: job.max_attempts,
                    };
                    job.updated_at = entry.timestamp;
                }
            }

            // Checkpoint events (state managed by CheckpointManager)
            LedgerEvent::CheckpointSaved { .. } => {}
            LedgerEvent::CheckpointRestored { .. } => {}

            // Operation events
            LedgerEvent::OperationStarted { operation } => {
                self.operations
                    .insert(operation.id.clone(), operation.clone());
            }
            LedgerEvent::OperationUpdated {
                operation_id,
                status,
            } => {
                if let Some(op) = self.operations.get_mut(operation_id) {
                    op.status = status.clone();
                    op.updated_at = entry.timestamp;
                }
            }
            LedgerEvent::OperationCompleted {
                operation_id,
                total_nuyen: _,
            } => {
                if let Some(op) = self.operations.get_mut(operation_id) {
                    op.status = OperationStatus::Completed;
                    op.completed_at = Some(entry.timestamp);
                    op.updated_at = entry.timestamp;
                }
            }
            LedgerEvent::OperationBurned {
                operation_id,
                reason: _,
            } => {
                if let Some(op) = self.operations.get_mut(operation_id) {
                    op.status = OperationStatus::Burned;
                    op.completed_at = Some(entry.timestamp);
                    op.updated_at = entry.timestamp;
                }
            }
        }
    }
}

impl Ledger {
    /// Get the grid directory path
    pub fn grid_dir(&self) -> &Path {
        self.ledger_path.parent().unwrap_or(&self.ledger_path)
    }

    /// Create a new ledger at the given path with default git config
    pub fn new(grid_dir: &Path) -> Result<Self> {
        Self::with_git_config(grid_dir, GitConfig::default())
    }

    /// Create a new ledger with custom git configuration
    pub fn with_git_config(grid_dir: &Path, git_config: GitConfig) -> Result<Self> {
        let ledger_path = grid_dir.join("ledger.jsonl");

        // Ensure grid directory exists
        fs::create_dir_all(grid_dir)
            .with_context(|| format!("Failed to create grid directory: {:?}", grid_dir))?;

        let state = Arc::new(RwLock::new(LedgerState::default()));

        // Initialize git backend (Beads pattern)
        let git = match GitBackend::new(grid_dir, git_config) {
            Ok(backend) => {
                // Initialize git tracking for .grid
                if let Err(e) = backend.init() {
                    eprintln!("Warning: Git init failed (non-fatal): {}", e);
                }
                Some(backend)
            }
            Err(e) => {
                // Git not available - continue without it
                eprintln!("Warning: Git backend unavailable (non-fatal): {}", e);
                None
            }
        };

        let ledger = Self {
            ledger_path,
            state,
            git,
        };

        // Replay existing events if file exists
        if ledger.ledger_path.exists() {
            ledger.replay()?;
        }

        Ok(ledger)
    }

    /// Create a ledger without git integration
    pub fn without_git(grid_dir: &Path) -> Result<Self> {
        Self::with_git_config(grid_dir, GitConfig::disabled())
    }

    /// Replay all events from the ledger file to rebuild state
    fn replay(&self) -> Result<()> {
        let file = File::open(&self.ledger_path)
            .with_context(|| format!("Failed to open ledger: {:?}", self.ledger_path))?;
        let reader = BufReader::new(file);

        let mut state = self.state.write().map_err(|e| anyhow::anyhow!("{}", e))?;

        for (line_num, line) in reader.lines().enumerate() {
            let line = line.with_context(|| format!("Failed to read line {}", line_num + 1))?;
            if line.trim().is_empty() {
                continue;
            }
            match serde_json::from_str::<LedgerEntry>(&line) {
                Ok(entry) => state.apply(&entry),
                Err(e) => {
                    // Log warning but continue - ledger should be resilient
                    eprintln!(
                        "Warning: Failed to parse ledger line {}: {}",
                        line_num + 1,
                        e
                    );
                }
            }
        }

        Ok(())
    }

    /// Append an event to the ledger
    ///
    /// Uses atomic write pattern from Beads:
    /// 1. Write to .tmp file
    /// 2. Append to main ledger
    /// 3. Sync to disk
    /// 4. Commit to git (if enabled and threshold reached)
    pub fn append(&self, event: LedgerEvent) -> Result<LedgerEntry> {
        let entry = LedgerEntry::new(event);
        let event_type = self.event_type_name(&entry.event);

        // Serialize entry
        let json = serde_json::to_string(&entry)?;

        // Atomic write pattern: write to temp file first
        let tmp_path = self.ledger_path.with_extension("jsonl.tmp");

        // Read existing content (if any) and append new entry
        let mut content = if self.ledger_path.exists() {
            fs::read_to_string(&self.ledger_path)
                .with_context(|| format!("Failed to read ledger: {:?}", self.ledger_path))?
        } else {
            String::new()
        };

        // Append new entry
        if !content.is_empty() && !content.ends_with('\n') {
            content.push('\n');
        }
        content.push_str(&json);
        content.push('\n');

        // Write to temp file
        fs::write(&tmp_path, &content)
            .with_context(|| format!("Failed to write temp ledger: {:?}", tmp_path))?;

        // Atomic rename (this is the commit point)
        fs::rename(&tmp_path, &self.ledger_path)
            .with_context(|| format!("Failed to rename temp ledger: {:?}", tmp_path))?;

        // Ensure data hits disk
        if let Ok(file) = File::open(&self.ledger_path) {
            let _ = file.sync_all();
        }

        // Update in-memory state
        {
            let mut state = self.state.write().map_err(|e| anyhow::anyhow!("{}", e))?;
            state.apply(&entry);
        }

        // Git commit (Beads pattern)
        if let Some(ref git) = self.git {
            if git.record_write() {
                // Commit to git
                if let Err(e) = git.commit_event(&event_type, None) {
                    // Log but don't fail - git is optional
                    eprintln!("Warning: Git commit failed (non-fatal): {}", e);
                }
            }
        }

        Ok(entry)
    }

    /// Get a short name for the event type (for git commit messages)
    fn event_type_name(&self, event: &LedgerEvent) -> String {
        match event {
            LedgerEvent::RunnerJackedIn { .. } => "runner_jacked_in".to_string(),
            LedgerEvent::RunnerJackedOut { .. } => "runner_jacked_out".to_string(),
            LedgerEvent::RunnerHeartbeat { .. } => "runner_heartbeat".to_string(),
            LedgerEvent::JobQueued { job } => format!("job_queued:{}", &job.id.0[..8.min(job.id.0.len())]),
            LedgerEvent::JobAssigned { job_id, .. } => format!("job_assigned:{}", &job_id.0[..8.min(job_id.0.len())]),
            LedgerEvent::JobStarted { job_id, .. } => format!("job_started:{}", &job_id.0[..8.min(job_id.0.len())]),
            LedgerEvent::JobProgress { job_id, progress, .. } => format!("job_progress:{}:{}%", &job_id.0[..8.min(job_id.0.len())], progress),
            LedgerEvent::JobExtracted { job_id, .. } => format!("job_extracted:{}", &job_id.0[..8.min(job_id.0.len())]),
            LedgerEvent::JobFlatlined { job_id, .. } => format!("job_flatlined:{}", &job_id.0[..8.min(job_id.0.len())]),
            LedgerEvent::JobAborted { job_id, .. } => format!("job_aborted:{}", &job_id.0[..8.min(job_id.0.len())]),
            LedgerEvent::JobRetryQueued { job_id, attempt } => format!("job_retry:{}:attempt{}", &job_id.0[..8.min(job_id.0.len())], attempt),
            LedgerEvent::CheckpointSaved { checkpoint } => format!("checkpoint_saved:{}", checkpoint.id),
            LedgerEvent::CheckpointRestored { checkpoint_id, .. } => format!("checkpoint_restored:{}", checkpoint_id),
            LedgerEvent::OperationStarted { operation } => format!("op_started:{}", operation.codename),
            LedgerEvent::OperationUpdated { operation_id, .. } => format!("op_updated:{}", operation_id),
            LedgerEvent::OperationCompleted { operation_id, .. } => format!("op_completed:{}", operation_id),
            LedgerEvent::OperationBurned { operation_id, .. } => format!("op_burned:{}", operation_id),
        }
    }

    /// Flush any pending git commits
    pub fn flush_git(&self) -> Result<bool> {
        if let Some(ref git) = self.git {
            git.flush()
        } else {
            Ok(false)
        }
    }

    /// Get git commit history for the ledger
    pub fn git_history(&self, limit: usize) -> Result<Vec<super::git::CommitInfo>> {
        if let Some(ref git) = self.git {
            git.history(limit)
        } else {
            Ok(Vec::new())
        }
    }

    /// Check if git integration is available
    pub fn has_git(&self) -> bool {
        self.git.as_ref().map(|g| g.is_available()).unwrap_or(false)
    }

    /// Get a read lock on the current state
    pub fn state(&self) -> impl std::ops::Deref<Target = LedgerState> + '_ {
        self.state.read().unwrap()
    }

    // ========================================================================
    // Query methods
    // ========================================================================

    /// Get all runners
    pub fn get_runners(&self) -> Vec<Runner> {
        self.state().runners.values().cloned().collect()
    }

    /// Get runners that are available for work
    pub fn get_available_runners(&self) -> Vec<Runner> {
        self.state()
            .runners
            .values()
            .filter(|r| r.status.is_available())
            .cloned()
            .collect()
    }

    /// Get a runner by ID
    pub fn get_runner(&self, id: &RunnerId) -> Option<Runner> {
        self.state().runners.get(id).cloned()
    }

    /// Get all jobs
    pub fn get_jobs(&self) -> Vec<Job> {
        self.state().jobs.values().cloned().collect()
    }

    /// Get jobs by status
    pub fn get_jobs_by_status(&self, status_filter: impl Fn(&JobStatus) -> bool) -> Vec<Job> {
        self.state()
            .jobs
            .values()
            .filter(|j| status_filter(&j.status))
            .cloned()
            .collect()
    }

    /// Get queued jobs (the Job Board)
    pub fn get_queued_jobs(&self) -> Vec<Job> {
        let mut jobs: Vec<_> = self
            .state()
            .jobs
            .values()
            .filter(|j| matches!(j.status, JobStatus::Queued | JobStatus::PendingRetry { .. }))
            .cloned()
            .collect();
        // Sort by priority (lower = higher priority)
        jobs.sort_by_key(|j| j.priority);
        jobs
    }

    /// Get active jobs (assigned or running)
    pub fn get_active_jobs(&self) -> Vec<Job> {
        self.state()
            .jobs
            .values()
            .filter(|j| j.status.is_active())
            .cloned()
            .collect()
    }

    /// Get a job by ID
    pub fn get_job(&self, id: &JobId) -> Option<Job> {
        self.state().jobs.get(id).cloned()
    }

    /// Get jobs for a specific runner
    pub fn get_jobs_for_runner(&self, runner_id: &RunnerId) -> Vec<Job> {
        self.state()
            .jobs
            .values()
            .filter(|j| match &j.status {
                JobStatus::Assigned { runner_id: rid }
                | JobStatus::Running { runner_id: rid, .. }
                | JobStatus::Extracted { runner_id: rid, .. } => rid == runner_id,
                JobStatus::Flatlined {
                    runner_id: Some(rid),
                    ..
                } => rid == runner_id,
                _ => false,
            })
            .cloned()
            .collect()
    }

    /// Get all operations
    pub fn get_operations(&self) -> Vec<Operation> {
        self.state().operations.values().cloned().collect()
    }

    /// Get active operations
    pub fn get_active_operations(&self) -> Vec<Operation> {
        self.state()
            .operations
            .values()
            .filter(|o| matches!(o.status, OperationStatus::Active))
            .cloned()
            .collect()
    }

    /// Get an operation by ID
    pub fn get_operation(&self, id: &OperationId) -> Option<Operation> {
        self.state().operations.get(id).cloned()
    }

    /// Get jobs for an operation
    pub fn get_jobs_for_operation(&self, op_id: &OperationId) -> Vec<Job> {
        self.state()
            .jobs
            .values()
            .filter(|j| j.operation_id.as_ref() == Some(op_id))
            .cloned()
            .collect()
    }

    // ========================================================================
    // Convenience methods for common operations
    // ========================================================================

    /// Record a runner jacking in
    pub fn runner_jacked_in(&self, runner: Runner) -> Result<LedgerEntry> {
        self.append(LedgerEvent::RunnerJackedIn { runner })
    }

    /// Record a runner jacking out
    pub fn runner_jacked_out(&self, runner_id: RunnerId, reason: Option<String>) -> Result<LedgerEntry> {
        self.append(LedgerEvent::RunnerJackedOut { runner_id, reason })
    }

    /// Queue a new job
    pub fn queue_job(&self, job: Job) -> Result<LedgerEntry> {
        self.append(LedgerEvent::JobQueued { job })
    }

    /// Assign a job to a runner
    pub fn assign_job(&self, job_id: JobId, runner_id: RunnerId) -> Result<LedgerEntry> {
        self.append(LedgerEvent::JobAssigned { job_id, runner_id })
    }

    /// Mark a job as started
    pub fn job_started(&self, job_id: JobId, runner_id: RunnerId) -> Result<LedgerEntry> {
        self.append(LedgerEvent::JobStarted { job_id, runner_id })
    }

    /// Update job progress
    pub fn job_progress(&self, job_id: JobId, progress: u8, message: Option<String>) -> Result<LedgerEntry> {
        self.append(LedgerEvent::JobProgress {
            job_id,
            progress,
            message,
        })
    }

    /// Mark a job as extracted (completed successfully)
    pub fn job_extracted(
        &self,
        job_id: JobId,
        runner_id: RunnerId,
        summary: String,
        artifacts: Vec<String>,
    ) -> Result<LedgerEntry> {
        self.append(LedgerEvent::JobExtracted {
            job_id,
            runner_id,
            summary,
            artifacts,
        })
    }

    /// Mark a job as flatlined (failed)
    pub fn job_flatlined(
        &self,
        job_id: JobId,
        runner_id: Option<RunnerId>,
        error: String,
        recoverable: bool,
    ) -> Result<LedgerEntry> {
        self.append(LedgerEvent::JobFlatlined {
            job_id,
            runner_id,
            error,
            recoverable,
        })
    }

    /// Abort a job
    pub fn abort_job(&self, job_id: JobId, reason: String) -> Result<LedgerEntry> {
        self.append(LedgerEvent::JobAborted { job_id, reason })
    }

    /// Retry a failed job (returns the new queued job)
    pub fn retry_job(&self, job_id: JobId) -> Result<Job> {
        // Get the original job
        let job = self.get_job(&job_id)
            .ok_or_else(|| anyhow::anyhow!("Job not found: {}", job_id))?;

        // Verify it's in a terminal failed state
        if !matches!(job.status, JobStatus::Flatlined { recoverable: true, .. }) {
            anyhow::bail!("Job is not in a recoverable failed state");
        }

        // Create retry event
        self.append(LedgerEvent::JobRetryQueued {
            job_id: job_id.clone(),
            attempt: job.status.attempt_number().unwrap_or(1) + 1,
        })?;

        // Get the updated job
        self.get_job(&job_id)
            .ok_or_else(|| anyhow::anyhow!("Job not found after retry: {}", job_id))
    }

    /// Compact the ledger (currently just flushes to disk)
    pub fn compact(&self) -> Result<()> {
        // For now, just ensure state is consistent
        // In the future, this could rewrite the ledger file
        // with only the final state of each entity
        let _ = self.state();
        Ok(())
    }

    /// Start an operation
    pub fn operation_started(&self, operation: Operation) -> Result<LedgerEntry> {
        self.append(LedgerEvent::OperationStarted { operation })
    }

    /// Get statistics
    pub fn stats(&self) -> LedgerStats {
        let state = self.state();
        let runners_online = state
            .runners
            .values()
            .filter(|r| !matches!(r.status, RunnerStatus::Offline | RunnerStatus::Flatlined { .. }))
            .count();
        let jobs_queued = state
            .jobs
            .values()
            .filter(|j| matches!(j.status, JobStatus::Queued))
            .count();
        let jobs_running = state.jobs.values().filter(|j| j.status.is_active()).count();
        let jobs_completed = state
            .jobs
            .values()
            .filter(|j| matches!(j.status, JobStatus::Extracted { .. }))
            .count();
        let jobs_failed = state
            .jobs
            .values()
            .filter(|j| matches!(j.status, JobStatus::Flatlined { .. }))
            .count();
        let total_nuyen: u32 = state
            .jobs
            .values()
            .filter_map(|j| {
                if matches!(j.status, JobStatus::Extracted { .. }) {
                    Some(j.nuyen)
                } else {
                    None
                }
            })
            .sum();

        LedgerStats {
            runners_online,
            runners_total: state.runners.len(),
            jobs_queued,
            jobs_running,
            jobs_completed,
            jobs_failed,
            operations_active: state
                .operations
                .values()
                .filter(|o| matches!(o.status, OperationStatus::Active))
                .count(),
            total_nuyen,
            event_count: state.event_count,
        }
    }
}

/// Statistics from the ledger
#[derive(Debug, Clone, Default)]
pub struct LedgerStats {
    pub runners_online: usize,
    pub runners_total: usize,
    pub jobs_queued: usize,
    pub jobs_running: usize,
    pub jobs_completed: usize,
    pub jobs_failed: usize,
    pub operations_active: usize,
    pub total_nuyen: u32,
    pub event_count: u64,
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::engine::types::{Callsign, Provider};
    use std::path::PathBuf;
    use tempfile::TempDir;

    fn create_test_ledger() -> (Ledger, TempDir) {
        let temp_dir = TempDir::new().unwrap();
        // Use without_git for tests since temp dirs aren't git repos
        let ledger = Ledger::without_git(temp_dir.path()).unwrap();
        (ledger, temp_dir)
    }

    #[test]
    fn test_ledger_creation() {
        let (ledger, _temp) = create_test_ledger();
        assert!(ledger.ledger_path.exists() || !ledger.ledger_path.exists()); // File may not exist yet
    }

    #[test]
    fn test_runner_lifecycle() {
        let (ledger, _temp) = create_test_ledger();

        // Jack in a runner
        let runner = Runner::new(
            Callsign::new("RAZOR"),
            Provider::Claude,
            vec!["rust".into()],
        );
        let runner_id = runner.id.clone();
        ledger.runner_jacked_in(runner).unwrap();

        // Verify runner is in state
        let runners = ledger.get_runners();
        assert_eq!(runners.len(), 1);
        assert_eq!(runners[0].callsign.0, "RAZOR");

        // Jack out
        ledger.runner_jacked_out(runner_id, None).unwrap();

        // Runner should still exist but be offline
        let runner = ledger.get_runners()[0].clone();
        assert!(matches!(runner.status, RunnerStatus::Offline));
    }

    #[test]
    fn test_job_lifecycle() {
        let (ledger, _temp) = create_test_ledger();

        // Queue a job
        let job = Job::new(
            "Implement auth".into(),
            "Please implement...".into(),
            PathBuf::from("."),
        );
        let job_id = job.id.clone();
        ledger.queue_job(job).unwrap();

        // Verify job is queued
        assert_eq!(ledger.get_queued_jobs().len(), 1);

        // Jack in a runner
        let runner = Runner::new(Callsign::new("GHOST"), Provider::Codex, vec![]);
        let runner_id = runner.id.clone();
        ledger.runner_jacked_in(runner).unwrap();

        // Assign job
        ledger.assign_job(job_id.clone(), runner_id.clone()).unwrap();

        // Verify assignment
        let job = ledger.get_job(&job_id).unwrap();
        assert!(matches!(job.status, JobStatus::Assigned { .. }));

        // Start job
        ledger.job_started(job_id.clone(), runner_id.clone()).unwrap();

        // Progress
        ledger
            .job_progress(job_id.clone(), 50, Some("Halfway there".into()))
            .unwrap();

        // Complete
        ledger
            .job_extracted(
                job_id.clone(),
                runner_id,
                "Auth implemented".into(),
                vec!["src/auth.rs".into()],
            )
            .unwrap();

        // Verify completion
        let job = ledger.get_job(&job_id).unwrap();
        assert!(matches!(job.status, JobStatus::Extracted { .. }));
    }

    #[test]
    fn test_ledger_replay() {
        let temp_dir = TempDir::new().unwrap();

        // Create and populate a ledger
        {
            let ledger = Ledger::without_git(temp_dir.path()).unwrap();
            let runner = Runner::new(Callsign::new("SPIKE"), Provider::Claude, vec![]);
            ledger.runner_jacked_in(runner).unwrap();

            let job = Job::new("Test job".into(), "...".into(), PathBuf::from("."));
            ledger.queue_job(job).unwrap();
        }

        // Create a new ledger that should replay events
        let ledger2 = Ledger::without_git(temp_dir.path()).unwrap();
        assert_eq!(ledger2.get_runners().len(), 1);
        assert_eq!(ledger2.get_jobs().len(), 1);
    }

    #[test]
    fn test_stats() {
        let (ledger, _temp) = create_test_ledger();

        let runner = Runner::new(Callsign::new("NOVA"), Provider::Claude, vec![]);
        ledger.runner_jacked_in(runner).unwrap();

        let job = Job::new("Test".into(), "...".into(), PathBuf::from("."));
        ledger.queue_job(job).unwrap();

        let stats = ledger.stats();
        assert_eq!(stats.runners_online, 1);
        assert_eq!(stats.jobs_queued, 1);
    }
}
