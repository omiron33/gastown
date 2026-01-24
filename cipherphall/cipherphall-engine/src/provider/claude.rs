//! Claude Code CLI Provider
//!
//! Integration with the Claude Code CLI for running prompts.
//! Ms. Claude is the professional fixer who gets things done.

use std::path::PathBuf;

use anyhow::Result;
use tokio::process::Command;

use crate::engine::types::Provider as ProviderType;
use super::traits::{Provider, ProviderConfig, ProviderProcess, command_exists};

/// Claude Code CLI provider (Ms. Claude)
pub struct ClaudeProvider {
    config: ProviderConfig,
}

impl ClaudeProvider {
    /// Create a new Claude provider
    pub fn new(working_dir: PathBuf) -> Self {
        Self {
            config: ProviderConfig::claude(working_dir),
        }
    }

    /// Create with custom config
    pub fn with_config(config: ProviderConfig) -> Self {
        Self { config }
    }

    /// Get the config
    pub fn config(&self) -> &ProviderConfig {
        &self.config
    }
}

#[async_trait::async_trait]
impl Provider for ClaudeProvider {
    fn provider_type(&self) -> ProviderType {
        ProviderType::Claude
    }

    fn fixer_name(&self) -> &str {
        "Ms. Claude"
    }

    async fn is_available(&self) -> bool {
        command_exists(&self.config.command).await
    }

    async fn spawn(&self, prompt: &str) -> Result<ProviderProcess> {
        let mut cmd = Command::new(&self.config.command);

        // Set working directory
        cmd.current_dir(&self.config.working_dir);

        // Add base args
        for arg in &self.config.base_args {
            cmd.arg(arg);
        }

        // Add system prompt if configured (for persona/character support)
        if let Some(ref system_prompt) = self.config.system_prompt {
            cmd.arg("--system-prompt");
            cmd.arg(system_prompt);
        }

        // Add the prompt as the last argument
        cmd.arg(prompt);

        // Set environment variables
        for (key, value) in &self.config.env_vars {
            cmd.env(key, value);
        }

        // Capture stdout and stderr
        cmd.stdout(std::process::Stdio::piped());
        cmd.stderr(std::process::Stdio::piped());

        let child = cmd.spawn()?;

        Ok(ProviderProcess {
            child,
            config: self.config.clone(),
            prompt: prompt.to_string(),
        })
    }
}

/// Create a Claude provider with default settings
pub fn claude(working_dir: PathBuf) -> ClaudeProvider {
    ClaudeProvider::new(working_dir)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_claude_provider_creation() {
        let provider = ClaudeProvider::new(PathBuf::from("/project"));
        assert_eq!(provider.fixer_name(), "Ms. Claude");
        assert_eq!(provider.config().command, "claude");
    }

    #[tokio::test]
    async fn test_claude_availability_check() {
        let provider = ClaudeProvider::new(PathBuf::from("."));
        // This will return true or false depending on whether claude is installed
        let _ = provider.is_available().await;
    }
}
