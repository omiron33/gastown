//! Codex CLI Provider
//!
//! Integration with the Codex CLI for running prompts.
//! Mr. Codex is the casual fixer who knows the streets.

use std::path::PathBuf;

use anyhow::Result;
use tokio::process::Command;

use crate::engine::types::Provider as ProviderType;
use super::traits::{Provider, ProviderConfig, ProviderProcess, command_exists};

/// Codex CLI provider (Mr. Codex)
pub struct CodexProvider {
    config: ProviderConfig,
}

impl CodexProvider {
    /// Create a new Codex provider
    pub fn new(working_dir: PathBuf) -> Self {
        Self {
            config: ProviderConfig::codex(working_dir),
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
impl Provider for CodexProvider {
    fn provider_type(&self) -> ProviderType {
        ProviderType::Codex
    }

    fn fixer_name(&self) -> &str {
        "Mr. Codex"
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

        // Build the final prompt, prepending system prompt if configured
        // (Codex doesn't have a --system-prompt flag, so we prepend to the user prompt)
        let final_prompt = if let Some(ref system_prompt) = self.config.system_prompt {
            format!(
                "<system>\n{}\n</system>\n\n{}",
                system_prompt, prompt
            )
        } else {
            prompt.to_string()
        };

        // Add the prompt as the last argument
        cmd.arg(&final_prompt);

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
            prompt: final_prompt,
        })
    }
}

/// Create a Codex provider with default settings
pub fn codex(working_dir: PathBuf) -> CodexProvider {
    CodexProvider::new(working_dir)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_codex_provider_creation() {
        let provider = CodexProvider::new(PathBuf::from("/project"));
        assert_eq!(provider.fixer_name(), "Mr. Codex");
        assert_eq!(provider.config().command, "codex");
    }

    #[tokio::test]
    async fn test_codex_availability_check() {
        let provider = CodexProvider::new(PathBuf::from("."));
        // This will return true or false depending on whether codex is installed
        let _ = provider.is_available().await;
    }
}
