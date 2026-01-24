use crate::orchestration::ledger::Ledger;
use crate::orchestration::types::{Checkpoint, CheckpointState, WorkStatus, WorkUnit};
use crate::Result;
use chrono::Utc;

/// Recovery options
#[derive(Clone, Debug)]
pub struct RecoveryConfig {
    /// Hours after which running work with no checkpoint is abandoned
    pub stale_threshold_hours: f64,
    /// Whether to auto-resume checkpointed work
    pub auto_resume: bool,
    /// Whether to auto-resume running work (without checkpoint)
    pub auto_resume_running: bool,
}

impl Default for RecoveryConfig {
    fn default() -> Self {
        Self {
            stale_threshold_hours: 24.0,
            auto_resume: true,
            auto_resume_running: false,
        }
    }
}

/// Recovery action to take for a work unit
#[derive(Clone, Debug, PartialEq)]
pub enum RecoveryAction {
    /// Resume from checkpoint
    ResumeFromCheckpoint,
    /// Restart from beginning
    Restart,
    /// Mark as abandoned (too old)
    Abandon,
    /// No action needed
    None,
}

/// Result of recovery analysis for a work unit
#[derive(Clone, Debug)]
pub struct RecoveryResult {
    pub work_id: String,
    pub action: RecoveryAction,
    pub reason: String,
}

/// Analyze a single work unit for recovery
pub fn analyze_work_unit(work: &WorkUnit, config: &RecoveryConfig) -> RecoveryResult {
    let work_id = work.id.clone();

    match work.status {
        WorkStatus::Running => {
            let age = work.age_hours();

            if age > config.stale_threshold_hours {
                RecoveryResult {
                    work_id,
                    action: RecoveryAction::Abandon,
                    reason: format!(
                        "Work running for {:.1}h without checkpoint (threshold: {:.1}h)",
                        age, config.stale_threshold_hours
                    ),
                }
            } else if work.has_checkpoint() && config.auto_resume {
                RecoveryResult {
                    work_id,
                    action: RecoveryAction::ResumeFromCheckpoint,
                    reason: "Running work has checkpoint, will resume".to_string(),
                }
            } else if config.auto_resume_running {
                RecoveryResult {
                    work_id,
                    action: RecoveryAction::Restart,
                    reason: "Running work without checkpoint, will restart".to_string(),
                }
            } else {
                RecoveryResult {
                    work_id,
                    action: RecoveryAction::None,
                    reason: "Running work without checkpoint, manual intervention needed".to_string(),
                }
            }
        }

        WorkStatus::Checkpointed => {
            if config.auto_resume {
                RecoveryResult {
                    work_id,
                    action: RecoveryAction::ResumeFromCheckpoint,
                    reason: "Checkpointed work will resume".to_string(),
                }
            } else {
                RecoveryResult {
                    work_id,
                    action: RecoveryAction::None,
                    reason: "Checkpointed work waiting for manual resume".to_string(),
                }
            }
        }

        WorkStatus::Queued => {
            // Queued work doesn't need recovery, it needs dispatch
            RecoveryResult {
                work_id,
                action: RecoveryAction::None,
                reason: "Queued work ready for dispatch".to_string(),
            }
        }

        _ => {
            // Terminal states don't need recovery
            RecoveryResult {
                work_id,
                action: RecoveryAction::None,
                reason: format!("Work in terminal state: {:?}", work.status),
            }
        }
    }
}

/// Perform recovery analysis on all incomplete work
pub fn analyze_ledger(ledger: &Ledger, config: &RecoveryConfig) -> Result<Vec<RecoveryResult>> {
    let incomplete = ledger.get_incomplete()?;

    let results: Vec<RecoveryResult> = incomplete
        .iter()
        .map(|work| analyze_work_unit(work, config))
        .collect();

    Ok(results)
}

/// Execute recovery for a single work unit
pub fn execute_recovery(
    ledger: &Ledger,
    work_id: &str,
    action: RecoveryAction,
) -> Result<Option<WorkUnit>> {
    let work = ledger.get(work_id)?;

    let mut work = match work {
        Some(w) => w,
        None => return Err(format!("Work unit not found: {}", work_id)),
    };

    match action {
        RecoveryAction::Abandon => {
            work.mark_abandoned();
            ledger.update(&work)?;
            Ok(Some(work))
        }

        RecoveryAction::Restart => {
            // Reset to queued state for re-dispatch
            work.status = WorkStatus::Queued;
            work.checkpoint = None;
            work.started_at = None;
            ledger.update(&work)?;
            Ok(Some(work))
        }

        RecoveryAction::ResumeFromCheckpoint => {
            // Keep current state, will be resumed by dispatcher
            Ok(Some(work))
        }

        RecoveryAction::None => {
            Ok(None)
        }
    }
}

/// Perform full recovery pass on startup
pub fn recover_on_startup(ledger: &Ledger, config: &RecoveryConfig) -> Result<RecoverySummary> {
    let results = analyze_ledger(ledger, config)?;

    let mut summary = RecoverySummary::default();

    for result in results {
        match result.action {
            RecoveryAction::Abandon => {
                execute_recovery(ledger, &result.work_id, result.action)?;
                summary.abandoned += 1;
            }
            RecoveryAction::Restart => {
                execute_recovery(ledger, &result.work_id, result.action)?;
                summary.restarted += 1;
            }
            RecoveryAction::ResumeFromCheckpoint => {
                summary.to_resume.push(result.work_id);
            }
            RecoveryAction::None => {
                summary.unchanged += 1;
            }
        }
    }

    Ok(summary)
}

