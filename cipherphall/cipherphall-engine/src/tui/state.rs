//! TUI State Machine
//!
//! Manages application state and view transitions.

use std::collections::{HashMap, VecDeque};
use std::fs;
use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::time::{Duration, Instant};

use crate::engine::types::{JobStatus, JobSummary, OperationSummary, Provider, RunnerSummary};
use crate::engine::gastown::{
    ActivityEvent, BootStatus, ConvoyStatus, FormulaEntry, GateEntry, HookEntry, JobDetails,
    MailDetail, MailEntry, MaintenanceStatus, MergeQueueItem, MoleculeEntry, RefineryStatus,
    TownRoster,
};
use crate::engine::ledger::LedgerStats;

/// History file name
const HISTORY_FILE: &str = "command_history.txt";

/// Maximum number of feed messages to keep
const MAX_FEED_MESSAGES: usize = 100;
const MAX_MAYOR_CONSOLE_LINES: usize = 400;

fn scroll_next(current: usize, delta: isize) -> usize {
    if delta.is_negative() {
        current.saturating_sub(delta.unsigned_abs() as usize)
    } else {
        current.saturating_add(delta as usize)
    }
}

/// Active view in the TUI
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum ActiveView {
    /// The Grid - Gastown town roster
    Grid,
    /// The Deck - job board
    #[default]
    Deck,
    /// Operations overview
    Ops,
    /// Hooks overview
    Hooks,
    /// Mail inbox
    Mail,
    /// Formulas
    Formulas,
    /// Runner management
    Runners,
    /// Activity feed / logs
    Feed,
    /// Transcripts - full agent conversations
    Transcripts,
}

/// Dispatch target for command prompts.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CommandTarget {
    Rig,
    Mayor,
}

impl CommandTarget {
    pub fn label(self) -> &'static str {
        match self {
            CommandTarget::Rig => "rig",
            CommandTarget::Mayor => "mayor",
        }
    }
}

impl ActiveView {
    /// Get all views in order
    pub fn all() -> &'static [ActiveView] {
        &[
            ActiveView::Grid,
            ActiveView::Deck,
            ActiveView::Ops,
            ActiveView::Hooks,
            ActiveView::Mail,
            ActiveView::Formulas,
            ActiveView::Runners,
            ActiveView::Feed,
            ActiveView::Transcripts,
        ]
    }

    /// Get the next view
    pub fn next(self) -> Self {
        match self {
            ActiveView::Grid => ActiveView::Deck,
            ActiveView::Deck => ActiveView::Ops,
            ActiveView::Ops => ActiveView::Hooks,
            ActiveView::Hooks => ActiveView::Mail,
            ActiveView::Mail => ActiveView::Formulas,
            ActiveView::Formulas => ActiveView::Runners,
            ActiveView::Runners => ActiveView::Feed,
            ActiveView::Feed => ActiveView::Transcripts,
            ActiveView::Transcripts => ActiveView::Grid,
        }
    }

    /// Get the previous view
    pub fn prev(self) -> Self {
        match self {
            ActiveView::Grid => ActiveView::Transcripts,
            ActiveView::Deck => ActiveView::Grid,
            ActiveView::Ops => ActiveView::Deck,
            ActiveView::Hooks => ActiveView::Ops,
            ActiveView::Mail => ActiveView::Hooks,
            ActiveView::Formulas => ActiveView::Mail,
            ActiveView::Runners => ActiveView::Formulas,
            ActiveView::Feed => ActiveView::Runners,
            ActiveView::Transcripts => ActiveView::Feed,
        }
    }

    /// Get the view name
    pub fn name(self) -> &'static str {
        match self {
            ActiveView::Grid => "THE GRID",
            ActiveView::Deck => "THE DECK",
            ActiveView::Ops => "CONVOYS",
            ActiveView::Hooks => "HOOKS",
            ActiveView::Mail => "MAIL",
            ActiveView::Formulas => "FORMULAS",
            ActiveView::Runners => "RUNNERS",
            ActiveView::Feed => "ACTIVITY",
            ActiveView::Transcripts => "TRANSCRIPTS",
        }
    }

    /// Get the shortcut key
    pub fn shortcut(self) -> char {
        match self {
            ActiveView::Grid => 'g',
            ActiveView::Deck => 'd',
            ActiveView::Ops => 'o',
            ActiveView::Hooks => 'h',
            ActiveView::Mail => 'm',
            ActiveView::Formulas => 'f',
            ActiveView::Runners => 'u',
            ActiveView::Feed => 'a',
            ActiveView::Transcripts => 't',
        }
    }
}

/// Feed message types
#[derive(Debug, Clone)]
pub enum FeedMessage {
    /// System message
    System(String),
    /// Job update
    JobUpdate { job_id: String, message: String },
    /// Runner update
    RunnerUpdate { runner_id: String, message: String },
    /// Error
    Error(String),
    /// Success
    Success(String),
}

/// Activity feed filter
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ActivityFilter {
    All,
    Status,
    Create,
    Update,
    Delete,
    Comment,
}

/// Job filter (Deck view)
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum JobFilter {
    Active,
    Closed,
    All,
}

/// Convoy filter (Ops view)
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ConvoyFilter {
    All,
    Active,
    Waiting,
    Complete,
}

impl ConvoyFilter {
    pub fn next(self) -> Self {
        match self {
            ConvoyFilter::All => ConvoyFilter::Active,
            ConvoyFilter::Active => ConvoyFilter::Waiting,
            ConvoyFilter::Waiting => ConvoyFilter::Complete,
            ConvoyFilter::Complete => ConvoyFilter::All,
        }
    }

    pub fn matches(&self, op: &OperationSummary) -> bool {
        use crate::engine::types::OperationStatus;
        match self {
            ConvoyFilter::All => true,
            ConvoyFilter::Active => {
                matches!(op.status, OperationStatus::Active | OperationStatus::Planning)
            }
            ConvoyFilter::Waiting => matches!(op.status, OperationStatus::OnHold),
            ConvoyFilter::Complete => {
                matches!(op.status, OperationStatus::Completed | OperationStatus::Burned)
            }
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            ConvoyFilter::All => "all",
            ConvoyFilter::Active => "active",
            ConvoyFilter::Waiting => "waiting",
            ConvoyFilter::Complete => "complete",
        }
    }
}

impl JobFilter {
    pub fn matches(&self, job: &JobSummary) -> bool {
        use crate::engine::types::JobStatus;
        match self {
            JobFilter::All => true,
            JobFilter::Active => matches!(
                job.status,
                JobStatus::Queued
                    | JobStatus::Assigned { .. }
                    | JobStatus::Running { .. }
                    | JobStatus::PendingRetry { .. }
            ) && !job.ephemeral,
            JobFilter::Closed => matches!(
                job.status,
                JobStatus::Extracted { .. }
                    | JobStatus::Flatlined { .. }
                    | JobStatus::Aborted { .. }
            ),
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            JobFilter::Active => "active",
            JobFilter::Closed => "archived",
            JobFilter::All => "all",
        }
    }

    pub fn next(self) -> Self {
        match self {
            JobFilter::Active => JobFilter::Closed,
            JobFilter::Closed => JobFilter::All,
            JobFilter::All => JobFilter::Active,
        }
    }
}

