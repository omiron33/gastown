use crate::orchestration::dispatcher::{dispatch, DispatcherConfig};
use crate::orchestration::ledger::Ledger;
use crate::orchestration::provider::AgentProvider;
use crate::orchestration::types::{QueueStats, WorkStatus, WorkUnit};
use crate::Result;
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;
use tauri::AppHandle;

/// Default maximum concurrent agents
const DEFAULT_MAX_CONCURRENT: usize = 3;

/// Swarm configuration
#[derive(Clone, Debug)]
pub struct SwarmConfig {
    /// Maximum number of concurrent agent runs
    pub max_concurrent: usize,
    /// Polling interval for checking queue
    pub poll_interval_ms: u64,
    /// Dispatcher configuration for individual work units
    pub dispatcher_config: DispatcherConfig,
}

impl Default for SwarmConfig {
    fn default() -> Self {
        Self {
            max_concurrent: std::env::var("SWARM_MAX_CONCURRENT")
                .ok()
                .and_then(|v| v.parse().ok())
                .unwrap_or(DEFAULT_MAX_CONCURRENT),
            poll_interval_ms: 1000,
            dispatcher_config: DispatcherConfig::default(),
        }
    }
}

/// Swarm manager for parallel work execution
pub struct SwarmManager {
    ledger: Arc<Ledger>,
    config: SwarmConfig,
    running_count: Arc<Mutex<usize>>,
    shutdown: Arc<Mutex<bool>>,
}

impl SwarmManager {
    /// Create a new swarm manager
    pub fn new(ledger: Arc<Ledger>, config: SwarmConfig) -> Self {
        Self {
            ledger,
            config,
            running_count: Arc::new(Mutex::new(0)),
            shutdown: Arc::new(Mutex::new(false)),
        }
    }

    /// Start the swarm manager background loop
    pub fn start(&self, app: AppHandle) -> Result<()> {
        let ledger = self.ledger.clone();
        let config = self.config.clone();
        let running_count = self.running_count.clone();
        let shutdown = self.shutdown.clone();

        thread::spawn(move || {
            swarm_loop(app, ledger, config, running_count, shutdown);
        });

        Ok(())
    }

    /// Request shutdown of the swarm manager
    pub fn shutdown(&self) {
        if let Ok(mut guard) = self.shutdown.lock() {
            *guard = true;
        }
    }

    /// Check if swarm manager is shutdown
    pub fn is_shutdown(&self) -> bool {
        self.shutdown
            .lock()
            .map(|guard| *guard)
            .unwrap_or(true)
    }

    /// Get current number of running agents
    pub fn running_count(&self) -> usize {
        self.running_count
            .lock()
            .map(|guard| *guard)
            .unwrap_or(0)
    }

    /// Get available capacity for new work
    pub fn available_capacity(&self) -> usize {
        let running = self.running_count();
        if running >= self.config.max_concurrent {
            0
        } else {
            self.config.max_concurrent - running
        }
    }

    /// Queue multiple work units for parallel execution
    pub fn queue_batch(&self, work_units: Vec<WorkUnit>) -> Result<Vec<String>> {
        let mut ids = Vec::new();

        for work in work_units {
            self.ledger.append(&work)?;
            ids.push(work.id.clone());
        }

        Ok(ids)
    }

    /// Queue a single work unit
    pub fn queue(&self, work: WorkUnit) -> Result<String> {
        let id = work.id.clone();
        self.ledger.append(&work)?;
        Ok(id)
    }

    /// Create and queue multiple vibe coding tasks with the same prompt
    pub fn swarm_vibe(
        &self,
        prompt: &str,
        count: usize,
        providers: Option<Vec<AgentProvider>>,
        repo_path: Option<&str>,
    ) -> Result<Vec<String>> {
        let mut work_units = Vec::new();

        let providers = providers.unwrap_or_else(|| {
            // Default: all Claude Code
            vec![AgentProvider::ClaudeCode; count]
        });

        for (i, provider) in providers.into_iter().take(count).enumerate() {
            let mut work = WorkUnit::new_vibe(provider.as_str(), prompt, repo_path);
            // Add index to help identify in logs
            work.prompt = Some(format!("[Swarm #{}/{}] {}", i + 1, count, prompt));
            work_units.push(work);
        }

        self.queue_batch(work_units)
    }

