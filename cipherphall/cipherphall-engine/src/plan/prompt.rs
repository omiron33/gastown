//! Prompt Builder
//!
//! Builds prompts from plan tasks for execution by Claude Code or Codex.
//! Includes context like CLAUDE.md, relevant file paths, and plan metadata.

use std::path::Path;

use super::parser::{Phase, Plan, PlanTask};
use super::templates::{PromptTemplate, TaskType};

/// Context for prompt building
#[derive(Debug, Clone, Default)]
pub struct PromptContext {
    /// Path to CLAUDE.md or similar instructions file
    pub instructions_file: Option<String>,
    /// Contents of instructions file
    pub instructions_content: Option<String>,
    /// Working directory
    pub working_dir: String,
    /// Project name
    pub project_name: Option<String>,
    /// Additional context to include
    pub additional_context: Vec<String>,
    /// Files to reference
    pub reference_files: Vec<String>,
}

impl PromptContext {
    pub fn new(working_dir: impl Into<String>) -> Self {
        Self {
            working_dir: working_dir.into(),
            ..Default::default()
        }
    }

    pub fn with_instructions(mut self, path: impl Into<String>, content: impl Into<String>) -> Self {
        self.instructions_file = Some(path.into());
        self.instructions_content = Some(content.into());
        self
    }

    pub fn with_project_name(mut self, name: impl Into<String>) -> Self {
        self.project_name = Some(name.into());
        self
    }

    pub fn add_context(mut self, context: impl Into<String>) -> Self {
        self.additional_context.push(context.into());
        self
    }

    pub fn add_reference_file(mut self, path: impl Into<String>) -> Self {
        self.reference_files.push(path.into());
        self
    }

    /// Load instructions from CLAUDE.md if it exists
    pub fn load_instructions_from_dir(mut self, dir: &Path) -> Self {
        let claude_md = dir.join("CLAUDE.md");
        if claude_md.exists() {
            if let Ok(content) = std::fs::read_to_string(&claude_md) {
                self.instructions_file = Some(claude_md.to_string_lossy().to_string());
                self.instructions_content = Some(content);
            }
        }
        self
    }
}

/// Prompt builder for creating executable prompts from tasks
pub struct PromptBuilder {
    context: PromptContext,
    template: PromptTemplate,
}

impl PromptBuilder {
    pub fn new(context: PromptContext) -> Self {
        Self {
            context,
            template: PromptTemplate::default(),
        }
    }

    pub fn with_template(mut self, template: PromptTemplate) -> Self {
        self.template = template;
        self
    }

    /// Build a prompt for a single task
    pub fn build_task_prompt(&self, plan: &Plan, phase: &Phase, task: &PlanTask) -> String {
        let task_type = TaskType::infer_from_text(&task.text);
        let template = self.template.get_template(task_type);

        let mut prompt = String::new();

        // Header with plan context
        prompt.push_str(&format!("# Task: {}\n\n", task.text));
        prompt.push_str(&format!("**Plan:** {}\n", plan.title));
        prompt.push_str(&format!("**Phase {} - {}**\n", phase.number, phase.name));

        if let Some(goal) = &phase.goal {
            prompt.push_str(&format!("**Phase Goal:** {}\n", goal));
        }
        prompt.push('\n');

        // Instructions from CLAUDE.md
        if let Some(instructions) = &self.context.instructions_content {
            prompt.push_str("## Project Instructions\n\n");
            prompt.push_str(instructions);
            prompt.push_str("\n\n");
        }

        // Task details
        prompt.push_str("## Your Task\n\n");
        prompt.push_str(&task.text);
        prompt.push_str("\n\n");

        // Include task details if any
        if !task.details.is_empty() {
            prompt.push_str("**Details:**\n");
            for detail in &task.details {
                prompt.push_str(&format!("- {}\n", detail));
            }
            prompt.push('\n');
        }

        // Deliverables context
        if !phase.deliverables.is_empty() {
            prompt.push_str("**Expected Deliverables for this phase:**\n");
            for deliverable in &phase.deliverables {
                prompt.push_str(&format!("- `{}`\n", deliverable));
            }
            prompt.push('\n');
        }

        // Reference files
        if !self.context.reference_files.is_empty() {
            prompt.push_str("**Reference Files:**\n");
            for file in &self.context.reference_files {
                prompt.push_str(&format!("- `{}`\n", file));
            }
            prompt.push('\n');
        }

        // Additional context
        for ctx in &self.context.additional_context {
            prompt.push_str(ctx);
            prompt.push_str("\n\n");
        }

        // Template-specific instructions
        prompt.push_str("## Guidelines\n\n");
        prompt.push_str(template);
        prompt.push('\n');

        // Working directory
        prompt.push_str(&format!("\n**Working Directory:** `{}`\n", self.context.working_dir));

        prompt
    }