impl ActivityFilter {
    pub fn next(self) -> Self {
        match self {
            ActivityFilter::All => ActivityFilter::Status,
            ActivityFilter::Status => ActivityFilter::Create,
            ActivityFilter::Create => ActivityFilter::Update,
            ActivityFilter::Update => ActivityFilter::Delete,
            ActivityFilter::Delete => ActivityFilter::Comment,
            ActivityFilter::Comment => ActivityFilter::All,
        }
    }

    pub fn matches(&self, event: &ActivityEvent) -> bool {
        match self {
            ActivityFilter::All => true,
            ActivityFilter::Status => event.kind == "status",
            ActivityFilter::Create => event.kind == "create",
            ActivityFilter::Update => event.kind == "update",
            ActivityFilter::Delete => event.kind == "delete",
            ActivityFilter::Comment => event.kind == "comment",
        }
    }

    pub fn label(&self) -> &'static str {
        match self {
            ActivityFilter::All => "all",
            ActivityFilter::Status => "status",
            ActivityFilter::Create => "create",
            ActivityFilter::Update => "update",
            ActivityFilter::Delete => "delete",
            ActivityFilter::Comment => "comment",
        }
    }
}

impl FeedMessage {
    /// Get a formatted display string
    pub fn display(&self) -> String {
        match self {
            FeedMessage::System(msg) => format!("[SYS] {}", msg),
            FeedMessage::JobUpdate { job_id, message } => format!("[JOB:{}] {}", &job_id[..8], message),
            FeedMessage::RunnerUpdate { runner_id, message } => format!("[RUN:{}] {}", &runner_id[..8.min(runner_id.len())], message),
            FeedMessage::Error(msg) => format!("[ERR] {}", msg),
            FeedMessage::Success(msg) => format!("[OK!] {}", msg),
        }
    }
}

/// A line in the Mayor console output
#[derive(Debug, Clone)]
pub struct MayorConsoleLine {
    /// The line content
    pub content: String,
    /// Optional job_id this line is associated with
    pub job_id: Option<String>,
}

impl MayorConsoleLine {
    /// Create a new console line with optional job association
    pub fn new(content: String, job_id: Option<String>) -> Self {
        Self { content, job_id }
    }
}

/// A line in a transcript conversation
#[derive(Debug, Clone)]
pub struct TranscriptLine {
    /// Timestamp of the line
    pub timestamp: chrono::DateTime<chrono::Utc>,
    /// Source of the line (stdout, stderr, system)
    pub source: TranscriptSource,
    /// The actual content
    pub content: String,
}

/// Source of a transcript line
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TranscriptSource {
    /// Standard output from agent
    Stdout,
    /// Standard error from agent
    Stderr,
    /// System message (started, completed, etc.)
    System,
    /// User prompt that was sent
    Prompt,
}

/// A complete transcript for a job run
#[derive(Debug, Clone)]
pub struct Transcript {
    /// Job ID this transcript belongs to
    pub job_id: String,
    /// Provider/Fixer used
    pub provider: String,
    /// The original prompt sent to the agent
    pub prompt: String,
    /// When the job started
    pub started_at: chrono::DateTime<chrono::Utc>,
    /// When the job ended (if finished)
    pub ended_at: Option<chrono::DateTime<chrono::Utc>>,
    /// Exit code (if finished)
    pub exit_code: Option<i32>,
    /// All conversation lines
    pub lines: Vec<TranscriptLine>,
    /// Whether this is the currently active transcript
    pub is_active: bool,
}

impl Transcript {
    /// Create a new transcript for a job
    pub fn new(job_id: String, provider: String, prompt: String) -> Self {
        let now = chrono::Utc::now();
        Self {
            job_id,
            provider,
            prompt: prompt.clone(),
            started_at: now,
            ended_at: None,
            exit_code: None,
            lines: vec![
                TranscriptLine {
                    timestamp: now,
                    source: TranscriptSource::Prompt,
                    content: prompt,
                },
            ],
            is_active: true,
        }
    }

    /// Add a stdout line
    pub fn add_stdout(&mut self, content: String) {
        self.lines.push(TranscriptLine {
            timestamp: chrono::Utc::now(),
            source: TranscriptSource::Stdout,
            content,
        });
    }

    /// Add a stderr line
    pub fn add_stderr(&mut self, content: String) {
        self.lines.push(TranscriptLine {
            timestamp: chrono::Utc::now(),
            source: TranscriptSource::Stderr,
            content,
        });
    }

    /// Add a system message
    pub fn add_system(&mut self, content: String) {
        self.lines.push(TranscriptLine {
            timestamp: chrono::Utc::now(),
            source: TranscriptSource::System,
            content,
        });
    }

    /// Mark as completed
    pub fn complete(&mut self, exit_code: i32) {
        self.ended_at = Some(chrono::Utc::now());
        self.exit_code = Some(exit_code);
        self.is_active = false;
        self.add_system(format!("Process exited with code {}", exit_code));
    }

    /// Get total line count
    pub fn line_count(&self) -> usize {
        self.lines.len()
    }

    /// Get duration string
    pub fn duration_str(&self) -> String {
        let end = self.ended_at.unwrap_or_else(chrono::Utc::now);
        let duration = end - self.started_at;
        let secs = duration.num_seconds();
        if secs < 60 {
            format!("{}s", secs)
        } else {
            format!("{}m {}s", secs / 60, secs % 60)
        }
    }
}

/// Maximum number of transcripts to keep
const MAX_TRANSCRIPTS: usize = 50;

const MAYOR_PROMPT_SNOOZE: Duration = Duration::from_secs(90);

/// Dashboard display types for concierge commands
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DashboardType {
    /// Summary dashboard - pipeline status, convoys, blockers
    Summary,
    /// Focus dashboard - top priorities, deferred items, rabbithole warning
    Focus,
    /// Reminder dashboard - context recovery, main thread
    Reminder,
    /// Beast mode dashboard - max parallelization, agent spawning guidance
    BeastMode,
}

/// Modal dialogs
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Modal {
    /// Help dialog
    Help,
    /// Confirm quit
    ConfirmQuit,
    /// New operation dialog
    NewOperation,
    /// Job details
    JobDetails(String),
    /// Runner details
    RunnerDetails(String),
    /// Convoy details
    ConvoyDetails(String),
    /// Mail detail
    MailDetail(String),
    /// Formula detail
    FormulaDetail(String),
    /// Formula run prompt
    FormulaRun,
    /// Command input (The Deck prompt)
    CommandInput,
    /// Provider selection (Fixer)
    ProviderSelect,
    /// Mayor prompt interaction (Gastown)
    MayorPrompt,
    /// Mayor live console (Gastown)
    MayorConsole,
    /// Mail compose dialog
    MailCompose,
    /// Fleet mode selection
    FleetSelect,
    /// Confirm telemetry reset
    ConfirmTelemetryReset,
    /// Rig onboarding wizard
    RigOnboarding,
    /// Dashboard display (summary, focus, reminder)
    Dashboard(DashboardType),
}

/// Fleet scheduler mode
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum FleetMode {
    /// Single convoy at a time (1 parallel)
    Sloth,
    /// Normal parallel execution (3 parallel)
    #[default]
    Normal,
    /// Maximum parallel execution (5 parallel)
    Beast,
}

impl FleetMode {
    pub fn max_parallel(self) -> usize {
        match self {
            FleetMode::Sloth => 1,
            FleetMode::Normal => 3,
            FleetMode::Beast => 5,
        }
    }

