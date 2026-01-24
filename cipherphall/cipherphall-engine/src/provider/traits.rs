//! Provider Traits
//!
//! Defines the interface for AI coding agent providers (Fixers).
//! Providers can spawn CLI processes and manage their lifecycle.

use std::path::PathBuf;
use std::process::ExitStatus;

use anyhow::Result;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Child;
use tokio::sync::mpsc;

use crate::engine::types::Provider as ProviderType;

/// Output line from a provider process
#[derive(Debug, Clone)]
pub enum OutputLine {
    Stdout(String),
    Stderr(String),
    Exit(i32),
}

/// Configuration for a provider
#[derive(Debug, Clone)]
pub struct ProviderConfig {
    /// Provider type
    pub provider_type: ProviderType,
    /// CLI command to execute
    pub command: String,
    /// Base arguments (before prompt)
    pub base_args: Vec<String>,
    /// Working directory
    pub working_dir: PathBuf,
    /// Whether this provider is available
    pub available: bool,
    /// Environment variables to set
    pub env_vars: Vec<(String, String)>,
    /// Optional system prompt for persona/character configuration
    pub system_prompt: Option<String>,
}

impl ProviderConfig {
    /// Create config for Claude Code CLI
    pub fn claude(working_dir: PathBuf) -> Self {
        Self {
            provider_type: ProviderType::Claude,
            command: "claude".to_string(),
            base_args: vec!["-p".to_string()],
            working_dir,
            available: true,
            env_vars: Vec::new(),
            system_prompt: None,
        }
    }

    /// Create config for Codex CLI
    /// Uses `codex exec` for non-interactive mode (required when stdout is not a TTY)
    pub fn codex(working_dir: PathBuf) -> Self {
        Self {
            provider_type: ProviderType::Codex,
            command: "codex".to_string(),
            base_args: vec!["exec".to_string()],
            working_dir,
            available: true,
            env_vars: Vec::new(),
            system_prompt: None,
        }
    }

    /// Create a custom provider config
    pub fn custom(command: String, args: Vec<String>, working_dir: PathBuf) -> Self {
        Self {
            provider_type: ProviderType::Custom(command.clone()),
            command,
            base_args: args,
            working_dir,
            available: true,
            env_vars: Vec::new(),
            system_prompt: None,
        }
    }

    /// Add an environment variable
    pub fn with_env(mut self, key: impl Into<String>, value: impl Into<String>) -> Self {
        self.env_vars.push((key.into(), value.into()));
        self
    }

    /// Set availability
    pub fn with_available(mut self, available: bool) -> Self {
        self.available = available;
        self
    }

    /// Set the system prompt for persona/character configuration
    pub fn with_system_prompt(mut self, prompt: impl Into<String>) -> Self {
        self.system_prompt = Some(prompt.into());
        self
    }
}

/// Result of running a provider
#[derive(Debug)]
pub struct ProviderResult {
    /// Exit status of the process
    pub exit_status: ExitStatus,
    /// Captured stdout
    pub stdout: String,
    /// Captured stderr
    pub stderr: String,
    /// Whether the run was successful
    pub success: bool,
    /// Error message if failed
    pub error: Option<String>,
}

impl ProviderResult {
    pub fn success(exit_status: ExitStatus, stdout: String, stderr: String) -> Self {
        Self {
            exit_status,
            stdout,
            stderr,
            success: true,
            error: None,
        }
    }

    pub fn failure(exit_status: ExitStatus, stdout: String, stderr: String, error: String) -> Self {
        Self {
            exit_status,
            stdout,
            stderr,
            success: false,
            error: Some(error),
        }
    }
}

/// A running provider process
pub struct ProviderProcess {
    /// The child process
    pub child: Child,
    /// The config used to spawn it
    pub config: ProviderConfig,
    /// The prompt that was sent
    pub prompt: String,
}

impl ProviderProcess {
    /// Wait for the process to complete and capture output
    pub async fn wait_with_output(self) -> Result<ProviderResult> {
        let output = self.child.wait_with_output().await?;

        let stdout = String::from_utf8_lossy(&output.stdout).to_string();
        let stderr = String::from_utf8_lossy(&output.stderr).to_string();

        if output.status.success() {
            Ok(ProviderResult::success(output.status, stdout, stderr))
        } else {
            let error = if !stderr.is_empty() {
                stderr.clone()
            } else {
                format!("Process exited with status: {}", output.status)
            };
            Ok(ProviderResult::failure(output.status, stdout, stderr, error))
        }
    }

