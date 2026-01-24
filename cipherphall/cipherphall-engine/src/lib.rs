//! # Cipherphall Engine
//!
//! A standalone, terminal-native orchestration system for AI coding agents.
//! Inspired by Gas Town, built for the shadows.
//!
//! ## Key Features
//!
//! - **Standalone binary** - Run independently, no Tauri required
//! - **Library crate** - Embed in other Rust projects
//! - **IPC server** - External CLIs (Claude Code, Codex) connect and claim work
//! - **TUI interface** - Full terminal UI with ratatui
//!
//! ## Usage
//!
//! As a binary:
//! ```bash
//! cipherphall                    # Launch TUI
//! ch run plans/my-plan.md       # Execute plan
//! ch status                      # Show current state
//! ```
//!
//! As a library:
//! ```rust,ignore
//! use cipherphall_engine::{Engine, Config};
//!
//! let config = Config::default();
//! let engine = Engine::new(config)?;
//!
//! // Add a job
//! let job = engine.queue_job(JobRequest {
//!     plan_file: "plans/my-plan.md".into(),
//!     phase: Some(1),
//!     ..Default::default()
//! })?;
//!
//! // Run the engine
//! engine.run().await?;
//! ```
//!
//! *"The street finds its own uses for things."*

pub mod db;
pub mod engine;
pub mod persona;
pub mod plan;
pub mod provider;
pub mod ipc;
pub mod tui;
pub mod tauri;

// Re-export key types for convenience
pub use engine::{
    types::{
        Job, JobId, JobStatus, JobType,
        Runner, RunnerId, RunnerStatus,
        Operation, OperationId, OperationStatus,
        Checkpoint, CheckpointId,
        Provider, Callsign, Metatype,
    },
    ledger::Ledger,
    checkpoint::CheckpointManager,
};

/// Engine configuration
#[derive(Debug, Clone)]
pub struct Config {
    /// Directory for engine state (default: ".grid")
    pub grid_dir: std::path::PathBuf,
    /// Maximum concurrent runners
    pub max_concurrent: usize,
    /// Checkpoint interval in seconds
    pub checkpoint_interval_secs: u64,
    /// Hours before a stale job is marked abandoned
    pub stale_threshold_hours: u64,
    /// Use Gastown CLI backend (default/only mode)
    pub use_gastown: bool,
    /// Optional Gastown town root (GT_TOWN_ROOT)
    pub gastown_town_root: Option<std::path::PathBuf>,
}

impl Default for Config {
    fn default() -> Self {
        Self {
            grid_dir: std::path::PathBuf::from(".grid"),
            max_concurrent: 5,
            checkpoint_interval_secs: 30,
            stale_threshold_hours: 24,
            use_gastown: true,
            gastown_town_root: None,
        }
    }
}

/// Cyberpunk-themed terminology mapping
pub mod terminology {
    /// Work Unit → Job / Run / Contract
    pub const WORK_UNIT: &str = "Job";
    /// Agent → Runner / Decker
    pub const AGENT: &str = "Runner";
    /// Provider → Fixer
    pub const PROVIDER: &str = "Fixer";
    /// Swarm → Runner Team / Crew
    pub const SWARM: &str = "Crew";
    /// Queue → Job Board
    pub const QUEUE: &str = "Job Board";
    /// Convoy → Operation
    pub const CONVOY: &str = "Operation";
    /// Checkpoint → Data Cache
    pub const CHECKPOINT: &str = "Data Cache";
    /// Completed → Extracted / Payday
    pub const COMPLETED: &str = "Extracted";
    /// Failed → Flatlined / Burned
    pub const FAILED: &str = "Flatlined";
}
