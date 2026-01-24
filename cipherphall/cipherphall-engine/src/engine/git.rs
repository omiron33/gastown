//! Git Backend for Beads-style Persistence
//!
//! Implements git-backed JSONL storage following the Beads pattern:
//! - Append-only JSONL files in `.grid/`
//! - Automatic git commits for versioning
//! - Atomic writes (write to .tmp, rename)
//! - Full history and rewind capability
//!
//! Reference: https://github.com/steveyegge/beads

use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Mutex;

use anyhow::{Context, Result};

/// Configuration for git integration
#[derive(Debug, Clone)]
pub struct GitConfig {
    /// Whether git integration is enabled
    pub enabled: bool,
    /// Commit after every N writes (0 = immediate, >0 = batched)
    pub batch_size: u32,
    /// Auto-push to remote after commit
    pub auto_push: bool,
    /// Commit message prefix
    pub commit_prefix: String,
}

impl Default for GitConfig {
    fn default() -> Self {
        Self {
            enabled: true,
            batch_size: 0, // Immediate commits by default (Beads pattern)
            auto_push: false, // No auto-push by default (avoids UI hangs)
            commit_prefix: "grid:".to_string(),
        }
    }
}

impl GitConfig {
    /// Create config with batched commits
    pub fn batched(batch_size: u32) -> Self {
        Self {
            batch_size,
            ..Default::default()
        }
    }

    /// Create config with git disabled
    pub fn disabled() -> Self {
        Self {
            enabled: false,
            ..Default::default()
        }
    }

    /// Create config with local-only commits (no auto-push)
    /// Note: This is now the same as default()
    pub fn local_only() -> Self {
        Self {
            auto_push: false,
            ..Default::default()
        }
    }

    /// Create config with auto-push enabled
    /// Warning: Auto-push can cause UI lag due to network operations
    pub fn with_auto_push() -> Self {
        Self {
            auto_push: true,
            ..Default::default()
        }
    }
}

/// Git backend for managing `.grid/` directory versioning
pub struct GitBackend {
    /// Root directory of the git repository
    repo_root: PathBuf,
    /// Path to the .grid directory
    grid_dir: PathBuf,
    /// Configuration
    config: GitConfig,
    /// Number of writes since last commit
    writes_since_commit: AtomicU64,
    /// Lock for git operations
    git_lock: Mutex<()>,
}

impl GitBackend {
    /// Create a new git backend
    pub fn new(grid_dir: &Path, config: GitConfig) -> Result<Self> {
        // Find the repo root (walk up to find .git)
        let repo_root = find_repo_root(grid_dir)?;

        Ok(Self {
            repo_root,
            grid_dir: grid_dir.to_path_buf(),
            config,
            writes_since_commit: AtomicU64::new(0),
            git_lock: Mutex::new(()),
        })
    }

    /// Check if git is available and repo is valid
    pub fn is_available(&self) -> bool {
        if !self.config.enabled {
            return false;
        }

        // Check if git command exists
        Command::new("git")
            .arg("--version")
            .output()
            .map(|o| o.status.success())
            .unwrap_or(false)
    }

    /// Initialize .grid directory in git (add to tracking if not already)
    pub fn init(&self) -> Result<()> {
        if !self.config.enabled {
            return Ok(());
        }

        let _lock = self.git_lock.lock().map_err(|e| anyhow::anyhow!("{}", e))?;

        // Ensure .grid is not in .gitignore (or add exception)
        // For now, we just try to add it
        let grid_relative = self.grid_dir.strip_prefix(&self.repo_root)
            .unwrap_or(&self.grid_dir);

        // Check if .grid is already tracked
        let status = Command::new("git")
            .current_dir(&self.repo_root)
            .args(["ls-files", "--error-unmatch"])
            .arg(grid_relative.join("ledger.jsonl"))
            .output();

        // If not tracked and file exists, add it
        if status.map(|o| !o.status.success()).unwrap_or(true) {
            if self.grid_dir.join("ledger.jsonl").exists() {
                self.stage_grid_files()?;
            }
        }

        Ok(())
    }