    /// Stream output lines as they come, returning a channel receiver
    pub fn stream_output(mut self) -> (mpsc::Receiver<OutputLine>, tokio::task::JoinHandle<ProviderResult>) {
        let (tx, rx) = mpsc::channel(100);

        let handle = tokio::spawn(async move {
            // Take stdout and stderr
            let stdout = self.child.stdout.take();
            let stderr = self.child.stderr.take();

            // Spawn tasks to read stdout and stderr concurrently
            let tx_out = tx.clone();
            let stdout_handle = tokio::spawn(async move {
                let mut lines = Vec::new();
                if let Some(stdout) = stdout {
                    let reader = BufReader::new(stdout);
                    let mut line_reader = reader.lines();
                    while let Ok(Some(line)) = line_reader.next_line().await {
                        let _ = tx_out.send(OutputLine::Stdout(line.clone())).await;
                        lines.push(line);
                    }
                }
                lines.join("\n")
            });

            let tx_err = tx.clone();
            let stderr_handle = tokio::spawn(async move {
                let mut lines = Vec::new();
                if let Some(stderr) = stderr {
                    let reader = BufReader::new(stderr);
                    let mut line_reader = reader.lines();
                    while let Ok(Some(line)) = line_reader.next_line().await {
                        let _ = tx_err.send(OutputLine::Stderr(line.clone())).await;
                        lines.push(line);
                    }
                }
                lines.join("\n")
            });

            // Wait for the process and output collection
            let status = self.child.wait().await;
            let all_stdout = stdout_handle.await.unwrap_or_default();
            let all_stderr = stderr_handle.await.unwrap_or_default();

            let exit_code = status.as_ref().map(|s| s.code().unwrap_or(-1)).unwrap_or(-1);
            let _ = tx.send(OutputLine::Exit(exit_code)).await;

            match status {
                Ok(exit_status) if exit_status.success() => {
                    ProviderResult::success(exit_status, all_stdout, all_stderr)
                }
                Ok(exit_status) => {
                    let error = if !all_stderr.is_empty() {
                        all_stderr.clone()
                    } else {
                        format!("Process exited with status: {}", exit_status)
                    };
                    ProviderResult::failure(exit_status, all_stdout, all_stderr, error)
                }
                Err(e) => {
                    // Create a fake exit status for error case
                    use std::os::unix::process::ExitStatusExt;
                    let fake_status = ExitStatus::from_raw(1);
                    ProviderResult::failure(fake_status, all_stdout, all_stderr, e.to_string())
                }
            }
        });

        (rx, handle)
    }

    /// Check process status without blocking
    pub fn status(&mut self) -> Result<Option<ExitStatus>> {
        Ok(self.child.try_wait()?)
    }

    /// Kill the running process
    pub async fn kill(&mut self) -> Result<()> {
        self.child.kill().await?;
        Ok(())
    }
}

/// Trait for AI coding agent providers
#[async_trait::async_trait]
pub trait Provider: Send + Sync {
    /// Get the provider type
    fn provider_type(&self) -> ProviderType;

    /// Get the fixer name (display name)
    fn fixer_name(&self) -> &str;

    /// Check if this provider is available (CLI exists)
    async fn is_available(&self) -> bool;

    /// Spawn a process to execute a prompt
    async fn spawn(&self, prompt: &str) -> Result<ProviderProcess>;

    /// Check process status (non-blocking)
    async fn status(&self, process: &mut ProviderProcess) -> Result<Option<ExitStatus>> {
        process.status()
    }

    /// Kill a running process
    async fn kill(&self, process: &mut ProviderProcess) -> Result<()> {
        process.kill().await
    }

    /// Run a prompt and wait for completion
    async fn run(&self, prompt: &str) -> Result<ProviderResult> {
        let process = self.spawn(prompt).await?;
        process.wait_with_output().await
    }
}

/// Check if a command exists in PATH
pub async fn command_exists(command: &str) -> bool {
    tokio::process::Command::new("which")
        .arg(command)
        .output()
        .await
        .map(|o| o.status.success())
        .unwrap_or(false)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_provider_config_claude() {
        let config = ProviderConfig::claude(PathBuf::from("/project"));
        assert_eq!(config.command, "claude");
        assert_eq!(config.base_args, vec!["-p"]);
    }

    #[test]
    fn test_provider_config_codex() {
        let config = ProviderConfig::codex(PathBuf::from("/project"));
        assert_eq!(config.command, "codex");
        assert_eq!(config.base_args, vec!["exec"]); // Non-interactive mode
    }

    #[test]
    fn test_provider_config_custom() {
        let config = ProviderConfig::custom(
            "my-cli".into(),
            vec!["--arg".into()],
            PathBuf::from("/project"),
        );
        assert_eq!(config.command, "my-cli");
        assert_eq!(config.base_args, vec!["--arg"]);
    }

    #[test]
    fn test_provider_config_with_env() {
        let config = ProviderConfig::claude(PathBuf::from("/project"))
            .with_env("API_KEY", "secret");
        assert_eq!(config.env_vars.len(), 1);
        assert_eq!(config.env_vars[0], ("API_KEY".into(), "secret".into()));
    }
}
