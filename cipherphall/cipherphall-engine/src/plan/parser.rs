//! Markdown Plan Parser
//!
//! Parses plan files (markdown) into structured `Plan` and `PlanTask` objects.
//! Extracts phases, tasks, deliverables, and metadata from plan documents.

use std::path::Path;

use anyhow::{Context, Result};
use pulldown_cmark::{Event, HeadingLevel, Options, Parser, Tag, TagEnd};
use regex::Regex;

/// A parsed plan
#[derive(Debug, Clone)]
pub struct Plan {
    /// Plan title (from H1)
    pub title: String,
    /// Plan status (from blockquote)
    pub status: PlanStatus,
    /// Overview/description
    pub overview: String,
    /// Source file path
    pub source_path: Option<String>,
    /// Phases in this plan
    pub phases: Vec<Phase>,
}

/// Plan status
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PlanStatus {
    Planned,
    InProgress,
    Complete,
    OnHold,
    Unknown(String),
}

impl PlanStatus {
    pub fn from_str(s: &str) -> Self {
        let lower = s.to_lowercase();
        if lower.contains("complete") {
            PlanStatus::Complete
        } else if lower.contains("progress") {
            PlanStatus::InProgress
        } else if lower.contains("hold") {
            PlanStatus::OnHold
        } else if lower.contains("planned") {
            PlanStatus::Planned
        } else {
            PlanStatus::Unknown(s.to_string())
        }
    }
}

/// A phase within a plan
#[derive(Debug, Clone)]
pub struct Phase {
    /// Phase number (1-indexed)
    pub number: u32,
    /// Phase name/title
    pub name: String,
    /// Phase goal (from **Goal:** line)
    pub goal: Option<String>,
    /// Phase dependencies (phase numbers)
    pub depends_on: Vec<u32>,
    /// Tasks in this phase
    pub tasks: Vec<PlanTask>,
    /// Deliverables (file paths)
    pub deliverables: Vec<String>,
    /// Is this phase complete?
    pub complete: bool,
}

impl Phase {
    /// Calculate completion percentage
    pub fn completion_percent(&self) -> f32 {
        if self.tasks.is_empty() {
            if self.complete {
                100.0
            } else {
                0.0
            }
        } else {
            let completed = self.tasks.iter().filter(|t| t.complete).count();
            (completed as f32 / self.tasks.len() as f32) * 100.0
        }
    }

    /// Get incomplete tasks
    pub fn incomplete_tasks(&self) -> Vec<&PlanTask> {
        self.tasks.iter().filter(|t| !t.complete).collect()
    }
}

/// A task within a phase
#[derive(Debug, Clone)]
pub struct PlanTask {
    /// Task text (without checkbox)
    pub text: String,
    /// Is this task complete?
    pub complete: bool,
    /// Task index within phase (0-indexed)
    pub index: usize,
    /// Sub-items/details
    pub details: Vec<String>,
    /// Original line number in source
    pub line_number: Option<usize>,
}

