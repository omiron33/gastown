use crate::Result;
use crate::agent::event_bus::{emit, AgentEvent};
use crate::db;
use serde_json::json;
use std::collections::HashMap;
use std::io::{BufRead, BufReader};
use std::process::{Command, Stdio};
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc, Mutex, OnceLock,
};
use std::thread;
use std::time::{Duration, Instant};
use tauri::AppHandle;

struct RunHandle {
    cancel: Arc<AtomicBool>,
}

static RUNS: OnceLock<Mutex<HashMap<String, RunHandle>>> = OnceLock::new();

fn runs() -> &'static Mutex<HashMap<String, RunHandle>> {
    RUNS.get_or_init(|| Mutex::new(HashMap::new()))
}

fn current_branch(repo_path: &str) -> Option<String> {
    let output = Command::new("git")
        .arg("-C")
        .arg(repo_path)
        .args(["rev-parse", "--abbrev-ref", "HEAD"])
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    Some(String::from_utf8_lossy(&output.stdout).trim().to_string())
}

fn git_command(repo_path: &str, args: &[&str]) -> Result<()> {
    let status = Command::new("git")
        .arg("-C")
        .arg(repo_path)
        .args(args)
        .status()
        .map_err(|err| err.to_string())?;
    if status.success() {
        Ok(())
    } else {
        Err(format!("git command failed: {:?}", args))
    }
}

fn resolve_codex_cmd() -> String {
    std::env::var("CODEX_CLI_CMD").unwrap_or_else(|_| "codex".to_string())
}

fn resolve_codex_args(repo_path: &str, run_id: &str) -> Result<Vec<String>> {
    let args = std::env::var("CODEX_RUN_ARGS")
        .map_err(|_| "CODEX_RUN_ARGS not set; configure agent invocation".to_string())?;
    let prompt = std::env::var("CODEX_RUN_PROMPT")
        .map_err(|_| "CODEX_RUN_PROMPT not set; configure agent prompt".to_string())?;
    let replaced = args
        .split_whitespace()
        .map(|chunk| {
            chunk
                .replace("{repo_path}", repo_path)
                .replace("{run_id}", run_id)
        })
        .collect::<Vec<_>>();
    let prompt_replaced = prompt
        .replace("{repo_path}", repo_path)
        .replace("{run_id}", run_id);
    let mut output = replaced;
    output.push(prompt_replaced);
    if output.len() <= 1 {
        return Err("CODEX_RUN_ARGS resolved to empty args".to_string());
    }
    Ok(output)
}

fn verify_codex_cmd(cmd: &str) -> Result<()> {
    let output = Command::new(cmd).arg("--version").output();
    match output {
        Ok(result) if result.status.success() => Ok(()),
        _ => Err(format!("Codex CLI not available: {}", cmd)),
    }
}

