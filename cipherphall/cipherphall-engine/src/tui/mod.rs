//! Terminal UI with ratatui
//!
//! This module handles:
//! - Main TUI application loop
//! - Views (deck, ops, runners, feed)
//! - Widgets (progress bars, job rows, etc.)
//! - Keyboard shortcuts and input handling

pub mod app;
pub mod state;
pub mod input;

pub use app::App;
pub use state::{ActiveView, AppState, FeedMessage, Modal};
pub use input::{handle_key_event, get_help_content, InputResult};