    pub fn name(self) -> &'static str {
        match self {
            FleetMode::Sloth => "Sloth",
            FleetMode::Normal => "Normal",
            FleetMode::Beast => "Beast",
        }
    }

    pub fn description(self) -> &'static str {
        match self {
            FleetMode::Sloth => "1 convoy - careful, sequential execution",
            FleetMode::Normal => "3 convoys - balanced parallel execution",
            FleetMode::Beast => "5 convoys - maximum throughput",
        }
    }

    pub fn all() -> &'static [FleetMode] {
        &[FleetMode::Sloth, FleetMode::Normal, FleetMode::Beast]
    }

    pub fn next(self) -> Self {
        match self {
            FleetMode::Sloth => FleetMode::Normal,
            FleetMode::Normal => FleetMode::Beast,
            FleetMode::Beast => FleetMode::Sloth,
        }
    }

    pub fn prev(self) -> Self {
        match self {
            FleetMode::Sloth => FleetMode::Beast,
            FleetMode::Normal => FleetMode::Sloth,
            FleetMode::Beast => FleetMode::Normal,
        }
    }
}

/// Fleet select dialog state
#[derive(Debug, Clone, Default)]
pub struct FleetSelectState {
    /// Selected fleet mode
    pub mode: FleetMode,
    /// Plans that will be queued (preview)
    pub queued_plans: Vec<FleetPlanPreview>,
}

/// Preview of a plan to be queued
#[derive(Debug, Clone)]
pub struct FleetPlanPreview {
    pub title: String,
    pub formula: String,
    pub priority: i32,
    pub status: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HelpPane {
    Left,
    Right,
}

/// Mayor prompt snapshot (Gastown input needed)
#[derive(Debug, Clone)]
pub struct MayorPrompt {
    pub job_id: String,
    pub question: String,
    pub context: Vec<String>,
}

/// Formula run prompt state
#[derive(Debug, Clone)]
pub struct FormulaRunPrompt {
    pub name: String,
    pub vars: Vec<crate::engine::gastown::FormulaVar>,
    pub values: Vec<Option<String>>,
    pub index: usize,
}

/// Mail compose state
#[derive(Debug, Clone, Default)]
pub struct MailComposeState {
    /// Recipient address (e.g., "mayor/", "cipherphall/", "cipherphall/nitro")
    pub recipient: String,
    /// Mail subject
    pub subject: String,
    /// Mail body
    pub body: String,
    /// Current input field: 0=recipient, 1=subject, 2=body
    pub field_index: usize,
}

impl MailComposeState {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn clear(&mut self) {
        self.recipient.clear();
        self.subject.clear();
        self.body.clear();
        self.field_index = 0;
    }

    pub fn current_field(&self) -> &str {
        match self.field_index {
            0 => &self.recipient,
            1 => &self.subject,
            _ => &self.body,
        }
    }

    pub fn current_field_mut(&mut self) -> &mut String {
        match self.field_index {
            0 => &mut self.recipient,
            1 => &mut self.subject,
            _ => &mut self.body,
        }
    }

    pub fn next_field(&mut self) {
        if self.field_index < 2 {
            self.field_index += 1;
        }
    }

    pub fn prev_field(&mut self) {
        if self.field_index > 0 {
            self.field_index -= 1;
        }
    }

    pub fn can_send(&self) -> bool {
        !self.recipient.trim().is_empty()
            && !self.subject.trim().is_empty()
            && !self.body.trim().is_empty()
    }
}

/// Rig onboarding wizard state
#[derive(Debug, Clone, Default)]
pub struct RigOnboardingState {
    /// Path to the local git repository
    pub path: String,
    /// Name for the rig (auto-suggested from folder name)
    pub name: String,
    /// Beads prefix (2-3 chars)
    pub prefix: String,
    /// Skip optional directories (formulas/, plans/)
    pub minimal: bool,
    /// Create .claude/ directory and CLAUDE.md/AGENTS.md
    pub with_claude: bool,
    /// Current wizard step: 0=path, 1=name, 2=prefix, 3=options, 4=confirm
    pub step: usize,
    /// Validation error message (if any)
    pub validation_error: Option<String>,
    /// Existing prefixes (for uniqueness check)
    pub existing_prefixes: Vec<String>,
    /// Existing rig names (for uniqueness check)
    pub existing_rigs: Vec<String>,
    /// Whether the operation is in progress
    pub executing: bool,
    /// Execution result message
    pub result_message: Option<String>,
    /// Whether to show expanded help for current step
    pub show_expanded_help: bool,
}

impl RigOnboardingState {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn clear(&mut self) {
        self.path.clear();
        self.name.clear();
        self.prefix.clear();
        self.minimal = false;
        self.with_claude = false;
        self.step = 0;
        self.validation_error = None;
        self.existing_prefixes.clear();
        self.existing_rigs.clear();
        self.executing = false;
        self.result_message = None;
        self.show_expanded_help = false;
    }

    /// Toggle expanded help display
    pub fn toggle_expanded_help(&mut self) {
        self.show_expanded_help = !self.show_expanded_help;
    }

    /// Get contextual help text for current step
    pub fn get_help_text(&self) -> &'static str {
        match self.step {
            0 => "Enter the path to an existing git repository. The directory must contain a .git folder.",
            1 => "Rig name used in commands. Use lowercase, no spaces or hyphens. Example: myproject",
            2 => "2-3 character prefix for issue IDs. Must be unique across all rigs. Example: mp",
            3 => "Minimal: only required dirs. With-Claude: adds CLAUDE.md and .claude/ dirs.",
            4 => "Review settings and press Enter to create, or Esc to cancel.",
            _ => "",
        }
    }

