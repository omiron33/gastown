//! Recovery System
//!
//! Handles crash recovery on startup:
//! - Identifies incomplete jobs
//! - Restores from checkpoints
//! - Marks abandoned work
//! - Requeues recoverable jobs

use std::sync::Arc;

use anyhow::Result;
use chrono::{Duration, Utc};

use crate::engine::types::{Job, JobId, JobStatus, LedgerEvent};
use crate::engine::ledger::Ledger;
use crate::engine::checkpoint::CheckpointManager;

/// Recovery configuration
#[derive(Debug, Clone)]
pub struct RecoveryConfig {
    /// Hours after which a running job is considered stale
    pub stale_threshold_hours: i64,
    /// Whether to auto-requeue recoverable jobs
    pub auto_requeue: bool,
    /// Maximum retry attempts
    pub max_retries: u32,
}

impl Default for RecoveryConfig {
    fn default() -> Self {
        Self {
            stale_threshold_hours: 24,
            auto_requeue: true,
            max_retries: 3,
        }
    }
}

/// Result of recovery analysis
#[derive(Debug, Clone)]
pub struct RecoveryReport {
    /// Jobs that were in progress but are now stale
    pub stale_jobs: Vec<JobId>,
    /// Jobs that were requeued
    pub requeued_jobs: Vec<JobId>,
    /// Jobs that were marked as flatlined
    pub flatlined_jobs: Vec<JobId>,
    /// Jobs recovered from checkpoints
    pub checkpoint_recovered: Vec<(JobId, u32)>,
    /// Runners that were disconnected
    pub disconnected_runners: usize,
}

impl RecoveryReport {
    pub fn is_clean(&self) -> bool {
        self.stale_jobs.is_empty()
            && self.requeued_jobs.is_empty()
            && self.flatlined_jobs.is_empty()
            && self.checkpoint_recovered.is_empty()
    }
}

/// The recovery manager
pub struct RecoveryManager {
    config: RecoveryConfig,
    ledger: Arc<Ledger>,
    checkpoint_manager: Arc<CheckpointManager>,
}

impl RecoveryManager {
    /// Create a new recovery manager
    pub fn new(
        config: RecoveryConfig,
        ledger: Arc<Ledger>,
        checkpoint_manager: Arc<CheckpointManager>,
    ) -> Self {
        Self {
            config,
            ledger,
            checkpoint_manager,
        }
    }

    /// Run recovery analysis and fix issues
    pub fn recover(&self) -> Result<RecoveryReport> {
        let mut report = RecoveryReport {
            stale_jobs: Vec::new(),
            requeued_jobs: Vec::new(),
            flatlined_jobs: Vec::new(),
            checkpoint_recovered: Vec::new(),
            disconnected_runners: 0,
        };

        // Find stale jobs
        let stale_threshold = Utc::now() - Duration::hours(self.config.stale_threshold_hours);
        let jobs = self.ledger.get_jobs();

        for job in jobs {
            match &job.status {
                JobStatus::Running { .. } | JobStatus::Assigned { .. } => {
                    // Check if job is stale
                    if job.updated_at < stale_threshold {
                        report.stale_jobs.push(job.id.clone());
                        self.handle_stale_job(&job, &mut report)?;
                    }
                }
                JobStatus::PendingRetry { attempt, max_attempts } => {
                    if *attempt < *max_attempts && self.config.auto_requeue {
                        // Requeue the job
                        self.ledger.append(LedgerEvent::JobRetryQueued {
                            job_id: job.id.clone(),
                            attempt: attempt + 1,
                        })?;
                        report.requeued_jobs.push(job.id.clone());
                    }
                }
                _ => {}
            }
        }

        // Mark all runners as offline (they need to rejack in)
        let runners = self.ledger.get_runners();
        for runner in &runners {
            if runner.status.is_available() || matches!(runner.status, crate::engine::types::RunnerStatus::Running { .. }) {
                self.ledger.runner_jacked_out(runner.id.clone(), Some("Engine restart".into()))?;
                report.disconnected_runners += 1;
            }
        }

        Ok(report)
    }