    /// Get swarm statistics
    pub fn stats(&self) -> Result<SwarmStats> {
        let queue_stats = self.ledger.stats()?;
        let running = self.running_count();

        Ok(SwarmStats {
            max_concurrent: self.config.max_concurrent,
            currently_running: running,
            available_slots: self.available_capacity(),
            queue_stats,
        })
    }
}

/// Background swarm loop
fn swarm_loop(
    app: AppHandle,
    ledger: Arc<Ledger>,
    config: SwarmConfig,
    running_count: Arc<Mutex<usize>>,
    shutdown: Arc<Mutex<bool>>,
) {
    loop {
        // Check for shutdown
        if shutdown
            .lock()
            .map(|guard| *guard)
            .unwrap_or(true)
        {
            break;
        }

        // Get current running count
        let current_running = running_count
            .lock()
            .map(|guard| *guard)
            .unwrap_or(config.max_concurrent);

        // Calculate available capacity
        let available = if current_running >= config.max_concurrent {
            0
        } else {
            config.max_concurrent - current_running
        };

        // If we have capacity, try to dispatch queued work
        if available > 0 {
            if let Ok(queued) = ledger.get_queued() {
                for work in queued.into_iter().take(available) {
                    // Increment running count
                    if let Ok(mut guard) = running_count.lock() {
                        *guard += 1;
                    }

                    // Dispatch the work
                    let ledger_clone = ledger.clone();
                    let running_count_clone = running_count.clone();
                    let dispatcher_config = config.dispatcher_config.clone();
                    let app_clone = app.clone();

                    thread::spawn(move || {
                        let _ = dispatch(
                            app_clone,
                            ledger_clone,
                            work,
                            dispatcher_config,
                        );

                        // Decrement running count when done
                        if let Ok(mut guard) = running_count_clone.lock() {
                            *guard = guard.saturating_sub(1);
                        }
                    });
                }
            }
        }

        // Also check for checkpointed work that needs resuming
        if available > 0 {
            if let Ok(checkpointed) = ledger.get_by_status(WorkStatus::Checkpointed) {
                for work in checkpointed.into_iter().take(available) {
                    // Increment running count
                    if let Ok(mut guard) = running_count.lock() {
                        *guard += 1;
                    }

                    let ledger_clone = ledger.clone();
                    let running_count_clone = running_count.clone();
                    let dispatcher_config = config.dispatcher_config.clone();
                    let app_clone = app.clone();

                    thread::spawn(move || {
                        let _ = dispatch(
                            app_clone,
                            ledger_clone,
                            work,
                            dispatcher_config,
                        );

                        if let Ok(mut guard) = running_count_clone.lock() {
                            *guard = guard.saturating_sub(1);
                        }
                    });
                }
            }
        }

        thread::sleep(Duration::from_millis(config.poll_interval_ms));
    }
}

/// Swarm statistics
#[derive(Clone, Debug, serde::Serialize)]
pub struct SwarmStats {
    pub max_concurrent: usize,
    pub currently_running: usize,
    pub available_slots: usize,
    pub queue_stats: QueueStats,
}

