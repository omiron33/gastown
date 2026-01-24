//! Checkpoint Manager for the Cipherphall Engine
//!
//! Checkpoints (Data Caches) enable crash recovery by periodically saving
//! the state of running jobs. If a runner crashes, the job can be resumed
//! from the last checkpoint instead of starting over.
//!
//! Directory: `.grid/checkpoints/`

use std::fs::{self, File};
use std::io::{BufReader, BufWriter};
use std::path::{Path, PathBuf};

use anyhow::{Context, Result};
use chrono::{Duration, Utc};

use super::types::{Checkpoint, CheckpointId, JobId};

/// Manager for checkpoint files (Data Caches)
pub struct CheckpointManager {
    /// Directory for checkpoint files
    checkpoints_dir: PathBuf,
    /// How long to keep completed checkpoints before cleanup
    retention_hours: i64,
}

impl CheckpointManager {
    /// Create a new checkpoint manager
    pub fn new(grid_dir: &Path) -> Result<Self> {
        let checkpoints_dir = grid_dir.join("checkpoints");
        fs::create_dir_all(&checkpoints_dir)
            .with_context(|| format!("Failed to create checkpoints directory: {:?}", checkpoints_dir))?;

        Ok(Self {
            checkpoints_dir,
            retention_hours: 24, // Keep for 24 hours by default
        })
    }

    /// Set the retention period for checkpoints
    pub fn with_retention_hours(mut self, hours: i64) -> Self {
        self.retention_hours = hours;
        self
    }

    /// Get the path for a checkpoint file
    fn checkpoint_path(&self, id: &CheckpointId) -> PathBuf {
        self.checkpoints_dir.join(format!("{}.json", id.0))
    }

    /// Save a checkpoint
    pub fn save(&self, checkpoint: &Checkpoint) -> Result<PathBuf> {
        let path = self.checkpoint_path(&checkpoint.id);

        // Write to temp file first, then rename (atomic)
        let temp_path = path.with_extension("json.tmp");

        let file = File::create(&temp_path)
            .with_context(|| format!("Failed to create checkpoint file: {:?}", temp_path))?;
        let writer = BufWriter::new(file);

        serde_json::to_writer_pretty(writer, checkpoint)
            .with_context(|| "Failed to serialize checkpoint")?;

        // Atomic rename
        fs::rename(&temp_path, &path)
            .with_context(|| format!("Failed to rename checkpoint: {:?} -> {:?}", temp_path, path))?;

        Ok(path)
    }

    /// Load a checkpoint by ID
    pub fn load(&self, id: &CheckpointId) -> Result<Option<Checkpoint>> {
        let path = self.checkpoint_path(id);

        if !path.exists() {
            return Ok(None);
        }

        let file = File::open(&path)
            .with_context(|| format!("Failed to open checkpoint: {:?}", path))?;
        let reader = BufReader::new(file);

        let checkpoint: Checkpoint = serde_json::from_reader(reader)
            .with_context(|| format!("Failed to parse checkpoint: {:?}", path))?;

        Ok(Some(checkpoint))
    }

    /// Load the latest checkpoint for a job
    pub fn load_latest_for_job(&self, job_id: &JobId) -> Result<Option<Checkpoint>> {
        let prefix = format!("{}-step", job_id.0);
        let mut latest: Option<Checkpoint> = None;
        let mut latest_step = 0;

        for entry in fs::read_dir(&self.checkpoints_dir)? {
            let entry = entry?;
            let file_name = entry.file_name();
            let name = file_name.to_string_lossy();

            if name.starts_with(&prefix) && name.ends_with(".json") {
                // Extract step number
                let step_str = name
                    .strip_prefix(&prefix)
                    .and_then(|s| s.strip_suffix(".json"))
                    .unwrap_or("0");

                if let Ok(step) = step_str.parse::<u32>() {
                    if step >= latest_step {
                        let checkpoint_id = CheckpointId::new(job_id, step);
                        if let Ok(Some(checkpoint)) = self.load(&checkpoint_id) {
                            latest = Some(checkpoint);
                            latest_step = step;
                        }
                    }
                }
            }
        }

        Ok(latest)
    }

    /// List all checkpoints for a job
    pub fn list_for_job(&self, job_id: &JobId) -> Result<Vec<Checkpoint>> {
        let prefix = format!("{}-step", job_id.0);
        let mut checkpoints = Vec::new();

        for entry in fs::read_dir(&self.checkpoints_dir)? {
            let entry = entry?;
            let file_name = entry.file_name();
            let name = file_name.to_string_lossy();

            if name.starts_with(&prefix) && name.ends_with(".json") {
                let path = entry.path();
                let file = File::open(&path)?;
                let reader = BufReader::new(file);

                if let Ok(checkpoint) = serde_json::from_reader::<_, Checkpoint>(reader) {
                    checkpoints.push(checkpoint);
                }
            }
        }

        // Sort by step
        checkpoints.sort_by_key(|c| c.step);

        Ok(checkpoints)
    }