    /// Get expanded help text for current step
    pub fn get_expanded_help(&self) -> Vec<&'static str> {
        match self.step {
            0 => vec![
                "REPOSITORY PATH",
                "",
                "Enter the full absolute path to your git repository.",
                "",
                "Requirements:",
                "  - Must be an existing directory",
                "  - Must contain a .git folder (initialized git repo)",
                "  - Path should be absolute, not relative",
                "",
                "Common mistakes:",
                "  - Forgetting to run 'git init' first",
                "  - Using a relative path like './myproject'",
                "  - Path with trailing slash",
                "",
                "Example: /Users/you/Code/my-project",
            ],
            1 => vec![
                "RIG NAME",
                "",
                "Choose a unique identifier for this rig.",
                "",
                "Requirements:",
                "  - Lowercase letters and underscores only",
                "  - No spaces, hyphens, or special characters",
                "  - Must be unique across all rigs in the town",
                "",
                "Common mistakes:",
                "  - Using hyphens (use underscores instead)",
                "  - Using uppercase letters",
                "  - Name conflicts with existing rigs",
                "",
                "Good: myproject, my_project, api_server",
                "Bad: my-project, MyProject, my project",
            ],
            2 => vec![
                "BEADS PREFIX",
                "",
                "A short identifier used for issue/bead IDs.",
                "",
                "Requirements:",
                "  - 2-3 alphanumeric characters",
                "  - Must be unique across all rigs",
                "  - Used in bead IDs like: mp-abc123",
                "",
                "Common mistakes:",
                "  - Using an already-taken prefix",
                "  - Using special characters",
                "  - Making it too long (max 3 chars)",
                "",
                "Good: mp, api, ci, srv",
                "Bad: myproj, a-p, 1!@",
            ],
            3 => vec![
                "OPTIONS",
                "",
                "[m] Minimal setup:",
                "  - Skips creating optional directories",
                "  - formulas/ and plans/ not created",
                "  - Use for simple projects or testing",
                "",
                "[c] Generate Claude docs:",
                "  - Creates .claude/ directory",
                "  - Generates CLAUDE.md and AGENTS.md",
                "  - Recommended for Claude-assisted development",
                "",
                "Toggle with [Tab] for minimal, [Shift+Tab] for Claude,",
                "or press [m] or [c] directly.",
            ],
            4 => vec![
                "CONFIRM",
                "",
                "Review your configuration before creating the rig.",
                "",
                "What will be created:",
                "  - .beads/ directory for issue tracking",
                "  - .gt-rig.toml configuration file",
                "  - Rig registration in town roster",
                "",
                "Optional (if selected):",
                "  - formulas/ directory (unless minimal)",
                "  - plans/ directory (unless minimal)",
                "  - .claude/ directory (if with-claude)",
                "  - CLAUDE.md, AGENTS.md (if with-claude)",
                "",
                "[Enter] Create the rig",
                "[Backspace] Go back to make changes",
                "[Esc] Cancel and exit wizard",
            ],
            _ => vec![],
        }
    }

    /// Get the current input field value
    pub fn current_field(&self) -> &str {
        match self.step {
            0 => &self.path,
            1 => &self.name,
            2 => &self.prefix,
            _ => "",
        }
    }

    /// Get mutable reference to the current input field
    pub fn current_field_mut(&mut self) -> Option<&mut String> {
        match self.step {
            0 => Some(&mut self.path),
            1 => Some(&mut self.name),
            2 => Some(&mut self.prefix),
            _ => None,
        }
    }

    /// Advance to next step (with validation)
    pub fn next_step(&mut self) -> bool {
        self.validation_error = None;

        match self.step {
            0 => {
                // Validate path
                if self.path.trim().is_empty() {
                    self.validation_error = Some("Path cannot be empty".to_string());
                    return false;
                }
                // Auto-suggest name from path
                if self.name.is_empty() {
                    if let Some(folder) = std::path::Path::new(&self.path)
                        .file_name()
                        .and_then(|n| n.to_str())
                    {
                        self.name = folder.to_lowercase().replace(['-', '.', ' '], "_");
                    }
                }
                self.step = 1;
                true
            }
            1 => {
                // Validate name
                let name = self.name.trim();
                if name.is_empty() {
                    self.validation_error = Some("Rig name cannot be empty".to_string());
                    return false;
                }
                if self.existing_rigs.contains(&name.to_string()) {
                    self.validation_error = Some(format!("Rig '{}' already exists", name));
                    return false;
                }
                // Auto-suggest prefix
                if self.prefix.is_empty() {
                    self.prefix = self.suggest_prefix();
                }
                self.step = 2;
                true
            }
            2 => {
                // Validate prefix
                let prefix = self.prefix.trim().to_lowercase();
                if prefix.len() < 2 || prefix.len() > 3 {
                    self.validation_error = Some("Prefix must be 2-3 characters".to_string());
                    return false;
                }
                if !prefix.chars().all(|c| c.is_ascii_alphanumeric()) {
                    self.validation_error = Some("Prefix must be alphanumeric".to_string());
                    return false;
                }
                if self.existing_prefixes.contains(&prefix) {
                    self.validation_error = Some(format!("Prefix '{}' already in use", prefix));
                    return false;
                }
                self.prefix = prefix;
                self.step = 3;
                true
            }
            3 => {
                // Options step - no validation needed
                self.step = 4;
                true
            }
            _ => false,
        }
    }

    /// Go back to previous step
    pub fn prev_step(&mut self) {
        self.validation_error = None;
        if self.step > 0 {
            self.step -= 1;
        }
    }

    /// Suggest a prefix based on rig name
    fn suggest_prefix(&self) -> String {
        let name = self.name.trim().to_lowercase();

        // Try first 2 chars
        let two_char: String = name.chars().filter(|c| c.is_ascii_alphanumeric()).take(2).collect();
        if two_char.len() == 2 && !self.existing_prefixes.contains(&two_char) {
            return two_char;
        }

        // Try first 3 chars
        let three_char: String = name.chars().filter(|c| c.is_ascii_alphanumeric()).take(3).collect();
        if three_char.len() >= 2 && !self.existing_prefixes.contains(&three_char) {
            return three_char;
        }

        // Try initials from underscore-separated parts
        let parts: Vec<&str> = name.split('_').collect();
        let initials: String = parts.iter().filter_map(|p| p.chars().next()).take(3).collect();
        if initials.len() >= 2 && !self.existing_prefixes.contains(&initials) {
            return initials;
        }

        // Add numbers
        for i in 1..100 {
            let numbered = format!("{}{}", &two_char.chars().take(2).collect::<String>(), i);
            let numbered = numbered.chars().take(3).collect::<String>();
            if !self.existing_prefixes.contains(&numbered) {
                return numbered;
            }
        }

        two_char
    }

    /// Check if ready to execute
    pub fn can_execute(&self) -> bool {
        !self.path.trim().is_empty()
            && !self.name.trim().is_empty()
            && self.prefix.len() >= 2
            && self.prefix.len() <= 3
            && !self.executing
    }

    /// Get step label
    pub fn step_label(&self) -> &'static str {
        match self.step {
            0 => "Repository Path",
            1 => "Rig Name",
            2 => "Beads Prefix",
            3 => "Options",
            4 => "Confirm",
            _ => "Unknown",
        }
    }
}

/// TUI Application State
#[derive(Debug)]
pub struct AppState {
    /// Current active view
    pub active_view: ActiveView,

    /// Open modal dialog
    pub modal: Option<Modal>,

    /// Whether the app is running
    pub running: bool,

    /// Active provider (Fixer) - Claude or Codex
    pub active_provider: Provider,

    /// Job board (all jobs, most recent first)
    pub job_board: Vec<JobSummary>,

    /// Active operations
    pub operations: Vec<OperationSummary>,

    /// Connected runners
    pub runners: Vec<RunnerSummary>,

    /// Gastown mode enabled
    pub gastown_enabled: bool,
    /// Swarm mode enabled (Gastown)
    pub swarm_mode: bool,

    /// Town roster (Gastown)
    pub town_roster: Option<TownRoster>,
    /// Boot status (Gastown)
    pub boot_status: Option<BootStatus>,
    /// Deacon status (Gastown)
    pub deacon_status: Option<crate::engine::gastown::DeaconStatus>,
    /// Witness status (Gastown)
    pub witness_status: Option<crate::engine::gastown::WitnessStatus>,
    /// Job details (Gastown synopsis)
    pub job_details: Option<JobDetails>,

    /// Job-related file changes (workspace snapshot)
    pub job_details_files: Vec<String>,

    /// Workflow details (Gastown molecule progress)
    pub job_details_workflow: Option<Vec<String>>,

    /// Active hooks (Gastown)
    pub active_hooks: Vec<HookEntry>,

    /// Activity feed events (Gastown/bd)
    pub activity_events: Vec<ActivityEvent>,

    /// Activity filter
    pub activity_filter: ActivityFilter,

    /// Job filter (Deck view)
    pub job_filter: JobFilter,

    /// Activity scope filter (issue id / actor / text)
    pub activity_scope: Option<String>,

    /// Convoy filter (Ops view)
    pub convoy_filter: ConvoyFilter,

    /// Mail inbox (Gastown)
    pub mail_inbox: Vec<MailEntry>,

