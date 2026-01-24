//! Job Dispatcher
//!
//! The dispatcher takes jobs from the queue and assigns them to available runners.
//! It handles spawning CLI processes, streaming output, and detecting completion.

use std::path::PathBuf;
use std::sync::{Arc, atomic::{AtomicBool, Ordering}};
use std::time::Duration;

use anyhow::Result;
use tokio::sync::{mpsc, RwLock};
use serde_json::json;

use crate::engine::types::{Job, JobId, RunnerId};
use crate::engine::ledger::Ledger;
use crate::engine::checkpoint::CheckpointManager;
use crate::provider::{Provider, ProviderResult};
use crate::provider::traits::OutputLine;
use crate::plan::{PromptBuilder, PromptContext};

/// Events emitted by the dispatcher
#[derive(Debug, Clone)]
pub enum DispatchEvent {
    /// Job has been assigned to a runner
    JobAssigned { job_id: JobId, runner_id: RunnerId },
    /// Job has started executing
    JobStarted { job_id: JobId },
    /// Job progress update
    JobProgress { job_id: JobId, progress: u8, message: Option<String> },
    /// Job completed successfully (Extracted)
    JobExtracted { job_id: JobId, summary: String },
    /// Job failed (Flatlined)
    JobFlatlined { job_id: JobId, error: String },
    /// Checkpoint saved
    CheckpointSaved { job_id: JobId, step: u32 },
    /// Output line from provider
    OutputLine { job_id: JobId, line: OutputLine },
}

#[derive(Debug, Clone, Default)]
struct CheckpointSnapshot {
    step: u32,
    last_message: Option<String>,
    last_output: Option<String>,
}

/// Dispatcher configuration
#[derive(Debug, Clone)]
pub struct DispatcherConfig {
    /// Interval between automatic checkpoints
    pub checkpoint_interval: Duration,
}

impl Default for DispatcherConfig {
    fn default() -> Self {
        Self {
            checkpoint_interval: Duration::from_secs(30),
        }
    }
}

/// The dispatcher manages job execution
pub struct Dispatcher {
    /// The ledger for recording events
    ledger: Arc<Ledger>,
    /// Checkpoint manager
    checkpoint_manager: Arc<CheckpointManager>,
    /// Working directory
    working_dir: PathBuf,
    /// Event sender
    event_tx: Option<mpsc::Sender<DispatchEvent>>,
    /// Configuration
    config: DispatcherConfig,
}

impl Dispatcher {
    /// Create a new dispatcher
    pub fn new(
        ledger: Arc<Ledger>,
        checkpoint_manager: Arc<CheckpointManager>,
        working_dir: PathBuf,
    ) -> Self {
        Self {
            ledger,
            checkpoint_manager,
            working_dir,
            event_tx: None,
            config: DispatcherConfig::default(),
        }
    }

    /// Set the event sender for dispatch events
    pub fn with_event_sender(mut self, tx: mpsc::Sender<DispatchEvent>) -> Self {
        self.event_tx = Some(tx);
        self
    }

    /// Set dispatcher configuration
    pub fn with_config(mut self, config: DispatcherConfig) -> Self {
        self.config = config;
        self
    }

    /// Emit an event
    async fn emit(&self, event: DispatchEvent) {
        if let Some(tx) = &self.event_tx {
            let _ = tx.send(event).await;
        }
    }

