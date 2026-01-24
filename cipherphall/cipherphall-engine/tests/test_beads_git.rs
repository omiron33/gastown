//! Integration test for beads/git integration
//!
//! Tests that:
//! 1. Ledger writes trigger git commits
//! 2. Auto-push is enabled by default
//! 3. Atomic writes work correctly

use std::process::Command;
use tempfile::TempDir;

use cipherphall_engine::{
    Ledger, Job,
    engine::git::GitConfig,
};

/// Create a test git repo and return paths
fn create_test_repo() -> anyhow::Result<(TempDir, std::path::PathBuf)> {
    let temp = TempDir::new()?;
    let repo_path = temp.path().to_path_buf();

    // Initialize git repo
    Command::new("git")
        .current_dir(&repo_path)
        .args(["init"])
        .output()?;

    // Configure git for tests
    Command::new("git")
        .current_dir(&repo_path)
        .args(["config", "user.email", "test@cipherphall.net"])
        .output()?;
    Command::new("git")
        .current_dir(&repo_path)
        .args(["config", "user.name", "Cipherphall Test Runner"])
        .output()?;

    // Create initial commit
    std::fs::write(repo_path.join("README.md"), "# Test Grid\n")?;
    Command::new("git")
        .current_dir(&repo_path)
        .args(["add", "."])
        .output()?;
    Command::new("git")
        .current_dir(&repo_path)
        .args(["commit", "-m", "initial"])
        .output()?;

    let grid_dir = repo_path.join(".grid");
    std::fs::create_dir_all(&grid_dir)?;

    Ok((temp, grid_dir))
}

#[test]
fn test_beads_git_commit_on_write() -> anyhow::Result<()> {
    let (_temp, grid_dir) = create_test_repo()?;

    // Create ledger with git enabled (but no auto-push for tests)
    let ledger = Ledger::with_git_config(&grid_dir, GitConfig::local_only())?;

    // Check git is enabled
    assert!(ledger.has_git());

    // Queue a test job (Job::new takes: task_text, prompt, working_dir)
    let job = Job::new(
        "Test task for beads".to_string(),
        "This is a test job for beads integration".to_string(),
        grid_dir.parent().unwrap().to_path_buf(),
    );

    ledger.queue_job(job)?;

    // Check git history
    let history = ledger.git_history(5)?;
    assert!(!history.is_empty(), "Expected git commits after ledger write");
    assert!(history[0].message.contains("grid:"), "Commit message should have grid: prefix");

    println!("Git history after job queue:");
    for commit in &history {
        println!("  {} - {}", &commit.hash[..8], commit.message);
    }

    Ok(())
}

#[test]
fn test_beads_atomic_write() -> anyhow::Result<()> {
    let (_temp, grid_dir) = create_test_repo()?;

    // Create ledger with git disabled for this test
    let ledger = Ledger::with_git_config(&grid_dir, GitConfig::disabled())?;

    // Queue multiple jobs
    for i in 0..3 {
        let job = Job::new(
            format!("Task {}", i),
            format!("Test job {} for atomic writes", i),
            grid_dir.parent().unwrap().to_path_buf(),
        );
        ledger.queue_job(job)?;
    }

    // Verify ledger file exists and has correct line count
    let ledger_path = grid_dir.join("ledger.jsonl");
    let content = std::fs::read_to_string(&ledger_path)?;
    let lines: Vec<_> = content.lines().collect();

    assert_eq!(lines.len(), 3, "Expected 3 events in ledger");

    // Verify each line is valid JSON
    for (i, line) in lines.iter().enumerate() {
        serde_json::from_str::<serde_json::Value>(line)
            .expect(&format!("Line {} should be valid JSON", i));
    }

    Ok(())
}

#[test]
fn test_git_config_defaults() {
    let config = GitConfig::default();
    assert!(config.enabled);
    assert!(!config.auto_push, "Auto-push should be disabled by default to avoid UI hangs");
    assert_eq!(config.batch_size, 0, "Immediate commits by default");
    assert_eq!(config.commit_prefix, "grid:");
}

#[test]
fn test_git_config_with_auto_push() {
    let config = GitConfig::with_auto_push();
    assert!(config.enabled);
    assert!(config.auto_push, "Auto-push should be enabled when using with_auto_push()");
}