    /// Mail detail (Gastown)
    pub mail_detail: Option<MailDetail>,

    /// Formula catalog (Gastown)
    pub formula_catalog: Vec<crate::engine::gastown::FormulaEntry>,

    /// Formula detail (Gastown)
    pub formula_detail: Option<Vec<String>>,

    /// Formula spec (Gastown)
    pub formula_spec: Option<crate::engine::gastown::FormulaSpec>,

    /// Formula run prompt
    pub formula_run_prompt: Option<FormulaRunPrompt>,

    /// Formula run input buffer
    pub formula_run_input: String,

    /// Mail compose state
    pub mail_compose: MailComposeState,

    /// Fleet select state
    pub fleet_select: FleetSelectState,

    /// Rig onboarding wizard state
    pub rig_onboarding: RigOnboardingState,

    /// Merge queue entries (Gastown)
    pub merge_queue: Vec<MergeQueueItem>,

    /// Molecule runs (Gastown)
    pub molecules: Vec<MoleculeEntry>,

    /// Gate entries (Beads)
    pub gates: Vec<GateEntry>,

    /// Refinery status
    pub refinery_status: Option<RefineryStatus>,

    /// Maintenance status (beads cleanup needs)
    pub maintenance_status: Option<MaintenanceStatus>,

    /// Convoy details (Gastown)
    pub convoy_details: Option<ConvoyStatus>,

    /// Runtime summary (Gastown rig settings)
    pub runtime_summary: Option<String>,

    /// Activity feed
    pub feed: VecDeque<FeedMessage>,

    /// Agent transcripts (full conversations)
    pub transcripts: Vec<Transcript>,

    /// Currently selected transcript index
    pub selected_transcript: usize,

    /// Scroll offset within transcript view
    pub transcript_scroll: usize,

    /// Engine stats
    pub stats: LedgerStats,

    /// Selected index in current list
    pub selected_index: usize,

    /// Scroll offset for lists
    pub scroll_offset: usize,

    /// Last error message
    pub last_error: Option<String>,

    /// Status bar message
    pub status_message: Option<String>,

    /// Command target (rig/mayor)
    pub command_target: CommandTarget,

    /// Selected rig for command dispatch
    pub command_target_rig: Option<String>,

    /// Available rig names
    pub command_rigs: Vec<String>,

    /// Auto-sling prompts when submitted (vs queue-only)
    pub command_auto_sling: bool,

    /// Command input buffer
    pub command_input: String,

    /// Scroll offset for command input
    pub command_input_scroll: usize,

    /// Recently acknowledged mayor prompts (job id -> timestamp)
    pub mayor_prompt_snooze: HashMap<String, Instant>,

    /// Command history
    pub command_history: Vec<String>,

    /// Current position in command history
    pub history_index: Option<usize>,

    /// Mayor prompt details (Gastown)
    pub mayor_prompt: Option<MayorPrompt>,

    /// Mayor prompt input buffer
    pub mayor_input: String,

    /// Scroll offset for mayor input
    pub mayor_input_scroll: usize,

    /// Mayor console output lines (tail) with optional job association
    pub mayor_console_lines: VecDeque<MayorConsoleLine>,

    /// Mayor console input buffer
    pub mayor_console_input: String,

    /// Scroll offset for mayor console input
    pub mayor_console_input_scroll: usize,

    /// Scroll offset for mayor console output (0 = tail)
    pub mayor_console_scroll: usize,

    /// Help modal left pane scroll offset
    pub help_scroll_left: usize,

    /// Help modal right pane scroll offset
    pub help_scroll_right: usize,

    /// Mail detail modal scroll offset
    pub mail_detail_scroll: usize,

    /// Active help pane focus
    pub help_focus: HelpPane,

    /// Last Mayor prompt signature to avoid duplicate popups
    pub last_mayor_prompt_signature: Option<String>,

    /// Last permission prompt signature auto-acknowledged
    pub last_permission_prompt_signature: Option<String>,

    /// Flashing refresh indicator in header (countdown in ticks)
    pub refresh_flash_ticks: u8,

    /// Flashing retry indicator in header (countdown in ticks)
    pub retry_flash_ticks: u8,

    /// Grid directory for persistence
    pub grid_dir: Option<PathBuf>,

    /// Last town log line seen (for dedupe)
    pub last_town_log_line: Option<String>,

    /// Last mayor output line seen (for dedupe)
    pub last_mayor_output_line: Option<String>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            active_view: ActiveView::Deck,
            modal: None,
            running: true,
            active_provider: Provider::detect_default(),
            job_board: Vec::new(),
            operations: Vec::new(),
            runners: Vec::new(),
            gastown_enabled: false,
            swarm_mode: false,
            town_roster: None,
            boot_status: None,
            deacon_status: None,
            witness_status: None,
            job_details: None,
            job_details_files: Vec::new(),
            job_details_workflow: None,
            active_hooks: Vec::new(),
            activity_events: Vec::new(),
            activity_filter: ActivityFilter::All,
            job_filter: JobFilter::Active,
            activity_scope: None,
            convoy_filter: ConvoyFilter::All,
            mail_inbox: Vec::new(),
            mail_detail: None,
            formula_catalog: Vec::new(),
            formula_detail: None,
            formula_spec: None,
            formula_run_prompt: None,
            formula_run_input: String::new(),
            mail_compose: MailComposeState::new(),
            fleet_select: FleetSelectState::default(),
            rig_onboarding: RigOnboardingState::new(),
            merge_queue: Vec::new(),
            molecules: Vec::new(),
            gates: Vec::new(),
            refinery_status: None,
            maintenance_status: None,
            convoy_details: None,
            runtime_summary: None,
            feed: VecDeque::with_capacity(MAX_FEED_MESSAGES),
            transcripts: Vec::new(),
            selected_transcript: 0,
            transcript_scroll: 0,
            stats: LedgerStats::default(),
            selected_index: 0,
            scroll_offset: 0,
            last_error: None,
            status_message: Some("Ready. Press / to enter command, ? for help.".into()),
            command_target: CommandTarget::Rig,
            command_target_rig: None,
            command_rigs: Vec::new(),
            command_auto_sling: true,
            command_input: String::new(),
            command_input_scroll: 0,
            mayor_prompt_snooze: HashMap::new(),
            command_history: Vec::new(),
            history_index: None,
            mayor_prompt: None,
            mayor_input: String::new(),
            mayor_input_scroll: 0,
            mayor_console_lines: VecDeque::with_capacity(MAX_MAYOR_CONSOLE_LINES),
            mayor_console_input: String::new(),
            mayor_console_input_scroll: 0,
            mayor_console_scroll: 0,
            help_scroll_left: 0,
            help_scroll_right: 0,
            mail_detail_scroll: 0,
            help_focus: HelpPane::Left,
            last_mayor_prompt_signature: None,
            last_permission_prompt_signature: None,
            refresh_flash_ticks: 0,
            retry_flash_ticks: 0,
            grid_dir: None,
            last_town_log_line: None,
            last_mayor_output_line: None,
        }
    }
}

impl AppState {
    /// Create new app state
    pub fn new() -> Self {
        Self::default()
    }

    /// Create new app state with grid directory for persistence
    pub fn with_grid_dir(grid_dir: PathBuf) -> Self {
        let mut state = Self::default();
        state.grid_dir = Some(grid_dir.clone());
        state.load_history();
        state
    }

