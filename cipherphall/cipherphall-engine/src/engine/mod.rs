//! Core engine logic for the Cipherphall Engine
//!
//! This module contains:
//! - `types` - Core data structures (Job, Runner, Operation, etc.)
//! - `ledger` - JSONL append-only work tracking (Beads pattern)
//! - `git` - Git backend for Beads-style persistence
//! - `checkpoint` - Data caching for crash recovery
//! - `dispatcher` - Spawn CLI agents and manage lifecycle
//! - `swarm` - Parallel execution manager
//! - `recovery` - Crash recovery system
//! - `telemetry` - Persistent execution tracking

pub mod types;
pub mod ledger;
pub mod git;
pub mod checkpoint;
pub mod dispatcher;
pub mod swarm;
pub mod recovery;
pub mod gastown;
pub mod telemetry;

pub use dispatcher::{Dispatcher, DispatchEvent, DispatcherConfig};
pub use swarm::{Swarm, SwarmConfig, SwarmStats};
pub use recovery::{RecoveryManager, RecoveryConfig, RecoveryReport};
