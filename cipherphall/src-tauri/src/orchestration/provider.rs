use crate::Result;
use serde::{Deserialize, Serialize};
use std::process::Command;

/// Supported agent providers
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum AgentProvider {
    ClaudeCode,
    CodexCli,
}

impl Default for AgentProvider {
    fn default() -> Self {
        AgentProvider::ClaudeCode
    }
}

impl AgentProvider {
    pub fn as_str(&self) -> &'static str {
        match self {
            AgentProvider::ClaudeCode => "claude",
            AgentProvider::CodexCli => "codex",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s.to_lowercase().as_str() {
            "claude" | "claude_code" | "claudecode" => Some(AgentProvider::ClaudeCode),
            "codex" | "codex_cli" | "codexcli" => Some(AgentProvider::CodexCli),
            _ => None,
        }
    }

    pub fn command(&self) -> &'static str {
        match self {
            AgentProvider::ClaudeCode => "claude",
            AgentProvider::CodexCli => "codex",
        }
    }

    pub fn env_key_name(&self) -> &'static str {
        match self {
            AgentProvider::ClaudeCode => "ANTHROPIC_API_KEY",
            AgentProvider::CodexCli => "OPENAI_API_KEY",
        }
    }
}

/// Provider configuration
#[derive(Clone, Debug)]
pub struct ProviderConfig {
    pub provider: AgentProvider,
    pub command: String,
    pub api_key: Option<String>,
    pub extra_args: Vec<String>,
}

impl ProviderConfig {
    /// Create config from environment variables
    pub fn from_env() -> Self {
        let provider = std::env::var("AGENT_PROVIDER")
            .ok()
            .and_then(|s| AgentProvider::from_str(&s))
            .unwrap_or_else(detect_default_provider);

        let command = resolve_command(&provider);
        let api_key = resolve_api_key(&provider);
        let extra_args = resolve_extra_args(&provider);

        Self {
            provider,
            command,
            api_key,
            extra_args,
        }
    }

    /// Create config for a specific provider
    pub fn for_provider(provider: AgentProvider) -> Self {
        let command = resolve_command(&provider);
        let api_key = resolve_api_key(&provider);
        let extra_args = resolve_extra_args(&provider);

        Self {
            provider,
            command,
            api_key,
            extra_args,
        }
    }

    /// Check if the provider CLI is available
    pub fn verify(&self) -> Result<()> {
        verify_cli(&self.command)
    }

    /// Build command arguments for a task
    pub fn build_args(&self, prompt: &str, repo_path: Option<&str>) -> Vec<String> {
        let mut args = self.extra_args.clone();

        match self.provider {
            AgentProvider::ClaudeCode => {
                args.push("--print".to_string());
                args.push("--dangerously-skip-permissions".to_string());
                args.push("-p".to_string());
                args.push(prompt.to_string());
            }
            AgentProvider::CodexCli => {
                // Codex CLI uses different argument structure
                if let Some(path) = repo_path {
                    args.push("--cwd".to_string());
                    args.push(path.to_string());
                }
                args.push(prompt.to_string());
            }
        }

        args
    }

    /// Build command arguments for resuming from checkpoint
    pub fn build_resume_args(
        &self,
        prompt: &str,
        context_summary: Option<&str>,
        repo_path: Option<&str>,
    ) -> Vec<String> {
        let resume_prompt = if let Some(context) = context_summary {
            format!(
                "RESUME FROM CHECKPOINT:\n{}\n\nORIGINAL TASK:\n{}",
                context, prompt
            )
        } else {
            prompt.to_string()
        };

        self.build_args(&resume_prompt, repo_path)
    }
}

/// Detect which provider is available by default
fn detect_default_provider() -> AgentProvider {
    // Prefer Claude Code if available
    if is_cli_available("claude") {
        return AgentProvider::ClaudeCode;
    }

    // Fall back to Codex CLI
    if is_cli_available("codex") {
        return AgentProvider::CodexCli;
    }

    // Default to Claude Code even if not available (will error on verify)
    AgentProvider::ClaudeCode
}

/// Resolve the command path for a provider
fn resolve_command(provider: &AgentProvider) -> String {
    let env_var = match provider {
        AgentProvider::ClaudeCode => "CLAUDE_CLI_CMD",
        AgentProvider::CodexCli => "CODEX_CLI_CMD",
    };

    std::env::var(env_var).unwrap_or_else(|_| provider.command().to_string())
}

/// Resolve the API key for a provider
fn resolve_api_key(provider: &AgentProvider) -> Option<String> {
    std::env::var(provider.env_key_name()).ok()
}

/// Resolve extra arguments for a provider
fn resolve_extra_args(provider: &AgentProvider) -> Vec<String> {
    let env_var = match provider {
        AgentProvider::ClaudeCode => "CLAUDE_EXTRA_ARGS",
        AgentProvider::CodexCli => "CODEX_EXTRA_ARGS",
    };

    std::env::var(env_var)
        .ok()
        .map(|s| s.split_whitespace().map(|s| s.to_string()).collect())
        .unwrap_or_default()
}