/// Parse a plan from markdown content
pub fn parse_plan(content: &str) -> Result<Plan> {
    let mut options = Options::empty();
    options.insert(Options::ENABLE_TASKLISTS);
    let parser = Parser::new_ext(content, options);

    let mut plan = Plan {
        title: String::new(),
        status: PlanStatus::Planned,
        overview: String::new(),
        source_path: None,
        phases: Vec::new(),
    };

    let mut current_section = Section::None;
    let mut current_phase: Option<Phase> = None;
    let mut in_heading = false;
    let mut heading_level = HeadingLevel::H1;
    let mut current_text = String::new();
    let mut in_deliverables = false;
    let mut in_blockquote = false;

    // Task list item state
    let mut in_task_item = false;
    let mut current_task_complete = false;
    let mut current_task_text = String::new();

    // Goal tracking state
    let mut pending_goal = false;
    let mut goal_text = String::new();

    // Regex for phase headers like "### Phase 1: Name" or "### Phase 1: Name ✅"
    let phase_regex = Regex::new(r"Phase\s+(\d+):\s*(.+?)(\s*✅)?$").unwrap();
    let dependency_marker_regex = Regex::new(r"(?i)depends\s+on").unwrap();
    let dependency_number_regex = Regex::new(r"(\d+)").unwrap();
    // Regex for deliverable paths
    let deliverable_regex = Regex::new(r"`([^`]+)`").unwrap();

    for event in parser {
        match event {
            Event::Start(Tag::Heading { level, .. }) => {
                in_heading = true;
                heading_level = level;
                current_text.clear();
            }
            Event::End(TagEnd::Heading(_)) => {
                in_heading = false;
                let text = current_text.trim().to_string();

                match heading_level {
                    HeadingLevel::H1 => {
                        plan.title = text;
                    }
                    HeadingLevel::H2 => {
                        // Save current phase if any
                        if let Some(phase) = current_phase.take() {
                            plan.phases.push(phase);
                        }

                        let lower = text.to_lowercase();
                        if lower.contains("overview") {
                            current_section = Section::Overview;
                        } else if lower.contains("phase") || lower.contains("implementation") {
                            current_section = Section::Phases;
                        } else {
                            current_section = Section::Other;
                        }
                        in_deliverables = false;
                    }
                    HeadingLevel::H3 => {
                        // Save current phase if any
                        if let Some(phase) = current_phase.take() {
                            plan.phases.push(phase);
                        }

                        // Check if this is a phase header
                        if let Some(caps) = phase_regex.captures(&text) {
                            let number: u32 = caps.get(1).unwrap().as_str().parse().unwrap_or(0);
                            let name = caps.get(2).unwrap().as_str().trim().to_string();
                            let complete = caps.get(3).is_some();

                            current_phase = Some(Phase {
                                number,
                                name,
                                goal: None,
                                depends_on: Vec::new(),
                                tasks: Vec::new(),
                                deliverables: Vec::new(),
                                complete,
                            });
                            current_section = Section::PhaseContent;
                        }
                        in_deliverables = false;
                    }
                    _ => {}
                }
                current_text.clear();
            }
            Event::Start(Tag::BlockQuote(_)) => {
                in_blockquote = true;
                current_text.clear();
            }
            Event::End(TagEnd::BlockQuote(_)) => {
                in_blockquote = false;
                let text = current_text.trim();
                // Check for status line
                if text.to_lowercase().starts_with("status:") {
                    let status_text = text.strip_prefix("Status:").or_else(|| text.strip_prefix("status:")).unwrap_or(text);
                    plan.status = PlanStatus::from_str(status_text.trim());
                }
                current_text.clear();
            }
            // Handle task list markers
            Event::TaskListMarker(checked) => {
                in_task_item = true;
                current_task_complete = checked;
                current_task_text.clear();
            }
            Event::Start(Tag::Item) => {
                // Item start - task text will follow
            }
            Event::End(TagEnd::Item) => {
                // End of list item - if we were in a task, save it
                if in_task_item {
                    let text = current_task_text.trim().to_string();
                    if !text.is_empty() {
                        if let Some(phase) = current_phase.as_mut() {
                            let index = phase.tasks.len();
                            phase.tasks.push(PlanTask {
                                text,
                                complete: current_task_complete,
                                index,
                                details: Vec::new(),
                                line_number: None,
                            });
                        }
                    }
                    in_task_item = false;
                    current_task_text.clear();
                }
            }
            Event::Start(Tag::Strong) => {
                // Check if this might be a Goal: marker
            }
            Event::End(TagEnd::Strong) => {
                // If we collected "Goal:" text, the next text is the goal value
                if goal_text.trim() == "Goal:" {
                    pending_goal = true;
                }
                goal_text.clear();
            }
            Event::Text(text) => {
                let text_str = text.as_ref();

                if in_heading {
                    current_text.push_str(text_str);
                } else if in_blockquote {
                    current_text.push_str(text_str);
                } else if in_task_item {
                    // Collecting task text
                    current_task_text.push_str(text_str);
                } else {
                    // Check for Goal: inside strong tags
                    if text_str.contains("Goal:") {
                        goal_text.push_str(text_str);
                    }

                    // If we just saw "Goal:", capture this as the goal text
                    if pending_goal {
                        if let Some(phase) = current_phase.as_mut() {
                            phase.goal = Some(text_str.trim().to_string());
                        }
                        pending_goal = false;
                    }

                    // Check for deliverables section marker
                    if text_str.to_lowercase().contains("deliverables") {
                        in_deliverables = true;
                    }

                    // Check for phase dependency hints
                    if dependency_marker_regex.is_match(text_str) {
                        if let Some(phase) = current_phase.as_mut() {
                            for caps in dependency_number_regex.captures_iter(text_str) {
                                if let Ok(dep) = caps.get(1).unwrap().as_str().parse::<u32>() {
                                    if !phase.depends_on.contains(&dep) {
                                        phase.depends_on.push(dep);
                                    }
                                }
                            }
                        }
                    }

                    // Check for deliverable paths
                    if in_deliverables {
                        if let Some(phase) = current_phase.as_mut() {
                            for caps in deliverable_regex.captures_iter(text_str) {
                                let path = caps.get(1).unwrap().as_str().to_string();
                                if !phase.deliverables.contains(&path) {
                                    phase.deliverables.push(path);
                                }
                            }
                        }
                    }

                    // Collect overview text
                    if current_section == Section::Overview {
                        if !plan.overview.is_empty() {
                            plan.overview.push(' ');
                        }
                        plan.overview.push_str(text_str);
                    }
                }
            }
            Event::Code(code) => {
                let code_str = code.as_ref();
                if in_heading {
                    current_text.push('`');
                    current_text.push_str(code_str);
                    current_text.push('`');
                } else if in_task_item {
                    current_task_text.push('`');
                    current_task_text.push_str(code_str);
                    current_task_text.push('`');
                } else if in_deliverables {
                    if let Some(phase) = current_phase.as_mut() {
                        let path = code_str.to_string();
                        if !phase.deliverables.contains(&path) {
                            phase.deliverables.push(path);
                        }
                    }
                }
            }
            _ => {}
        }
    }

    // Don't forget the last phase
    if let Some(phase) = current_phase {
        plan.phases.push(phase);
    }

    Ok(plan)
}