/// Create work units with mixed providers for swarm execution
pub fn create_mixed_swarm_work(
    prompt: &str,
    provider_counts: &[(AgentProvider, usize)],
    repo_path: Option<&str>,
) -> Vec<WorkUnit> {
    let mut work_units = Vec::new();
    let mut total_index = 0;

    for (provider, count) in provider_counts {
        for _ in 0..*count {
            total_index += 1;
            let mut work = WorkUnit::new_vibe(provider.as_str(), prompt, repo_path);
            work.prompt = Some(format!(
                "[{} #{}/{}] {}",
                provider.as_str(),
                total_index,
                provider_counts.iter().map(|(_, c)| c).sum::<usize>(),
                prompt
            ));
            work_units.push(work);
        }
    }

    work_units
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::orchestration::types::WorkMode;
    use tempfile::TempDir;

    fn create_test_ledger() -> (Arc<Ledger>, TempDir) {
        let temp_dir = TempDir::new().unwrap();
        let ledger = Arc::new(Ledger::new(temp_dir.path()).unwrap());
        (ledger, temp_dir)
    }

    #[test]
    fn test_swarm_config_default() {
        let config = SwarmConfig::default();
        assert_eq!(config.max_concurrent, DEFAULT_MAX_CONCURRENT);
        assert_eq!(config.poll_interval_ms, 1000);
    }

    #[test]
    fn test_swarm_manager_capacity() {
        let (ledger, _temp) = create_test_ledger();
        let config = SwarmConfig {
            max_concurrent: 3,
            ..Default::default()
        };
        let manager = SwarmManager::new(ledger, config);

        assert_eq!(manager.available_capacity(), 3);
        assert_eq!(manager.running_count(), 0);
    }

    #[test]
    fn test_swarm_manager_queue() {
        let (ledger, _temp) = create_test_ledger();
        let config = SwarmConfig::default();
        let manager = SwarmManager::new(ledger.clone(), config);

        let work = WorkUnit::new_vibe("claude", "test task", None);
        let id = manager.queue(work).unwrap();

        let queued = ledger.get_queued().unwrap();
        assert_eq!(queued.len(), 1);
        assert_eq!(queued[0].id, id);
    }

    #[test]
    fn test_swarm_manager_queue_batch() {
        let (ledger, _temp) = create_test_ledger();
        let config = SwarmConfig::default();
        let manager = SwarmManager::new(ledger.clone(), config);

        let work_units = vec![
            WorkUnit::new_vibe("claude", "task 1", None),
            WorkUnit::new_vibe("codex", "task 2", None),
            WorkUnit::new_vibe("claude", "task 3", None),
        ];

        let ids = manager.queue_batch(work_units).unwrap();
        assert_eq!(ids.len(), 3);

        let queued = ledger.get_queued().unwrap();
        assert_eq!(queued.len(), 3);
    }

    #[test]
    fn test_swarm_vibe() {
        let (ledger, _temp) = create_test_ledger();
        let config = SwarmConfig::default();
        let manager = SwarmManager::new(ledger.clone(), config);

        let ids = manager
            .swarm_vibe("refactor auth", 3, None, Some("/repo"))
            .unwrap();

        assert_eq!(ids.len(), 3);

        let queued = ledger.get_queued().unwrap();
        assert_eq!(queued.len(), 3);

        // All should be vibe mode
        for work in queued {
            assert_eq!(work.mode, WorkMode::VibeCoding);
            assert!(work.prompt.unwrap().contains("Swarm #"));
        }
    }

    #[test]
    fn test_create_mixed_swarm_work() {
        let work_units = create_mixed_swarm_work(
            "test task",
            &[(AgentProvider::ClaudeCode, 2), (AgentProvider::CodexCli, 1)],
            Some("/repo"),
        );

        assert_eq!(work_units.len(), 3);

        // Check providers
        let claude_count = work_units
            .iter()
            .filter(|w| w.provider == "claude")
            .count();
        let codex_count = work_units
            .iter()
            .filter(|w| w.provider == "codex")
            .count();

        assert_eq!(claude_count, 2);
        assert_eq!(codex_count, 1);
    }

    #[test]
    fn test_swarm_stats() {
        let (ledger, _temp) = create_test_ledger();
        let config = SwarmConfig {
            max_concurrent: 5,
            ..Default::default()
        };
        let manager = SwarmManager::new(ledger.clone(), config);

        // Queue some work
        let _ = manager.queue(WorkUnit::new_vibe("claude", "task", None));
        let _ = manager.queue(WorkUnit::new_vibe("codex", "task", None));

        let stats = manager.stats().unwrap();
        assert_eq!(stats.max_concurrent, 5);
        assert_eq!(stats.currently_running, 0);
        assert_eq!(stats.available_slots, 5);
        assert_eq!(stats.queue_stats.queued, 2);
    }

    #[test]
    fn test_swarm_manager_shutdown() {
        let (ledger, _temp) = create_test_ledger();
        let config = SwarmConfig::default();
        let manager = SwarmManager::new(ledger, config);

        assert!(!manager.is_shutdown());
        manager.shutdown();
        assert!(manager.is_shutdown());
    }
}