/// Check if a CLI is available on the system
fn is_cli_available(command: &str) -> bool {
    Command::new(command)
        .arg("--version")
        .output()
        .map(|output| output.status.success())
        .unwrap_or(false)
}

/// Verify a CLI is available and working
fn verify_cli(command: &str) -> Result<()> {
    let output = Command::new(command).arg("--version").output();

    match output {
        Ok(result) if result.status.success() => Ok(()),
        Ok(result) => Err(format!(
            "CLI '{}' returned error: {}",
            command,
            String::from_utf8_lossy(&result.stderr)
        )),
        Err(e) => Err(format!(
            "CLI '{}' not found or not executable: {}. Please install the {} CLI or configure an API key.",
            command,
            e,
            command
        )),
    }
}

/// List all available providers
pub fn list_available_providers() -> Vec<AgentProvider> {
    let mut available = Vec::new();

    if is_cli_available("claude") {
        available.push(AgentProvider::ClaudeCode);
    }

    if is_cli_available("codex") {
        available.push(AgentProvider::CodexCli);
    }

    available
}

/// Get provider info for display
#[derive(Clone, Debug, Serialize)]
pub struct ProviderInfo {
    pub provider: String,
    pub available: bool,
    pub has_api_key: bool,
    pub command: String,
}

pub fn get_provider_info(provider: &AgentProvider) -> ProviderInfo {
    let config = ProviderConfig::for_provider(provider.clone());

    ProviderInfo {
        provider: provider.as_str().to_string(),
        available: config.verify().is_ok(),
        has_api_key: config.api_key.is_some(),
        command: config.command.clone(),
    }
}

pub fn list_provider_info() -> Vec<ProviderInfo> {
    vec![
        get_provider_info(&AgentProvider::ClaudeCode),
        get_provider_info(&AgentProvider::CodexCli),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_agent_provider_as_str() {
        assert_eq!(AgentProvider::ClaudeCode.as_str(), "claude");
        assert_eq!(AgentProvider::CodexCli.as_str(), "codex");
    }

    #[test]
    fn test_agent_provider_from_str() {
        assert_eq!(
            AgentProvider::from_str("claude"),
            Some(AgentProvider::ClaudeCode)
        );
        assert_eq!(
            AgentProvider::from_str("CLAUDE"),
            Some(AgentProvider::ClaudeCode)
        );
        assert_eq!(
            AgentProvider::from_str("claude_code"),
            Some(AgentProvider::ClaudeCode)
        );
        assert_eq!(
            AgentProvider::from_str("codex"),
            Some(AgentProvider::CodexCli)
        );
        assert_eq!(
            AgentProvider::from_str("codex_cli"),
            Some(AgentProvider::CodexCli)
        );
        assert_eq!(AgentProvider::from_str("unknown"), None);
    }

    #[test]
    fn test_agent_provider_command() {
        assert_eq!(AgentProvider::ClaudeCode.command(), "claude");
        assert_eq!(AgentProvider::CodexCli.command(), "codex");
    }

    #[test]
    fn test_agent_provider_env_key() {
        assert_eq!(AgentProvider::ClaudeCode.env_key_name(), "ANTHROPIC_API_KEY");
        assert_eq!(AgentProvider::CodexCli.env_key_name(), "OPENAI_API_KEY");
    }

    #[test]
    fn test_provider_config_build_args_claude() {
        let config = ProviderConfig {
            provider: AgentProvider::ClaudeCode,
            command: "claude".to_string(),
            api_key: None,
            extra_args: vec![],
        };

        let args = config.build_args("do something", Some("/repo"));
        assert!(args.contains(&"--print".to_string()));
        assert!(args.contains(&"-p".to_string()));
        assert!(args.contains(&"do something".to_string()));
    }

    #[test]
    fn test_provider_config_build_args_codex() {
        let config = ProviderConfig {
            provider: AgentProvider::CodexCli,
            command: "codex".to_string(),
            api_key: None,
            extra_args: vec![],
        };

        let args = config.build_args("do something", Some("/repo"));
        assert!(args.contains(&"--cwd".to_string()));
        assert!(args.contains(&"/repo".to_string()));
        assert!(args.contains(&"do something".to_string()));
    }

    #[test]
    fn test_provider_config_build_resume_args() {
        let config = ProviderConfig {
            provider: AgentProvider::ClaudeCode,
            command: "claude".to_string(),
            api_key: None,
            extra_args: vec![],
        };

        let args =
            config.build_resume_args("original task", Some("was working on auth"), Some("/repo"));
        let prompt = args.last().unwrap();
        assert!(prompt.contains("RESUME FROM CHECKPOINT"));
        assert!(prompt.contains("was working on auth"));
        assert!(prompt.contains("original task"));
    }

    #[test]
    fn test_provider_info_serialization() {
        let info = ProviderInfo {
            provider: "claude".to_string(),
            available: true,
            has_api_key: false,
            command: "claude".to_string(),
        };
        let json = serde_json::to_string(&info).unwrap();
        assert!(json.contains("\"provider\":\"claude\""));
        assert!(json.contains("\"available\":true"));
    }
}