pub fn start_run(
    app: AppHandle,
    repo_path: &str,
    auto_approve: bool,
) -> Result<String> {
    let run_id = db::agent::create_run(repo_path)?;
    let repo_id = repo_path.to_string();
    let cancel = Arc::new(AtomicBool::new(false));
    runs()
        .lock()
        .map_err(|_| "run registry poisoned".to_string())?
        .insert(run_id.clone(), RunHandle { cancel: cancel.clone() });

    let run_id_clone = run_id.clone();
    thread::spawn(move || {
        let max_seconds = std::env::var("AGENT_MAX_SECONDS")
            .ok()
            .and_then(|value| value.parse::<u64>().ok())
            .unwrap_or(0);
        let started_at = Instant::now();
        let _ = emit(
            &app,
            AgentEvent {
                run_id: run_id_clone.clone(),
                repo_id: repo_id.clone(),
                event_type: "agent.run.started".to_string(),
                status: "started".to_string(),
                summary: if auto_approve {
                    "Agent run started with auto-approve enabled.".to_string()
                } else {
                    "Agent run started in manual approval mode.".to_string()
                },
                error: None,
            },
        );
        let _ = db::agent::append_event(
            &run_id_clone,
            "agent.run.started",
            json!({ "status": "started", "repo_id": repo_id }),
        );

        let codex_cmd = resolve_codex_cmd();
        if let Err(error) = verify_codex_cmd(&codex_cmd) {
            let error_clone = error.clone();
            let _ = emit(
                &app,
                AgentEvent {
                    run_id: run_id_clone.clone(),
                    repo_id: repo_id.clone(),
                    event_type: "agent.run.failed".to_string(),
                    status: "failed".to_string(),
                    summary: "Codex CLI not available.".to_string(),
                    error: Some(error_clone),
                },
            );
            let _ = db::agent::append_event(
                &run_id_clone,
                "agent.run.failed",
                json!({ "status": "failed", "error": error }),
            );
            let _ = db::agent::update_run_status(&run_id_clone, "failed");
            return;
        }

        let original_branch = current_branch(&repo_id);
        let branch_name = format!("agent-run-{}", chrono::Utc::now().timestamp());

        let run_result = (|| {
            git_command(&repo_id, &["checkout", "-b", &branch_name])?;
            if cancel.load(Ordering::Relaxed) {
                return Err("Agent run cancelled before execution.".to_string());
            }
            let args = resolve_codex_args(&repo_id, &run_id_clone)?;
            let mut child = Command::new(&codex_cmd)
                .args(&args)
                .current_dir(&repo_id)
                .env("CODEX_REPO_PATH", &repo_id)
                .env("CODEX_RUN_ID", &run_id_clone)
                .env("CODEX_AUTO_APPROVE", auto_approve.to_string())
                .stdout(Stdio::piped())
                .stderr(Stdio::piped())
                .spawn()
                .map_err(|err| err.to_string())?;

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
                let tx = line_tx.clone();
                thread::spawn(move || {
                    for line in BufReader::new(stderr).lines().flatten() {
                        let _ = tx.send(("stderr".to_string(), line));
                    }
                });
            }

            loop {
                while let Ok((stream, line)) = line_rx.try_recv() {
                    let summary = sanitize_output_line(&line);
                    if summary.is_empty() {
                        continue;
                    }
                    let summary = if stream == "stderr" {
                        format!("stderr: {}", summary)
                    } else {
                        summary
                    };
                    let _ = emit(
                        &app,
                        AgentEvent {
                            run_id: run_id_clone.clone(),
                            repo_id: repo_id.clone(),
                            event_type: "agent.run.progress".to_string(),
                            status: "progress".to_string(),
                            summary,
                            error: None,
                        },
                    );
                }

                if cancel.load(Ordering::Relaxed) {
                    let _ = child.kill();
                    return Err("Agent run cancelled.".to_string());
                }

                if max_seconds > 0 && started_at.elapsed() > Duration::from_secs(max_seconds) {
                    let _ = child.kill();
                    return Err("Agent run exceeded max duration.".to_string());
                }

                if let Some(status) = child.try_wait().map_err(|err| err.to_string())? {
                    if status.success() {
                        break;
                    } else {
                        return Err(format!("Codex run failed: {}", status));
                    }
                }

                thread::sleep(Duration::from_millis(200));
            }

            Ok(())
        })();

        if let Err(error) = run_result {
            if let Some(branch) = original_branch.as_deref() {
                let _ = git_command(&repo_id, &["checkout", branch]);
            }
            let _ = git_command(&repo_id, &["branch", "-D", &branch_name]);
            let error_clone = error.clone();
            let (status, summary) = if error.contains("cancelled") {
                ("cancelled", "Agent run cancelled.")
            } else {
                ("failed", "Agent run failed during branch workflow.")
            };
            let _ = emit(
                &app,
                AgentEvent {
                    run_id: run_id_clone.clone(),
                    repo_id: repo_id.clone(),
                    event_type: if status == "cancelled" {
                        "agent.run.failed".to_string()
                    } else {
                        "agent.run.failed".to_string()
                    },
                    status: status.to_string(),
                    summary: summary.to_string(),
                    error: Some(error_clone),
                },
            );
            let _ = db::agent::append_event(
                &run_id_clone,
                "agent.run.failed",
                json!({ "status": status, "error": error }),
            );
            let _ = db::agent::update_run_status(&run_id_clone, status);
            return;
        }

        let _ = emit(
            &app,
            AgentEvent {
                run_id: run_id_clone.clone(),
                repo_id: repo_id.clone(),
                event_type: "agent.run.completed".to_string(),
                status: "completed".to_string(),
                summary: "Agent run finished with branch update.".to_string(),
                error: None,
            },
        );
        let _ = db::agent::append_event(
            &run_id_clone,
            "agent.run.completed",
            json!({ "status": "completed" }),
        );
        let _ = db::agent::update_run_status(&run_id_clone, "completed");
        let _ = runs()
            .lock()
            .map(|mut guard| guard.remove(&run_id_clone));
    });

    Ok(run_id)
}