/// Parse a plan from a file
pub fn parse_plan_file(path: &Path) -> Result<Plan> {
    let content = std::fs::read_to_string(path)
        .with_context(|| format!("Failed to read plan file: {:?}", path))?;

    let mut plan = parse_plan(&content)?;
    plan.source_path = Some(path.to_string_lossy().to_string());

    Ok(plan)
}

#[derive(Debug, Clone, PartialEq, Eq)]
enum Section {
    None,
    Overview,
    Phases,
    PhaseContent,
    Other,
}

/// Get the next incomplete task from a plan
pub fn get_next_task(plan: &Plan) -> Option<(&Phase, &PlanTask)> {
    for phase in &plan.phases {
        if phase.complete {
            continue;
        }
        for task in &phase.tasks {
            if !task.complete {
                return Some((phase, task));
            }
        }
    }
    None
}

/// Get all incomplete tasks from a plan
pub fn get_incomplete_tasks(plan: &Plan) -> Vec<(&Phase, &PlanTask)> {
    let mut tasks = Vec::new();
    for phase in &plan.phases {
        for task in &phase.tasks {
            if !task.complete {
                tasks.push((phase, task));
            }
        }
    }
    tasks
}

#[cfg(test)]
mod tests {
    use super::*;

    const SAMPLE_PLAN: &str = r#"# Test Plan

> Status: In Progress

## Overview

This is a test plan for the parser.

## Implementation Phases

### Phase 1: Foundation ✅
**Goal:** Build the foundation

- [x] Create project structure
- [x] Set up build system

**Deliverables:**
- `src/lib.rs`
- `Cargo.toml`

### Phase 2: Core Features
**Goal:** Implement core features
Depends on Phase 1

- [ ] Implement feature A
- [x] Implement feature B
- [ ] Implement feature C

**Deliverables:**
- `src/feature_a.rs`
- `src/feature_b.rs`
"#;

