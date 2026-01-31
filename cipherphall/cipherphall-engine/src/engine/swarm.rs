//! Swarm - Parallel Execution Manager
//!
//! The swarm manages multiple runners executing jobs in parallel.
//! It handles work distribution, load balancing, and concurrency limits.

use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;

use anyhow::Result;
use tokio::sync::{mpsc, RwLock, Semaphore};
use tokio::task::JoinHandle;

use crate::engine::types::{Job, JobId, Runner, RunnerId, RunnerStatus};
use crate::engine::ledger::Ledger;
use crate::engine::checkpoint::CheckpointManager;
use crate::engine::dispatcher::{Dispatcher, DispatchEvent};
use crate::provider::{Provider, create_provider};

/// Swarm configuration
#[derive(Debug, Clone)]
pub struct SwarmConfig {
    /// Maximum concurrent runners
    pub max_concurrent: usize,
    /// Interval between queue checks (ms)
    pub poll_interval_ms: u64,
    /// Whether to auto-assign jobs
    pub auto_assign: bool,
}

impl Default for SwarmConfig {
    fn default() -> Self {
        Self {
            max_concurrent: 5,
            poll_interval_ms: 1000,
            auto_assign: true,
        }
    }
}

/// A runner slot in the swarm
struct RunnerSlot {
    runner: Runner,
    provider: Arc<dyn Provider>,
    handle: Option<JoinHandle<()>>,
}

/// The swarm manages parallel job execution
pub struct Swarm {
    /// Configuration
    config: SwarmConfig,
    /// The ledger
    ledger: Arc<Ledger>,
    /// Checkpoint manager
    checkpoint_manager: Arc<CheckpointManager>,
    /// Working directory
    working_dir: PathBuf,
    /// Active runners
    runners: Arc<RwLock<HashMap<RunnerId, RunnerSlot>>>,
    /// Runner order for round-robin assignment
    runner_order: Arc<RwLock<Vec<RunnerId>>>,
    /// Runner cursor for load balancing
    runner_cursor: Arc<RwLock<usize>>,
    /// Concurrency semaphore
    semaphore: Arc<Semaphore>,
    /// Event receiver
    event_rx: Option<mpsc::Receiver<DispatchEvent>>,
    /// Event sender (for dispatcher)
    event_tx: mpsc::Sender<DispatchEvent>,
    /// Shutdown signal
    shutdown: Arc<RwLock<bool>>,
}

impl Swarm {
    /// Create a new swarm
    pub fn new(
        config: SwarmConfig,
        ledger: Arc<Ledger>,
        checkpoint_manager: Arc<CheckpointManager>,
        working_dir: PathBuf,
    ) -> Self {
        let (event_tx, event_rx) = mpsc::channel(100);

        Self {
            semaphore: Arc::new(Semaphore::new(config.max_concurrent)),
            config,
            ledger,
            checkpoint_manager,
            working_dir,
            runners: Arc::new(RwLock::new(HashMap::new())),
            runner_order: Arc::new(RwLock::new(Vec::new())),
            runner_cursor: Arc::new(RwLock::new(0)),
            event_rx: Some(event_rx),
            event_tx,
            shutdown: Arc::new(RwLock::new(false)),
        }
    }

    /// Take the event receiver (can only be called once)
    pub fn take_event_receiver(&mut self) -> Option<mpsc::Receiver<DispatchEvent>> {
        self.event_rx.take()
    }

    /// Add a runner to the swarm
    pub async fn add_runner(&self, runner: Runner, provider: Arc<dyn Provider>) -> Result<()> {
        let runner_id = runner.id.clone();

        // Record in ledger
        self.ledger.runner_jacked_in(runner.clone())?;

        // Add to runners map
        let mut runners = self.runners.write().await;
        runners.insert(runner_id.clone(), RunnerSlot {
            runner,
            provider,
            handle: None,
        });

        let mut order = self.runner_order.write().await;
        if !order.contains(&runner_id) {
            order.push(runner_id);
        }

        Ok(())
    }