    /// Build a prompt for an entire phase
    pub fn build_phase_prompt(&self, plan: &Plan, phase: &Phase) -> String {
        let mut prompt = String::new();

        // Header
        prompt.push_str(&format!("# Phase {}: {}\n\n", phase.number, phase.name));
        prompt.push_str(&format!("**Plan:** {}\n", plan.title));

        if let Some(goal) = &phase.goal {
            prompt.push_str(&format!("**Goal:** {}\n", goal));
        }
        prompt.push('\n');

        // Instructions
        if let Some(instructions) = &self.context.instructions_content {
            prompt.push_str("## Project Instructions\n\n");
            prompt.push_str(instructions);
            prompt.push_str("\n\n");
        }

        // Tasks
        prompt.push_str("## Tasks\n\n");
        for task in &phase.tasks {
            let status = if task.complete { "[x]" } else { "[ ]" };
            prompt.push_str(&format!("- {} {}\n", status, task.text));
        }
        prompt.push('\n');

        // Deliverables
        if !phase.deliverables.is_empty() {
            prompt.push_str("## Expected Deliverables\n\n");
            for deliverable in &phase.deliverables {
                prompt.push_str(&format!("- `{}`\n", deliverable));
            }
            prompt.push('\n');
        }

        // Guidelines
        prompt.push_str("## Guidelines\n\n");
        prompt.push_str(self.template.get_template(TaskType::Implementation));
        prompt.push('\n');

        prompt.push_str(&format!("\n**Working Directory:** `{}`\n", self.context.working_dir));

        prompt
    }

    /// Build a simple prompt from just task text
    pub fn build_simple_prompt(&self, task_text: &str) -> String {
        let task_type = TaskType::infer_from_text(task_text);
        let template = self.template.get_template(task_type);

        let mut prompt = String::new();

        prompt.push_str(&format!("# Task: {}\n\n", task_text));

        if let Some(instructions) = &self.context.instructions_content {
            prompt.push_str("## Project Instructions\n\n");
            prompt.push_str(instructions);
            prompt.push_str("\n\n");
        }

        prompt.push_str("## Guidelines\n\n");
        prompt.push_str(template);
        prompt.push('\n');

        prompt.push_str(&format!("\n**Working Directory:** `{}`\n", self.context.working_dir));

        prompt
    }
}

/// Generate a compact prompt for quick tasks
pub fn quick_prompt(task: &str, working_dir: &str) -> String {
    format!(
        "Task: {}\n\nWorking directory: {}\n\nComplete this task. Be concise and focused.",
        task, working_dir
    )
}

/// Generate a detailed prompt with full context
pub fn detailed_prompt(
    task: &str,
    plan_context: Option<(&str, u32, &str)>, // (plan_title, phase_num, phase_name)
    instructions: Option<&str>,
    working_dir: &str,
) -> String {
    let mut prompt = String::new();

    prompt.push_str(&format!("# Task\n\n{}\n\n", task));

    if let Some((plan_title, phase_num, phase_name)) = plan_context {
        prompt.push_str("## Context\n\n");
        prompt.push_str(&format!("- **Plan:** {}\n", plan_title));
        prompt.push_str(&format!("- **Phase:** {} - {}\n\n", phase_num, phase_name));
    }

    if let Some(instr) = instructions {
        prompt.push_str("## Project Instructions\n\n");
        prompt.push_str(instr);
        prompt.push_str("\n\n");
    }

    prompt.push_str("## Requirements\n\n");
    prompt.push_str("1. Complete the task as described\n");
    prompt.push_str("2. Follow project conventions and patterns\n");
    prompt.push_str("3. Write tests if appropriate\n");
    prompt.push_str("4. Ensure code compiles without errors\n\n");

    prompt.push_str(&format!("**Working Directory:** `{}`\n", working_dir));

    prompt
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::plan::parser::parse_plan;

    const SAMPLE_PLAN: &str = r#"# Test Plan

> Status: In Progress

## Implementation Phases

### Phase 1: Setup
**Goal:** Set up the project

- [ ] Create project structure
- [ ] Add dependencies
"#;

    #[test]
    fn test_prompt_context() {
        let ctx = PromptContext::new("/project")
            .with_project_name("MyProject")
            .add_context("Extra context here")
            .add_reference_file("src/main.rs");

        assert_eq!(ctx.working_dir, "/project");
        assert_eq!(ctx.project_name, Some("MyProject".to_string()));
        assert_eq!(ctx.additional_context.len(), 1);
        assert_eq!(ctx.reference_files.len(), 1);
    }

    #[test]
    fn test_build_task_prompt() {
        let plan = parse_plan(SAMPLE_PLAN).unwrap();
        let phase = &plan.phases[0];
        let task = &phase.tasks[0];

        let ctx = PromptContext::new("/project");
        let builder = PromptBuilder::new(ctx);

        let prompt = builder.build_task_prompt(&plan, phase, task);

        assert!(prompt.contains("Create project structure"));
        assert!(prompt.contains("Test Plan"));
        assert!(prompt.contains("Phase 1"));
        assert!(prompt.contains("/project"));
    }

    #[test]
    fn test_build_phase_prompt() {
        let plan = parse_plan(SAMPLE_PLAN).unwrap();
        let phase = &plan.phases[0];

        let ctx = PromptContext::new("/project");
        let builder = PromptBuilder::new(ctx);

        let prompt = builder.build_phase_prompt(&plan, phase);

        assert!(prompt.contains("Phase 1: Setup"));
        assert!(prompt.contains("Create project structure"));
        assert!(prompt.contains("Add dependencies"));
    }

    #[test]
    fn test_quick_prompt() {
        let prompt = quick_prompt("Fix the bug", "/project");

        assert!(prompt.contains("Fix the bug"));
        assert!(prompt.contains("/project"));
    }

    #[test]
    fn test_detailed_prompt() {
        let prompt = detailed_prompt(
            "Implement feature",
            Some(("My Plan", 2, "Core Features")),
            Some("Use TypeScript"),
            "/project",
        );

        assert!(prompt.contains("Implement feature"));
        assert!(prompt.contains("My Plan"));
        assert!(prompt.contains("2 - Core Features"));
        assert!(prompt.contains("Use TypeScript"));
    }
}