    /// Record a write (called after each ledger append)
    /// Returns true if a commit should be made
    pub fn record_write(&self) -> bool {
        if !self.config.enabled {
            return false;
        }

        let count = self.writes_since_commit.fetch_add(1, Ordering::SeqCst) + 1;

        // If batch_size is 0, always commit
        // Otherwise, commit when we hit the batch size
        if self.config.batch_size == 0 {
            true
        } else {
            count >= self.config.batch_size as u64
        }
    }

    /// Stage all .grid files
    fn stage_grid_files(&self) -> Result<()> {
        let grid_relative = self.grid_dir.strip_prefix(&self.repo_root)
            .unwrap_or(&self.grid_dir);

        let output = Command::new("git")
            .current_dir(&self.repo_root)
            .args(["add", "-A"])
            .arg(grid_relative)
            .output()
            .context("Failed to run git add")?;

        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            // Ignore errors about nothing to add
            if !stderr.contains("nothing to commit") {
                anyhow::bail!("git add failed: {}", stderr);
            }
        }

        Ok(())
    }

    /// Commit the current .grid state
    pub fn commit(&self, message: &str) -> Result<bool> {
        if !self.config.enabled {
            return Ok(false);
        }

        let _lock = self.git_lock.lock().map_err(|e| anyhow::anyhow!("{}", e))?;

        // Stage .grid files
        self.stage_grid_files()?;

        // Check if there are changes to commit
        let status = Command::new("git")
            .current_dir(&self.repo_root)
            .args(["diff", "--cached", "--quiet"])
            .status()
            .context("Failed to check git status")?;

        if status.success() {
            // No changes staged
            return Ok(false);
        }

        // Build commit message
        let full_message = format!("{} {}", self.config.commit_prefix, message);

        // Commit
        let output = Command::new("git")
            .current_dir(&self.repo_root)
            .args(["commit", "-m", &full_message])
            .output()
            .context("Failed to run git commit")?;

        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            // Ignore "nothing to commit" - not an error
            if stderr.contains("nothing to commit") {
                return Ok(false);
            }
            anyhow::bail!("git commit failed: {}", stderr);
        }

        // Reset write counter
        self.writes_since_commit.store(0, Ordering::SeqCst);

        // Auto-push if configured
        if self.config.auto_push {
            self.push()?;
        }

        Ok(true)
    }

    /// Commit with an event-based message
    pub fn commit_event(&self, event_type: &str, details: Option<&str>) -> Result<bool> {
        let message = match details {
            Some(d) => format!("{} - {}", event_type, d),
            None => event_type.to_string(),
        };
        self.commit(&message)
    }

    /// Push to remote
    pub fn push(&self) -> Result<()> {
        if !self.config.enabled {
            return Ok(());
        }

        let _lock = self.git_lock.lock().map_err(|e| anyhow::anyhow!("{}", e))?;

        let output = Command::new("git")
            .current_dir(&self.repo_root)
            .args(["push"])
            .output()
            .context("Failed to run git push")?;

        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            anyhow::bail!("git push failed: {}", stderr);
        }

        Ok(())
    }

    /// Get the current HEAD commit hash
    pub fn head_hash(&self) -> Result<String> {
        let output = Command::new("git")
            .current_dir(&self.repo_root)
            .args(["rev-parse", "HEAD"])
            .output()
            .context("Failed to get HEAD hash")?;

        if !output.status.success() {
            anyhow::bail!("git rev-parse failed");
        }

        Ok(String::from_utf8_lossy(&output.stdout).trim().to_string())
    }

    /// Get commit history for .grid files
    pub fn history(&self, limit: usize) -> Result<Vec<CommitInfo>> {
        let grid_relative = self.grid_dir.strip_prefix(&self.repo_root)
            .unwrap_or(&self.grid_dir);

        let output = Command::new("git")
            .current_dir(&self.repo_root)
            .args([
                "log",
                &format!("-{}", limit),
                "--pretty=format:%H|%s|%ai",
                "--",
            ])
            .arg(grid_relative)
            .output()
            .context("Failed to get git log")?;

        if !output.status.success() {
            anyhow::bail!("git log failed");
        }

        let commits: Vec<CommitInfo> = String::from_utf8_lossy(&output.stdout)
            .lines()
            .filter_map(|line| {
                let parts: Vec<&str> = line.split('|').collect();
                if parts.len() >= 3 {
                    Some(CommitInfo {
                        hash: parts[0].to_string(),
                        message: parts[1].to_string(),
                        date: parts[2].to_string(),
                    })
                } else {
                    None
                }
            })
            .collect();

        Ok(commits)
    }

    /// Flush any pending writes (commit if batched)
    pub fn flush(&self) -> Result<bool> {
        let count = self.writes_since_commit.load(Ordering::SeqCst);
        if count > 0 {
            self.commit(&format!("flush {} writes", count))
        } else {
            Ok(false)
        }
    }
}

