//! Tauri Integration
//!
//! Provides Tauri-compatible command wrappers for the Cipherphall Engine.
//! These can be used to expose engine functionality to a Tauri frontend.
//!
//! ## Usage
//!
//! In your Tauri app's main.rs:
//! ```rust,ignore
//! use cipherphall_engine::tauri as ch_tauri;
//!
//! tauri::Builder::default()
//!     .invoke_handler(tauri::generate_handler![
//!         ch_tauri::ch_get_status,
//!         ch_tauri::ch_get_jobs,
//!         ch_tauri::ch_queue_work,
//!         // ... etc
//!     ])
//!     .run(tauri::generate_context!())
//!     .expect("error running tauri");
//! ```

use std::path::PathBuf;
use std::sync::{Arc, OnceLock};

use parking_lot::RwLock;
use serde::{Deserialize, Serialize};

use crate::engine::ledger::Ledger;
use crate::engine::checkpoint::CheckpointManager;
use crate::engine::gastown::{GastownBackend, GastownConfig, resolve_rig_root};
use crate::engine::types::{
    Job, JobId, JobStatus, JobSummary,
    OperationId, OperationSummary,
    RunnerSummary, ThreatLevel,
};
use crate::Config;

// ============================================================================
// Global State (for Tauri command access)
// ============================================================================

/// Global engine state for Tauri commands
static ENGINE_STATE: OnceLock<Arc<RwLock<EngineState>>> = OnceLock::new();

#[allow(dead_code)]
struct EngineState {
    ledger: Arc<Ledger>,
    checkpoint_manager: Arc<CheckpointManager>,
    config: Config,
    gastown: Option<GastownBackend>,
    working_dir: PathBuf,
}

/// Initialize the engine state (call once at app startup)
pub fn initialize(config: Config) -> Result<(), String> {
    let ledger = Arc::new(
        Ledger::new(&config.grid_dir)
            .map_err(|e| format!("Failed to initialize ledger: {}", e))?
    );
    let checkpoint_manager = Arc::new(
        CheckpointManager::new(&config.grid_dir)
            .map_err(|e| format!("Failed to initialize checkpoint manager: {}", e))?
    );

    let working_dir = std::env::current_dir()
        .map_err(|e| format!("Failed to resolve working directory: {}", e))?;
    let gastown = if config.use_gastown {
        Some(GastownBackend::new(GastownConfig::new(
            resolve_rig_root(&working_dir, config.gastown_town_root.as_ref()),
            config.gastown_town_root.clone(),
        )))
    } else {
        None
    };

    let state = EngineState {
        ledger,
        checkpoint_manager,
        config,
        gastown,
        working_dir,
    };

    ENGINE_STATE.set(Arc::new(RwLock::new(state)))
        .map_err(|_| "Engine already initialized".to_string())
}

/// Get the engine state or return an error
fn get_state() -> Result<Arc<RwLock<EngineState>>, String> {
    ENGINE_STATE.get()
        .cloned()
        .ok_or_else(|| "Engine not initialized. Call ch_init first.".to_string())
}

// ============================================================================
// Tauri Command Result Types
// ============================================================================

/// Result type for Tauri commands
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommandResult<T> {
    pub success: bool,
    pub data: Option<T>,
    pub error: Option<String>,
}

impl<T> CommandResult<T> {
    pub fn ok(data: T) -> Self {
        Self {
            success: true,
            data: Some(data),
            error: None,
        }
    }

    pub fn err(message: impl Into<String>) -> Self {
        Self {
            success: false,
            data: None,
            error: Some(message.into()),
        }
    }
}

