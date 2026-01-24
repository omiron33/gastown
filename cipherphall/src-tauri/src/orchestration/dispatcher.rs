use crate::agent::event_bus::{emit, AgentEvent};
use crate::orchestration::ledger::Ledger;
use crate::orchestration::provider::{AgentProvider, ProviderConfig};
use crate::orchestration::recovery::{create_checkpoint, RecoveryConfig};
use crate::orchestration::types::{WorkMode, WorkUnit};
use crate::Result;
use std::collections::HashMap;
use std::io::{BufRead, BufReader};
use std::process::{Child, Command, Stdio};
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc, Mutex, OnceLock,
};
use std::thread;
use std::time::{Duration, Instant};
use tauri::AppHandle;

/// Checkpoint interval in seconds
const CHECKPOINT_INTERVAL_SECS: u64 = 30;

/// Maximum runtime before timeout (default 30 minutes)
const DEFAULT_MAX_RUNTIME_SECS: u64 = 1800;

/// Handle for a running work unit
struct WorkHandle {
    cancel: Arc<AtomicBool>,
    #[allow(dead_code)]
    work_id: String,
}

/// Global registry of running work
static WORK_REGISTRY: OnceLock<Mutex<HashMap<String, WorkHandle>>> = OnceLock::new();

fn registry() -> &'static Mutex<HashMap<String, WorkHandle>> {
    WORK_REGISTRY.get_or_init(|| Mutex::new(HashMap::new()))
}

/// Dispatcher configuration
#[derive(Clone, Debug)]
pub struct DispatcherConfig {
    pub max_runtime_secs: u64,
    pub checkpoint_interval_secs: u64,
    pub recovery_config: RecoveryConfig,
}

impl Default for DispatcherConfig {
    fn default() -> Self {
        Self {
            max_runtime_secs: std::env::var("AGENT_MAX_SECONDS")
                .ok()
                .and_then(|v| v.parse().ok())
                .unwrap_or(DEFAULT_MAX_RUNTIME_SECS),
            checkpoint_interval_secs: CHECKPOINT_INTERVAL_SECS,
            recovery_config: RecoveryConfig::default(),
        }
    }
}

/// Dispatch a work unit for execution
pub fn dispatch(
    app: AppHandle,
    ledger: Arc<Ledger>,
    work: WorkUnit,
    config: DispatcherConfig,
) -> Result<String> {
    let work_id = work.id.clone();
    let cancel = Arc::new(AtomicBool::new(false));

    // Register the work handle
    registry()
        .lock()
        .map_err(|_| "Work registry poisoned")?
        .insert(
            work_id.clone(),
            WorkHandle {
                cancel: cancel.clone(),
                work_id: work_id.clone(),
            },
        );

    // Clone values for the thread
    let work_id_clone = work_id.clone();

    thread::spawn(move || {
        execute_work(app, ledger, work, cancel, config);

        // Remove from registry when done
        let _ = registry().lock().map(|mut guard| {
            guard.remove(&work_id_clone);
        });
    });

    Ok(work_id)
}

/// Execute a work unit
fn execute_work(
    app: AppHandle,
    ledger: Arc<Ledger>,
    mut work: WorkUnit,
    cancel: Arc<AtomicBool>,
    config: DispatcherConfig,
) {
    let provider_name = work.provider.clone();
    let is_vibe_mode = work.mode == WorkMode::VibeCoding;

    // Emit started event
    emit_event(&app, &work, "agent.run.started", "started", None);

    // Mark work as running
    work.mark_running();
    if let Err(e) = ledger.update(&work) {
        emit_event(&app, &work, "agent.run.failed", "failed", Some(&e));
        return;
    }

    // Get provider config
    let provider = AgentProvider::from_str(&provider_name).unwrap_or_default();
    let provider_config = ProviderConfig::for_provider(provider);

    // Verify provider is available
    if let Err(e) = provider_config.verify() {
        work.mark_failed(&e);
        let _ = ledger.update(&work);
        emit_event(&app, &work, "agent.run.failed", "failed", Some(&e));
        return;
    }

    // Build prompt/args
    let prompt = work.prompt.clone().unwrap_or_else(|| {
        format!("Execute agent task for repository: {:?}", work.repo_path)
    });

    let args = if work.has_checkpoint() {
        let context = work
            .checkpoint
            .as_ref()
            .and_then(|c| c.state.context_summary.as_deref());
        provider_config.build_resume_args(&prompt, context, work.repo_path.as_deref())
    } else {
        provider_config.build_args(&prompt, work.repo_path.as_deref())
    };

    // Spawn the agent process
    let spawn_result = Command::new(&provider_config.command)
        .args(&args)
        .current_dir(work.repo_path.as_deref().unwrap_or("."))
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn();

    let mut child = match spawn_result {
        Ok(child) => child,
        Err(e) => {
            let error = format!("Failed to spawn {}: {}", provider_config.command, e);
            work.mark_failed(&error);
            let _ = ledger.update(&work);
            emit_event(&app, &work, "agent.run.failed", "failed", Some(&error));
            return;
        }
    };

    // Process output and manage checkpoints
    let result = process_agent_output(
        &app,
        &ledger,
        &mut work,
        &mut child,
        cancel,
        &config,
        is_vibe_mode,
    );

    // Handle result
    match result {
        Ok(()) => {
            work.mark_done();
            let _ = ledger.update(&work);
            emit_event(&app, &work, "agent.run.completed", "completed", None);
        }
        Err(e) => {
            if e.contains("cancelled") {
                work.mark_cancelled();
                let _ = ledger.update(&work);
                emit_event(&app, &work, "agent.run.cancelled", "cancelled", None);
            } else {
                work.mark_failed(&e);
                let _ = ledger.update(&work);
                emit_event(&app, &work, "agent.run.failed", "failed", Some(&e));
            }
        }
    }
}