    /// Remove a runner from the swarm
    pub async fn remove_runner(&self, runner_id: &RunnerId, reason: Option<String>) -> Result<()> {
        self.ledger.runner_jacked_out(runner_id.clone(), reason)?;

        let mut runners = self.runners.write().await;
        if let Some(slot) = runners.remove(runner_id) {
            // Cancel the task if running
            if let Some(handle) = slot.handle {
                handle.abort();
            }
        }

        let mut order = self.runner_order.write().await;
        order.retain(|id| id != runner_id);

        Ok(())
    }

    /// Get available runners
    pub async fn get_available_runners(&self) -> Vec<Runner> {
        let runners = self.runners.read().await;
        runners
            .values()
            .filter(|s| s.runner.status.is_available())
            .map(|s| s.runner.clone())
            .collect()
    }

    /// Get runner count
    pub async fn runner_count(&self) -> usize {
        self.runners.read().await.len()
    }

    /// Assign a job to a specific runner
    pub async fn assign_job(&self, job: Job, runner_id: &RunnerId) -> Result<()> {
        let permit = self.semaphore.clone().acquire_owned().await
            .map_err(|e| anyhow::anyhow!("Failed to acquire semaphore: {}", e))?;

        let job_id = job.id.clone();
        let provider = {
            let mut runners = self.runners.write().await;
            let slot = runners
                .get_mut(runner_id)
                .ok_or_else(|| anyhow::anyhow!("Runner not found: {}", runner_id))?;

            if !slot.runner.status.is_available() {
                return Err(anyhow::anyhow!("Runner not available: {}", runner_id));
            }

            slot.runner.status = RunnerStatus::Running {
                job_id: job_id.clone(),
            };

            slot.provider.clone()
        };

        let ledger = self.ledger.clone();
        let checkpoint_manager = self.checkpoint_manager.clone();
        let working_dir = self.working_dir.clone();
        let event_tx = self.event_tx.clone();
        let runner_id_clone = runner_id.clone();
        let runners = self.runners.clone();

        let handle = tokio::spawn(async move {
            let _permit = permit;
            let dispatcher = Dispatcher::new(
                ledger,
                checkpoint_manager,
                working_dir,
            ).with_event_sender(event_tx);

            let _ = dispatcher.dispatch(&job, &runner_id_clone, provider.as_ref()).await;

            let mut runners = runners.write().await;
            if let Some(slot) = runners.get_mut(&runner_id_clone) {
                slot.runner.status = RunnerStatus::Available;
                slot.handle = None;
            }
        });

        let mut runners = self.runners.write().await;
        if let Some(slot) = runners.get_mut(runner_id) {
            slot.handle = Some(handle);
        }

        Ok(())
    }

    /// Assign the next queued job to an available runner
    pub async fn assign_next(&self) -> Result<Option<JobId>> {
        if self.semaphore.available_permits() == 0 {
            return Ok(None);
        }

        // Get next job
        let dispatcher = Dispatcher::new(
            self.ledger.clone(),
            self.checkpoint_manager.clone(),
            self.working_dir.clone(),
        );

        let job = match dispatcher.get_next_job() {
            Some(j) => j,
            None => return Ok(None),
        };

        // Find an available runner (round-robin)
        let order = self.runner_order.read().await.clone();
        if order.is_empty() {
            return Ok(None);
        }

        let runners = self.runners.read().await;
        let mut cursor = self.runner_cursor.write().await;
        let mut selected: Option<RunnerId> = None;
        let len = order.len();
        if *cursor >= len {
            *cursor = 0;
        }
        for offset in 0..len {
            let idx = (*cursor + offset) % len;
            let runner_id = &order[idx];
            if let Some(slot) = runners.get(runner_id) {
                if slot.runner.status.is_available() {
                    selected = Some(runner_id.clone());
                    *cursor = (idx + 1) % len;
                    break;
                }
            }
        }

        let runner_id = match selected {
            Some(id) => id,
            None => return Ok(None),
        };

        // Assign the job
        self.assign_job(job.clone(), &runner_id).await?;

        Ok(Some(job.id))
    }