    /// Delete a checkpoint
    pub fn delete(&self, id: &CheckpointId) -> Result<()> {
        let path = self.checkpoint_path(id);

        if path.exists() {
            fs::remove_file(&path)
                .with_context(|| format!("Failed to delete checkpoint: {:?}", path))?;
        }

        Ok(())
    }

    /// Delete all checkpoints for a job
    pub fn delete_for_job(&self, job_id: &JobId) -> Result<usize> {
        let checkpoints = self.list_for_job(job_id)?;
        let count = checkpoints.len();

        for checkpoint in checkpoints {
            self.delete(&checkpoint.id)?;
        }

        Ok(count)
    }

    /// Clean up old checkpoints (older than retention period)
    pub fn cleanup(&self) -> Result<CleanupResult> {
        let cutoff = Utc::now() - Duration::hours(self.retention_hours);
        let mut deleted = 0;
        let mut kept = 0;
        let mut errors = 0;

        for entry in fs::read_dir(&self.checkpoints_dir)? {
            let entry = entry?;
            if !entry.path().extension().map(|e| e == "json").unwrap_or(false) {
                continue;
            }

            // Try to load and check timestamp
            let file = match File::open(entry.path()) {
                Ok(f) => f,
                Err(_) => {
                    errors += 1;
                    continue;
                }
            };
            let reader = BufReader::new(file);

            match serde_json::from_reader::<_, Checkpoint>(reader) {
                Ok(checkpoint) => {
                    if checkpoint.created_at < cutoff {
                        if fs::remove_file(entry.path()).is_ok() {
                            deleted += 1;
                        } else {
                            errors += 1;
                        }
                    } else {
                        kept += 1;
                    }
                }
                Err(_) => {
                    errors += 1;
                }
            }
        }

        Ok(CleanupResult {
            deleted,
            kept,
            errors,
        })
    }

    /// Get total size of checkpoints directory
    pub fn total_size(&self) -> Result<u64> {
        let mut total = 0;

        for entry in fs::read_dir(&self.checkpoints_dir)? {
            let entry = entry?;
            if let Ok(metadata) = entry.metadata() {
                total += metadata.len();
            }
        }

        Ok(total)
    }

    /// Get checkpoint count
    pub fn count(&self) -> Result<usize> {
        let count = fs::read_dir(&self.checkpoints_dir)?
            .filter_map(|e| e.ok())
            .filter(|e| {
                e.path()
                    .extension()
                    .map(|ext| ext == "json")
                    .unwrap_or(false)
            })
            .count();

        Ok(count)
    }
}

/// Result of cleanup operation
#[derive(Debug, Clone)]
pub struct CleanupResult {
    pub deleted: usize,
    pub kept: usize,
    pub errors: usize,
}

/// Builder for creating checkpoints incrementally
pub struct CheckpointBuilder {
    job_id: JobId,
    step: u32,
    total_steps: Option<u32>,
    state: serde_json::Value,
    summary: String,
    artifacts: Vec<String>,
}

impl CheckpointBuilder {
    /// Create a new checkpoint builder
    pub fn new(job_id: JobId, step: u32) -> Self {
        Self {
            job_id,
            step,
            total_steps: None,
            state: serde_json::Value::Null,
            summary: String::new(),
            artifacts: Vec::new(),
        }
    }

    /// Set total steps
    pub fn total_steps(mut self, total: u32) -> Self {
        self.total_steps = Some(total);
        self
    }

    /// Set state data
    pub fn state(mut self, state: serde_json::Value) -> Self {
        self.state = state;
        self
    }

    /// Set summary
    pub fn summary(mut self, summary: impl Into<String>) -> Self {
        self.summary = summary.into();
        self
    }

    /// Add an artifact
    pub fn artifact(mut self, artifact: impl Into<String>) -> Self {
        self.artifacts.push(artifact.into());
        self
    }

    /// Add multiple artifacts
    pub fn artifacts(mut self, artifacts: impl IntoIterator<Item = impl Into<String>>) -> Self {
        self.artifacts.extend(artifacts.into_iter().map(Into::into));
        self
    }