    /// Get the history file path
    fn history_path(&self) -> Option<PathBuf> {
        self.grid_dir.as_ref().map(|d| d.join(HISTORY_FILE))
    }

    /// Load command history from file
    pub fn load_history(&mut self) {
        if let Some(path) = self.history_path() {
            if path.exists() {
                if let Ok(file) = fs::File::open(&path) {
                    let reader = BufReader::new(file);
                    self.command_history = reader
                        .lines()
                        .filter_map(|l| l.ok())
                        .filter(|l| !l.trim().is_empty())
                        .collect();
                }
            }
        }
    }

    /// Save command history to file
    pub fn save_history(&self) {
        if let Some(path) = self.history_path() {
            // Keep last 100 commands
            let history: Vec<_> = self.command_history.iter().rev().take(100).rev().collect();
            if let Ok(mut file) = fs::File::create(&path) {
                for cmd in history {
                    let _ = writeln!(file, "{}", cmd);
                }
            }
        }
    }

    /// Update available rigs for command dispatch and keep selection stable when possible.
    pub fn set_command_rigs(&mut self, mut rigs: Vec<String>, default_rig: Option<String>) {
        rigs.sort();
        rigs.dedup();
        self.command_rigs = rigs;

        let default_rig = default_rig.filter(|r| !r.trim().is_empty());
        let current_valid = self
            .command_target_rig
            .as_ref()
            .map(|r| self.command_rigs.contains(r))
            .unwrap_or(false);

        if current_valid {
            return;
        }

        if let Some(ref default_rig) = default_rig {
            if self.command_rigs.contains(default_rig) {
                self.command_target_rig = Some(default_rig.clone());
                return;
            }
        }

        if let Some(first) = self.command_rigs.first() {
            self.command_target_rig = Some(first.clone());
        } else if self.command_target_rig.is_none() {
            self.command_target_rig = default_rig;
        }
    }

    /// Cycle the selected rig in the command input UI.
    pub fn cycle_command_rig(&mut self, direction: isize) {
        if self.command_rigs.is_empty() {
            return;
        }
        let len = self.command_rigs.len();
        let current_idx = self
            .command_target_rig
            .as_ref()
            .and_then(|r| self.command_rigs.iter().position(|name| name == r))
            .unwrap_or(0);
        let next_idx = if direction < 0 {
            (current_idx + len - 1) % len
        } else {
            (current_idx + 1) % len
        };
        self.command_target_rig = Some(self.command_rigs[next_idx].clone());
    }

    /// Toggle prompt target between rig and mayor.
    pub fn toggle_command_target(&mut self) {
        self.command_target = match self.command_target {
            CommandTarget::Rig => CommandTarget::Mayor,
            CommandTarget::Mayor => CommandTarget::Rig,
        };
    }

    /// Toggle auto-sling vs queue-only.
    pub fn toggle_command_auto_sling(&mut self) {
        self.command_auto_sling = !self.command_auto_sling;
    }

    pub fn command_target_rig_label(&self) -> String {
        self.command_target_rig
            .clone()
            .unwrap_or_else(|| "auto".to_string())
    }

    pub fn command_input_line_count(&self) -> usize {
        self.command_input.split('\n').count().max(1)
    }

    pub fn reset_command_input_scroll(&mut self) {
        let max = self.command_input_line_count().saturating_sub(1);
        self.command_input_scroll = max;
    }

    pub fn scroll_command_input(&mut self, delta: isize) {
        let max = self.command_input_line_count().saturating_sub(1);
        let next = if delta.is_negative() {
            self.command_input_scroll.saturating_sub(delta.unsigned_abs() as usize)
        } else {
            self.command_input_scroll.saturating_add(delta as usize)
        };
        self.command_input_scroll = next.min(max);
    }

    pub fn mayor_input_line_count(&self) -> usize {
        self.mayor_input.split('\n').count().max(1)
    }

    pub fn reset_mayor_input_scroll(&mut self) {
        let max = self.mayor_input_line_count().saturating_sub(1);
        self.mayor_input_scroll = max;
    }

    pub fn scroll_mayor_input(&mut self, delta: isize) {
        let max = self.mayor_input_line_count().saturating_sub(1);
        let next = if delta.is_negative() {
            self.mayor_input_scroll.saturating_sub(delta.unsigned_abs() as usize)
        } else {
            self.mayor_input_scroll.saturating_add(delta as usize)
        };
        self.mayor_input_scroll = next.min(max);
    }

    pub fn mayor_console_input_line_count(&self) -> usize {
        self.mayor_console_input.split('\n').count().max(1)
    }

    pub fn reset_mayor_console_input_scroll(&mut self) {
        let max = self.mayor_console_input_line_count().saturating_sub(1);
        self.mayor_console_input_scroll = max;
    }

    pub fn scroll_mayor_console_input(&mut self, delta: isize) {
        let max = self.mayor_console_input_line_count().saturating_sub(1);
        let next = if delta.is_negative() {
            self.mayor_console_input_scroll.saturating_sub(delta.unsigned_abs() as usize)
        } else {
            self.mayor_console_input_scroll.saturating_add(delta as usize)
        };
        self.mayor_console_input_scroll = next.min(max);
    }

    pub fn scroll_mayor_console_output(&mut self, delta: isize) {
        let next = if delta.is_negative() {
            self.mayor_console_scroll.saturating_sub(delta.unsigned_abs() as usize)
        } else {
            self.mayor_console_scroll.saturating_add(delta as usize)
        };
        self.mayor_console_scroll = next;
    }

    pub fn toggle_help_focus(&mut self) {
        self.help_focus = match self.help_focus {
            HelpPane::Left => HelpPane::Right,
            HelpPane::Right => HelpPane::Left,
        };
    }

    pub fn reset_help_scroll(&mut self) {
        self.help_scroll_left = 0;
        self.help_scroll_right = 0;
        self.help_focus = HelpPane::Left;
    }

    pub fn scroll_help(&mut self, delta: isize) {
        match self.help_focus {
            HelpPane::Left => {
                self.help_scroll_left = scroll_next(self.help_scroll_left, delta);
            }
            HelpPane::Right => {
                self.help_scroll_right = scroll_next(self.help_scroll_right, delta);
            }
        }
    }

    pub fn push_mayor_console_line(&mut self, line: String, job_id: Option<String>) {
        if self.mayor_console_lines.len() >= MAX_MAYOR_CONSOLE_LINES {
            self.mayor_console_lines.pop_front();
        }
        self.mayor_console_lines.push_back(MayorConsoleLine::new(line, job_id));
        if self.mayor_console_scroll > 0 {
            self.mayor_console_scroll = self.mayor_console_scroll.saturating_add(1);
        }
    }

    /// Add a command to history and save
    pub fn add_to_history(&mut self, command: String) {
        // Don't add duplicates of the last command
        if self.command_history.last() != Some(&command) {
            self.command_history.push(command);
            self.save_history();
        }
    }

    /// Switch to a view
    pub fn switch_view(&mut self, view: ActiveView) {
        self.active_view = view;
        self.selected_index = 0;
        self.scroll_offset = 0;
    }

    /// Open a modal
    pub fn open_modal(&mut self, modal: Modal) {
        self.modal = Some(modal);
        if matches!(self.modal, Some(Modal::Help)) {
            self.reset_help_scroll();
        }
    }

    /// Close the modal
    pub fn close_modal(&mut self) {
        self.modal = None;
    }

