//! Terminal UI with ratatui
//!
//! This module handles:
//! - Main TUI application loop
//! - Views (deck, ops, runners, feed)
//! - Widgets (progress bars, job rows, etc.)
//! - Keyboard shortcuts and input handling
//! - Dashboard displays (summary, focus, reminder)

pub mod app;
pub mod dashboard;
pub mod state;
pub mod input;

pub use app::App;
pub use dashboard::draw_dashboard;
pub use state::{ActiveView, AppState, DashboardType, FeedMessage, Modal};
pub use input::{handle_key_event, get_help_content, InputResult};