/// Summary of recovery operations
#[derive(Clone, Debug, Default)]
pub struct RecoverySummary {
    pub abandoned: usize,
    pub restarted: usize,
    pub to_resume: Vec<String>,
    pub unchanged: usize,
}

impl RecoverySummary {
    pub fn total_actions(&self) -> usize {
        self.abandoned + self.restarted + self.to_resume.len()
    }

    pub fn has_work_to_resume(&self) -> bool {
        !self.to_resume.is_empty()
    }
}

/// Create a checkpoint from current agent state
pub fn create_checkpoint(step: u32, progress: f32, files: Vec<String>, context: Option<String>) -> Checkpoint {
    Checkpoint {
        step,
        progress,
        state: CheckpointState {
            files_modified: files,
            last_output: None,
            context_summary: context,
        },
        checkpoint_at: Utc::now(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::orchestration::types::WorkUnit;
    use tempfile::TempDir;

    fn create_test_ledger() -> (Ledger, TempDir) {
        let temp_dir = TempDir::new().unwrap();
        let ledger = Ledger::new(temp_dir.path()).unwrap();
        (ledger, temp_dir)
    }

    #[test]
    fn test_analyze_queued_work() {
        let work = WorkUnit::new_agent_run("claude", "/repo", None);
        let config = RecoveryConfig::default();

        let result = analyze_work_unit(&work, &config);
        assert_eq!(result.action, RecoveryAction::None);
    }

    #[test]
    fn test_analyze_running_with_checkpoint() {
        let mut work = WorkUnit::new_agent_run("claude", "/repo", None);
        work.mark_running();
        work.checkpoint = Some(create_checkpoint(1, 0.5, vec![], None));

        let config = RecoveryConfig::default();
        let result = analyze_work_unit(&work, &config);

        assert_eq!(result.action, RecoveryAction::ResumeFromCheckpoint);
    }

    #[test]
    fn test_analyze_running_without_checkpoint() {
        let mut work = WorkUnit::new_agent_run("claude", "/repo", None);
        work.mark_running();

        let config = RecoveryConfig {
            auto_resume_running: false,
            ..Default::default()
        };
        let result = analyze_work_unit(&work, &config);

        assert_eq!(result.action, RecoveryAction::None);
    }

    #[test]
    fn test_analyze_running_auto_restart() {
        let mut work = WorkUnit::new_agent_run("claude", "/repo", None);
        work.mark_running();

        let config = RecoveryConfig {
            auto_resume_running: true,
            ..Default::default()
        };
        let result = analyze_work_unit(&work, &config);

        assert_eq!(result.action, RecoveryAction::Restart);
    }

    #[test]
    fn test_analyze_checkpointed() {
        let mut work = WorkUnit::new_agent_run("claude", "/repo", None);
        work.mark_checkpointed(create_checkpoint(2, 0.7, vec![], Some("context".to_string())));

        let config = RecoveryConfig::default();
        let result = analyze_work_unit(&work, &config);

        assert_eq!(result.action, RecoveryAction::ResumeFromCheckpoint);
    }

    #[test]
    fn test_analyze_done_work() {
        let mut work = WorkUnit::new_agent_run("claude", "/repo", None);
        work.mark_done();

        let config = RecoveryConfig::default();
        let result = analyze_work_unit(&work, &config);

        assert_eq!(result.action, RecoveryAction::None);
    }

    #[test]
    fn test_execute_abandon() {
        let (ledger, _temp) = create_test_ledger();

        let mut work = WorkUnit::new_agent_run("claude", "/repo", None);
        work.mark_running();
        ledger.append(&work).unwrap();

        let result = execute_recovery(&ledger, &work.id, RecoveryAction::Abandon).unwrap();
        assert!(result.is_some());

        let updated = ledger.get(&work.id).unwrap().unwrap();
        assert_eq!(updated.status, WorkStatus::Abandoned);
    }

    #[test]
    fn test_execute_restart() {
        let (ledger, _temp) = create_test_ledger();

        let mut work = WorkUnit::new_agent_run("claude", "/repo", None);
        work.mark_running();
        work.checkpoint = Some(create_checkpoint(1, 0.5, vec![], None));
        ledger.append(&work).unwrap();

        let result = execute_recovery(&ledger, &work.id, RecoveryAction::Restart).unwrap();
        assert!(result.is_some());

        let updated = ledger.get(&work.id).unwrap().unwrap();
        assert_eq!(updated.status, WorkStatus::Queued);
        assert!(updated.checkpoint.is_none());
    }

    #[test]
    fn test_recovery_summary() {
        let summary = RecoverySummary {
            abandoned: 1,
            restarted: 2,
            to_resume: vec!["id1".to_string(), "id2".to_string()],
            unchanged: 3,
        };

        assert_eq!(summary.total_actions(), 5);
        assert!(summary.has_work_to_resume());
    }

    #[test]
    fn test_create_checkpoint() {
        let checkpoint = create_checkpoint(
            5,
            0.75,
            vec!["file1.rs".to_string(), "file2.rs".to_string()],
            Some("Working on auth module".to_string()),
        );

        assert_eq!(checkpoint.step, 5);
        assert_eq!(checkpoint.progress, 0.75);
        assert_eq!(checkpoint.state.files_modified.len(), 2);
        assert_eq!(checkpoint.state.context_summary, Some("Working on auth module".to_string()));
    }
}