    /// Add a feed message
    pub fn add_feed(&mut self, message: FeedMessage) {
        if self.feed.len() >= MAX_FEED_MESSAGES {
            self.feed.pop_front();
        }
        self.feed.push_back(message);
    }

    pub fn cycle_activity_filter(&mut self) {
        self.activity_filter = self.activity_filter.next();
    }

    pub fn cycle_job_filter(&mut self) {
        self.job_filter = self.job_filter.next();
        self.selected_index = 0;
        self.scroll_offset = 0;
    }

    pub fn set_activity_scope(&mut self, scope: Option<String>) {
        self.activity_scope = scope;
        self.selected_index = 0;
        self.scroll_offset = 0;
    }

    pub fn cycle_convoy_filter(&mut self) {
        self.convoy_filter = self.convoy_filter.next();
        self.selected_index = 0;
        self.scroll_offset = 0;
    }

    pub fn filtered_operations(&self) -> Vec<&OperationSummary> {
        self.operations
            .iter()
            .filter(|op| self.convoy_filter.matches(op))
            .collect()
    }

    pub fn filtered_jobs(&self) -> Vec<&JobSummary> {
        self.job_board
            .iter()
            .filter(|job| self.job_filter.matches(job))
            .collect()
    }

    /// Get the current list length based on active view
    pub fn current_list_len(&self) -> usize {
        match self.active_view {
            ActiveView::Grid => 0,
            ActiveView::Deck => self.filtered_jobs().len(),
            ActiveView::Ops => self.filtered_operations().len(),
            ActiveView::Hooks => self.active_hooks.len(),
            ActiveView::Mail => self.mail_inbox.len(),
            ActiveView::Formulas => self.formula_catalog.len(),
            ActiveView::Runners => self.runners.len(),
            ActiveView::Feed => self.activity_len(),
            ActiveView::Transcripts => self.transcripts.len(),
        }
    }

    pub fn activity_len(&self) -> usize {
        self.activity_events
            .iter()
            .filter(|event| {
                if !self.activity_filter.matches(event) {
                    return false;
                }
                if let Some(scope) = self.activity_scope.as_ref() {
                    let scope = scope.to_lowercase();
                    return event.issue_id.to_lowercase().contains(&scope)
                        || event.actor.to_lowercase().contains(&scope)
                        || event.message.to_lowercase().contains(&scope);
                }
                true
            })
            .count()
    }

    /// Move selection up
    pub fn select_up(&mut self) {
        if self.selected_index > 0 {
            self.selected_index -= 1;
        }
    }

    /// Move selection down
    pub fn select_down(&mut self) {
        let max = self.current_list_len().saturating_sub(1);
        if self.selected_index < max {
            self.selected_index += 1;
        }
    }

    /// Select first item
    pub fn select_first(&mut self) {
        self.selected_index = 0;
    }

    /// Select last item
    pub fn select_last(&mut self) {
        self.selected_index = self.current_list_len().saturating_sub(1);
    }

    /// Get selected job if on Deck view
    pub fn selected_job(&self) -> Option<&JobSummary> {
        if self.active_view == ActiveView::Deck {
            self.filtered_jobs().get(self.selected_index).copied()
        } else {
            None
        }
    }

    /// Get selected operation if on Ops view
    pub fn selected_operation(&self) -> Option<&OperationSummary> {
        if self.active_view == ActiveView::Ops {
            self.filtered_operations().get(self.selected_index).copied()
        } else {
            None
        }
    }

    /// Get selected runner if on Runners view
    pub fn selected_runner(&self) -> Option<&RunnerSummary> {
        if self.active_view == ActiveView::Runners {
            self.runners.get(self.selected_index)
        } else {
            None
        }
    }

    pub fn selected_hook(&self) -> Option<&HookEntry> {
        if self.active_view == ActiveView::Hooks {
            self.active_hooks.get(self.selected_index)
        } else {
            None
        }
    }

    pub fn selected_mail(&self) -> Option<&MailEntry> {
        if self.active_view == ActiveView::Mail {
            self.mail_inbox.get(self.selected_index)
        } else {
            None
        }
    }

    pub fn selected_formula(&self) -> Option<&FormulaEntry> {
        if self.active_view == ActiveView::Formulas {
            self.formula_catalog.get(self.selected_index)
        } else {
            None
        }
    }

    pub fn selected_activity(&self) -> Option<&ActivityEvent> {
        if self.active_view == ActiveView::Feed {
            self.activity_events.get(self.selected_index)
        } else {
            None
        }
    }

    /// Update job board
    pub fn update_job_board(&mut self, jobs: Vec<JobSummary>) {
        self.job_board = jobs;
        self.clamp_selection();
    }

    /// Update operations
    pub fn update_operations(&mut self, ops: Vec<OperationSummary>) {
        self.operations = ops;
        self.clamp_selection();
    }

    /// Update runners
    pub fn update_runners(&mut self, runners: Vec<RunnerSummary>) {
        self.runners = runners;
        self.clamp_selection();
    }

    /// Update formula catalog
    pub fn update_formula_catalog(&mut self, formulas: Vec<FormulaEntry>) {
        self.formula_catalog = formulas;
        self.clamp_selection();
    }

    /// Update town roster (Gastown)
    pub fn update_town_roster(&mut self, roster: Option<TownRoster>) {
        self.town_roster = roster;
    }

    /// Update boot status (Gastown)
    pub fn update_boot_status(&mut self, status: Option<BootStatus>) {
        self.boot_status = status;
    }

    pub fn update_job_details(&mut self, details: Option<JobDetails>) {
        self.job_details = details;
    }

    /// Update stats
    pub fn update_stats(&mut self, stats: LedgerStats) {
        self.stats = stats;
    }

    /// Start a new transcript for a job
    pub fn start_transcript(&mut self, job_id: String, provider: String, prompt: String) -> usize {
        // Mark any active transcripts as inactive
        for t in &mut self.transcripts {
            t.is_active = false;
        }

        let transcript = Transcript::new(job_id, provider, prompt);
        self.transcripts.push(transcript);

        // Keep only MAX_TRANSCRIPTS
        while self.transcripts.len() > MAX_TRANSCRIPTS {
            self.transcripts.remove(0);
        }

        // Return index of new transcript
        self.transcripts.len() - 1
    }

    pub fn ensure_transcript(
        &mut self,
        job_id: &str,
        provider: &str,
        prompt: &str,
        active: bool,
    ) -> usize {
        if let Some(index) = self
            .transcripts
            .iter()
            .position(|t| t.job_id == job_id && t.provider == provider)
        {
            return index;
        }

        let mut transcript = Transcript::new(job_id.to_string(), provider.to_string(), prompt.to_string());
        transcript.is_active = active;
        if active {
            for t in &mut self.transcripts {
                t.is_active = false;
            }
        }
        self.transcripts.push(transcript);
        while self.transcripts.len() > MAX_TRANSCRIPTS {
            self.transcripts.remove(0);
        }
        self.transcripts.len() - 1
    }

    pub fn append_to_transcript(
        &mut self,
        job_id: &str,
        provider: &str,
        prompt: &str,
        source: TranscriptSource,
        content: String,
    ) {
        let index = self.ensure_transcript(job_id, provider, prompt, false);
        if let Some(transcript) = self.transcripts.get_mut(index) {
            match source {
                TranscriptSource::Stdout => transcript.add_stdout(content),
                TranscriptSource::Stderr => transcript.add_stderr(content),
                TranscriptSource::System => transcript.add_system(content),
                TranscriptSource::Prompt => transcript.lines.push(TranscriptLine {
                    timestamp: chrono::Utc::now(),
                    source: TranscriptSource::Prompt,
                    content,
                }),
            }
        }
    }

