//! AI Provider abstraction (Fixers)
//!
//! This module handles:
//! - Spawning Claude Code CLI and Codex CLI
//! - Provider trait for different AI backends
//! - Managing CLI process lifecycle

pub mod traits;
pub mod claude;
pub mod codex;

pub use traits::{Provider, ProviderConfig, ProviderProcess, ProviderResult, command_exists};
pub use claude::{ClaudeProvider, claude};
pub use codex::{CodexProvider, codex};

use std::sync::Arc;
use std::path::PathBuf;
use crate::engine::types::Provider as ProviderType;

/// Detect available providers
pub async fn detect_providers(working_dir: &PathBuf) -> Vec<Arc<dyn Provider>> {
    let mut providers: Vec<Arc<dyn Provider>> = Vec::new();

    let claude_provider = ClaudeProvider::new(working_dir.clone());
    if claude_provider.is_available().await {
        providers.push(Arc::new(claude_provider));
    }

    let codex_provider = CodexProvider::new(working_dir.clone());
    if codex_provider.is_available().await {
        providers.push(Arc::new(codex_provider));
    }

    providers
}

/// Create a provider from a type
pub fn create_provider(provider_type: ProviderType, working_dir: PathBuf) -> Arc<dyn Provider> {
    match provider_type {
        ProviderType::Claude => Arc::new(ClaudeProvider::new(working_dir)),
        ProviderType::Codex => Arc::new(CodexProvider::new(working_dir)),
        ProviderType::Custom(cmd) => {
            let config = ProviderConfig::custom(cmd, Vec::new(), working_dir);
            Arc::new(ClaudeProvider::with_config(config)) // Use Claude as base for custom
        }
    }
}