/// Process agent output, emit events, and manage checkpoints
fn process_agent_output(
    app: &AppHandle,
    ledger: &Arc<Ledger>,
    work: &mut WorkUnit,
    child: &mut Child,
    cancel: Arc<AtomicBool>,
    config: &DispatcherConfig,
    is_vibe_mode: bool,
) -> Result<()> {
    let started = Instant::now();
    let mut last_checkpoint = Instant::now();
    let mut step: u32 = work.checkpoint.as_ref().map(|c| c.step).unwrap_or(0);
    let mut files_modified: Vec<String> = Vec::new();
    let mut last_output: Option<String> = None;

    // Set up output readers
    let (line_tx, line_rx) = std::sync::mpsc::channel::<(String, String)>();

    if let Some(stdout) = child.stdout.take() {
        let tx = line_tx.clone();
        thread::spawn(move || {
            for line in BufReader::new(stdout).lines().flatten() {
                let _ = tx.send(("stdout".to_string(), line));
            }
        });
    }

    if let Some(stderr) = child.stderr.take() {
        let tx = line_tx;
        thread::spawn(move || {
            for line in BufReader::new(stderr).lines().flatten() {
                let _ = tx.send(("stderr".to_string(), line));
            }
        });
    }

    loop {
        // Process output
        while let Ok((stream, line)) = line_rx.try_recv() {
            let sanitized = sanitize_output(&line, is_vibe_mode);
            if sanitized.is_empty() {
                continue;
            }

            // Track file modifications (simple heuristic)
            if line.contains("Modified:") || line.contains("Created:") || line.contains("Wrote:") {
                if let Some(path) = extract_file_path(&line) {
                    if !files_modified.contains(&path) {
                        files_modified.push(path);
                    }
                }
            }

            last_output = Some(sanitized.clone());
            step += 1;

            let summary = if stream == "stderr" {
                format!("stderr: {}", sanitized)
            } else {
                sanitized
            };

            emit_progress(app, work, &summary);
        }

        // Check for cancellation
        if cancel.load(Ordering::Relaxed) {
            let _ = child.kill();
            return Err("Work cancelled by user".to_string());
        }

        // Check timeout
        if config.max_runtime_secs > 0
            && started.elapsed() > Duration::from_secs(config.max_runtime_secs)
        {
            let _ = child.kill();

            // Create final checkpoint before timeout
            let checkpoint = create_checkpoint(
                step,
                0.5, // Unknown progress
                files_modified.clone(),
                Some(format!("Timed out after {}s", config.max_runtime_secs)),
            );
            work.mark_checkpointed(checkpoint);
            let _ = ledger.update(work);

            return Err(format!(
                "Work exceeded maximum runtime of {}s",
                config.max_runtime_secs
            ));
        }

        // Periodic checkpoint
        if last_checkpoint.elapsed() > Duration::from_secs(config.checkpoint_interval_secs) {
            let progress = estimate_progress(started.elapsed(), config.max_runtime_secs);
            let checkpoint = create_checkpoint(
                step,
                progress,
                files_modified.clone(),
                last_output.clone(),
            );
            work.mark_checkpointed(checkpoint);
            let _ = ledger.update(work);
            last_checkpoint = Instant::now();
        }

        // Check if process finished
        match child.try_wait() {
            Ok(Some(status)) => {
                if status.success() {
                    return Ok(());
                } else {
                    return Err(format!("Agent process exited with status: {}", status));
                }
            }
            Ok(None) => {
                // Still running
            }
            Err(e) => {
                return Err(format!("Error waiting for agent process: {}", e));
            }
        }

        thread::sleep(Duration::from_millis(100));
    }
}

/// Estimate progress based on elapsed time
fn estimate_progress(elapsed: Duration, max_secs: u64) -> f32 {
    if max_secs == 0 {
        return 0.5;
    }
    let progress = elapsed.as_secs_f32() / max_secs as f32;
    progress.min(0.99)
}