    /// Dispatch a job to a provider
    pub async fn dispatch(
        &self,
        job: &Job,
        runner_id: &RunnerId,
        provider: &dyn Provider,
    ) -> Result<ProviderResult> {
        // Record assignment
        self.ledger.assign_job(job.id.clone(), runner_id.clone())?;
        self.emit(DispatchEvent::JobAssigned {
            job_id: job.id.clone(),
            runner_id: runner_id.clone(),
        }).await;

        // Record job start
        self.ledger.job_started(job.id.clone(), runner_id.clone())?;
        self.emit(DispatchEvent::JobStarted {
            job_id: job.id.clone(),
        }).await;

        // Build the prompt if not already provided
        let prompt = if job.prompt.is_empty() {
            self.build_prompt(&job.task_text)
        } else {
            job.prompt.clone()
        };

        // Spawn the provider to stream output
        let process = provider.spawn(&prompt).await?;
        let (mut output_rx, result_handle) = process.stream_output();

        // Track output for checkpointing
        let snapshot = Arc::new(RwLock::new(CheckpointSnapshot::default()));
        let done = Arc::new(AtomicBool::new(false));

        // Stream output lines to event channel
        let output_snapshot = snapshot.clone();
        let output_done = done.clone();
        let output_job_id = job.id.clone();
        let output_event_tx = self.event_tx.clone();
        let output_task = tokio::spawn(async move {
            while let Some(line) = output_rx.recv().await {
                match &line {
                    OutputLine::Stdout(text) | OutputLine::Stderr(text) => {
                        let mut snapshot = output_snapshot.write().await;
                        snapshot.step = snapshot.step.saturating_add(1);
                        snapshot.last_message = Some(text.clone());
                        snapshot.last_output = Some(text.clone());
                    }
                    OutputLine::Exit(_) => {
                        output_done.store(true, Ordering::SeqCst);
                    }
                }

                if let Some(tx) = &output_event_tx {
                    let _ = tx.send(DispatchEvent::OutputLine {
                        job_id: output_job_id.clone(),
                        line: line.clone(),
                    }).await;
                }
            }
        });

        // Periodic checkpointing
        let checkpoint_interval = self.config.checkpoint_interval;
        let checkpoint_snapshot = snapshot.clone();
        let checkpoint_done = done.clone();
        let checkpoint_ledger = self.ledger.clone();
        let checkpoint_manager = self.checkpoint_manager.clone();
        let checkpoint_job_id = job.id.clone();
        let checkpoint_event_tx = self.event_tx.clone();
        let checkpoint_task = tokio::spawn(async move {
            if checkpoint_interval.is_zero() {
                return;
            }

            let mut ticker = tokio::time::interval(checkpoint_interval);
            let mut last_saved_step = 0;

            loop {
                ticker.tick().await;
                if checkpoint_done.load(Ordering::SeqCst) {
                    break;
                }

                let snapshot = checkpoint_snapshot.read().await;
                if snapshot.step == 0 || snapshot.step == last_saved_step {
                    continue;
                }

                let state = json!({
                    "last_output": snapshot.last_output,
                    "step": snapshot.step,
                });
                let summary = snapshot
                    .last_message
                    .clone()
                    .unwrap_or_else(|| "Job running".to_string());
                let step = snapshot.step;
                drop(snapshot);

                let _ = record_checkpoint(
                    checkpoint_ledger.clone(),
                    checkpoint_manager.clone(),
                    checkpoint_event_tx.clone(),
                    checkpoint_job_id.clone(),
                    step,
                    state,
                    summary,
                ).await;
                last_saved_step = step;
            }
        });

        // Wait for completion
        let result = result_handle.await?;
        done.store(true, Ordering::SeqCst);
        let _ = output_task.await;
        let _ = checkpoint_task.await;

        // Record completion
        if result.success {
            let summary = extract_summary(&result.stdout);
            let artifacts = extract_artifacts(&result.stdout);

            self.ledger.job_extracted(
                job.id.clone(),
                runner_id.clone(),
                summary.clone(),
                artifacts,
            )?;

            self.emit(DispatchEvent::JobExtracted {
                job_id: job.id.clone(),
                summary,
            }).await;
        } else {
            let error = result.error.clone().unwrap_or_else(|| "Unknown error".to_string());

            self.ledger.job_flatlined(
                job.id.clone(),
                Some(runner_id.clone()),
                error.clone(),
                true, // Generally recoverable
            )?;

            self.emit(DispatchEvent::JobFlatlined {
                job_id: job.id.clone(),
                error,
            }).await;
        }

        Ok(result)
    }

    /// Build a prompt for a task
    fn build_prompt(&self, task_text: &str) -> String {
        let context = PromptContext::new(self.working_dir.to_string_lossy())
            .load_instructions_from_dir(&self.working_dir);

        let builder = PromptBuilder::new(context);
        builder.build_simple_prompt(task_text)
    }

