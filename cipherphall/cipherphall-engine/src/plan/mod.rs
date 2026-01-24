//! Plan parsing and prompt building
//!
//! This module handles:
//! - Parsing markdown plan files into structured tasks
//! - Building prompts from tasks for Claude/Codex
//! - Template system for different task types

pub mod parser;
pub mod prompt;
pub mod templates;

pub use parser::{parse_plan, parse_plan_file, get_next_task, get_incomplete_tasks, Plan, Phase, PlanTask, PlanStatus};
pub use prompt::{PromptBuilder, PromptContext, quick_prompt, detailed_prompt};
pub use templates::{PromptTemplate, TaskType};