    #[test]
    fn test_parse_plan() {
        let plan = parse_plan(SAMPLE_PLAN).unwrap();

        assert_eq!(plan.title, "Test Plan");
        assert_eq!(plan.status, PlanStatus::InProgress);
        assert!(plan.overview.contains("test plan"));
        assert_eq!(plan.phases.len(), 2);
    }

    #[test]
    fn test_parse_phases() {
        let plan = parse_plan(SAMPLE_PLAN).unwrap();

        let phase1 = &plan.phases[0];
        assert_eq!(phase1.number, 1);
        assert_eq!(phase1.name, "Foundation");
        assert!(phase1.complete);
        assert_eq!(phase1.tasks.len(), 2);
        assert!(phase1.tasks[0].complete);
        assert!(phase1.tasks[1].complete);

        let phase2 = &plan.phases[1];
        assert_eq!(phase2.number, 2);
        assert_eq!(phase2.name, "Core Features");
        assert!(!phase2.complete);
        assert_eq!(phase2.depends_on, vec![1]);
        assert_eq!(phase2.tasks.len(), 3);
        assert!(!phase2.tasks[0].complete);
        assert!(phase2.tasks[1].complete);
        assert!(!phase2.tasks[2].complete);
    }

    #[test]
    fn test_parse_deliverables() {
        let plan = parse_plan(SAMPLE_PLAN).unwrap();

        let phase1 = &plan.phases[0];
        assert_eq!(phase1.deliverables.len(), 2);
        assert!(phase1.deliverables.contains(&"src/lib.rs".to_string()));
        assert!(phase1.deliverables.contains(&"Cargo.toml".to_string()));
    }

    #[test]
    fn test_parse_goals() {
        let plan = parse_plan(SAMPLE_PLAN).unwrap();

        assert_eq!(plan.phases[0].goal, Some("Build the foundation".to_string()));
        assert_eq!(plan.phases[1].goal, Some("Implement core features".to_string()));
    }

    #[test]
    fn test_completion_percent() {
        let plan = parse_plan(SAMPLE_PLAN).unwrap();

        assert!((plan.phases[0].completion_percent() - 100.0).abs() < 0.01);
        // Phase 2: 1 of 3 complete = 33.33%
        assert!((plan.phases[1].completion_percent() - 33.33).abs() < 1.0);
    }

    #[test]
    fn test_get_next_task() {
        let plan = parse_plan(SAMPLE_PLAN).unwrap();

        let (phase, task) = get_next_task(&plan).unwrap();
        assert_eq!(phase.number, 2);
        assert_eq!(task.text, "Implement feature A");
    }

    #[test]
    fn test_get_incomplete_tasks() {
        let plan = parse_plan(SAMPLE_PLAN).unwrap();

        let tasks = get_incomplete_tasks(&plan);
        assert_eq!(tasks.len(), 2);
        assert_eq!(tasks[0].1.text, "Implement feature A");
        assert_eq!(tasks[1].1.text, "Implement feature C");
    }

    #[test]
    fn test_plan_status_parsing() {
        assert_eq!(PlanStatus::from_str("Planned"), PlanStatus::Planned);
        assert_eq!(PlanStatus::from_str("In Progress"), PlanStatus::InProgress);
        assert_eq!(PlanStatus::from_str("Complete"), PlanStatus::Complete);
        assert_eq!(PlanStatus::from_str("On Hold"), PlanStatus::OnHold);
    }
}