    /// Update job progress
    pub async fn update_progress(&self, job_id: &JobId, progress: u8, message: Option<String>) -> Result<()> {
        self.ledger.job_progress(job_id.clone(), progress, message.clone())?;

        self.emit(DispatchEvent::JobProgress {
            job_id: job_id.clone(),
            progress,
            message,
        }).await;

        Ok(())
    }

    /// Save a checkpoint for a job
    pub async fn save_checkpoint(
        &self,
        job_id: &JobId,
        step: u32,
        state: serde_json::Value,
        summary: &str,
    ) -> Result<()> {
        record_checkpoint(
            self.ledger.clone(),
            self.checkpoint_manager.clone(),
            self.event_tx.clone(),
            job_id.clone(),
            step,
            state,
            summary.to_string(),
        ).await
    }

    /// Get the next job from the queue
    pub fn get_next_job(&self) -> Option<Job> {
        let jobs = self.ledger.get_queued_jobs();
        jobs.into_iter().next()
    }

    /// Check if there are jobs in the queue
    pub fn has_queued_jobs(&self) -> bool {
        !self.ledger.get_queued_jobs().is_empty()
    }
}

async fn record_checkpoint(
    ledger: Arc<Ledger>,
    checkpoint_manager: Arc<CheckpointManager>,
    event_tx: Option<mpsc::Sender<DispatchEvent>>,
    job_id: JobId,
    step: u32,
    state: serde_json::Value,
    summary: String,
) -> Result<()> {
    use crate::engine::checkpoint::CheckpointBuilder;

    let checkpoint = CheckpointBuilder::new(job_id.clone(), step)
        .state(state)
        .summary(&summary)
        .build();

    checkpoint_manager.save(&checkpoint)?;

    // Record in ledger
    ledger.append(crate::engine::types::LedgerEvent::CheckpointSaved {
        checkpoint,
    })?;

    if let Some(tx) = event_tx {
        let _ = tx.send(DispatchEvent::CheckpointSaved {
            job_id,
            step,
        }).await;
    }

    Ok(())
}

/// Extract a summary from provider output
fn extract_summary(output: &str) -> String {
    // Try to find a summary in the output
    // Look for common patterns like "Summary:", "Done:", etc.
    let lines: Vec<&str> = output.lines().collect();

    // Take the last few non-empty lines as summary
    let summary_lines: Vec<&str> = lines
        .iter()
        .rev()
        .filter(|l| !l.trim().is_empty())
        .take(3)
        .copied()
        .collect();

    if summary_lines.is_empty() {
        "Task completed".to_string()
    } else {
        summary_lines.into_iter().rev().collect::<Vec<_>>().join("\n")
    }
}

/// Extract artifact paths from provider output
fn extract_artifacts(output: &str) -> Vec<String> {
    let mut artifacts = Vec::new();

    // Look for file paths in the output
    // Common patterns: "Created src/foo.rs", "Modified: file.ts", etc.
    for line in output.lines() {
        let lower = line.to_lowercase();
        if lower.contains("created") || lower.contains("modified") || lower.contains("wrote") {
            // Extract path-like strings
            for word in line.split_whitespace() {
                if word.contains('/') || word.contains('.') {
                    let clean = word.trim_matches(|c: char| !c.is_alphanumeric() && c != '/' && c != '.' && c != '_' && c != '-');
                    if !clean.is_empty() && clean.len() > 2 {
                        artifacts.push(clean.to_string());
                    }
                }
            }
        }
    }

    artifacts
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_extract_summary() {
        let output = "Working on task...\n\nDone! Created the file.\nTask completed successfully.";
        let summary = extract_summary(output);
        assert!(summary.contains("Task completed"));
    }

    #[test]
    fn test_extract_artifacts() {
        let output = "Created src/main.rs\nModified: lib/utils.ts\nWrote config.json";
        let artifacts = extract_artifacts(output);
        assert!(artifacts.contains(&"src/main.rs".to_string()));
    }

    #[test]
    fn test_extract_summary_empty() {
        let output = "";
        let summary = extract_summary(output);
        assert_eq!(summary, "Task completed");
    }
}