/// Information about a git commit
#[derive(Debug, Clone)]
pub struct CommitInfo {
    pub hash: String,
    pub message: String,
    pub date: String,
}

/// Find the git repository root by walking up from the given path
fn find_repo_root(start: &Path) -> Result<PathBuf> {
    let mut current = start.to_path_buf();

    // If start doesn't exist, use its parent
    if !current.exists() {
        current = current.parent()
            .ok_or_else(|| anyhow::anyhow!("Cannot find parent directory"))?
            .to_path_buf();
    }

    // Canonicalize to resolve symlinks
    if current.exists() {
        current = current.canonicalize()
            .unwrap_or(current);
    }

    loop {
        if current.join(".git").exists() {
            return Ok(current);
        }

        match current.parent() {
            Some(parent) => current = parent.to_path_buf(),
            None => anyhow::bail!("Not inside a git repository"),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    fn create_test_repo() -> Result<(TempDir, PathBuf)> {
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
            .args(["config", "user.email", "test@test.com"])
            .output()?;
        Command::new("git")
            .current_dir(&repo_path)
            .args(["config", "user.name", "Test"])
            .output()?;

        // Create initial commit
        std::fs::write(repo_path.join("README.md"), "test")?;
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
    fn test_git_backend_creation() {
        let (temp, grid_dir) = create_test_repo().unwrap();
        let backend = GitBackend::new(&grid_dir, GitConfig::default()).unwrap();
        assert!(backend.is_available());
        drop(temp);
    }

    #[test]
    fn test_git_commit() {
        let (temp, grid_dir) = create_test_repo().unwrap();
        let backend = GitBackend::new(&grid_dir, GitConfig::default()).unwrap();

        // Write a test file
        std::fs::write(grid_dir.join("test.jsonl"), r#"{"test": true}"#).unwrap();

        // Commit
        let committed = backend.commit("test commit").unwrap();
        assert!(committed);

        // Second commit with no changes should return false
        let committed2 = backend.commit("no changes").unwrap();
        assert!(!committed2);

        drop(temp);
    }

    #[test]
    fn test_disabled_git() {
        let (temp, grid_dir) = create_test_repo().unwrap();
        let backend = GitBackend::new(&grid_dir, GitConfig::disabled()).unwrap();

        assert!(!backend.is_available());
        assert!(!backend.record_write());
        assert!(!backend.commit("test").unwrap());

        drop(temp);
    }

    #[test]
    fn test_batched_commits() {
        let (temp, grid_dir) = create_test_repo().unwrap();
        let backend = GitBackend::new(&grid_dir, GitConfig::batched(3)).unwrap();

        // First two writes shouldn't trigger commit
        assert!(!backend.record_write());
        assert!(!backend.record_write());
        // Third write should trigger
        assert!(backend.record_write());

        drop(temp);
    }
}