    /// Run the swarm loop (processes queue continuously)
    pub async fn run(&self) -> Result<()> {
        loop {
            // Check for shutdown
            if *self.shutdown.read().await {
                break;
            }

            // Try to assign jobs
            if self.config.auto_assign {
                while let Ok(Some(_)) = self.assign_next().await {
                    // Keep assigning while there's work and runners
                }
            }

            // Sleep before next poll
            tokio::time::sleep(tokio::time::Duration::from_millis(self.config.poll_interval_ms)).await;
        }

        Ok(())
    }

    /// Signal the swarm to shut down
    pub async fn shutdown(&self) {
        *self.shutdown.write().await = true;
    }

    /// Spawn N runners for a team operation
    pub async fn spawn_team(&self, count: usize, working_dir: PathBuf) -> Result<Vec<RunnerId>> {
        use crate::engine::types::{Callsign, Metatype, Provider as ProviderType};

        let callsigns = ["RAZOR", "GHOST", "SPIKE", "BLADE", "NOVA", "CHROME", "ZERO", "FLUX"];
        let metatypes = [Metatype::Human, Metatype::Elf, Metatype::Dwarf, Metatype::Ork, Metatype::Troll];

        let provider_type = ProviderType::detect_default();

        let mut runner_ids = Vec::new();

        for i in 0..count.min(callsigns.len()) {
            let callsign = Callsign::new(callsigns[i]);
            let metatype = metatypes[i % metatypes.len()].clone();

            let runner = Runner::new(callsign, provider_type.clone(), vec![])
                .with_metatype(metatype);

            let provider = create_provider(provider_type.clone(), working_dir.clone());

            let runner_id = runner.id.clone();
            self.add_runner(runner, provider).await?;
            runner_ids.push(runner_id);
        }

        Ok(runner_ids)
    }

    /// Get swarm statistics
    pub async fn stats(&self) -> SwarmStats {
        let runners = self.runners.read().await;
        let total = runners.len();
        let available = runners.values().filter(|s| s.runner.status.is_available()).count();
        let running = runners.values().filter(|s| matches!(s.runner.status, RunnerStatus::Running { .. })).count();

        let ledger_stats = self.ledger.stats();

        SwarmStats {
            runners_total: total,
            runners_available: available,
            runners_running: running,
            jobs_queued: ledger_stats.jobs_queued,
            jobs_completed: ledger_stats.jobs_completed,
            jobs_failed: ledger_stats.jobs_failed,
        }
    }
}

/// Swarm statistics
#[derive(Debug, Clone)]
pub struct SwarmStats {
    pub runners_total: usize,
    pub runners_available: usize,
    pub runners_running: usize,
    pub jobs_queued: usize,
    pub jobs_completed: usize,
    pub jobs_failed: usize,
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    fn create_test_swarm() -> (Swarm, TempDir) {
        let temp_dir = TempDir::new().unwrap();
        let ledger = Arc::new(Ledger::new(temp_dir.path()).unwrap());
        let checkpoint_manager = Arc::new(CheckpointManager::new(temp_dir.path()).unwrap());

        let swarm = Swarm::new(
            SwarmConfig::default(),
            ledger,
            checkpoint_manager,
            temp_dir.path().to_path_buf(),
        );

        (swarm, temp_dir)
    }

    #[tokio::test]
    async fn test_swarm_creation() {
        let (swarm, _temp) = create_test_swarm();
        assert_eq!(swarm.runner_count().await, 0);
    }

    #[tokio::test]
    async fn test_spawn_team() {
        let (swarm, _temp) = create_test_swarm();
        let ids = swarm.spawn_team(3, PathBuf::from(".")).await.unwrap();
        assert_eq!(ids.len(), 3);
        assert_eq!(swarm.runner_count().await, 3);
    }

    #[tokio::test]
    async fn test_swarm_stats() {
        let (swarm, _temp) = create_test_swarm();
        swarm.spawn_team(2, PathBuf::from(".")).await.unwrap();

        let stats = swarm.stats().await;
        assert_eq!(stats.runners_total, 2);
        assert_eq!(stats.runners_available, 2);
    }
}