/// Sanitize output for display
fn sanitize_output(line: &str, is_vibe_mode: bool) -> String {
    let trimmed = line.trim();
    if trimmed.is_empty() {
        return String::new();
    }

    // In vibe mode, show more output
    if is_vibe_mode {
        let mut output = trimmed.to_string();
        if output.len() > 500 {
            output.truncate(500);
            output.push_str("…");
        }
        return output;
    }

    // In game mode, redact sensitive content
    let lowered = trimmed.to_lowercase();
    if lowered.contains("prompt")
        || lowered.contains("system_prompt")
        || lowered.contains("messages")
        || lowered.contains("api_key")
    {
        return "[output redacted]".to_string();
    }

    let mut output = trimmed.to_string();
    if output.len() > 160 {
        output.truncate(160);
        output.push_str("…");
    }
    output
}

/// Extract file path from output line
fn extract_file_path(line: &str) -> Option<String> {
    // Simple heuristic: look for common patterns
    for prefix in &["Modified:", "Created:", "Wrote:", "Edited:"] {
        if let Some(idx) = line.find(prefix) {
            let path_start = idx + prefix.len();
            let path = line[path_start..].trim();
            if !path.is_empty() {
                return Some(path.to_string());
            }
        }
    }
    None
}

/// Emit agent event
fn emit_event(app: &AppHandle, work: &WorkUnit, event_type: &str, status: &str, error: Option<&str>) {
    let summary = match status {
        "started" => "Agent work started".to_string(),
        "completed" => "Agent work completed".to_string(),
        "failed" => format!("Agent work failed: {}", error.unwrap_or("unknown error")),
        "cancelled" => "Agent work cancelled".to_string(),
        _ => format!("Agent work status: {}", status),
    };

    let _ = emit(
        app,
        AgentEvent {
            run_id: work.id.clone(),
            repo_id: work.repo_path.clone().unwrap_or_default(),
            event_type: event_type.to_string(),
            status: status.to_string(),
            summary,
            error: error.map(|e| e.to_string()),
        },
    );
}

/// Emit progress event
fn emit_progress(app: &AppHandle, work: &WorkUnit, summary: &str) {
    let _ = emit(
        app,
        AgentEvent {
            run_id: work.id.clone(),
            repo_id: work.repo_path.clone().unwrap_or_default(),
            event_type: "agent.run.progress".to_string(),
            status: "progress".to_string(),
            summary: summary.to_string(),
            error: None,
        },
    );
}

/// Cancel a running work unit
pub fn cancel_work(work_id: &str) -> Result<bool> {
    let guard = registry()
        .lock()
        .map_err(|_| "Work registry poisoned")?;

    if let Some(handle) = guard.get(work_id) {
        handle.cancel.store(true, Ordering::Relaxed);
        Ok(true)
    } else {
        Ok(false)
    }
}

/// Get list of currently running work IDs
pub fn get_running_work_ids() -> Result<Vec<String>> {
    let guard = registry()
        .lock()
        .map_err(|_| "Work registry poisoned")?;

    Ok(guard.keys().cloned().collect())
}

/// Check if a work unit is currently running
pub fn is_running(work_id: &str) -> Result<bool> {
    let guard = registry()
        .lock()
        .map_err(|_| "Work registry poisoned")?;

    Ok(guard.contains_key(work_id))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_sanitize_output_game_mode() {
        assert_eq!(sanitize_output("", false), "");
        assert_eq!(sanitize_output("  ", false), "");
        assert_eq!(sanitize_output("Normal output", false), "Normal output");
        assert_eq!(
            sanitize_output("Contains prompt data", false),
            "[output redacted]"
        );
        assert_eq!(
            sanitize_output("Has api_key inside", false),
            "[output redacted]"
        );
    }

    #[test]
    fn test_sanitize_output_vibe_mode() {
        // Vibe mode should show more
        assert_eq!(
            sanitize_output("Contains prompt data", true),
            "Contains prompt data"
        );
    }

    #[test]
    fn test_sanitize_output_truncation() {
        let long_output = "a".repeat(200);
        let sanitized = sanitize_output(&long_output, false);
        // 160 chars + ellipsis = 161 characters (but more bytes due to UTF-8)
        assert!(sanitized.chars().count() <= 161);
        assert!(sanitized.ends_with("…"));
    }

    #[test]
    fn test_extract_file_path() {
        assert_eq!(
            extract_file_path("Modified: src/main.rs"),
            Some("src/main.rs".to_string())
        );
        assert_eq!(
            extract_file_path("Created: new_file.txt"),
            Some("new_file.txt".to_string())
        );
        assert_eq!(extract_file_path("No path here"), None);
    }

    #[test]
    fn test_estimate_progress() {
        assert_eq!(estimate_progress(Duration::from_secs(0), 100), 0.0);
        assert_eq!(estimate_progress(Duration::from_secs(50), 100), 0.5);
        assert!(estimate_progress(Duration::from_secs(200), 100) <= 0.99);
        assert_eq!(estimate_progress(Duration::from_secs(50), 0), 0.5);
    }

    #[test]
    fn test_dispatcher_config_default() {
        let config = DispatcherConfig::default();
        assert_eq!(config.checkpoint_interval_secs, CHECKPOINT_INTERVAL_SECS);
    }

    #[test]
    fn test_registry_singleton() {
        let r1 = registry();
        let r2 = registry();
        assert!(std::ptr::eq(r1, r2));
    }
}