    /// Add stdout to the active transcript
    pub fn add_transcript_stdout(&mut self, content: String) {
        if let Some(transcript) = self.transcripts.iter_mut().find(|t| t.is_active) {
            transcript.add_stdout(content);
        }
    }

    /// Add stderr to the active transcript
    pub fn add_transcript_stderr(&mut self, content: String) {
        if let Some(transcript) = self.transcripts.iter_mut().find(|t| t.is_active) {
            transcript.add_stderr(content);
        }
    }

    /// Add system message to the active transcript
    pub fn add_transcript_system(&mut self, content: String) {
        if let Some(transcript) = self.transcripts.iter_mut().find(|t| t.is_active) {
            transcript.add_system(content);
        }
    }

    /// Complete the active transcript
    pub fn complete_transcript(&mut self, exit_code: i32) {
        if let Some(transcript) = self.transcripts.iter_mut().find(|t| t.is_active) {
            transcript.complete(exit_code);
        }
    }

    /// Get the currently selected transcript
    pub fn selected_transcript(&self) -> Option<&Transcript> {
        self.selected_transcript_index()
            .and_then(|idx| self.transcripts.get(idx))
    }

    fn selected_transcript_index(&self) -> Option<usize> {
        if self.transcripts.is_empty() {
            return None;
        }
        let max = self.transcripts.len().saturating_sub(1);
        let display_idx = self.selected_transcript.min(max);
        Some(max.saturating_sub(display_idx))
    }

    /// Select previous transcript
    pub fn select_prev_transcript(&mut self) {
        if self.selected_transcript > 0 {
            self.selected_transcript -= 1;
            self.transcript_scroll = 0;
        }
    }

    /// Select next transcript
    pub fn select_next_transcript(&mut self) {
        if !self.transcripts.is_empty() && self.selected_transcript < self.transcripts.len() - 1 {
            self.selected_transcript += 1;
            self.transcript_scroll = 0;
        }
    }

    /// Scroll transcript view up
    pub fn scroll_transcript_up(&mut self) {
        if self.transcript_scroll > 0 {
            self.transcript_scroll -= 1;
        }
    }

    /// Scroll transcript view down
    pub fn scroll_transcript_down(&mut self) {
        if let Some(transcript) = self.selected_transcript() {
            let max_scroll = transcript.line_count().saturating_sub(1);
            if self.transcript_scroll < max_scroll {
                self.transcript_scroll += 1;
            }
        }
    }

    /// Set status message
    pub fn set_status(&mut self, message: impl Into<String>) {
        self.status_message = Some(message.into());
    }

    /// Set error
    pub fn set_error(&mut self, message: impl Into<String>) {
        let msg = message.into();
        self.last_error = Some(msg.clone());
        self.add_feed(FeedMessage::Error(msg));
    }

    /// Clear error
    pub fn clear_error(&mut self) {
        self.last_error = None;
    }

    /// Clamp selection to valid range
    fn clamp_selection(&mut self) {
        let max = self.current_list_len().saturating_sub(1);
        if self.selected_index > max {
            self.selected_index = max;
        }
    }

    /// Request quit
    pub fn request_quit(&mut self) {
        self.open_modal(Modal::ConfirmQuit);
    }

    /// Confirm quit
    pub fn confirm_quit(&mut self) {
        self.running = false;
    }

    /// Toggle between providers (Fixers)
    pub fn toggle_provider(&mut self) {
        self.active_provider = match self.active_provider {
            Provider::Claude => Provider::Codex,
            Provider::Codex => Provider::Claude,
            Provider::Custom(_) => Provider::detect_default(),
        };
    }

    /// Set a specific provider
    pub fn set_provider(&mut self, provider: Provider) {
        self.active_provider = provider;
    }

    pub fn job_waiting_for_input(&self, job: &JobSummary) -> bool {
        if let Some(stamp) = self.mayor_prompt_snooze.get(&job.id.to_string()) {
            if stamp.elapsed() < MAYOR_PROMPT_SNOOZE {
                return false;
            }
        }
        job_waiting_for_input(job)
    }

    pub fn snooze_mayor_prompt(&mut self, job_id: &str) {
        self.mayor_prompt_snooze
            .insert(job_id.to_string(), Instant::now());
    }

    pub fn clear_mayor_prompt_snooze(&mut self, job_id: &str) {
        self.mayor_prompt_snooze.remove(job_id);
    }
}

pub fn job_waiting_for_input(job: &JobSummary) -> bool {
    match &job.status {
        JobStatus::Running { message: Some(message), .. } => {
            let lower = message.to_lowercase();
            lower.contains("awaiting input")
                || lower.contains("waiting for input")
                || lower.contains("needs input")
        }
        _ => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::engine::types::{JobId, JobStatus, ThreatLevel};

    fn make_test_job(id: &str, text: &str) -> JobSummary {
        JobSummary {
            id: JobId::from_str(id),
            task_text: text.into(),
            status: JobStatus::Queued,
            threat_level: ThreatLevel::Standard,
            nuyen: 1000,
            operation_id: None,
            issue_type: None,
            labels: Vec::new(),
            ephemeral: false,
        }
    }

    #[test]
    fn test_view_navigation() {
        // Test next() cycle
        assert_eq!(ActiveView::Deck.next(), ActiveView::Ops);
        assert_eq!(ActiveView::Ops.next(), ActiveView::Hooks);
        assert_eq!(ActiveView::Hooks.next(), ActiveView::Mail);
        assert_eq!(ActiveView::Mail.next(), ActiveView::Formulas);
        assert_eq!(ActiveView::Formulas.next(), ActiveView::Runners);
        assert_eq!(ActiveView::Runners.next(), ActiveView::Feed);
        assert_eq!(ActiveView::Feed.next(), ActiveView::Transcripts);
        assert_eq!(ActiveView::Transcripts.next(), ActiveView::Grid);

        // Test prev() cycle
        assert_eq!(ActiveView::Deck.prev(), ActiveView::Grid);
        assert_eq!(ActiveView::Transcripts.prev(), ActiveView::Feed);
        assert_eq!(ActiveView::Feed.prev(), ActiveView::Runners);
        assert_eq!(ActiveView::Runners.prev(), ActiveView::Formulas);
        assert_eq!(ActiveView::Formulas.prev(), ActiveView::Mail);
    }

    #[test]
    fn test_state_creation() {
        let state = AppState::new();
        assert_eq!(state.active_view, ActiveView::Deck);
        assert!(state.running);
        assert!(state.modal.is_none());
    }

    #[test]
    fn test_selection() {
        let mut state = AppState::new();
        state.job_board = vec![
            make_test_job("job-1", "Job 1"),
            make_test_job("job-2", "Job 2"),
        ];

        assert_eq!(state.selected_index, 0);
        state.select_down();
        assert_eq!(state.selected_index, 1);
        state.select_down();
        assert_eq!(state.selected_index, 1); // Can't go past end
        state.select_up();
        assert_eq!(state.selected_index, 0);
    }

    #[test]
    fn test_feed() {
        let mut state = AppState::new();
        state.add_feed(FeedMessage::System("Test".into()));
        assert_eq!(state.feed.len(), 1);
    }
}