/// Engine status for frontend
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EngineStatus {
    pub initialized: bool,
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

/// Request to queue a new job
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QueueJobRequest {
    pub task_text: String,
    pub prompt: Option<String>,
    pub threat_level: Option<String>,
    pub operation_id: Option<String>,
}

/// Request to start a new operation
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StartOperationRequest {
    pub codename: String,
    pub plan_file: Option<String>,
    pub threat_level: Option<String>,
}

// ============================================================================
// Tauri Commands
// ============================================================================

/// Initialize the Cipherphall Engine
#[cfg(feature = "tauri")]
#[tauri::command]
pub fn sr_init(grid_dir: Option<String>) -> CommandResult<bool> {
    let town_root = std::env::var("CIPHERPHALL_GASTOWN_TOWN_ROOT")
        .ok()
        .or_else(|| std::env::var("GT_TOWN_ROOT").ok())
        .map(PathBuf::from)
        .or_else(|| std::env::current_dir().ok());

    let config = Config {
        grid_dir: grid_dir.map(PathBuf::from).unwrap_or_else(|| PathBuf::from(".grid")),
        use_gastown: true,
        gastown_town_root: town_root,
        ..Config::default()
    };

    match initialize(config) {
        Ok(_) => CommandResult::ok(true),
        Err(e) => CommandResult::err(e),
    }
}

/// Non-Tauri version for library use
pub fn sr_init_lib(grid_dir: Option<String>) -> CommandResult<bool> {
    let town_root = std::env::var("CIPHERPHALL_GASTOWN_TOWN_ROOT")
        .ok()
        .or_else(|| std::env::var("GT_TOWN_ROOT").ok())
        .map(PathBuf::from)
        .or_else(|| std::env::current_dir().ok());

    let config = Config {
        grid_dir: grid_dir.map(PathBuf::from).unwrap_or_else(|| PathBuf::from(".grid")),
        use_gastown: true,
        gastown_town_root: town_root,
        ..Config::default()
    };

    match initialize(config) {
        Ok(_) => CommandResult::ok(true),
        Err(e) => CommandResult::err(e),
    }
}

/// Get engine status
#[cfg(feature = "tauri")]
#[tauri::command]
pub fn sr_get_status() -> CommandResult<EngineStatus> {
    sr_get_status_lib()
}

/// Non-Tauri version
pub fn sr_get_status_lib() -> CommandResult<EngineStatus> {
    let state = match get_state() {
        Ok(s) => s,
        Err(e) => return CommandResult::err(e),
    };

    let state = state.read();
    if let Some(gastown) = &state.gastown {
        return match gastown.stats() {
            Ok(stats) => CommandResult::ok(EngineStatus {
                initialized: true,
                runners_online: stats.runners_online,
                runners_total: stats.runners_total,
                jobs_queued: stats.jobs_queued,
                jobs_running: stats.jobs_running,
                jobs_completed: stats.jobs_completed,
                jobs_failed: stats.jobs_failed,
                operations_active: stats.operations_active,
                total_nuyen: 0,
                event_count: 0,
            }),
            Err(e) => CommandResult::err(e.to_string()),
        };
    }
    let stats = state.ledger.stats();

    CommandResult::ok(EngineStatus {
        initialized: true,
        runners_online: stats.runners_online,
        runners_total: stats.runners_total,
        jobs_queued: stats.jobs_queued,
        jobs_running: stats.jobs_running,
        jobs_completed: stats.jobs_completed,
        jobs_failed: stats.jobs_failed,
        operations_active: stats.operations_active,
        total_nuyen: stats.total_nuyen,
        event_count: stats.event_count,
    })
}

/// Get all jobs
#[cfg(feature = "tauri")]
#[tauri::command]
pub fn sr_get_jobs(status_filter: Option<String>) -> CommandResult<Vec<JobSummary>> {
    sr_get_jobs_lib(status_filter)
}

/// Non-Tauri version
pub fn sr_get_jobs_lib(status_filter: Option<String>) -> CommandResult<Vec<JobSummary>> {
    let state = match get_state() {
        Ok(s) => s,
        Err(e) => return CommandResult::err(e),
    };

    let state = state.read();
    if let Some(gastown) = &state.gastown {
        return match gastown.list_jobs(status_filter.as_deref()) {
            Ok(jobs) => CommandResult::ok(jobs),
            Err(e) => CommandResult::err(e.to_string()),
        };
    }

    let jobs = if let Some(filter) = status_filter {
        match filter.to_lowercase().as_str() {
            "queued" => state.ledger.get_jobs_by_status(|s| matches!(s, JobStatus::Queued)),
            "running" => state.ledger.get_jobs_by_status(|s| s.is_active()),
            "extracted" | "done" => state.ledger.get_jobs_by_status(|s| matches!(s, JobStatus::Extracted { .. })),
            "flatlined" | "failed" => state.ledger.get_jobs_by_status(|s| matches!(s, JobStatus::Flatlined { .. })),
            _ => state.ledger.get_jobs(),
        }
    } else {
        state.ledger.get_jobs()
    };

    let summaries: Vec<JobSummary> = jobs.iter().map(JobSummary::from).collect();
    CommandResult::ok(summaries)
}

/// Get job board (includes completed)
#[cfg(feature = "tauri")]
#[tauri::command]
pub fn sr_get_job_board() -> CommandResult<Vec<JobSummary>> {
    sr_get_job_board_lib()
}

/// Non-Tauri version
pub fn sr_get_job_board_lib() -> CommandResult<Vec<JobSummary>> {
    let state = match get_state() {
        Ok(s) => s,
        Err(e) => return CommandResult::err(e),
    };

    let state = state.read();
    if let Some(gastown) = &state.gastown {
        return match gastown.list_job_board() {
            Ok(jobs) => CommandResult::ok(jobs),
            Err(e) => CommandResult::err(e.to_string()),
        };
    }
    let jobs = state.ledger.get_queued_jobs();
    let summaries: Vec<JobSummary> = jobs.iter().map(JobSummary::from).collect();
    CommandResult::ok(summaries)
}

/// Get a specific job
#[cfg(feature = "tauri")]
#[tauri::command]
pub fn sr_get_job(job_id: String) -> CommandResult<Option<JobSummary>> {
    sr_get_job_lib(job_id)
}

/// Non-Tauri version
pub fn sr_get_job_lib(job_id: String) -> CommandResult<Option<JobSummary>> {
    let state = match get_state() {
        Ok(s) => s,
        Err(e) => return CommandResult::err(e),
    };

    let state = state.read();
    if let Some(gastown) = &state.gastown {
        return match gastown.get_job(&job_id) {
            Ok(job) => CommandResult::ok(job),
            Err(e) => CommandResult::err(e.to_string()),
        };
    }
    let jid = JobId::from_str(&job_id);

    match state.ledger.get_job(&jid) {
        Some(job) => CommandResult::ok(Some(JobSummary::from(&job))),
        None => CommandResult::ok(None),
    }
}

/// Queue a new job
#[cfg(feature = "tauri")]
#[tauri::command]
pub fn sr_queue_job(request: QueueJobRequest) -> CommandResult<JobSummary> {
    sr_queue_job_lib(request)
}

/// Non-Tauri version
pub fn sr_queue_job_lib(request: QueueJobRequest) -> CommandResult<JobSummary> {
    let state = match get_state() {
        Ok(s) => s,
        Err(e) => return CommandResult::err(e),
    };

    let state = state.read();
    if let Some(gastown) = &state.gastown {
        return match gastown.queue_job(
            &request.task_text,
            request.prompt.as_deref(),
            request.operation_id.as_deref(),
        ) {
            Ok(job) => CommandResult::ok(job),
            Err(e) => CommandResult::err(e.to_string()),
        };
    }

    let threat_level = match request.threat_level.as_deref() {
        Some("milkrun") => ThreatLevel::MilkRun,
        Some("hot") => ThreatLevel::Hot,
        Some("suicide") => ThreatLevel::Suicide,
        _ => ThreatLevel::Standard,
    };

    let mut job = Job::new(
        request.task_text,
        request.prompt.unwrap_or_default(),
        std::env::current_dir().unwrap_or_default(),
    );
    job = job.with_threat_level(threat_level);

    if let Some(op_id) = request.operation_id {
        job.operation_id = Some(OperationId::from_str(&op_id));
    }

    match state.ledger.queue_job(job.clone()) {
        Ok(_) => CommandResult::ok(JobSummary::from(&job)),
        Err(e) => CommandResult::err(format!("Failed to queue job: {}", e)),
    }
}

/// Get all operations
#[cfg(feature = "tauri")]
#[tauri::command]
pub fn sr_get_operations(active_only: Option<bool>) -> CommandResult<Vec<OperationSummary>> {
    sr_get_operations_lib(active_only)
}

/// Non-Tauri version
pub fn sr_get_operations_lib(active_only: Option<bool>) -> CommandResult<Vec<OperationSummary>> {
    let state = match get_state() {
        Ok(s) => s,
        Err(e) => return CommandResult::err(e),
    };

    let state = state.read();
    if let Some(gastown) = &state.gastown {
        return match gastown.list_operations(active_only.unwrap_or(true)) {
            Ok(ops) => CommandResult::ok(ops),
            Err(e) => CommandResult::err(e.to_string()),
        };
    }

    let ops = if active_only.unwrap_or(false) {
        state.ledger.get_active_operations()
    } else {
        state.ledger.get_operations()
    };

    let summaries: Vec<OperationSummary> = ops.iter().map(OperationSummary::from).collect();
    CommandResult::ok(summaries)
}

/// Get all runners
#[cfg(feature = "tauri")]
#[tauri::command]
pub fn sr_get_runners(available_only: Option<bool>) -> CommandResult<Vec<RunnerSummary>> {
    sr_get_runners_lib(available_only)
}

/// Non-Tauri version
pub fn sr_get_runners_lib(available_only: Option<bool>) -> CommandResult<Vec<RunnerSummary>> {
    let state = match get_state() {
        Ok(s) => s,
        Err(e) => return CommandResult::err(e),
    };

    let state = state.read();
    if let Some(gastown) = &state.gastown {
        return match gastown.list_runners(available_only.unwrap_or(false)) {
            Ok(runners) => CommandResult::ok(runners),
            Err(e) => CommandResult::err(e.to_string()),
        };
    }

    let runners = if available_only.unwrap_or(false) {
        state.ledger.get_available_runners()
    } else {
        state.ledger.get_runners()
    };

    let summaries: Vec<RunnerSummary> = runners.iter().map(RunnerSummary::from).collect();
    CommandResult::ok(summaries)
}

/// Cancel a job
#[cfg(feature = "tauri")]
#[tauri::command]
pub fn sr_cancel_job(job_id: String, reason: Option<String>) -> CommandResult<bool> {
    sr_cancel_job_lib(job_id, reason)
}

/// Non-Tauri version
pub fn sr_cancel_job_lib(job_id: String, reason: Option<String>) -> CommandResult<bool> {
    let state = match get_state() {
        Ok(s) => s,
        Err(e) => return CommandResult::err(e),
    };

    let state = state.read();
    if let Some(gastown) = &state.gastown {
        return match gastown.cancel_job(&job_id, reason.as_deref()) {
            Ok(done) => CommandResult::ok(done),
            Err(e) => CommandResult::err(e.to_string()),
        };
    }
    let jid = JobId::from_str(&job_id);

    match state.ledger.abort_job(jid, reason.unwrap_or_else(|| "Cancelled by user".into())) {
        Ok(_) => CommandResult::ok(true),
        Err(e) => CommandResult::err(format!("Failed to cancel job: {}", e)),
    }
}

/// Retry a failed job
#[cfg(feature = "tauri")]
#[tauri::command]
pub fn sr_retry_job(job_id: String) -> CommandResult<JobSummary> {
    sr_retry_job_lib(job_id)
}

/// Non-Tauri version
pub fn sr_retry_job_lib(job_id: String) -> CommandResult<JobSummary> {
    let state = match get_state() {
        Ok(s) => s,
        Err(e) => return CommandResult::err(e),
    };

    let state = state.read();
    if let Some(gastown) = &state.gastown {
        return match gastown.get_job(&job_id) {
            Ok(Some(job)) => CommandResult::ok(job),
            Ok(None) => CommandResult::err("Job not found."),
            Err(e) => CommandResult::err(e.to_string()),
        };
    }
    let jid = JobId::from_str(&job_id);

    match state.ledger.retry_job(jid) {
        Ok(job) => CommandResult::ok(JobSummary::from(&job)),
        Err(e) => CommandResult::err(format!("Failed to retry job: {}", e)),
    }
}

/// Compact the ledger (cleanup old entries)
#[cfg(feature = "tauri")]
#[tauri::command]
pub fn sr_compact_ledger() -> CommandResult<bool> {
    sr_compact_ledger_lib()
}

/// Non-Tauri version
pub fn sr_compact_ledger_lib() -> CommandResult<bool> {
    let state = match get_state() {
        Ok(s) => s,
        Err(e) => return CommandResult::err(e),
    };

    let state = state.read();
    if state.gastown.is_some() {
        return CommandResult::err("Gastown mode does not support compact_ledger.");
    }

    match state.ledger.compact() {
        Ok(_) => CommandResult::ok(true),
        Err(e) => CommandResult::err(format!("Failed to compact ledger: {}", e)),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_command_result() {
        let ok: CommandResult<i32> = CommandResult::ok(42);
        assert!(ok.success);
        assert_eq!(ok.data, Some(42));
        assert!(ok.error.is_none());

        let err: CommandResult<i32> = CommandResult::err("Something went wrong");
        assert!(!err.success);
        assert!(err.data.is_none());
        assert!(err.error.is_some());
    }
}