    /// Build the checkpoint
    pub fn build(self) -> Checkpoint {
        let mut checkpoint = Checkpoint::new(self.job_id, self.step, self.state, self.summary)
            .with_artifacts(self.artifacts);

        if let Some(total) = self.total_steps {
            checkpoint = checkpoint.with_total_steps(total);
        }

        checkpoint
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use tempfile::TempDir;

    fn create_test_manager() -> (CheckpointManager, TempDir) {
        let temp_dir = TempDir::new().unwrap();
        let manager = CheckpointManager::new(temp_dir.path()).unwrap();
        (manager, temp_dir)
    }

    #[test]
    fn test_save_and_load() {
        let (manager, _temp) = create_test_manager();

        let job_id = JobId::from_str("job-test123");
        let checkpoint = CheckpointBuilder::new(job_id.clone(), 1)
            .state(json!({"progress": "halfway"}))
            .summary("Completed first step")
            .artifact("src/main.rs")
            .build();

        // Save
        let path = manager.save(&checkpoint).unwrap();
        assert!(path.exists());

        // Load
        let loaded = manager.load(&checkpoint.id).unwrap().unwrap();
        assert_eq!(loaded.job_id, job_id);
        assert_eq!(loaded.step, 1);
        assert_eq!(loaded.summary, "Completed first step");
        assert_eq!(loaded.artifacts, vec!["src/main.rs"]);
    }

    #[test]
    fn test_load_nonexistent() {
        let (manager, _temp) = create_test_manager();

        let id = CheckpointId::new(&JobId::from_str("nonexistent"), 1);
        let result = manager.load(&id).unwrap();
        assert!(result.is_none());
    }

    #[test]
    fn test_load_latest_for_job() {
        let (manager, _temp) = create_test_manager();

        let job_id = JobId::from_str("job-abc");

        // Create multiple checkpoints
        for step in 1..=5 {
            let checkpoint = CheckpointBuilder::new(job_id.clone(), step)
                .summary(format!("Step {}", step))
                .build();
            manager.save(&checkpoint).unwrap();
        }

        // Load latest
        let latest = manager.load_latest_for_job(&job_id).unwrap().unwrap();
        assert_eq!(latest.step, 5);
        assert_eq!(latest.summary, "Step 5");
    }

    #[test]
    fn test_list_for_job() {
        let (manager, _temp) = create_test_manager();

        let job_id = JobId::from_str("job-list-test");

        // Create checkpoints
        for step in [1, 3, 2, 5, 4] {
            // Out of order
            let checkpoint = CheckpointBuilder::new(job_id.clone(), step).build();
            manager.save(&checkpoint).unwrap();
        }

        // List (should be sorted)
        let list = manager.list_for_job(&job_id).unwrap();
        assert_eq!(list.len(), 5);
        assert_eq!(list[0].step, 1);
        assert_eq!(list[4].step, 5);
    }

    #[test]
    fn test_delete() {
        let (manager, _temp) = create_test_manager();

        let job_id = JobId::from_str("job-del");
        let checkpoint = CheckpointBuilder::new(job_id.clone(), 1).build();

        manager.save(&checkpoint).unwrap();
        assert!(manager.load(&checkpoint.id).unwrap().is_some());

        manager.delete(&checkpoint.id).unwrap();
        assert!(manager.load(&checkpoint.id).unwrap().is_none());
    }

    #[test]
    fn test_delete_for_job() {
        let (manager, _temp) = create_test_manager();

        let job_id = JobId::from_str("job-del-all");

        // Create multiple checkpoints
        for step in 1..=3 {
            let checkpoint = CheckpointBuilder::new(job_id.clone(), step).build();
            manager.save(&checkpoint).unwrap();
        }

        assert_eq!(manager.list_for_job(&job_id).unwrap().len(), 3);

        let deleted = manager.delete_for_job(&job_id).unwrap();
        assert_eq!(deleted, 3);
        assert_eq!(manager.list_for_job(&job_id).unwrap().len(), 0);
    }

    #[test]
    fn test_checkpoint_builder() {
        let job_id = JobId::from_str("job-builder");

        let checkpoint = CheckpointBuilder::new(job_id.clone(), 3)
            .total_steps(10)
            .state(json!({"key": "value"}))
            .summary("Progress summary")
            .artifact("file1.rs")
            .artifact("file2.rs")
            .build();

        assert_eq!(checkpoint.job_id, job_id);
        assert_eq!(checkpoint.step, 3);
        assert_eq!(checkpoint.total_steps, Some(10));
        assert_eq!(checkpoint.summary, "Progress summary");
        assert_eq!(checkpoint.artifacts.len(), 2);
    }

    #[test]
    fn test_count_and_size() {
        let (manager, _temp) = create_test_manager();

        assert_eq!(manager.count().unwrap(), 0);

        let job_id = JobId::from_str("job-count");
        for step in 1..=3 {
            let checkpoint = CheckpointBuilder::new(job_id.clone(), step)
                .state(json!({"data": "x".repeat(100)}))
                .build();
            manager.save(&checkpoint).unwrap();
        }

        assert_eq!(manager.count().unwrap(), 3);
        assert!(manager.total_size().unwrap() > 0);
    }
}