pub fn cancel_run(run_id: &str) -> Result<String> {
    let guard = runs()
        .lock()
        .map_err(|_| "run registry poisoned".to_string())?;
    if let Some(handle) = guard.get(run_id) {
        handle.cancel.store(true, Ordering::Relaxed);
        return Ok("cancelled".to_string());
    }
    Ok("not_found".to_string())
}

fn sanitize_output_line(line: &str) -> String {
    let trimmed = line.trim();
    if trimmed.is_empty() {
        return String::new();
    }
    let lowered = trimmed.to_lowercase();
    if lowered.contains("prompt")
        || lowered.contains("system_prompt")
        || lowered.contains("messages")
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

#[cfg(test)]
mod tests {
    use super::*;

    // ========================================================================
    // sanitize_output_line Tests
    // ========================================================================

    #[test]
    fn test_sanitize_empty_line() {
        assert_eq!(sanitize_output_line(""), "");
        assert_eq!(sanitize_output_line("   "), "");
        assert_eq!(sanitize_output_line("\t\n"), "");
    }

    #[test]
    fn test_sanitize_trims_whitespace() {
        assert_eq!(sanitize_output_line("  hello  "), "hello");
        assert_eq!(sanitize_output_line("\thello\n"), "hello");
    }

    #[test]
    fn test_sanitize_redacts_prompt() {
        assert_eq!(sanitize_output_line("This contains prompt data"), "[output redacted]");
        assert_eq!(sanitize_output_line("PROMPT in uppercase"), "[output redacted]");
        assert_eq!(sanitize_output_line("ProMpT mixed case"), "[output redacted]");
    }

    #[test]
    fn test_sanitize_redacts_system_prompt() {
        assert_eq!(sanitize_output_line("Contains system_prompt key"), "[output redacted]");
        assert_eq!(sanitize_output_line("SYSTEM_PROMPT uppercase"), "[output redacted]");
    }

    #[test]
    fn test_sanitize_redacts_messages() {
        assert_eq!(sanitize_output_line("Some messages here"), "[output redacted]");
        assert_eq!(sanitize_output_line("MESSAGES field"), "[output redacted]");
    }

    #[test]
    fn test_sanitize_allows_normal_output() {
        assert_eq!(sanitize_output_line("Normal output line"), "Normal output line");
        assert_eq!(sanitize_output_line("Building project..."), "Building project...");
        assert_eq!(sanitize_output_line("Test passed!"), "Test passed!");
    }

    #[test]
    fn test_sanitize_truncates_long_output() {
        let long_line = "a".repeat(200);
        let result = sanitize_output_line(&long_line);
        // Should be 160 chars + ellipsis
        assert!(result.chars().count() <= 161);
        assert!(result.ends_with("…"));
    }

    #[test]
    fn test_sanitize_does_not_truncate_short_output() {
        let short_line = "a".repeat(100);
        let result = sanitize_output_line(&short_line);
        assert_eq!(result.len(), 100);
        assert!(!result.contains("…"));
    }

    #[test]
    fn test_sanitize_exactly_160_chars() {
        let exact_line = "a".repeat(160);
        let result = sanitize_output_line(&exact_line);
        assert_eq!(result.len(), 160);
        assert!(!result.contains("…"));
    }

    // ========================================================================
    // resolve_codex_cmd Tests
    // ========================================================================
    // Note: Uses mutex to prevent env var race conditions in parallel tests.

    #[test]
    fn test_resolve_codex_cmd_scenarios() {
        use std::sync::Mutex;
        static CMD_ENV_MUTEX: Mutex<()> = Mutex::new(());
        let _guard = CMD_ENV_MUTEX.lock().unwrap();

        // Test default (no env var set)
        std::env::remove_var("CODEX_CLI_CMD");
        assert_eq!(resolve_codex_cmd(), "codex");

        // Test custom path
        std::env::set_var("CODEX_CLI_CMD", "/custom/path/codex");
        assert_eq!(resolve_codex_cmd(), "/custom/path/codex");

        // Cleanup
        std::env::remove_var("CODEX_CLI_CMD");
    }

    // ========================================================================
    // resolve_codex_args Tests
    // ========================================================================
    // Note: These tests modify env vars and must run sequentially in one test
    // to avoid race conditions with parallel test execution.

    #[test]
    fn test_resolve_codex_args_env_scenarios() {
        // Use a static mutex to ensure these env var tests don't race
        use std::sync::Mutex;
        static ENV_MUTEX: Mutex<()> = Mutex::new(());
        let _guard = ENV_MUTEX.lock().unwrap();

        // Scenario 1: Missing CODEX_RUN_ARGS
        std::env::remove_var("CODEX_RUN_ARGS");
        std::env::remove_var("CODEX_RUN_PROMPT");
        let result = resolve_codex_args("/repo", "run-123");
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("CODEX_RUN_ARGS"));

        // Scenario 2: Has ARGS but missing PROMPT
        std::env::set_var("CODEX_RUN_ARGS", "--arg1 --arg2");
        std::env::remove_var("CODEX_RUN_PROMPT");
        let result = resolve_codex_args("/repo", "run-123");
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("CODEX_RUN_PROMPT"));

        // Scenario 3: Both set, test placeholder replacement
        std::env::set_var("CODEX_RUN_ARGS", "--repo={repo_path} --run={run_id}");
        std::env::set_var("CODEX_RUN_PROMPT", "Run task in {repo_path}");
        let result = resolve_codex_args("/my/repo", "run-abc").unwrap();
        assert!(result.contains(&"--repo=/my/repo".to_string()));
        assert!(result.contains(&"--run=run-abc".to_string()));
        assert!(result.contains(&"Run task in /my/repo".to_string()));

        // Cleanup
        std::env::remove_var("CODEX_RUN_ARGS");
        std::env::remove_var("CODEX_RUN_PROMPT");
    }

    // ========================================================================
    // cancel_run Tests
    // ========================================================================

    #[test]
    fn test_cancel_run_not_found() {
        let result = cancel_run("nonexistent-run-id").unwrap();
        assert_eq!(result, "not_found");
    }

    // ========================================================================
    // runs Registry Tests
    // ========================================================================

    #[test]
    fn test_runs_registry_singleton() {
        let r1 = runs();
        let r2 = runs();
        // Should be the same instance (pointer comparison)
        assert!(std::ptr::eq(r1, r2));
    }

    #[test]
    fn test_runs_registry_empty_initially() {
        // Registry might have entries from other tests, just verify we can lock it
        let guard = runs().lock();
        assert!(guard.is_ok());
    }
}