    /// Handle a stale job
    fn handle_stale_job(&self, job: &Job, report: &mut RecoveryReport) -> Result<()> {
        // Check for checkpoint
        if let Ok(Some(checkpoint)) = self.checkpoint_manager.load_latest_for_job(&job.id) {
            // We have a checkpoint - job can be resumed
            report.checkpoint_recovered.push((job.id.clone(), checkpoint.step));

            if self.config.auto_requeue && job.attempt < job.max_attempts {
                // Requeue from checkpoint
                self.ledger.append(LedgerEvent::JobRetryQueued {
                    job_id: job.id.clone(),
                    attempt: job.attempt + 1,
                })?;
                report.requeued_jobs.push(job.id.clone());
            }
        } else {
            // No checkpoint - mark as flatlined
            self.ledger.job_flatlined(
                job.id.clone(),
                None,
                "Job stale after engine restart (no checkpoint)".into(),
                job.attempt < job.max_attempts, // Recoverable if under max attempts
            )?;
            report.flatlined_jobs.push(job.id.clone());
        }

        Ok(())
    }

    /// Check if there are any issues that need recovery
    pub fn needs_recovery(&self) -> bool {
        let stale_threshold = Utc::now() - Duration::hours(self.config.stale_threshold_hours);
        let jobs = self.ledger.get_jobs();

        for job in jobs {
            match &job.status {
                JobStatus::Running { .. } | JobStatus::Assigned { .. } => {
                    if job.updated_at < stale_threshold {
                        return true;
                    }
                }
                JobStatus::PendingRetry { .. } => {
                    return true;
                }
                _ => {}
            }
        }

        false
    }

    /// Get list of jobs that can be resumed from checkpoints
    pub fn get_resumable_jobs(&self) -> Result<Vec<(Job, u32)>> {
        let mut resumable = Vec::new();

        for job in self.ledger.get_jobs() {
            if matches!(job.status, JobStatus::Flatlined { recoverable: true, .. }) {
                if let Ok(Some(checkpoint)) = self.checkpoint_manager.load_latest_for_job(&job.id) {
                    resumable.push((job, checkpoint.step));
                }
            }
        }

        Ok(resumable)
    }

    /// Clean up old checkpoints
    pub fn cleanup_checkpoints(&self) -> Result<usize> {
        let result = self.checkpoint_manager.cleanup()?;
        Ok(result.deleted)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;
    use tempfile::TempDir;

    fn create_test_recovery() -> (RecoveryManager, Arc<Ledger>, TempDir) {
        let temp_dir = TempDir::new().unwrap();
        let ledger = Arc::new(Ledger::new(temp_dir.path()).unwrap());
        let checkpoint_manager = Arc::new(CheckpointManager::new(temp_dir.path()).unwrap());

        let recovery = RecoveryManager::new(
            RecoveryConfig::default(),
            ledger.clone(),
            checkpoint_manager,
        );

        (recovery, ledger, temp_dir)
    }

    #[test]
    fn test_clean_recovery() {
        let (recovery, _ledger, _temp) = create_test_recovery();

        let report = recovery.recover().unwrap();
        assert!(report.is_clean());
    }

    #[test]
    fn test_needs_recovery_empty() {
        let (recovery, _ledger, _temp) = create_test_recovery();
        assert!(!recovery.needs_recovery());
    }

    #[test]
    fn test_recovery_with_pending_retry() {
        let (recovery, ledger, _temp) = create_test_recovery();

        // Create a job in pending retry state
        let mut job = Job::new(
            "Test task".into(),
            "...".into(),
            PathBuf::from("."),
        );
        job.status = JobStatus::PendingRetry { attempt: 1, max_attempts: 3 };
        ledger.queue_job(job).unwrap();

        assert!(recovery.needs_recovery());
    }
}
