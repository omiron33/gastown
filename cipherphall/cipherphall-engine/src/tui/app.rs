//! TUI Application
//!
//! Main application loop and rendering.

use std::collections::{HashMap, HashSet};
use std::fs;
use std::io::{self, Stdout};
use std::path::PathBuf;
use std::process::Command;
use std::sync::Arc;
use std::time::{Duration, Instant};

use anyhow::Result;
use chrono::{DateTime, Local};
use crossterm::{
    event::{self, DisableBracketedPaste, EnableBracketedPaste, Event},
    execute,
    terminal::{disable_raw_mode, enable_raw_mode, EnterAlternateScreen, LeaveAlternateScreen},
};
use ratatui::{
    backend::CrosstermBackend,
    layout::{Constraint, Direction, Layout, Margin, Rect},
    style::{Color, Modifier, Style},
    text::{Line, Span},
    widgets::{Block, Borders, Clear, List, ListItem, ListState, Paragraph, Tabs, Wrap},
    Frame, Terminal,
};
use tokio::sync::mpsc;

use crate::engine::ledger::{Ledger, LedgerStats};
use crate::engine::checkpoint::CheckpointManager;
use crate::engine::dispatcher::{Dispatcher, DispatchEvent};
use crate::engine::gastown::{
    AgentRuntime, BootStatus, GastownBackend, GastownConfig, HookEntry, TownRoster, GASTOWN_WARNING,
};
use crate::engine::types::{
    Job, JobStatus, JobSummary, OperationSummary, Provider as ProviderType, RunnerId, RunnerSummary,
};
use crate::persona::{ActivePersona, ConciergePersona};
use crate::provider::claude::ClaudeProvider;
use crate::provider::codex::CodexProvider;
use crate::provider::traits::{OutputLine, Provider, ProviderConfig};

use super::dashboard;
use super::input::{handle_key_event, handle_paste_event, get_help_content, InputResult};
use super::state::{ActiveView, AppState, CommandTarget, DashboardType, FeedMessage, FleetMode, FleetPlanPreview, JobFilter, MayorPrompt, Modal};

fn tail_non_empty_lines(text: &str, max_lines: usize, max_line_len: usize) -> String {
    let lines: Vec<String> = text
        .lines()
        .filter(|line| !line.trim().is_empty())
        .map(|line| {
            if line.len() > max_line_len {
                format!("{}...", &line[..max_line_len.saturating_sub(3)])
            } else {
                line.to_string()
            }
        })
        .collect();

    let start = lines.len().saturating_sub(max_lines);
    lines[start..].join("\n")
}

fn format_activity_timestamp(timestamp: &str) -> String {
    if let Ok(parsed) = DateTime::parse_from_rfc3339(timestamp) {
        let local = parsed.with_timezone(&Local);
        return format!("[{} {}]", local.format("%H:%M:%S"), local.format("%Z"));
    }
    String::new()
}

fn build_job_synopsis(stdout: &str, stderr: &str) -> String {
    let stdout = stdout.trim();
    let stderr = stderr.trim();
    let output = if !stdout.is_empty() {
        stdout
    } else if !stderr.is_empty() {
        stderr
    } else {
        ""
    };

    if output.is_empty() {
        return String::new();
    }

    let cleaned = output
        .lines()
        .map(normalize_output_text)
        .filter(|line| !line.trim().is_empty())
        .collect::<Vec<_>>()
        .join("\n");

    tail_non_empty_lines(&cleaned, 6, 200)
}

fn strip_leading_tag<'a>(text: &'a str, tag: &str) -> &'a str {
    text.strip_prefix(tag).unwrap_or(text)
}

fn normalize_output_text(text: &str) -> &str {
    let mut trimmed = text.trim_start();
    trimmed = strip_leading_tag(trimmed, "[ERR] ");
    trimmed = strip_leading_tag(trimmed, "[ERR]");
    trimmed = strip_leading_tag(trimmed, "[OUT] ");
    trimmed = strip_leading_tag(trimmed, "[OUT]");
    trimmed.trim_start()
}

fn is_error_line(text: &str) -> bool {
    let lower = text.to_lowercase();
    lower.starts_with("error")
        || lower.contains("error:")
        || lower.contains("panic")
        || lower.contains("failed")
        || lower.contains("exception")
}

#[derive(Debug, Default)]
struct GastownSnapshot {
    jobs: Option<Vec<JobSummary>>,
    ops: Option<Vec<OperationSummary>>,
    runners: Option<Vec<RunnerSummary>>,
    roster: Option<TownRoster>,
    boot_status: Option<BootStatus>,
    deacon_status: Option<crate::engine::gastown::DeaconStatus>,
    witness_status: Option<crate::engine::gastown::WitnessStatus>,
    town_log: Option<Vec<String>>,
    mayor_output: Option<Vec<String>>,
    hooks: Option<Vec<HookEntry>>,
    activity: Option<Vec<crate::engine::gastown::ActivityEvent>>,
    mail: Option<Vec<crate::engine::gastown::MailEntry>>,
    formulas: Option<Vec<crate::engine::gastown::FormulaEntry>>,
    molecules: Option<Vec<crate::engine::gastown::MoleculeEntry>>,
    gates: Option<Vec<crate::engine::gastown::GateEntry>>,
    merge_queue: Option<Vec<crate::engine::gastown::MergeQueueItem>>,
    refinery_status: Option<crate::engine::gastown::RefineryStatus>,
    convoy_details: Option<crate::engine::gastown::ConvoyStatus>,
    maintenance_status: Option<crate::engine::gastown::MaintenanceStatus>,
    stats: Option<LedgerStats>,
    error: Option<String>,
}

#[derive(Debug, Clone, Copy)]
struct GastownRefreshPlan {
    jobs: bool,
    ops: bool,
    roster: bool,
    hooks: bool,
    boot: bool,
    deacon: bool,
    witness: bool,
    log: bool,
    mayor: bool,
    activity: bool,
    mail: bool,
    formulas: bool,
    molecules: bool,
    gates: bool,
    merge_queue: bool,
    refinery: bool,
    convoy_details: bool,
    maintenance: bool,
}

impl GastownRefreshPlan {
    fn none() -> Self {
        Self {
            jobs: false,
            ops: false,
            roster: false,
            hooks: false,
            boot: false,
            deacon: false,
            witness: false,
            log: false,
            mayor: false,
            activity: false,
            mail: false,
            formulas: false,
            molecules: false,
            gates: false,
            merge_queue: false,
            refinery: false,
            convoy_details: false,
            maintenance: false,
        }
    }

    fn full() -> Self {
        Self {
            jobs: true,
            ops: true,
            roster: true,
            hooks: true,
            boot: true,
            deacon: true,
            witness: true,
            log: true,
            mayor: true,
            activity: true,
            mail: true,
            formulas: true,
            molecules: true,
            gates: true,
            merge_queue: true,
            refinery: true,
            convoy_details: true,
            maintenance: true,
        }
    }

    fn any(&self) -> bool {
        self.jobs
            || self.ops
            || self.roster
            || self.hooks
            || self.boot
            || self.deacon
            || self.witness
            || self.log
            || self.mayor
            || self.activity
            || self.mail
            || self.formulas
            || self.molecules
            || self.gates
            || self.merge_queue
            || self.refinery
            || self.convoy_details
            || self.maintenance
    }
}

#[derive(Debug, Clone)]
struct GastownRefreshTimers {
    jobs: Instant,
    ops: Instant,
    roster: Instant,
    hooks: Instant,
    boot: Instant,
    deacon: Instant,
    witness: Instant,
    log: Instant,
    mayor: Instant,
    activity: Instant,
    mail: Instant,
    formulas: Instant,
    molecules: Instant,
    gates: Instant,
    merge_queue: Instant,
    refinery: Instant,
    convoy: Instant,
    maintenance: Instant,
}

#[derive(Debug, serde::Deserialize)]
struct RuntimeConfigFile {
    runtime: Option<RuntimeConfig>,
}

#[derive(Debug, serde::Deserialize)]
#[allow(dead_code)]
struct RuntimeConfig {
    provider: Option<String>,
    command: Option<String>,
    args: Option<Vec<String>>,
    prompt_mode: Option<String>,
}

/// Check if an error is a transient daemon/timeout issue that should be silently ignored
fn is_transient_gastown_error(err: &anyhow::Error) -> bool {
    let msg = format!("{:?}", err).to_lowercase();
    msg.contains("timed out")
        || msg.contains("timeout")
        || msg.contains("requires daemon")
        || msg.contains("broken pipe")
        || msg.contains("connection refused")
        || msg.contains("daemon took too long")
}

fn roster_to_runner_summaries(roster: &TownRoster) -> Vec<RunnerSummary> {
    roster
        .town_agents
        .iter()
        .chain(roster.rig_agents.iter())
        .map(|agent| {
            let callsign = agent
                .name
                .split('/')
                .last()
                .unwrap_or(agent.name.as_str())
                .to_uppercase();

            let status = if !agent.running {
                "offline".to_string()
            } else if agent.has_work {
                "running".to_string()
            } else {
                "available".to_string()
            };

            RunnerSummary {
                id: agent.address.clone(),
                callsign,
                provider: agent.role.clone(),
                status,
                current_job: agent.hook_bead.clone(),
                completed_jobs: 0,
            }
        })
        .collect()
}

fn build_gastown_snapshot(
    gastown: &GastownBackend,
    selected_convoy: Option<String>,
    plan: GastownRefreshPlan,
) -> GastownSnapshot {
    let mut snapshot = GastownSnapshot::default();
    let mut jobs_snapshot: Option<Vec<JobSummary>> = None;
    let mut ops_snapshot: Option<Vec<OperationSummary>> = None;
    let mut roster_snapshot: Option<TownRoster> = None;

    if plan.jobs {
        match gastown.list_jobs(None) {
            Ok(jobs) => {
                jobs_snapshot = Some(jobs.clone());
                snapshot.jobs = Some(jobs);
            }
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot.error.get_or_insert(format!("Gastown jobs error: {}", e));
                }
            }
        }
    }

    if plan.ops {
        match gastown.list_operations(true) {
            Ok(ops) => {
                ops_snapshot = Some(ops.clone());
                snapshot.ops = Some(ops);
            }
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Gastown operations error: {}", e));
                }
            }
        }
    }

    if plan.roster {
        match gastown.town_roster() {
            Ok(mut roster) => {
                // Fetch rig operational statuses and update the roster
                let rig_statuses = gastown.all_rig_statuses();
                roster.update_rig_statuses(&rig_statuses);

                snapshot.runners = Some(roster_to_runner_summaries(&roster));
                roster_snapshot = Some(roster.clone());
                snapshot.roster = Some(roster);
            }
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Gastown roster error: {}", e));
                }
            }
        }
    }

    if plan.roster && snapshot.runners.is_none() {
        match gastown.list_runners(false) {
            Ok(runners) => snapshot.runners = Some(runners),
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Gastown runners error: {}", e));
                }
            }
        }
    }

    if plan.hooks {
        if let Some(roster) = roster_snapshot.as_ref() {
            let mut agents = Vec::new();
            agents.extend(roster.town_agents.clone());
            agents.extend(roster.rig_agents.clone());
            match gastown.list_hooks(&agents) {
                Ok(hooks) => snapshot.hooks = Some(hooks),
                Err(e) => {
                    if !is_transient_gastown_error(&e) {
                        snapshot
                            .error
                            .get_or_insert(format!("Gastown hooks error: {}", e));
                    }
                }
            }
        }
    }

    if plan.boot {
        match gastown.boot_status() {
            Ok(status) => snapshot.boot_status = Some(status),
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Gastown boot status error: {}", e));
                }
            }
        }
    }

    if plan.deacon {
        match gastown.deacon_status() {
            Ok(status) => snapshot.deacon_status = Some(status),
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Gastown deacon status error: {}", e));
                }
            }
        }
    }

    if plan.witness {
        match gastown.witness_status() {
            Ok(status) => snapshot.witness_status = status,
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Gastown witness status error: {}", e));
                }
            }
        }
    }

    if plan.log {
        match gastown.town_log(60) {
            Ok(lines) => snapshot.town_log = Some(lines),
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Gastown log error: {}", e));
                }
            }
        }
    }

    if plan.mayor {
        match gastown.mayor_output(120) {
            Ok(lines) => {
                if !lines.is_empty() {
                    snapshot.mayor_output = Some(lines);
                }
            }
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Mayor output error: {}", e));
                }
            }
        }
    }

    if plan.activity {
        match gastown.activity_feed(50) {
            Ok(events) => snapshot.activity = Some(events),
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Gastown activity error: {}", e));
                }
            }
        }
    }

    if plan.mail {
        // Only fetch unread mail - use 'd' in detail view to mark as read/dismiss
        match gastown.mail_inbox(None, true) {
            Ok(messages) => snapshot.mail = Some(messages),
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Gastown mail error: {}", e));
                }
            }
        }
    }

    if plan.formulas {
        match gastown.formula_catalog() {
            Ok(formulas) => snapshot.formulas = Some(formulas),
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Gastown formula error: {}", e));
                }
            }
        }
    }

    if plan.molecules {
        match gastown.molecule_list(50) {
            Ok(molecules) => snapshot.molecules = Some(molecules),
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Gastown molecule error: {}", e));
                }
            }
        }
    }

    if plan.gates {
        match gastown.gate_list(false, 50) {
            Ok(gates) => snapshot.gates = Some(gates),
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Gastown gate error: {}", e));
                }
            }
        }
    }

    if plan.merge_queue {
        match gastown.merge_queue_list() {
            Ok(items) => snapshot.merge_queue = Some(items),
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Gastown MQ error: {}", e));
                }
            }
        }
    }

    if plan.refinery {
        match gastown.refinery_status() {
            Ok(status) => snapshot.refinery_status = status,
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Gastown refinery error: {}", e));
                }
            }
        }
    }

    if plan.convoy_details {
        if let Some(convoy_id) = selected_convoy.as_deref() {
            match gastown.convoy_status(convoy_id) {
                Ok(details) => snapshot.convoy_details = Some(details),
                Err(e) => {
                    if !is_transient_gastown_error(&e) {
                        snapshot
                            .error
                            .get_or_insert(format!("Gastown convoy status error: {}", e));
                    }
                }
            }
        }
    }

    if plan.maintenance {
        match gastown.maintenance_status() {
            Ok(status) => snapshot.maintenance_status = Some(status),
            Err(e) => {
                if !is_transient_gastown_error(&e) {
                    snapshot
                        .error
                        .get_or_insert(format!("Maintenance check error: {}", e));
                }
            }
        }
    }

    if let (Some(jobs), Some(ops), Some(roster)) =
        (jobs_snapshot, ops_snapshot, roster_snapshot)
    {
        let mut jobs_queued = 0;
        let mut jobs_running = 0;
        let mut jobs_completed = 0;
        let mut jobs_failed = 0;

        for job in jobs {
            match job.status {
                JobStatus::Queued => jobs_queued += 1,
                JobStatus::Assigned { .. } | JobStatus::Running { .. } => jobs_running += 1,
                JobStatus::Extracted { .. } => jobs_completed += 1,
                JobStatus::Flatlined { .. } | JobStatus::Aborted { .. } => jobs_failed += 1,
                JobStatus::PendingRetry { .. } => jobs_queued += 1,
            }
        }

        let runners_total = roster.total_agents();
        let runners_online = roster
            .town_agents
            .iter()
            .chain(roster.rig_agents.iter())
            .filter(|agent| agent.running)
            .count();

        snapshot.stats = Some(LedgerStats {
            runners_online,
            runners_total,
            jobs_queued,
            jobs_running,
            jobs_completed,
            jobs_failed,
            operations_active: ops.len(),
            total_nuyen: 0,
            event_count: 0,
        });
    }

    snapshot
}

/// Colors for the cyberpunk theme
mod colors {
    use ratatui::style::Color;

    pub const NEON_CYAN: Color = Color::Rgb(0, 255, 255);
    pub const NEON_MAGENTA: Color = Color::Rgb(255, 0, 255);
    pub const NEON_GREEN: Color = Color::Rgb(57, 255, 20);
    pub const NEON_YELLOW: Color = Color::Rgb(255, 255, 0);
    pub const NEON_ORANGE: Color = Color::Rgb(255, 168, 0);
    pub const NEON_RED: Color = Color::Rgb(255, 0, 68);
    pub const DARK_BG: Color = Color::Rgb(13, 17, 23);
    pub const DARKER_BG: Color = Color::Rgb(6, 8, 12);
    pub const DIM_TEXT: Color = Color::Rgb(139, 148, 158);
    pub const BRIGHT_TEXT: Color = Color::Rgb(230, 237, 243);
    /// Highlight background for selected items in lists
    pub const HIGHLIGHT_BG: Color = Color::Rgb(45, 55, 72);
}

/// TUI Application
pub struct App {
    /// Application state
    state: AppState,
    /// Ledger for data
    ledger: Arc<Ledger>,
    /// Checkpoint manager
    #[allow(dead_code)]
    checkpoint_manager: Arc<CheckpointManager>,
    /// Dispatcher for running jobs
    dispatcher: Arc<Dispatcher>,
    /// Optional Gastown backend (CLI)
    gastown: Option<GastownBackend>,
    /// Claude provider (Ms. Claude)
    claude_provider: Arc<ClaudeProvider>,
    /// Codex provider (Mr. Codex)
    codex_provider: Arc<CodexProvider>,
    /// Working directory
    working_dir: PathBuf,
    /// Tick rate for refresh
    tick_rate: Duration,
    /// Last time data refresh ran
    last_refresh: Instant,
    /// Minimum interval between refreshes
    refresh_interval: Duration,
    /// Event receiver for dispatch events
    event_rx: Option<mpsc::Receiver<DispatchEvent>>,
    /// Event sender for dispatch events
    #[allow(dead_code)]
    event_tx: mpsc::Sender<DispatchEvent>,
    /// Gastown snapshot receiver
    gastown_rx: Option<mpsc::Receiver<GastownSnapshot>>,
    /// Gastown snapshot sender
    gastown_tx: mpsc::Sender<GastownSnapshot>,
    /// Gastown refresh in flight
    gastown_refresh_in_flight: bool,
    /// Currently running job (only one at a time for now)
    running_job: Option<tokio::task::JoinHandle<()>>,
    /// PID for the currently running provider process
    running_process_pid: Option<u32>,
    /// Output receiver for streaming job output
    output_rx: Option<mpsc::Receiver<OutputLine>>,
    /// Cached provider availability
    provider_last_check: Option<(ProviderType, bool, Instant)>,
    /// Interval between availability checks
    provider_check_interval: Duration,
    /// Whether Gastown is still in initial polling mode
    gastown_initial_poll: bool,
    /// When the initial polling window started
    gastown_initial_poll_started: Option<Instant>,
    /// Whether we've attempted to spawn Boot to clear stale errors
    boot_spawn_attempted: bool,
    /// Per-panel refresh timers (Gastown mode)
    gastown_refresh_timers: GastownRefreshTimers,
    /// Persistent telemetry tracking
    telemetry: crate::engine::telemetry::Telemetry,
    /// Last telemetry save time
    telemetry_last_saved: Instant,
    /// Active concierge persona for AI character
    #[allow(dead_code)]
    active_persona: Option<ActivePersona>,
}

impl App {
    /// Create a new TUI application
    pub fn new(
        ledger: Arc<Ledger>,
        checkpoint_manager: Arc<CheckpointManager>,
        working_dir: PathBuf,
        gastown_config: Option<GastownConfig>,
    ) -> Self {
        let (event_tx, event_rx) = mpsc::channel(100);
        let (gastown_tx, gastown_rx) = mpsc::channel(4);

        let dispatcher = Arc::new(Dispatcher::new(
            ledger.clone(),
            checkpoint_manager.clone(),
            working_dir.clone(),
        ).with_event_sender(event_tx.clone()));

        // Try to load the concierge persona for AI character
        let assets_dir = working_dir.join("assets");
        let active_persona = ConciergePersona::load_by_id(&assets_dir, "personal-concierge")
            .map(ActivePersona::new)
            .ok();

        // Create providers, optionally with persona system prompt
        let (claude_provider, codex_provider) = if let Some(ref persona) = active_persona {
            let system_prompt = persona.system_prompt().to_string();
            let claude_config = ProviderConfig::claude(working_dir.clone())
                .with_system_prompt(&system_prompt);
            let codex_config = ProviderConfig::codex(working_dir.clone())
                .with_system_prompt(&system_prompt);
            (
                Arc::new(ClaudeProvider::with_config(claude_config)),
                Arc::new(CodexProvider::with_config(codex_config)),
            )
        } else {
            (
                Arc::new(ClaudeProvider::new(working_dir.clone())),
                Arc::new(CodexProvider::new(working_dir.clone())),
            )
        };
        let working_dir_clone = working_dir.clone();

        let gastown = gastown_config.map(GastownBackend::new);
        let gastown_enabled = gastown.is_some();
        let gastown_initial_poll = gastown_enabled;
        let gastown_initial_poll_started = gastown_initial_poll.then(Instant::now);
        let stale = Instant::now() - Duration::from_secs(3600);

        // Get the grid directory from the ledger path
        let grid_dir = ledger.grid_dir().to_path_buf();
        let mut state = AppState::with_grid_dir(grid_dir);
        state.gastown_enabled = gastown.is_some();
        if state.gastown_enabled {
            state.active_view = ActiveView::Grid;
            state.add_feed(FeedMessage::System(GASTOWN_WARNING.into()));
            state.set_status("Gastown mode active.");
        }
        let default_rig = gastown
            .as_ref()
            .and_then(|gt| gt.rig_name())
            .or_else(|| {
                working_dir
                    .file_name()
                    .map(|name| name.to_string_lossy().to_string())
            });
        if let Some(rig) = default_rig.clone() {
            state.set_command_rigs(vec![rig.clone()], Some(rig));
        }

        Self {
            state,
            ledger,
            checkpoint_manager,
            dispatcher,
            gastown,
            claude_provider,
            codex_provider,
            working_dir,
            tick_rate: Duration::from_millis(250),
            last_refresh: Instant::now(),
            refresh_interval: if gastown_enabled {
                Duration::from_millis(750)
            } else {
                Duration::from_secs(2)
            },
            event_rx: Some(event_rx),
            event_tx,
            gastown_rx: Some(gastown_rx),
            gastown_tx,
            gastown_refresh_in_flight: false,
            running_job: None,
            running_process_pid: None,
            output_rx: None,
            provider_last_check: None,
            provider_check_interval: Duration::from_secs(5),
            gastown_initial_poll,
            gastown_initial_poll_started,
            boot_spawn_attempted: false,
            gastown_refresh_timers: GastownRefreshTimers {
                jobs: stale,
                ops: stale,
                roster: stale,
                hooks: stale,
                boot: stale,
                deacon: stale,
                witness: stale,
                log: stale,
                mayor: stale,
                activity: stale,
                mail: stale,
                formulas: stale,
                molecules: stale,
                gates: stale,
                merge_queue: stale,
                refinery: stale,
                convoy: stale,
                maintenance: stale,
            },
            telemetry: crate::engine::telemetry::Telemetry::load(&working_dir_clone).unwrap_or_default(),
            telemetry_last_saved: Instant::now(),
            active_persona,
        }
    }

    fn default_rig_name(&self) -> Option<String> {
        self.gastown
            .as_ref()
            .and_then(|gt| gt.rig_name())
            .or_else(|| {
                self.working_dir
                    .file_name()
                    .map(|name| name.to_string_lossy().to_string())
            })
    }

    /// Get the active provider based on state
    #[allow(dead_code)]
    fn active_provider(&self) -> &dyn Provider {
        match self.state.active_provider {
            ProviderType::Claude => self.claude_provider.as_ref(),
            ProviderType::Codex => self.codex_provider.as_ref(),
            ProviderType::Custom(_) => self.claude_provider.as_ref(), // fallback
        }
    }

    /// Run the TUI application
    pub async fn run(&mut self) -> Result<()> {
        // Setup terminal
        enable_raw_mode()?;
        let mut stdout = io::stdout();
        execute!(stdout, EnterAlternateScreen)?;
        execute!(stdout, EnableBracketedPaste)?;
        let backend = CrosstermBackend::new(stdout);
        let mut terminal = Terminal::new(backend)?;

        // Initial data load
        self.refresh_data(true);
        self.state.add_feed(FeedMessage::System("Cipherphall Engine online. Jacking in...".into()));
        if self.gastown.is_some() {
            self.state.add_feed(FeedMessage::System(
                "Gastown CLI mode active. Town roster will refresh from gt/bd.".into(),
            ));
        }

        // Main loop
        let result = self.main_loop(&mut terminal).await;

        // Save telemetry before exit
        if let Err(e) = self.telemetry.save(&self.working_dir) {
            eprintln!("Warning: Failed to save telemetry: {}", e);
        }

        // Restore terminal
        disable_raw_mode()?;
        execute!(terminal.backend_mut(), DisableBracketedPaste)?;
        execute!(terminal.backend_mut(), LeaveAlternateScreen)?;
        terminal.show_cursor()?;

        result
    }

    /// Main event loop
    async fn main_loop(&mut self, terminal: &mut Terminal<CrosstermBackend<Stdout>>) -> Result<()> {
        // Take the event receiver out of self for the select! macro
        let mut event_rx = self.event_rx.take().unwrap();

        while self.state.running {
            // Collect snapshots first to avoid double mutable borrow
            let snapshots: Vec<_> = if let Some(ref mut gastown_rx) = self.gastown_rx {
                std::iter::from_fn(|| gastown_rx.try_recv().ok()).collect()
            } else {
                Vec::new()
            };
            for snapshot in snapshots {
                self.apply_gastown_snapshot(snapshot);
            }

            // Draw UI
            terminal.draw(|f| self.draw(f))?;

            // Check for dispatch events (non-blocking)
            while let Ok(dispatch_event) = event_rx.try_recv() {
                self.handle_dispatch_event(dispatch_event);
            }

            // Check for streaming output from running job
            if let Some(ref mut output_rx) = self.output_rx {
                while let Ok(line) = output_rx.try_recv() {
                    // Record agent action for any output
                    self.telemetry.record_agent_action();

                    match line {
                        OutputLine::Stdout(text) => {
                            let normalized = normalize_output_text(&text);
                            if normalized.is_empty() {
                                continue;
                            }

                            // Add to transcript (full content)
                            self.state.add_transcript_stdout(normalized.to_string());

                            // Truncate long lines for the feed
                            let display = if normalized.len() > 80 {
                                format!("{}...", &normalized[..77])
                            } else {
                                normalized.to_string()
                            };
                            self.state.add_feed(FeedMessage::System(format!("[OUT] {}", display)));
                        }
                        OutputLine::Stderr(text) => {
                            let normalized = normalize_output_text(&text);
                            if normalized.is_empty() {
                                continue;
                            }

                            // Add to transcript
                            self.state.add_transcript_stderr(normalized.to_string());

                            // Avoid marking everything as error when providers use stderr for output
                            let display = if normalized.len() > 80 {
                                format!("{}...", &normalized[..77])
                            } else {
                                normalized.to_string()
                            };
                            if is_error_line(normalized) {
                                self.state.add_feed(FeedMessage::Error(format!("[ERR] {}", display)));
                            } else {
                                self.state.add_feed(FeedMessage::System(format!("[OUT] {}", display)));
                            }
                        }
                    OutputLine::Exit(code) => {
                        // Complete the transcript
                        self.state.complete_transcript(code);
                        self.running_process_pid = None;

                        if code == 0 {
                            self.state.add_feed(FeedMessage::Success(format!("Process exited with code {}", code)));
                        } else {
                                self.state.add_feed(FeedMessage::Error(format!("Process exited with code {}", code)));
                            }
                            self.output_rx = None;
                            self.refresh_data(false);
                            break;
                        }
                    }
                }
            }

            // Auto-dispatch: if no job running and jobs queued, dispatch one
            self.try_dispatch_next_job().await;

            // Check if running job completed
        if let Some(ref handle) = self.running_job {
            if handle.is_finished() {
                self.running_job = None;
                self.output_rx = None;
                self.running_process_pid = None;
                self.refresh_data(false);
            }
        }

            // Handle keyboard events with timeout
            if event::poll(self.tick_rate)? {
                let evt = event::read()?;
                let result = match evt {
                    Event::Key(key) => handle_key_event(&mut self.state, key),
                    Event::Paste(paste) => handle_paste_event(&mut self.state, &paste),
                    _ => InputResult::None,
                };
                match result {
                    InputResult::Quit => break,
                    InputResult::Refresh => {
                        self.telemetry.record_refresh();
                        self.state.refresh_flash_ticks = 8;
                        self.refresh_data(true);
                    },
                    InputResult::NewOperation => {
                        self.state.add_feed(FeedMessage::System("New operation dialog not yet implemented".into()));
                    }
                    InputResult::OpenJobDetails(job_id) => {
                        self.open_job_details(&job_id);
                    }
                    InputResult::OpenMayorPrompt(job_id) => {
                        self.open_mayor_prompt(&job_id);
                    }
                    InputResult::OpenMayorPromptFromHook => {
                        self.open_mayor_prompt_from_hook();
                    }
                    InputResult::OpenMayorConsole => {
                        self.open_mayor_console();
                    }
                    InputResult::OpenConvoyDetails(convoy_id) => {
                        self.open_convoy_details(&convoy_id);
                    }
                    InputResult::OpenMailDetail(message_id) => {
                        self.open_mail_detail(&message_id);
                    }
                    InputResult::OpenFormulaDetail(name) => {
                        self.open_formula_detail(&name);
                    }
                    InputResult::CancelJob => {
                        if let Some(job) = self.state.selected_job() {
                            let job_id = job.id.to_string();
                            self.cancel_job(&job_id);
                        }
                    }
                    InputResult::RetryJob => {
                        if let Some(job) = self.state.selected_job() {
                            let job_id = job.id.to_string();
                            self.state.retry_flash_ticks = 8;
                            self.dispatch_or_retry_job(&job_id);
                        } else {
                            self.state
                                .add_feed(FeedMessage::Error("No job selected.".into()));
                            self.state.set_status("No job selected.");
                        }
                    }
                    InputResult::KickConvoy => {
                        if let Some(op) = self.state.selected_operation() {
                            let convoy_id = op.id.to_string();
                            self.kick_convoy(&convoy_id);
                        } else {
                            self.state
                                .add_feed(FeedMessage::Error("No convoy selected.".into()));
                            self.state.set_status("No convoy selected.");
                        }
                    }
                    InputResult::SubmitCommand(cmd) => {
                        self.handle_command(&cmd);
                        self.refresh_data(false);
                    }
                    InputResult::SubmitMayorPrompt(message) => {
                        self.send_mayor_prompt(&message);
                        self.refresh_data(false);
                    }
                    InputResult::SubmitMayorConsoleInput(message) => {
                        self.send_mayor_console_input(&message);
                        self.refresh_data(false);
                    }
                    InputResult::RunFormula(name, vars) => {
                        self.run_formula(&name, &vars);
                        self.refresh_data(false);
                    }
                    InputResult::SendMail { recipient, subject, body } => {
                        self.send_mail(&recipient, &subject, &body);
                        self.refresh_data(false);
                    }
                    InputResult::MarkMailRead(message_id) => {
                        self.mark_mail_read(&message_id);
                    }
                    InputResult::OpenFleetSelect => {
                        self.open_fleet_select();
                    }
                    InputResult::LaunchFleet(mode) => {
                        self.launch_fleet(mode);
                    }
                    InputResult::ResetTelemetry => {
                        self.telemetry.reset();
                        let _ = self.telemetry.save(&self.working_dir);
                        self.state.set_status("Telemetry reset");
                    }
                    InputResult::OpenRigOnboarding => {
                        self.open_rig_onboarding();
                    }
                    InputResult::ExecuteRigOnboarding {
                        name,
                        path,
                        prefix,
                        minimal,
                        with_claude,
                    } => {
                        self.execute_rig_onboarding(name, path, prefix, minimal, with_claude);
                    }
                    InputResult::OpenDashboard(dashboard_type) => {
                        self.telemetry.record_dashboard_viewed(&format!("{:?}", dashboard_type));
                        self.state.open_modal(Modal::Dashboard(dashboard_type));
                    }
                    _ => {}
                }
            }

            // Periodic refresh
            self.maybe_refresh_periodic();
            if self.state.refresh_flash_ticks > 0 {
                self.state.refresh_flash_ticks =
                    self.state.refresh_flash_ticks.saturating_sub(1);
            }
            if self.state.retry_flash_ticks > 0 {
                self.state.retry_flash_ticks =
                    self.state.retry_flash_ticks.saturating_sub(1);
            }
        }

        Ok(())
    }

    /// Handle a dispatch event from a running job
    fn handle_dispatch_event(&mut self, event: DispatchEvent) {
        match event {
            DispatchEvent::JobAssigned { job_id, runner_id } => {
                self.state.add_feed(FeedMessage::JobUpdate {
                    job_id: job_id.to_string(),
                    message: format!("Assigned to {}", runner_id),
                });
            }
            DispatchEvent::JobStarted { job_id } => {
                self.state.add_feed(FeedMessage::JobUpdate {
                    job_id: job_id.to_string(),
                    message: "Runner jacking in...".into(),
                });
                self.state.set_status("Job running...");
            }
            DispatchEvent::JobProgress { job_id, progress, message } => {
                self.state.add_feed(FeedMessage::JobUpdate {
                    job_id: job_id.to_string(),
                    message: format!("{}% - {}", progress, message.unwrap_or_default()),
                });
            }
            DispatchEvent::JobExtracted { job_id, summary } => {
                self.state.add_feed(FeedMessage::Success(format!(
                    "Job {} extracted: {}",
                    &job_id.to_string()[..8],
                    truncate(&summary, 50)
                )));
                self.state.set_status("Job complete. Ready.");
                self.refresh_data(false);
            }
            DispatchEvent::JobFlatlined { job_id, error } => {
                self.state.add_feed(FeedMessage::Error(format!(
                    "Job {} flatlined: {}",
                    &job_id.to_string()[..8],
                    error
                )));
                self.state.set_status("Job failed. Check feed.");
                self.refresh_data(false);
            }
            DispatchEvent::CheckpointSaved { job_id, step } => {
                self.state.add_feed(FeedMessage::JobUpdate {
                    job_id: job_id.to_string(),
                    message: format!("Checkpoint saved at step {}", step),
                });
            }
            DispatchEvent::OutputLine { job_id, line } => {
                match line {
                    OutputLine::Stdout(text) => {
                        self.state.add_feed(FeedMessage::JobUpdate {
                            job_id: job_id.to_string(),
                            message: format!("OUT: {}", truncate(&text, 60)),
                        });
                    }
                    OutputLine::Stderr(text) => {
                        self.state.add_feed(FeedMessage::JobUpdate {
                            job_id: job_id.to_string(),
                            message: format!("ERR: {}", truncate(&text, 60)),
                        });
                    }
                    OutputLine::Exit(code) => {
                        self.state.add_feed(FeedMessage::JobUpdate {
                            job_id: job_id.to_string(),
                            message: format!("Process exited with code {}", code),
                        });
                    }
                }
            }
        }
    }

    /// Try to dispatch the next queued job if none is running
    async fn try_dispatch_next_job(&mut self) {
        if self.gastown.is_some() {
            return;
        }
        // Only dispatch if no job is currently running
        if self.running_job.is_some() {
            return;
        }

        let job = match self.dispatcher.get_next_job() {
            Some(job) => job,
            None => return,
        };

        // Get the active provider type and check availability
        let active_provider = self.state.active_provider.clone();

        // Check if provider is available (before borrowing provider for spawn)
        if !self.provider_available_cached(active_provider.clone()).await {
            // Only log once if we haven't logged before
            return;
        }

        // Get provider reference (fresh, after mut borrow from check ended)
        let provider: &dyn Provider = match &active_provider {
            ProviderType::Claude => self.claude_provider.as_ref(),
            ProviderType::Codex => self.codex_provider.as_ref(),
            ProviderType::Custom(_) => self.claude_provider.as_ref(),
        };
        let fixer_name = provider.fixer_name().to_string();

        let job_id = job.id.clone();
        let job_id_str = job_id.to_string();
        self.state.add_feed(FeedMessage::System(format!(
            "Dispatching job {} to {}...",
            &job_id_str[..8.min(job_id_str.len())],
            fixer_name
        )));

        // Record job started in ledger
        let runner_id = RunnerId::new();
        if let Err(e) = self.ledger.assign_job(job_id.clone(), runner_id.clone()) {
            self.state.add_feed(FeedMessage::Error(format!("Failed to assign job: {}", e)));
            return;
        }
        if let Err(e) = self.ledger.job_started(job_id.clone(), runner_id.clone()) {
            self.state.add_feed(FeedMessage::Error(format!("Failed to start job: {}", e)));
            return;
        }

        // Build the prompt
        let prompt = if job.prompt.is_empty() {
            job.task_text.clone()
        } else {
            job.prompt.clone()
        };

        self.state.add_feed(FeedMessage::System(format!(
            "Spawning {} with prompt ({} chars)...",
            fixer_name,
            prompt.len()
        )));

        // Start a transcript for this job
        self.state.start_transcript(
            job_id_str.clone(),
            fixer_name.clone(),
            prompt.clone(),
        );

        // Spawn the provider process
        match provider.spawn(&prompt).await {
            Ok(process) => {
                self.state.add_feed(FeedMessage::Success("Process spawned, streaming output...".into()));
                self.state.add_transcript_system(format!("Process spawned via {} CLI", fixer_name));

                self.running_process_pid = process.child.id();

                // Use streaming output
                let (output_rx, result_handle) = process.stream_output();
                self.output_rx = Some(output_rx);

                // Clone what we need for the completion handler
                let ledger = self.ledger.clone();
                let job_id_clone = job_id.clone();
                let runner_id_clone = runner_id.clone();

                // Spawn task to handle completion
                let handle = tokio::spawn(async move {
                    let result = result_handle.await;
                    match result {
                        Ok(provider_result) => {
                            if provider_result.success {
                                let mut summary = build_job_synopsis(
                                    &provider_result.stdout,
                                    &provider_result.stderr,
                                );
                                if summary.is_empty() {
                                    summary = "Run completed with no output.".to_string();
                                }
                                let _ = ledger.job_extracted(
                                    job_id_clone,
                                    runner_id_clone,
                                    summary,
                                    Vec::new(),
                                );
                            } else {
                                let error = provider_result.error.unwrap_or_else(|| "Unknown error".into());
                                let _ = ledger.job_flatlined(
                                    job_id_clone,
                                    Some(runner_id_clone),
                                    error,
                                    true,
                                );
                            }
                        }
                        Err(e) => {
                            let _ = ledger.job_flatlined(
                                job_id_clone,
                                Some(runner_id_clone),
                                e.to_string(),
                                true,
                            );
                        }
                    }
                });

                self.running_job = Some(handle);
            }
            Err(e) => {
                self.state.add_feed(FeedMessage::Error(format!("Failed to spawn process: {}", e)));
                self.state.add_transcript_system(format!("ERROR: Failed to spawn process: {}", e));
                self.state.complete_transcript(-1);
                let _ = self.ledger.job_flatlined(job_id, Some(runner_id), e.to_string(), true);
            }
        }
    }

    /// Refresh all data from ledger
    fn refresh_data(&mut self, force: bool) {
        if self.gastown.is_some() {
            if force {
                let stale = Instant::now() - Duration::from_secs(3600);
                self.gastown_refresh_timers = GastownRefreshTimers {
                    jobs: stale,
                    ops: stale,
                    roster: stale,
                    hooks: stale,
                    boot: stale,
                    deacon: stale,
                    witness: stale,
                    log: stale,
                    mayor: stale,
                    activity: stale,
                    mail: stale,
                    formulas: stale,
                    molecules: stale,
                    gates: stale,
                    merge_queue: stale,
                    refinery: stale,
                    convoy: stale,
                    maintenance: stale,
                };
            }
            self.request_gastown_refresh();
            return;
        }
        self.last_refresh = Instant::now();
        // Get jobs
        let mut jobs = self.ledger.get_jobs();
        jobs.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
        let jobs: Vec<JobSummary> = jobs.iter().map(JobSummary::from).collect();
        self.state.update_job_board(jobs);

        // Get operations
        let ops: Vec<OperationSummary> = self.ledger.get_operations()
            .iter()
            .map(OperationSummary::from)
            .collect();
        self.state.update_operations(ops);

        // Get runners
        let runners: Vec<RunnerSummary> = self.ledger.get_runners()
            .iter()
            .map(RunnerSummary::from)
            .collect();
        self.state.update_runners(runners);

        self.refresh_stats();
        self.refresh_runtime_settings();
    }

    fn refresh_runtime_settings(&mut self) {
        let path = self.working_dir.join("settings/config.json");
        let Ok(raw) = fs::read_to_string(&path) else {
            self.state.runtime_summary = None;
            return;
        };
        let Ok(config) = serde_json::from_str::<RuntimeConfigFile>(&raw) else {
            return;
        };
        let Some(runtime) = config.runtime else {
            self.state.runtime_summary = None;
            return;
        };

        let provider = runtime.provider.unwrap_or_else(|| "unknown".to_string());
        let prompt_mode = runtime.prompt_mode.unwrap_or_else(|| "default".to_string());
        let summary = format!("Runtime: {} (prompt_mode {})", provider, prompt_mode);
        self.state.runtime_summary = Some(summary);
    }

    fn request_gastown_refresh(&mut self) {
        if self.gastown_refresh_in_flight {
            return;
        }
        let Some(gastown) = self.gastown.clone() else {
            return;
        };
        let selected_convoy = self
            .state
            .selected_operation()
            .map(|op| op.id.to_string());

        let now = Instant::now();
        let mut plan = if self.gastown_initial_poll {
            GastownRefreshPlan::full()
        } else {
            GastownRefreshPlan::none()
        };

        if !self.gastown_initial_poll {
            // High-frequency panels (3s) - job progress, activity, mayor output
            plan.jobs = should_refresh(&self.gastown_refresh_timers.jobs, Duration::from_secs(3));
            plan.mayor = should_refresh(&self.gastown_refresh_timers.mayor, Duration::from_secs(3));
            plan.activity = should_refresh(&self.gastown_refresh_timers.activity, Duration::from_secs(3));
            plan.convoy_details = should_refresh(&self.gastown_refresh_timers.convoy, Duration::from_secs(3));

            // Medium-frequency panels (8s) - roster, hooks, mail, log
            plan.roster = should_refresh(&self.gastown_refresh_timers.roster, Duration::from_secs(8));
            plan.hooks = should_refresh(&self.gastown_refresh_timers.hooks, Duration::from_secs(8));
            plan.mail = should_refresh(&self.gastown_refresh_timers.mail, Duration::from_secs(8));
            plan.log = should_refresh(&self.gastown_refresh_timers.log, Duration::from_secs(8));
            plan.ops = should_refresh(&self.gastown_refresh_timers.ops, Duration::from_secs(8));
            if plan.hooks {
                plan.roster = true;
            }

            // Lower-frequency panels (15s) - service status, molecules, gates
            plan.boot = should_refresh(&self.gastown_refresh_timers.boot, Duration::from_secs(15));
            plan.deacon = should_refresh(&self.gastown_refresh_timers.deacon, Duration::from_secs(15));
            plan.witness = should_refresh(&self.gastown_refresh_timers.witness, Duration::from_secs(15));
            plan.molecules = should_refresh(&self.gastown_refresh_timers.molecules, Duration::from_secs(15));
            plan.gates = should_refresh(&self.gastown_refresh_timers.gates, Duration::from_secs(10));
            plan.merge_queue = should_refresh(&self.gastown_refresh_timers.merge_queue, Duration::from_secs(10));
            plan.refinery = should_refresh(&self.gastown_refresh_timers.refinery, Duration::from_secs(15));

            // Low-frequency panels (30s+) - formulas, maintenance
            plan.formulas = should_refresh(&self.gastown_refresh_timers.formulas, Duration::from_secs(30));
            // Maintenance check runs less frequently (every 2 minutes) since it's more expensive
            plan.maintenance = should_refresh(&self.gastown_refresh_timers.maintenance, Duration::from_secs(120));
        }

        if !plan.any() {
            return;
        }

        if plan.jobs {
            self.gastown_refresh_timers.jobs = now;
        }
        if plan.ops {
            self.gastown_refresh_timers.ops = now;
        }
        if plan.roster {
            self.gastown_refresh_timers.roster = now;
        }
        if plan.hooks {
            self.gastown_refresh_timers.hooks = now;
        }
        if plan.boot {
            self.gastown_refresh_timers.boot = now;
        }
        if plan.deacon {
            self.gastown_refresh_timers.deacon = now;
        }
        if plan.witness {
            self.gastown_refresh_timers.witness = now;
        }
        if plan.log {
            self.gastown_refresh_timers.log = now;
        }
        if plan.mayor {
            self.gastown_refresh_timers.mayor = now;
        }
        if plan.activity {
            self.gastown_refresh_timers.activity = now;
        }
        if plan.mail {
            self.gastown_refresh_timers.mail = now;
        }
        if plan.formulas {
            self.gastown_refresh_timers.formulas = now;
        }
        if plan.molecules {
            self.gastown_refresh_timers.molecules = now;
        }
        if plan.gates {
            self.gastown_refresh_timers.gates = now;
        }
        if plan.merge_queue {
            self.gastown_refresh_timers.merge_queue = now;
        }
        if plan.refinery {
            self.gastown_refresh_timers.refinery = now;
        }
        if plan.convoy_details {
            self.gastown_refresh_timers.convoy = now;
        }
        if plan.maintenance {
            self.gastown_refresh_timers.maintenance = now;
        }

        self.gastown_refresh_in_flight = true;
        let tx = self.gastown_tx.clone();
        tokio::task::spawn_blocking(move || {
            let snapshot = build_gastown_snapshot(&gastown, selected_convoy, plan);
            let _ = tx.blocking_send(snapshot);
        });
    }

    fn apply_gastown_snapshot(&mut self, snapshot: GastownSnapshot) {
        self.gastown_refresh_in_flight = false;
        self.last_refresh = Instant::now();

        if let Some(jobs) = snapshot.jobs {
            // Track job completions/failures by comparing old vs new states
            self.track_job_transitions(&jobs);
            self.state.update_job_board(jobs);
        }

        if let Some(ops) = snapshot.ops {
            // Track convoy spawns/completions by comparing old vs new operations
            self.track_operation_transitions(&ops);
            self.state.update_operations(ops);
        }

        if let Some(runners) = snapshot.runners {
            self.state.update_runners(runners);
        }

        if let Some(roster) = snapshot.roster {
            let rigs = roster
                .rig_summaries
                .iter()
                .map(|rig| rig.name.clone())
                .collect::<Vec<_>>();
            self.state.update_town_roster(Some(roster));
            let default_rig = self.default_rig_name();
            self.state.set_command_rigs(rigs, default_rig);
        }

        if let Some(status) = snapshot.boot_status {
            self.state.update_boot_status(Some(status));
        }

        if let Some(status) = snapshot.deacon_status {
            self.state.deacon_status = Some(status);
        }

        if let Some(status) = snapshot.witness_status {
            self.state.witness_status = Some(status);
        }

        if let Some(boot) = self.state.boot_status.as_ref().cloned() {
            inject_boot_runner(&mut self.state.runners, &boot);
            self.maybe_spawn_boot(&boot);
        }

        if let Some(lines) = snapshot.town_log {
            self.append_town_log(lines);
        }

        if let Some(lines) = snapshot.mayor_output {
            self.append_mayor_output(lines.clone());
            self.maybe_auto_ack_permissions(&lines);
            self.maybe_open_mayor_prompt(lines);
        }

        if let Some(hooks) = snapshot.hooks {
            self.state.active_hooks = hooks;
        }

        if let Some(events) = snapshot.activity {
            self.state.activity_events = events;
        }

        if let Some(messages) = snapshot.mail {
            // Track new mail received
            let old_ids: std::collections::HashSet<&str> = self
                .state
                .mail_inbox
                .iter()
                .map(|m| m.id.as_str())
                .collect();
            for msg in &messages {
                if !old_ids.contains(msg.id.as_str()) {
                    self.telemetry.record_mail_received();
                }
            }
            // Update last_mail_received timestamp if we have any mail
            // This ensures the TUI shows mail activity even if we missed the exact moment
            if !messages.is_empty() {
                // Find the most recent mail timestamp
                if let Some(latest_mail) = messages.first() {
                    // Mail is typically sorted newest first, but we check all to be safe
                    if let Some(created_at) = &latest_mail.created_at {
                        if let Ok(parsed) = chrono::DateTime::parse_from_rfc3339(created_at) {
                            let timestamp = parsed.timestamp() as u64;
                            // Only update if this is newer than what we have
                            if self.telemetry.timestamps.last_mail_received.map_or(true, |t| timestamp > t) {
                                self.telemetry.timestamps.last_mail_received = Some(timestamp);
                            }
                        }
                    }
                }
            }
            self.state.mail_inbox = messages;
        }

        if let Some(formulas) = snapshot.formulas {
            self.state.update_formula_catalog(formulas);
        }

        if let Some(molecules) = snapshot.molecules {
            self.state.molecules = molecules;
        }

        if let Some(gates) = snapshot.gates {
            self.state.gates = gates;
        }

        if let Some(queue) = snapshot.merge_queue {
            self.state.merge_queue = queue;
        }

        if let Some(refinery) = snapshot.refinery_status {
            self.state.refinery_status = Some(refinery);
        }

        if let Some(details) = snapshot.convoy_details {
            // Track convoy status transitions
            if let Some(old_details) = &self.state.convoy_details {
                // Same convoy - check for completion
                if old_details.id == details.id {
                    let was_open = old_details.status != "done" && old_details.status != "failed";
                    if was_open && details.status == "done" {
                        self.telemetry.record_convoy_completed();
                    }
                }
            } else {
                // New convoy being tracked
                self.telemetry.record_convoy_spawned();
            }
            self.state.convoy_details = Some(details);
        }

        if let Some(status) = snapshot.maintenance_status {
            self.state.maintenance_status = Some(status);
        }

        if let Some(stats) = snapshot.stats {
            self.state.update_stats(stats);
        }

        self.refresh_runtime_settings();

        if let Some(error) = snapshot.error {
            if self.state.last_error.as_deref() != Some(error.as_str()) {
                self.state.set_error(error);
            }
        } else {
            self.state.clear_error();
        }
    }

    /// Track job state transitions for telemetry
    fn track_job_transitions(&mut self, new_jobs: &[JobSummary]) {
        use crate::engine::types::JobStatus;
        use std::collections::HashMap;

        // Build map of old job states (using inner string of JobId)
        let old_states: HashMap<&str, &JobStatus> = self
            .state
            .job_board
            .iter()
            .map(|j| (j.id.0.as_str(), &j.status))
            .collect();

        // Track if we have any completed jobs at all
        let mut has_any_completed_jobs = false;
        let mut has_activity = false;

        // Check for state transitions
        for job in new_jobs {
            let old_status = old_states.get(job.id.0.as_str());

            // Check if job just completed (wasn't in a terminal state before)
            let was_not_done = old_status.map(|s| {
                !matches!(s, JobStatus::Extracted { .. } | JobStatus::Flatlined { .. } | JobStatus::Aborted { .. })
            }).unwrap_or(false); // If job is new, don't count as transition

            if was_not_done {
                match &job.status {
                    JobStatus::Extracted { .. } => {
                        self.telemetry.record_job_completed();
                        has_activity = true;
                    }
                    JobStatus::Flatlined { .. } | JobStatus::Aborted { .. } => {
                        self.telemetry.record_job_failed();
                        has_activity = true;
                    }
                    _ => {}
                }
            }

            // Track any job state changes as agent activity
            if let Some(old) = old_status {
                if **old != job.status {
                    has_activity = true;
                }
            }

            // Check if we have any completed jobs (to update timestamp even if we missed transition)
            if matches!(&job.status, JobStatus::Extracted { .. } | JobStatus::Flatlined { .. } | JobStatus::Aborted { .. }) {
                has_any_completed_jobs = true;
            }
        }

        // Record agent action if there was any activity
        if has_activity {
            self.telemetry.record_agent_action();
        }

        // If we have completed jobs but no timestamp, set one
        // This handles the case where the TUI starts up and sees existing completed jobs
        if has_any_completed_jobs && self.telemetry.timestamps.last_job_completed.is_none() {
            self.telemetry.timestamps.last_job_completed = Some(
                std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .map(|d| d.as_secs())
                    .unwrap_or(0)
            );
        }
    }

    /// Track operation (convoy) transitions for telemetry
    fn track_operation_transitions(&mut self, new_ops: &[OperationSummary]) {
        use crate::engine::types::OperationStatus;
        use std::collections::HashMap;

        // Build map of old operation states
        let old_states: HashMap<&str, &OperationStatus> = self
            .state
            .operations
            .iter()
            .map(|op| (op.id.0.as_str(), &op.status))
            .collect();

        let mut has_activity = false;

        for op in new_ops {
            let old_status = old_states.get(op.id.0.as_str());

            match old_status {
                None => {
                    // New operation detected - convoy spawned
                    self.telemetry.record_convoy_spawned();
                    has_activity = true;
                }
                Some(old) => {
                    // Check for status transition to terminal state
                    let was_active = !matches!(old, OperationStatus::Completed | OperationStatus::Burned);
                    let is_now_done = matches!(op.status, OperationStatus::Completed | OperationStatus::Burned);

                    if was_active && is_now_done {
                        self.telemetry.record_convoy_completed();
                        has_activity = true;
                    }

                    // Track any status changes as activity
                    if **old != op.status {
                        has_activity = true;
                    }
                }
            }
        }

        // Record agent action if there was any convoy activity
        if has_activity {
            self.telemetry.record_agent_action();
        }
    }

    /// Refresh stats only
    fn refresh_stats(&mut self) {
        if self.gastown.is_some() {
            return;
        }
        let stats = self.ledger.stats();
        self.state.update_stats(stats);
    }

    fn maybe_refresh_periodic(&mut self) {
        // Save telemetry every 30 seconds
        if self.telemetry_last_saved.elapsed() >= Duration::from_secs(30) {
            // Update git commit timestamp
            self.telemetry.update_git_commit_time(&self.working_dir);
            let _ = self.telemetry.save(&self.working_dir);
            self.telemetry_last_saved = Instant::now();
        }

        if self.gastown.is_some() {
            // During initial poll, check if we have data or timed out
            if self.gastown_initial_poll {
                let timed_out = self
                    .gastown_initial_poll_started
                    .map(|start| start.elapsed() > Duration::from_secs(10))
                    .unwrap_or(false);
                let has_snapshot = self.state.town_roster.is_some();
                if has_snapshot || timed_out {
                    self.gastown_initial_poll = false;
                    // Don't pause - continue with normal refresh cadence
                }
            }
            // Always refresh on interval - gastown mode uses per-panel timers
            if self.last_refresh.elapsed() >= self.refresh_interval {
                self.refresh_data(false);
            }
            return;
        }

        if self.last_refresh.elapsed() >= self.refresh_interval {
            self.refresh_data(false);
        }
    }

    fn maybe_spawn_boot(&mut self, boot: &BootStatus) {
        if self.boot_spawn_attempted {
            return;
        }
        if boot.last_error.is_none() {
            return;
        }
        if !boot.session.to_lowercase().contains("not running")
            && boot.state.to_lowercase() != "idle"
        {
            return;
        }

        let Some(gastown) = self.gastown.clone() else {
            return;
        };

        if !gastown.tmux_available() {
            return;
        }

        self.boot_spawn_attempted = true;
        self.state.add_feed(FeedMessage::System(
            "Boot stale error detected. Spawning B.O.O.T. triage...".into(),
        ));

        tokio::task::spawn_blocking(move || {
            let _ = gastown.boot_spawn();
        });
        self.refresh_data(false);
    }

    async fn provider_available_cached(&mut self, provider_type: ProviderType) -> bool {
        if let Some((last_type, available, checked_at)) = &self.provider_last_check {
            if *last_type == provider_type && checked_at.elapsed() < self.provider_check_interval {
                return *available;
            }
        }

        let provider: &dyn Provider = match &provider_type {
            ProviderType::Claude => self.claude_provider.as_ref(),
            ProviderType::Codex => self.codex_provider.as_ref(),
            ProviderType::Custom(_) => self.claude_provider.as_ref(),
        };
        let available = provider.is_available().await;
        self.provider_last_check = Some((provider_type, available, Instant::now()));
        available
    }

    /// Handle a submitted command
    fn handle_command(&mut self, cmd: &str) {
        let cmd = cmd.trim();

        // Track command execution in telemetry
        self.telemetry.record_command();

        let is_command = cmd.starts_with('/')
            || matches!(
                cmd,
                "help"
                    | "?"
                    | "clear"
                    | "flush"
                    | "status"
                    | "run"
                    | "masterplan"
                    | "mp"
                    | "formula"
                    | "formulas"
                    | "mail"
                    | "convoy"
                    | "gate"
                    | "activity"
                    | "jobs"
                    | "config"
                    | "nudge"
                    | "seance"
                    | "handoff"
                    | "swarm"
                    | "summary"
                    | "focus"
                    | "remind"
                    | "reminder"
            );

        // Check for slash commands
        if is_command {
            let cmd = cmd.strip_prefix('/').unwrap_or(cmd);
            let parts: Vec<&str> = cmd.splitn(2, ' ').collect();
            let command = parts.first().unwrap_or(&"");
            let args = parts.get(1).unwrap_or(&"");

            match *command {
                "help" | "?" => {
                    self.state.open_modal(Modal::Help);
                }
                "clear" => {
                    self.state.feed.clear();
                    self.state.add_feed(FeedMessage::System("Feed cleared.".into()));
                }
                "flush" => {
                    if let Some(gastown) = &self.gastown {
                        match gastown.flush_jobs("Flushed from Cipherphall TUI") {
                            Ok(summary) => {
                                let total = summary.closed + summary.aborted;
                                if total == 0 {
                                    self.state.add_feed(FeedMessage::System(
                                        "No open jobs to flush.".into(),
                                    ));
                                } else {
                                    let mut detail = format!(
                                        "Flushed {} job(s) (closed: {}, aborted: {}).",
                                        total, summary.closed, summary.aborted
                                    );
                                    if summary.interrupt_mayor {
                                        detail.push_str(" Mayor interrupt sent.");
                                    }
                                    self.state.add_feed(FeedMessage::Success(detail));
                                }
                            }
                            Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                "Flush failed: {}",
                                e
                            ))),
                        }
                    } else {
                        let mut flushed = 0usize;
                        for job in self.ledger.get_jobs() {
                            if matches!(
                                job.status,
                                JobStatus::Queued | JobStatus::PendingRetry { .. }
                            ) {
                                if self
                                    .ledger
                                    .abort_job(job.id.clone(), "Flushed from Cipherphall TUI".into())
                                    .is_ok()
                                {
                                    flushed += 1;
                                }
                            }
                        }

                        let mut stopped = false;
                        if let Some(pid) = self.running_process_pid.take() {
                            if Command::new("kill")
                                .arg("-TERM")
                                .arg(pid.to_string())
                                .status()
                                .map(|status| status.success())
                                .unwrap_or(false)
                            {
                                stopped = true;
                            }
                        }
                        if let Some(handle) = self.running_job.take() {
                            handle.abort();
                        }
                        self.output_rx = None;

                        if flushed == 0 && !stopped {
                            self.state.add_feed(FeedMessage::System(
                                "No queued jobs to flush.".into(),
                            ));
                        } else {
                            let mut detail = format!("Flushed {} queued job(s).", flushed);
                            if stopped {
                                detail.push_str(" Stopped running process.");
                            }
                            self.state.add_feed(FeedMessage::Success(detail));
                        }
                    }
                }
                "status" => {
                    if let Some(gastown) = &self.gastown {
                        match gastown.stats() {
                            Ok(stats) => self.state.add_feed(FeedMessage::System(format!(
                                "Gastown: {} runners online, {} ops active | {} queued, {} running, {} done",
                                stats.runners_online,
                                stats.operations_active,
                                stats.jobs_queued,
                                stats.jobs_running,
                                stats.jobs_completed
                            ))),
                            Err(e) => {
                                if !is_transient_gastown_error(&e) {
                                    self.state.add_feed(FeedMessage::Error(format!(
                                        "Gastown status error: {}",
                                        e
                                    )));
                                }
                            }
                        }
                    } else {
                        let stats = self.ledger.stats();
                        self.state.add_feed(FeedMessage::System(format!(
                            "Runners: {}/{} | Jobs: {} queued, {} running, {} done | ¥{}",
                            stats.runners_online, stats.runners_total,
                            stats.jobs_queued, stats.jobs_running, stats.jobs_completed,
                            stats.total_nuyen
                        )));
                    }
                }
                "run" => {
                    if args.is_empty() {
                        self.state.add_feed(FeedMessage::Error("Usage: /run <plan-file>".into()));
                    } else {
                        self.state.add_feed(FeedMessage::System(format!("Plan execution not yet implemented: {}", args)));
                    }
                }
                "formula" | "formulas" => {
                    let Some(gastown) = &self.gastown else {
                        self.state.add_feed(FeedMessage::Error(
                            "Formula commands require Gastown mode.".into(),
                        ));
                        return;
                    };

                    let tokens: Vec<&str> = args.split_whitespace().collect();
                    if tokens.is_empty() || tokens[0] == "list" {
                        match gastown.formula_list() {
                            Ok(lines) => {
                                if lines.is_empty() {
                                    self.state.add_feed(FeedMessage::System(
                                        "No formulas found.".into(),
                                    ));
                                } else {
                                    self.state.add_feed(FeedMessage::System(
                                        "Formulas:".into(),
                                    ));
                                    for line in lines {
                                        self.state.add_feed(FeedMessage::System(line));
                                    }
                                }
                            }
                            Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                "Formula list error: {}",
                                e
                            ))),
                        }
                        return;
                    }

                    if tokens[0] == "show" {
                        let Some(name) = tokens.get(1) else {
                            self.state.add_feed(FeedMessage::Error(
                                "Usage: /formula show <name>".into(),
                            ));
                            return;
                        };
                        match gastown.formula_show(name) {
                            Ok(lines) => {
                                if lines.is_empty() {
                                    self.state.add_feed(FeedMessage::System(
                                        "Formula not found.".into(),
                                    ));
                                } else {
                                    self.state.add_feed(FeedMessage::System(format!(
                                        "Formula: {}",
                                        name
                                    )));
                                    for line in lines {
                                        self.state.add_feed(FeedMessage::System(line));
                                    }
                                }
                            }
                            Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                "Formula show error: {}",
                                e
                            ))),
                        }
                        return;
                    }

                    let (name, var_tokens): (Option<&str>, Vec<&str>) = if tokens[0] == "run" {
                        (tokens.get(1).copied(), tokens.iter().skip(2).copied().collect())
                    } else {
                        (tokens.get(0).copied(), tokens.iter().skip(1).copied().collect())
                    };

                    let Some(name) = name else {
                        self.state.add_feed(FeedMessage::Error(
                            "Usage: /formula run <name> key=value".into(),
                        ));
                        return;
                    };

                    let mut vars = Vec::new();
                    for token in var_tokens {
                        if let Some((key, value)) = token.split_once('=') {
                            vars.push((key.to_string(), value.to_string()));
                        }
                    }

                    match gastown.formula_run(name, &vars) {
                        Ok(output) => {
                            let trimmed = output.trim();
                            if trimmed.is_empty() {
                                self.state.add_feed(FeedMessage::Success(format!(
                                    "Formula '{}' dispatched.",
                                    name
                                )));
                            } else {
                                self.state.add_feed(FeedMessage::Success(format!(
                                    "Formula '{}' dispatched: {}",
                                    name,
                                    truncate(trimmed, 80)
                                )));
                            }
                        }
                        Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                            "Formula run error: {}",
                            e
                        ))),
                    }
                }
                "swarm" => {
                    let mode = args.trim().to_lowercase();
                    if mode.is_empty() || mode == "toggle" {
                        self.state.swarm_mode = !self.state.swarm_mode;
                    } else if mode == "on" {
                        self.state.swarm_mode = true;
                    } else if mode == "off" {
                        self.state.swarm_mode = false;
                    } else if mode == "status" {
                        // no state change
                    } else {
                        self.state.add_feed(FeedMessage::Error(
                            "Usage: /swarm [on|off|toggle|status]".into(),
                        ));
                        return;
                    }

                    let status = if self.state.swarm_mode { "ON" } else { "OFF" };
                    self.state.add_feed(FeedMessage::System(format!(
                        "Swarm mode: {}",
                        status
                    )));
                }
                "mail" => {
                    let Some(gastown) = &self.gastown else {
                        self.state.add_feed(FeedMessage::Error(
                            "Mail commands require Gastown mode.".into(),
                        ));
                        return;
                    };

                    let tokens: Vec<&str> = args.split_whitespace().collect();
                    if tokens.is_empty() || tokens[0] == "inbox" {
                        // Default to mayor's inbox if no address specified
                        let address = tokens.get(1).copied().or(Some("mayor/"));
                        let unread_only = tokens.iter().any(|t| *t == "--unread");
                        match gastown.mail_inbox(address, unread_only) {
                            Ok(messages) => {
                                self.state.mail_inbox = messages;
                                self.state.switch_view(ActiveView::Mail);
                            }
                            Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                "Mail inbox error: {}",
                                e
                            ))),
                        }
                        return;
                    }

                    match tokens[0] {
                        "read" => {
                            let Some(message_id) = tokens.get(1) else {
                                self.state.add_feed(FeedMessage::Error(
                                    "Usage: /mail read <message-id>".into(),
                                ));
                                return;
                            };
                            self.open_mail_detail(message_id);
                        }
                        "reply" => {
                            let Some(message_id) = tokens.get(1) else {
                                self.state.add_feed(FeedMessage::Error(
                                    "Usage: /mail reply <message-id> <message>".into(),
                                ));
                                return;
                            };
                            let message = tokens.get(2..).unwrap_or(&[]).join(" ");
                            if message.trim().is_empty() {
                                self.state.add_feed(FeedMessage::Error(
                                    "Reply message cannot be empty.".into(),
                                ));
                                return;
                            }
                            match gastown.mail_reply(message_id, None, &message) {
                                Ok(_) => self.state.add_feed(FeedMessage::Success(
                                    "Reply sent.".into(),
                                )),
                                Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                    "Reply failed: {}",
                                    e
                                ))),
                            }
                        }
                        "send" => {
                            let Some(address) = tokens.get(1) else {
                                self.state.add_feed(FeedMessage::Error(
                                    "Usage: /mail send <address> <subject> <message>".into(),
                                ));
                                return;
                            };
                            let subject = tokens.get(2).copied().unwrap_or("");
                            let message = tokens.get(3..).unwrap_or(&[]).join(" ");
                            if subject.is_empty() || message.trim().is_empty() {
                                self.state.add_feed(FeedMessage::Error(
                                    "Usage: /mail send <address> <subject> <message>".into(),
                                ));
                                return;
                            }
                            match gastown.mail_send(address, subject, &message) {
                                Ok(_) => self.state.add_feed(FeedMessage::Success(
                                    "Mail sent.".into(),
                                )),
                                Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                    "Mail send failed: {}",
                                    e
                                ))),
                            }
                        }
                        "mark-read" => {
                            let Some(message_id) = tokens.get(1) else {
                                self.state.add_feed(FeedMessage::Error(
                                    "Usage: /mail mark-read <message-id>".into(),
                                ));
                                return;
                            };
                            match gastown.mail_mark_read(message_id) {
                                Ok(_) => {
                                    self.telemetry.record_mail_read();
                                    self.state.add_feed(FeedMessage::Success(
                                        "Message marked read.".into(),
                                    ))
                                }
                                Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                    "Mark read failed: {}",
                                    e
                                ))),
                            }
                        }
                        _ => self.state.add_feed(FeedMessage::Error(
                            "Unknown /mail command.".into(),
                        )),
                    }
                }
                "convoy" => {
                    let Some(gastown) = &self.gastown else {
                        self.state.add_feed(FeedMessage::Error(
                            "Convoy commands require Gastown mode.".into(),
                        ));
                        return;
                    };

                    let tokens: Vec<&str> = args.split_whitespace().collect();
                    match tokens.as_slice() {
                        ["check"] => match gastown.convoy_check() {
                            Ok(output) => {
                                if output.trim().is_empty() {
                                    self.state.add_feed(FeedMessage::Success(
                                        "Convoy check complete.".into(),
                                    ));
                                } else {
                                    self.state.add_feed(FeedMessage::System(format!(
                                        "Convoy check: {}",
                                        truncate(&output.replace('\n', " "), 120)
                                    )));
                                }
                            }
                            Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                "Convoy check error: {}",
                                e
                            ))),
                        },
                        ["status", convoy_id] => {
                            self.open_convoy_details(convoy_id);
                        }
                        ["kick", convoy_id] => {
                            self.kick_convoy(convoy_id);
                        }
                        ["kick"] => {
                            // Kick selected convoy if no id provided
                            if let Some(op) = self.state.selected_operation() {
                                let id = op.id.0.clone();
                                self.kick_convoy(&id);
                            } else {
                                self.state.add_feed(FeedMessage::Error(
                                    "No convoy selected. Use /convoy kick <id> or select a convoy first.".into(),
                                ));
                            }
                        }
                        _ => {
                            self.state.add_feed(FeedMessage::Error(
                                "Usage: /convoy check | /convoy status <id> | /convoy kick [id]".into(),
                            ));
                        }
                    }
                }
                "gate" => {
                    let Some(gastown) = &self.gastown else {
                        self.state.add_feed(FeedMessage::Error(
                            "Gate commands require Gastown mode.".into(),
                        ));
                        return;
                    };

                    let tokens: Vec<&str> = args.split_whitespace().collect();
                    match tokens.as_slice() {
                        [] | ["list"] => match gastown.gate_list(false, 50) {
                            Ok(gates) => {
                                self.state.gates = gates;
                                self.state.add_feed(FeedMessage::Success(
                                    "Gate list refreshed.".into(),
                                ));
                            }
                            Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                "Gate list error: {}",
                                e
                            ))),
                        },
                        ["check"] => match gastown.gate_check(None) {
                            Ok(output) => {
                                if output.trim().is_empty() {
                                    self.state.add_feed(FeedMessage::Success(
                                        "Gate check complete.".into(),
                                    ));
                                } else {
                                    self.state.add_feed(FeedMessage::System(format!(
                                        "Gate check: {}",
                                        truncate(&output.replace('\n', " "), 120)
                                    )));
                                }
                            }
                            Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                "Gate check error: {}",
                                e
                            ))),
                        },
                        ["show", gate_id] => match gastown.gate_show(gate_id) {
                            Ok(Some(gate)) => {
                                let summary = format!(
                                    "Gate {} [{}] {}",
                                    gate.id, gate.status, gate.gate_type
                                );
                                self.state.add_feed(FeedMessage::System(summary));
                                if let Some(desc) = gate.description {
                                    self.state.add_feed(FeedMessage::System(truncate(&desc, 120)));
                                }
                            }
                            Ok(None) => self.state.add_feed(FeedMessage::Error(
                                "Gate not found.".into(),
                            )),
                            Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                "Gate show error: {}",
                                e
                            ))),
                        },
                        ["resolve", gate_id] => match gastown.gate_resolve(gate_id) {
                            Ok(_) => {
                                self.telemetry.record_gate_resolved();
                                self.state.add_feed(FeedMessage::Success(format!(
                                    "Gate {} resolved.",
                                    gate_id
                                )));
                            }
                            Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                "Gate resolve error: {}",
                                e
                            ))),
                        },
                        _ => {
                            self.state.add_feed(FeedMessage::Error(
                                "Usage: /gate list|check|show <id>|resolve <id>".into(),
                            ));
                        }
                    }
                }
                "activity" => {
                    let tokens: Vec<&str> = args.split_whitespace().collect();
                    match tokens.as_slice() {
                        [] => {
                            let filter = self.state.activity_filter.label();
                            let scope = self
                                .state
                                .activity_scope
                                .as_ref()
                                .map(|s| format!("scope={}", s))
                                .unwrap_or_else(|| "scope=all".to_string());
                            self.state.add_feed(FeedMessage::System(format!(
                                "Activity filter: {} | {}",
                                filter, scope
                            )));
                        }
                        ["scope", scope] => {
                            self.state.set_activity_scope(Some(scope.to_string()));
                            self.state.switch_view(ActiveView::Feed);
                        }
                        ["clear"] => {
                            self.state.set_activity_scope(None);
                        }
                        _ => {
                            self.state.add_feed(FeedMessage::Error(
                                "Usage: /activity scope <term> | /activity clear".into(),
                            ));
                        }
                    }
                }
                "jobs" => {
                    let tokens: Vec<&str> = args.split_whitespace().collect();
                    match tokens.as_slice() {
                        [] => {
                            let filter = self.state.job_filter.label();
                            self.state.add_feed(FeedMessage::System(format!(
                                "Job filter: {}",
                                filter
                            )));
                            self.state.cycle_job_filter();
                        }
                        ["active"] => self.state.job_filter = JobFilter::Active,
                        ["archived"] | ["closed"] | ["done"] => {
                            self.state.job_filter = JobFilter::Closed
                        }
                        ["all"] => self.state.job_filter = JobFilter::All,
                        _ => {
                            self.state.add_feed(FeedMessage::Error(
                                "Usage: /jobs [active|archived|all]".into(),
                            ));
                            return;
                        }
                    }
                    self.state.selected_index = 0;
                    self.state.scroll_offset = 0;
                }
                "config" => {
                    let args = args.trim();
                    if args.is_empty() || args == "show" {
                        let path = self.working_dir.join("settings/config.json");
                        match fs::read_to_string(&path) {
                            Ok(raw) => {
                                self.state.add_feed(FeedMessage::System(
                                    "Runtime config:".into(),
                                ));
                                for line in raw.lines().take(20) {
                                    self.state.add_feed(FeedMessage::System(line.to_string()));
                                }
                            }
                            Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                "Config read error: {}",
                                e
                            ))),
                        }
                    } else {
                        self.state.add_feed(FeedMessage::Error(
                            "Usage: /config show".into(),
                        ));
                    }
                }
                "nudge" => {
                    let Some(gastown) = &self.gastown else {
                        self.state.add_feed(FeedMessage::Error(
                            "Nudge requires Gastown mode.".into(),
                        ));
                        return;
                    };
                    let tokens: Vec<&str> = args.split_whitespace().collect();
                    let Some(target) = tokens.get(0) else {
                        self.state.add_feed(FeedMessage::Error(
                            "Usage: /nudge <target> <message>".into(),
                        ));
                        return;
                    };
                    let message = tokens.get(1..).unwrap_or(&[]).join(" ");
                    match gastown.nudge(target, message.as_str()) {
                        Ok(_) => self.state.add_feed(FeedMessage::Success(
                            "Nudge sent.".into(),
                        )),
                        Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                            "Nudge failed: {}",
                            e
                        ))),
                    }
                }
                "seance" => {
                    let Some(gastown) = &self.gastown else {
                        self.state.add_feed(FeedMessage::Error(
                            "Seance requires Gastown mode.".into(),
                        ));
                        return;
                    };
                    let tokens: Vec<&str> = args.split_whitespace().collect();
                    if tokens.is_empty() || tokens[0] == "list" {
                        match gastown.seance_list(None, None) {
                            Ok(value) => {
                                let pretty = serde_json::to_string_pretty(&value)
                                    .unwrap_or_else(|_| value.to_string());
                                self.state.add_feed(FeedMessage::System("Seance list:".into()));
                                for line in pretty.lines() {
                                    self.state.add_feed(FeedMessage::System(line.to_string()));
                                }
                            }
                            Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                "Seance list failed: {}",
                                e
                            ))),
                        }
                        return;
                    }

                    if tokens[0] == "talk" {
                        let Some(session_id) = tokens.get(1) else {
                            self.state.add_feed(FeedMessage::Error(
                                "Usage: /seance talk <session-id> <prompt>".into(),
                            ));
                            return;
                        };
                        let prompt = tokens.get(2..).unwrap_or(&[]).join(" ");
                        match gastown.seance_talk(session_id, &prompt) {
                            Ok(_) => self.state.add_feed(FeedMessage::Success(
                                "Seance initiated.".into(),
                            )),
                            Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                                "Seance failed: {}",
                                e
                            ))),
                        }
                        return;
                    }

                    self.state.add_feed(FeedMessage::Error(
                        "Usage: /seance list | /seance talk <session-id> <prompt>".into(),
                    ));
                }
                "handoff" => {
                    let Some(gastown) = &self.gastown else {
                        self.state.add_feed(FeedMessage::Error(
                            "Handoff requires Gastown mode.".into(),
                        ));
                        return;
                    };
                    let tokens: Vec<&str> = args.split_whitespace().collect();
                    let Some(target) = tokens.get(0) else {
                        self.state.add_feed(FeedMessage::Error(
                            "Usage: /handoff <role-or-bead> [message]".into(),
                        ));
                        return;
                    };
                    let message = if tokens.len() > 1 {
                        Some(tokens[1..].join(" "))
                    } else {
                        None
                    };
                    match gastown.handoff(target, message.as_deref(), None) {
                        Ok(_) => self.state.add_feed(FeedMessage::Success(
                            "Handoff sent.".into(),
                        )),
                        Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                            "Handoff failed: {}",
                            e
                        ))),
                    }
                }
                "summary" => {
                    // Show the summary dashboard modal
                    self.state.open_modal(Modal::Dashboard(DashboardType::Summary));
                }
                "focus" => {
                    // Show the focus dashboard modal
                    self.state.open_modal(Modal::Dashboard(DashboardType::Focus));
                }
                "remind" | "reminder" => {
                    // Show the reminder dashboard modal
                    self.state.open_modal(Modal::Dashboard(DashboardType::Reminder));
                }
                "beastmode" | "beast" => {
                    // Show the beast mode dashboard modal - max parallelization guidance
                    self.state.open_modal(Modal::Dashboard(DashboardType::BeastMode));
                }
                "masterplan" | "mp" => {
                    self.queue_prompt_as_job(MASTERPLAN_PROMPT);
                }
                "retry" => {
                    let job_id = args.trim();
                    if job_id.is_empty() {
                        self.state.add_feed(FeedMessage::Error(
                            "Usage: /retry <job-id>".into(),
                        ));
                    } else {
                        self.dispatch_or_retry_job(job_id);
                    }
                }
                "dispatch" => {
                    let job_id = args.trim();
                    if job_id.is_empty() {
                        // If no job-id provided, use selected job
                        if let Some(job) = self.state.selected_job() {
                            self.dispatch_job(&job.id.to_string());
                        } else {
                            self.state.add_feed(FeedMessage::Error(
                                "Usage: /dispatch [job-id] or select a job".into(),
                            ));
                        }
                    } else {
                        self.dispatch_job(job_id);
                    }
                }
                _ => {
                    self.state.add_feed(FeedMessage::Error(format!("Unknown command: /{}", command)));
                }
            }
        } else {
            // Treat as a direct prompt - queue it as a job
            self.queue_prompt_as_job(cmd);
        }
    }

    /// Queue a prompt as a job
    fn queue_prompt_as_job(&mut self, prompt: &str) {
        if let Some(gastown) = &self.gastown {
            let title = prompt.chars().take(80).collect::<String>();
            let protocol = build_mayor_prompt_protocol(&self.working_dir, Some(gastown));
            let prompt_with_protocol = format!("{}\n\n{}", prompt.trim(), protocol);
            let target = self.state.command_target;
            let auto_sling = self.state.command_auto_sling;
            let current_rig = gastown.rig_name();
            let target_rig = self
                .state
                .command_target_rig
                .clone()
                .or_else(|| current_rig.clone())
                .or_else(|| {
                    self.working_dir
                        .file_name()
                        .map(|name| name.to_string_lossy().to_string())
                });

            if self.state.swarm_mode && auto_sling && target == CommandTarget::Rig {
                let mut vars = vec![("prompt".to_string(), prompt_with_protocol)];
                let rig_for_swarm = target_rig.clone().or_else(|| gastown.rig_name());
                if let Some(rig) = rig_for_swarm.clone() {
                    vars.push(("rig".to_string(), rig));
                }

                let formula_name = swarm_formula_name(rig_for_swarm.as_deref());
                match gastown.formula_spec(&formula_name) {
                    Ok(Some(_)) => match gastown.formula_run(&formula_name, &vars) {
                        Ok(_) => {
                            self.state.add_feed(FeedMessage::Success(format!(
                                "Swarm formula started: {}",
                                formula_name
                            )));
                        }
                        Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                            "Swarm formula failed: {}",
                            e
                        ))),
                    },
                    Ok(None) => {
                        self.state.add_feed(FeedMessage::Error(format!(
                            "Swarm formula not found: {}. Run ./scripts/install-formulas.sh with GT_TOWN_ROOT set.",
                            formula_name
                        )));
                    }
                    Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                        "Swarm formula check failed: {}",
                        e
                    ))),
                }
                return;
            }

            let result = match (target, auto_sling) {
                (CommandTarget::Rig, true) => {
                    // TODO: Support targeting specific rigs by name once sling_job_to_named_rig exists
                    gastown.sling_job_to_rig(&title, &prompt_with_protocol)
                },
                (CommandTarget::Rig, false) => {
                    // TODO: Support targeting specific rigs by name once queue_job_in_rig exists
                    gastown.queue_job(&title, Some(&prompt_with_protocol), None)
                },
                (CommandTarget::Mayor, true) => {
                    gastown.sling_job_to_mayor(&title, &prompt_with_protocol)
                }
                (CommandTarget::Mayor, false) => {
                    gastown.queue_job(&title, Some(&prompt_with_protocol), None)
                }
            };

            match result {
                Ok(job) => {
                    let job_id = job.id.to_string();
                    let short = &job_id[..8.min(job_id.len())];
                    let mode = if auto_sling { "slung" } else { "queued" };
                    let target_label = match target {
                        CommandTarget::Rig => {
                            let rig = target_rig.unwrap_or_else(|| "rig".to_string());
                            format!("rig {}", rig)
                        }
                        CommandTarget::Mayor => "mayor".to_string(),
                    };
                    self.state.add_feed(FeedMessage::Success(format!(
                        "{} job: {} ({})",
                        mode,
                        short,
                        target_label
                    )));
                }
                Err(e) => {
                    self.state.add_feed(FeedMessage::Error(format!(
                        "Gastown dispatch failed: {}",
                        e
                    )));
                }
            }
            return;
        }

        let job = Job::new(
            prompt.chars().take(50).collect::<String>() + if prompt.len() > 50 { "..." } else { "" },
            prompt.to_string(),
            self.working_dir.clone(),
        );

        let job_id = job.id.to_string();

        match self.ledger.queue_job(job) {
            Ok(_) => {
                self.state.add_feed(FeedMessage::Success(format!(
                    "Job queued: {}",
                    &job_id[..8.min(job_id.len())]
                )));
            }
            Err(e) => {
                self.state.add_feed(FeedMessage::Error(format!("Failed to queue job: {}", e)));
            }
        }
    }

    fn open_job_details(&mut self, job_id: &str) {
        if let Some(gastown) = &self.gastown {
            match gastown.job_details(job_id) {
                Ok(details) => self.state.update_job_details(Some(details)),
                Err(e) => {
                    if !is_transient_gastown_error(&e) {
                        self.state.set_error(format!("Gastown job details error: {}", e));
                    }
                    self.state.update_job_details(None);
                }
            }
            match gastown.molecule_progress(job_id) {
                Ok(workflow) => self.state.job_details_workflow = workflow,
                Err(e) => {
                    self.state.add_feed(FeedMessage::Error(format!(
                        "Workflow progress error: {}",
                        e
                    )));
                    self.state.job_details_workflow = None;
                }
            }
            self.state.job_details_files = self.collect_job_files();
        } else {
            self.state.update_job_details(None);
            self.state.job_details_workflow = None;
            self.state.job_details_files = self.collect_job_files();
        }

        self.state.open_modal(Modal::JobDetails(job_id.to_string()));
    }

    fn collect_job_files(&self) -> Vec<String> {
        let mut out = Vec::new();
        let status = Command::new("git")
            .args(["status", "--porcelain"])
            .current_dir(&self.working_dir)
            .output();
        if let Ok(output) = status {
            if output.status.success() {
                let stdout = String::from_utf8_lossy(&output.stdout);
                for line in stdout.lines() {
                    let trimmed = line.trim_end();
                    if trimmed.is_empty() {
                        continue;
                    }
                    let code = trimmed.chars().take(2).collect::<String>();
                    let path = trimmed.chars().skip(2).collect::<String>().trim().to_string();
                    let label = if code.trim().is_empty() { "?" } else { code.trim() };
                    out.push(format!("{} {}", label, path));
                }
            }
        }

        if out.is_empty() {
            let last_commit = Command::new("git")
                .args(["show", "--name-status", "-1", "--pretty=format:"])
                .current_dir(&self.working_dir)
                .output();
            if let Ok(output) = last_commit {
                if output.status.success() {
                    let stdout = String::from_utf8_lossy(&output.stdout);
                    for line in stdout.lines() {
                        let trimmed = line.trim();
                        if trimmed.is_empty() {
                            continue;
                        }
                        let mut parts = trimmed.split_whitespace();
                        let code = parts.next().unwrap_or("?");
                        let path = parts.collect::<Vec<_>>().join(" ");
                        if !path.is_empty() {
                            out.push(format!("{} {}", code, path));
                        }
                    }
                }
            }
        }

        out
    }

    fn open_convoy_details(&mut self, convoy_id: &str) {
        if let Some(gastown) = &self.gastown {
            match gastown.convoy_status(convoy_id) {
                Ok(details) => self.state.convoy_details = Some(details),
                Err(e) => {
                    self.state.add_feed(FeedMessage::Error(format!(
                        "Convoy status error: {}",
                        e
                    )));
                    self.state.convoy_details = None;
                }
            }
            self.state.open_modal(Modal::ConvoyDetails(convoy_id.to_string()));
            return;
        }

        self.state.add_feed(FeedMessage::Error(
            "Gastown not available; cannot open convoy details.".into(),
        ));
    }

    /// Kick a stuck convoy by re-slinging its orphaned tracked issues.
    fn kick_convoy(&mut self, convoy_id: &str) {
        let Some(gastown) = &self.gastown else {
            self.state.add_feed(FeedMessage::Error(
                "Gastown not available; cannot kick convoy.".into(),
            ));
            return;
        };

        self.state.set_status(format!("Kicking convoy {}...", convoy_id));
        match gastown.convoy_kick(convoy_id) {
            Ok(summary) => {
                for line in summary.lines() {
                    if line.contains("Kicked") {
                        self.state.add_feed(FeedMessage::Success(line.trim().to_string()));
                    } else if line.contains("error") {
                        self.state.add_feed(FeedMessage::Error(line.trim().to_string()));
                    } else if !line.trim().is_empty() {
                        self.state.add_feed(FeedMessage::System(line.trim().to_string()));
                    }
                }
                self.state.set_status(format!("Convoy {} kicked", convoy_id));
                // Refresh stats
                self.refresh_stats();
            }
            Err(e) => {
                self.state.add_feed(FeedMessage::Error(format!(
                    "Convoy kick error: {}",
                    e
                )));
                self.state.set_status("Convoy kick failed".to_string());
            }
        }
    }

    /// Handle /summary command - generate work summary for timeframe
    /// Note: Currently unused as /summary now opens the Dashboard modal.
    /// Kept for potential future use as a text-based alternative.
    #[allow(dead_code)]
    fn handle_summary_command(&mut self, args: &str) {
        let Some(gastown) = &self.gastown else {
            self.state.add_feed(FeedMessage::Error(
                "Summary command requires Gastown mode.".into(),
            ));
            return;
        };

        // Parse timeframe argument (default: 24h)
        let timeframe_str = args.trim();
        let hours: u64 = if timeframe_str.is_empty() {
            24
        } else {
            parse_timeframe(timeframe_str).unwrap_or_else(|| {
                self.state.add_feed(FeedMessage::Error(
                    "Invalid timeframe. Use formats like: 24h, 12h, 48h, 7d".into(),
                ));
                24
            })
        };

        // TODO: Filter jobs by timestamp when bd API supports it
        let _cutoff = chrono::Utc::now() - chrono::Duration::hours(hours as i64);

        self.state.add_feed(FeedMessage::System(format!(
            "📊 Work Summary (Last {}h)",
            hours
        )));

        // Query completed jobs
        let completed_jobs = match gastown.list_jobs(Some("done")) {
            Ok(jobs) => jobs,
            Err(e) => {
                self.state.add_feed(FeedMessage::Error(format!(
                    "Failed to query jobs: {}",
                    e
                )));
                return;
            }
        };

        // Query in-progress jobs
        let running_jobs = match gastown.list_jobs(Some("running")) {
            Ok(jobs) => jobs,
            Err(_) => Vec::new(),
        };

        // Query operations (convoys)
        let operations = match gastown.list_operations(false) {
            Ok(ops) => ops,
            Err(_) => Vec::new(),
        };

        // COMPLETED section
        let completed_count = completed_jobs.len();
        if completed_count > 0 {
            self.state.add_feed(FeedMessage::System(String::new()));
            self.state.add_feed(FeedMessage::Success("COMPLETED:".into()));
            for job in completed_jobs.iter().take(10) {
                let title = truncate(&job.task_text, 60);
                self.state.add_feed(FeedMessage::System(format!("• {}", title)));
            }
            if completed_count > 10 {
                self.state.add_feed(FeedMessage::System(format!(
                    "  ...and {} more",
                    completed_count - 10
                )));
            }
        } else {
            self.state.add_feed(FeedMessage::System(String::new()));
            self.state.add_feed(FeedMessage::System("COMPLETED: (none)".into()));
        }

        // IN PROGRESS section
        let running_count = running_jobs.len();
        if running_count > 0 {
            self.state.add_feed(FeedMessage::System(String::new()));
            self.state.add_feed(FeedMessage::System("IN PROGRESS:".into()));
            for job in running_jobs.iter().take(5) {
                let title = truncate(&job.task_text, 50);
                let assignee = match &job.status {
                    JobStatus::Running { runner_id, .. } => runner_id.0.clone(),
                    JobStatus::Assigned { runner_id } => runner_id.0.clone(),
                    _ => "unassigned".to_string(),
                };
                self.state.add_feed(FeedMessage::System(format!(
                    "• {} ({})",
                    title,
                    assignee
                )));
            }
        }

        // CONVOY PROGRESS section
        let active_ops: Vec<_> = operations
            .iter()
            .filter(|op| op.progress_percent < 100.0)
            .collect();
        if !active_ops.is_empty() {
            self.state.add_feed(FeedMessage::System(String::new()));
            self.state.add_feed(FeedMessage::System("CONVOY PROGRESS:".into()));
            for op in active_ops.iter().take(5) {
                self.state.add_feed(FeedMessage::System(format!(
                    "• {} - {:.0}% ({}/{} phases)",
                    op.codename,
                    op.progress_percent,
                    op.completed_jobs,
                    op.total_jobs
                )));
            }
        }

        // FLEET HEALTH section
        match gastown.stats() {
            Ok(stats) => {
                self.state.add_feed(FeedMessage::System(String::new()));
                let health_icon = if stats.runners_online > 0 { "🟢" } else { "🔴" };
                let stalled = stats.jobs_queued;
                let stall_warning = if stalled > 5 {
                    format!(", {} queued", stalled)
                } else {
                    String::new()
                };
                self.state.add_feed(FeedMessage::System(format!(
                    "Fleet Health: {} {} agents active{}",
                    health_icon, stats.runners_online, stall_warning
                )));
            }
            Err(_) => {
                self.state.add_feed(FeedMessage::System(String::new()));
                self.state.add_feed(FeedMessage::System(
                    "Fleet Health: ⚠️ Unable to query".into(),
                ));
            }
        }

        // Send summary via mail to overseer (Phase 1.3)
        let summary_body = format!(
            "Work Summary (Last {}h)\n\nCompleted: {}\nIn Progress: {}\nActive Convoys: {}",
            hours,
            completed_count,
            running_count,
            active_ops.len()
        );

        if let Err(e) = gastown.mail_send(
            "list:overseer",
            &format!("Summary ({}h)", hours),
            &summary_body,
        ) {
            self.state.add_feed(FeedMessage::Error(format!(
                "Failed to send summary mail: {}",
                e
            )));
        }
    }

    fn open_mail_detail(&mut self, message_id: &str) {
        if let Some(gastown) = &self.gastown {
            match gastown.mail_read(message_id) {
                Ok(detail) => {
                    self.state.mail_detail = Some(detail);
                    // Don't auto-mark as read - user must press 'd' to dismiss
                }
                Err(e) => {
                    self.state.add_feed(FeedMessage::Error(format!(
                        "Mail read error: {}",
                        e
                    )));
                    self.state.mail_detail = None;
                }
            }
            // Reset scroll position when opening new mail
            self.state.mail_detail_scroll = 0;
            self.state.open_modal(Modal::MailDetail(message_id.to_string()));
            return;
        }

        self.state.add_feed(FeedMessage::Error(
            "Gastown not available; cannot open mail.".into(),
        ));
    }

    fn mark_mail_read(&mut self, message_id: &str) {
        if let Some(gastown) = &self.gastown {
            match gastown.mail_mark_read(message_id) {
                Ok(()) => {
                    // Remove from local inbox list immediately
                    self.state.mail_inbox.retain(|m| m.id != message_id);
                    // Force mail refresh on next cycle to sync with server
                    self.gastown_refresh_timers.mail = Instant::now() - Duration::from_secs(60);
                    self.telemetry.record_mail_read();
                }
                Err(e) => {
                    self.state.add_feed(FeedMessage::Error(format!(
                        "Failed to mark mail read: {}",
                        e
                    )));
                }
            }
        }
    }

    fn open_formula_detail(&mut self, name: &str) {
        if let Some(gastown) = &self.gastown {
            let mut detail_lines: Option<Vec<String>> = None;
            match gastown.formula_spec(name) {
                Ok(spec) => {
                    self.state.formula_spec = spec.clone();
                    if let Some(spec) = spec {
                        detail_lines = Some(format_formula_detail(&spec));
                    }
                }
                Err(e) => {
                    self.state.add_feed(FeedMessage::Error(format!(
                        "Formula spec error: {}",
                        e
                    )));
                    self.state.formula_spec = None;
                }
            }

            if detail_lines.is_none() {
                match gastown.formula_show(name) {
                    Ok(lines) => {
                        detail_lines = Some(lines);
                    }
                    Err(e) => {
                        self.state.add_feed(FeedMessage::Error(format!(
                            "Formula show error: {}",
                            e
                        )));
                    }
                }
            }

            self.state.formula_detail = detail_lines;
            self.state.open_modal(Modal::FormulaDetail(name.to_string()));
            return;
        }

        self.state.add_feed(FeedMessage::Error(
            "Gastown not available; cannot open formula.".into(),
        ));
    }

    fn open_fleet_select(&mut self) {
        // Load eligible plans for preview
        let plans = self.load_fleet_eligible_plans();
        self.state.fleet_select.queued_plans = plans;
        self.state.fleet_select.mode = FleetMode::Normal;
        self.state.open_modal(Modal::FleetSelect);
    }

    fn load_fleet_eligible_plans(&self) -> Vec<FleetPlanPreview> {
        // Read plans directory and parse frontmatter to get eligible plans
        // Try to find the code repo path from rigs.json git_url
        let code_root = self.find_code_repo_root()
            .unwrap_or_else(|| self.working_dir.clone());
        let plans_dir = code_root.join("plans");

        // Debug: write what we're checking to /tmp
        let mut debug_log = format!(
            "code_root: {:?}\nplans_dir: {:?}\nexists: {}\n\n",
            code_root, plans_dir, plans_dir.exists()
        );

        if !plans_dir.exists() {
            return Vec::new();
        }

        let mut plans: Vec<FleetPlanPreview> = Vec::new();

        if let Ok(entries) = std::fs::read_dir(plans_dir) {
            for entry in entries.flatten() {
                let path = entry.path();
                if path.extension().map(|e| e == "md").unwrap_or(false) {
                    let filename = path.file_name().unwrap_or_default().to_string_lossy();
                    if filename == "master-plan-planner.md" {
                        continue;
                    }

                    if let Ok(content) = std::fs::read_to_string(&path) {
                        // Check for Gastown frontmatter (formula field)
                        if let Some(fm_match) = content.strip_prefix("---\n") {
                            if let Some(end_idx) = fm_match.find("\n---") {
                                let frontmatter = &fm_match[..end_idx];

                                // Extract formula field
                                let formula = frontmatter
                                    .lines()
                                    .find(|l| l.starts_with("formula:"))
                                    .and_then(|l| l.split(':').nth(1))
                                    .map(|s| s.trim().trim_matches('"').to_string());

                                // Extract title
                                let title = frontmatter
                                    .lines()
                                    .find(|l| l.starts_with("title:"))
                                    .and_then(|l| l.split(':').nth(1))
                                    .map(|s| s.trim().trim_matches('"').to_string())
                                    .unwrap_or_else(|| filename.replace("-plan.md", ""));

                                // Extract priority (default 50)
                                let priority = frontmatter
                                    .lines()
                                    .find(|l| l.starts_with("priority:"))
                                    .and_then(|l| l.split(':').nth(1))
                                    .and_then(|s| s.trim().parse().ok())
                                    .unwrap_or(50);

                                // Check status (skip complete/blocked)
                                // Important: check "in progress" FIRST because status lines like
                                // "In Progress (Phase 3 Complete)" contain "complete" but are not complete
                                let status_line = content
                                    .lines()
                                    .find(|l| l.to_lowercase().contains("> status:"));
                                let status = status_line
                                    .map(|l| {
                                        let lower = l.to_lowercase();
                                        // Check in_progress first - "In Progress (Phase X Complete)" is still in progress
                                        if lower.contains("in progress") || lower.contains("in_progress") {
                                            "in_progress"
                                        } else if lower.contains("blocked") {
                                            "blocked"
                                        } else if lower.contains("complete") {
                                            "complete"
                                        } else {
                                            "planned"
                                        }
                                    })
                                    .unwrap_or("planned");

                                // Only include plans with formula and not complete/blocked
                                if let Some(formula) = formula {
                                    debug_log.push_str(&format!(
                                        "{}: formula={}, priority={}, status={}\n",
                                        filename, formula, priority, status
                                    ));
                                    if status != "complete" && status != "blocked" {
                                        plans.push(FleetPlanPreview {
                                            title,
                                            formula,
                                            priority,
                                            status: status.to_string(),
                                        });
                                    }
                                } else {
                                    debug_log.push_str(&format!("{}: no formula field\n", filename));
                                }
                            }
                        }
                    }
                }
            }
        }

        debug_log.push_str(&format!("\nTotal eligible: {}\n", plans.len()));
        let _ = std::fs::write("/tmp/fleet-debug.txt", &debug_log);

        // Sort by priority (lower number = higher priority, so ascending)
        plans.sort_by(|a, b| a.priority.cmp(&b.priority));
        plans
    }

    /// Find the code repository root by reading git_url from rigs.json
    /// This is separate from rig_root which points to the worktree
    fn find_code_repo_root(&self) -> Option<std::path::PathBuf> {
        let gastown = self.gastown.as_ref()?;
        let town_root = gastown.config().town_root.as_ref()?;
        let rigs_path = town_root.join("mayor").join("rigs.json");

        let contents = std::fs::read_to_string(&rigs_path).ok()?;
        let value: serde_json::Value = serde_json::from_str(&contents).ok()?;

        // Get first rig's git_url (typically "cipherphall")
        let rigs = value.get("rigs")?.as_object()?;
        for (_name, rig_info) in rigs.iter() {
            if let Some(git_url) = rig_info.get("git_url").and_then(|v| v.as_str()) {
                let path = std::path::PathBuf::from(git_url);
                if path.join("plans").exists() {
                    return Some(path);
                }
            }
        }
        None
    }

    fn launch_fleet(&mut self, mode: FleetMode) {
        let max_parallel = mode.max_parallel();

        self.state.add_feed(FeedMessage::System(format!(
            "Launching fleet in {} mode ({} parallel)...",
            mode.name(),
            max_parallel
        )));

        // Find the code repo root (where scripts/fleet-scheduler.ts lives)
        let code_root = self.find_code_repo_root()
            .unwrap_or_else(|| self.working_dir.clone());
        let script_path = code_root.join("scripts/fleet-scheduler.ts");

        if !script_path.exists() {
            self.state.add_feed(FeedMessage::Error(format!(
                "Fleet scheduler script not found at {:?}",
                script_path
            )));
            return;
        }

        let args = vec![
            "ts-node".to_string(),
            script_path.to_string_lossy().to_string(),
            "--max-parallel".to_string(),
            max_parallel.to_string(),
            "--interval".to_string(),
            "60".to_string(),
        ];

        match std::process::Command::new("npx")
            .args(&args)
            .current_dir(&code_root)
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .spawn()
        {
            Ok(child) => {
                // Detach the process so it continues running
                std::mem::forget(child);
                self.state.add_feed(FeedMessage::Success(format!(
                    "Fleet scheduler started: {} mode",
                    mode.name()
                )));
            }
            Err(e) => {
                self.state.add_feed(FeedMessage::Error(format!(
                    "Failed to start fleet scheduler: {}",
                    e
                )));
            }
        }
    }

    fn open_rig_onboarding(&mut self) {
        // Load existing rig names and prefixes
        let mut existing_rigs = Vec::new();
        let mut existing_prefixes = Vec::new();

        // Get rig names from town roster
        if let Some(roster) = &self.state.town_roster {
            for rig in &roster.rig_summaries {
                existing_rigs.push(rig.name.clone());
            }
        }

        // Get prefixes from rigs.json
        let rigs_path = self.working_dir.join("rigs.json");
        if let Ok(content) = std::fs::read_to_string(&rigs_path) {
            if let Ok(json) = serde_json::from_str::<serde_json::Value>(&content) {
                if let Some(rigs) = json.as_object() {
                    for (_name, rig_data) in rigs {
                        if let Some(beads) = rig_data.get("beads").and_then(|b| b.as_object()) {
                            if let Some(prefix) = beads.get("prefix").and_then(|p| p.as_str()) {
                                if !prefix.is_empty() {
                                    existing_prefixes.push(prefix.to_string());
                                }
                            }
                        }
                    }
                }
            }
        }

        // Set up the onboarding state
        self.state.rig_onboarding.clear();
        self.state.rig_onboarding.existing_rigs = existing_rigs;
        self.state.rig_onboarding.existing_prefixes = existing_prefixes;
        self.state.open_modal(Modal::RigOnboarding);
    }

    fn execute_rig_onboarding(
        &mut self,
        name: String,
        path: String,
        prefix: String,
        minimal: bool,
        with_claude: bool,
    ) {
        self.state.rig_onboarding.executing = true;

        // Build the gt rig create command
        let mut args = vec!["rig", "create", &name, &path, "--prefix", &prefix];

        if minimal {
            args.push("--minimal");
        }
        if with_claude {
            args.push("--with-claude");
        }

        // Execute the command
        match std::process::Command::new("gt")
            .args(&args)
            .current_dir(&self.working_dir)
            .output()
        {
            Ok(output) => {
                let success = output.status.success();
                let message = if success {
                    format!(
                        "Successfully onboarded rig '{}'!\n\nRig created at: {}\nPrefix: {}\nRestart the TUI to see the new rig.",
                        name, path, prefix
                    )
                } else {
                    let stderr = String::from_utf8_lossy(&output.stderr);
                    let stdout = String::from_utf8_lossy(&output.stdout);
                    format!(
                        "Failed to onboard rig:\n\n{}\n{}",
                        stderr,
                        if !stdout.is_empty() { stdout.as_ref() } else { "" }
                    )
                };

                self.state.rig_onboarding.result_message = Some(message.clone());
                self.state.rig_onboarding.executing = false;

                if success {
                    self.state.add_feed(FeedMessage::Success(format!(
                        "Rig '{}' onboarded successfully",
                        name
                    )));
                } else {
                    self.state.add_feed(FeedMessage::Error(format!(
                        "Failed to onboard rig '{}'",
                        name
                    )));
                }
            }
            Err(e) => {
                let message = format!("Failed to execute gt command: {}", e);
                self.state.rig_onboarding.result_message = Some(message.clone());
                self.state.rig_onboarding.executing = false;
                self.state.add_feed(FeedMessage::Error(message));
            }
        }
    }

    fn open_mayor_prompt(&mut self, job_id: &str) {
        if let Some(gastown) = &self.gastown {
            let lines = match gastown.mayor_output(120) {
                Ok(lines) => lines,
                Err(e) => {
                    self.state.add_feed(FeedMessage::Error(format!(
                        "Mayor output error: {}",
                        e
                    )));
                    Vec::new()
                }
            };

            let (context, question) = extract_mayor_prompt(lines);
            let question = if question.is_empty() {
                format!("Awaiting input for job {}", job_id)
            } else {
                question
            };

            self.state.mayor_prompt = Some(MayorPrompt {
                job_id: job_id.to_string(),
                question,
                context,
            });
            self.state.clear_mayor_prompt_snooze(job_id);
            self.state.mayor_input.clear();
            self.state.mayor_input_scroll = 0;
            self.state.open_modal(Modal::MayorPrompt);
            return;
        }

        self.state.add_feed(FeedMessage::Error(
            "Gastown not available; cannot open Mayor prompt.".into(),
        ));
    }

    fn open_mayor_prompt_from_hook(&mut self) {
        if let Some(job_id) = self
            .state
            .mayor_prompt
            .as_ref()
            .map(|prompt| prompt.job_id.clone())
        {
            self.open_mayor_prompt(&job_id);
            return;
        }
        if let Some(gastown) = &self.gastown {
            if let Ok(Some(job_id)) = gastown.mayor_hook_id() {
                self.open_mayor_prompt(&job_id);
                return;
            }
        }
        if let Some(job) = self
            .state
            .job_board
            .iter()
            .find(|job| self.state.job_waiting_for_input(job))
        {
            self.open_mayor_prompt(&job.id.to_string());
            return;
        }
        self.state.add_feed(FeedMessage::Error(
            "No Mayor hook found; cannot open prompt.".into(),
        ));
    }

    fn open_mayor_console(&mut self) {
        self.state.mayor_console_input.clear();
        self.state.mayor_console_input_scroll = 0;
        self.state.mayor_console_scroll = 0;
        if let Some(gastown) = &self.gastown {
            match gastown.mayor_output(200) {
                Ok(lines) => {
                    self.append_mayor_output(lines.clone());
                    self.maybe_auto_ack_permissions(&lines);
                }
                Err(e) => {
                    self.state.add_feed(FeedMessage::Error(format!(
                        "Mayor output error: {}",
                        e
                    )));
                }
            }
        }
        if self.state.mayor_console_lines.is_empty() {
            self.state
                .push_mayor_console_line("~ Mayor console attached".to_string(), None);
        }
        self.state.open_modal(Modal::MayorConsole);
    }

    fn send_mayor_console_input(&mut self, message: &str) {
        if let Some(gastown) = &self.gastown {
            match gastown.mayor_send(message) {
                Ok(_) => {
                    self.state.add_feed(FeedMessage::Success("Sent to Mayor.".into()));
                    self.state
                        .push_mayor_console_line(format!("> {}", message), None);
                    self.state.append_to_transcript(
                        "mayor:console",
                        "mayor",
                        "Mayor console",
                        super::state::TranscriptSource::Prompt,
                        message.to_string(),
                    );
                }
                Err(e) => {
                    let message = format!("Mayor send failed: {}", e);
                    self.state.add_feed(FeedMessage::Error(message.clone()));
                    self.state.push_mayor_console_line(format!("! {}", message), None);
                }
            }
            return;
        }

        let message = "Gastown not available; cannot send to Mayor.".to_string();
        self.state.add_feed(FeedMessage::Error(message.clone()));
        self.state.push_mayor_console_line(format!("! {}", message), None);
    }

    fn send_mayor_prompt(&mut self, message: &str) {
        if let Some(gastown) = &self.gastown {
            let job_id = self
                .state
                .mayor_prompt
                .as_ref()
                .map(|prompt| prompt.job_id.clone())
                .unwrap_or_else(|| "unknown".to_string());
            match gastown.respond_to_mayor(&job_id, message) {
                Ok(_) => {
                    self.state.add_feed(FeedMessage::Success(format!(
                        "Sent response to Mayor (job {}).",
                        &job_id[..8.min(job_id.len())]
                    )));
                    self.state.append_to_transcript(
                        &format!("mayor:{}", job_id),
                        "mayor",
                        "Mayor conversation",
                        super::state::TranscriptSource::Prompt,
                        message.to_string(),
                    );
                    self.state.snooze_mayor_prompt(&job_id);
                    for job in self.state.job_board.iter_mut() {
                        if job.id.to_string() == job_id {
                            if let JobStatus::Running { runner_id, progress, .. } = &job.status {
                                job.status = JobStatus::Running {
                                    runner_id: runner_id.clone(),
                                    progress: *progress,
                                    message: Some("response sent".into()),
                                };
                            }
                        }
                    }
                    self.state.mayor_prompt = None;
                    self.state.mayor_input.clear();
                }
                Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                    "Mayor send failed: {}",
                    e
                ))),
            }
            return;
        }

        self.state.add_feed(FeedMessage::Error(
            "Gastown not available; cannot send to Mayor.".into(),
        ));
    }

    fn run_formula(&mut self, name: &str, vars: &[(String, String)]) {
        let Some(gastown) = &self.gastown else {
            self.state.add_feed(FeedMessage::Error(
                "Formula commands require Gastown mode.".into(),
            ));
            return;
        };

        match gastown.formula_run(name, vars) {
            Ok(output) => {
                // Track plan/convoy execution
                self.telemetry.record_plan_executed();
                self.telemetry.record_convoy_spawned();

                let trimmed = output.trim();
                if trimmed.is_empty() {
                    self.state.add_feed(FeedMessage::Success(format!(
                        "Formula '{}' dispatched.",
                        name
                    )));
                } else {
                    self.state.add_feed(FeedMessage::Success(format!(
                        "Formula '{}' dispatched: {}",
                        name,
                        truncate(trimmed, 80)
                    )));
                }
            }
            Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                "Formula run error: {}",
                e
            ))),
        }
    }

    fn send_mail(&mut self, recipient: &str, subject: &str, body: &str) {
        let Some(gastown) = &self.gastown else {
            self.state.add_feed(FeedMessage::Error(
                "Mail commands require Gastown mode.".into(),
            ));
            return;
        };

        match gastown.mail_send(recipient, subject, body) {
            Ok(_) => {
                self.telemetry.record_mail_sent();
                self.state.add_feed(FeedMessage::Success(format!(
                    "Mail sent to '{}'.",
                    recipient
                )));
            }
            Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                "Mail send error: {}",
                e
            ))),
        }
    }

    fn maybe_open_mayor_prompt(&mut self, lines: Vec<String>) {
        let (context, question) = extract_mayor_prompt(lines);
        if question.is_empty() {
            return;
        }

        let job_id = self
            .state
            .job_board
            .iter()
            .find(|job| self.state.job_waiting_for_input(job))
            .map(|job| job.id.to_string())
            .unwrap_or_else(|| "unknown".to_string());

        let signature = format!("{}::{}", job_id, question);
        if self.state.last_mayor_prompt_signature.as_deref() == Some(signature.as_str()) {
            return;
        }

        self.state.last_mayor_prompt_signature = Some(signature);
        self.state.mayor_prompt = Some(MayorPrompt {
            job_id,
            question,
            context,
        });

        if self.state.modal.is_none() {
            self.state.mayor_input.clear();
            self.state.open_modal(Modal::MayorPrompt);
        }
    }

    fn cancel_job(&mut self, job_id: &str) {
        if let Some(gastown) = &self.gastown {
            match gastown.cancel_job(job_id, Some("Cancelled from Cipherphall TUI")) {
                Ok(_) => self.state.add_feed(FeedMessage::JobUpdate {
                    job_id: job_id.to_string(),
                    message: "Gastown job cancelled".into(),
                }),
                Err(e) => self.state.add_feed(FeedMessage::Error(format!(
                    "Gastown cancel failed: {}",
                    e
                ))),
            }
            return;
        }

        let jid = crate::engine::types::JobId::from_str(job_id);
        match self
            .ledger
            .abort_job(jid, "Cancelled from Cipherphall TUI".to_string())
        {
            Ok(_) => self.state.add_feed(FeedMessage::JobUpdate {
                job_id: job_id.to_string(),
                message: "Job cancelled".into(),
            }),
            Err(e) => self
                .state
                .add_feed(FeedMessage::Error(format!("Cancel failed: {}", e))),
        }
    }

    /// Dispatch or retry a job based on its current status.
    /// - Queued jobs: dispatch directly (sling without retry)
    /// - Failed/completed jobs: retry then sling
    fn dispatch_or_retry_job(&mut self, job_id: &str) {
        if let Some(gastown) = &self.gastown {
            let summary = match gastown.get_job_summary(job_id) {
                Ok(summary) => summary,
                Err(e) => {
                    let message = format!("Job {} not found: {}", job_id, e);
                    self.state.add_feed(FeedMessage::Error(message.clone()));
                    self.state.set_error(message);
                    self.refresh_data(true);
                    return;
                }
            };

            // Check if job is queued (never ran) - just dispatch, don't retry
            let is_queued = matches!(summary.status, crate::engine::types::JobStatus::Queued);

            if is_queued {
                self.dispatch_job(job_id);
            } else {
                self.retry_job(job_id);
            }
            return;
        }

        // Fallback to retry for non-gastown
        self.retry_job(job_id);
    }

    /// Dispatch a queued job to mayor or rig without retrying
    fn dispatch_job(&mut self, job_id: &str) {
        // Show immediate feedback
        self.state.set_status(format!("Dispatching {}...", job_id));

        if let Some(gastown) = &self.gastown {
            let target = self.state.command_target;
            let current_rig = gastown.rig_name();
            let target_rig = self
                .state
                .command_target_rig
                .clone()
                .or_else(|| current_rig.clone())
                .or_else(|| {
                    self.working_dir
                        .file_name()
                        .map(|name| name.to_string_lossy().to_string())
                });

            let sling_result = match target {
                CommandTarget::Mayor => {
                    gastown.sling_existing_job_to_mayor(job_id, Some("dispatch"))
                }
                CommandTarget::Rig => match target_rig.clone() {
                    Some(rig) if current_rig.as_deref() == Some(rig.as_str()) => {
                        gastown.sling_existing_job_to_rig(job_id, Some("dispatch"))
                    }
                    Some(rig) => gastown.sling_existing_job_to_named_rig(
                        job_id,
                        &rig,
                        Some("dispatch"),
                    ),
                    None => gastown.sling_existing_job_to_rig(job_id, Some("dispatch")),
                },
            };

            match sling_result {
                Ok(_) => {
                    let target_name = match target {
                        CommandTarget::Mayor => "Mayor".to_string(),
                        CommandTarget::Rig => target_rig.unwrap_or_else(|| "rig".to_string()),
                    };
                    let note = format!("Dispatched to {}", target_name);
                    self.state.add_feed(FeedMessage::JobUpdate {
                        job_id: job_id.to_string(),
                        message: note.clone(),
                    });
                    self.state.set_status(note);
                }
                Err(e) => {
                    let message = format!("Dispatch failed: {}", e);
                    self.state.add_feed(FeedMessage::Error(message.clone()));
                    self.state.set_error(message);
                }
            }
            self.refresh_data(true);
            return;
        }

        self.state.set_error("Dispatch requires Gastown mode".to_string());
    }

    fn retry_job(&mut self, job_id: &str) {
        if let Some(gastown) = &self.gastown {
            let summary = match gastown.get_job_summary(job_id) {
                Ok(summary) => summary,
                Err(e) => {
                    let message = format!(
                        "Retry failed: job {} not found in beads (stale selection). {}",
                        job_id, e
                    );
                    self.state.add_feed(FeedMessage::Error(message.clone()));
                    self.state.set_error(message);
                    self.refresh_data(true);
                    return;
                }
            };
            let before = Some(format!("{:?}", summary.status));
            match gastown.retry_job(job_id) {
                Ok(_) => {
                    let target = self.state.command_target;
                    let auto_sling = self.state.command_auto_sling;
                    let current_rig = gastown.rig_name();
                    let target_rig = self
                        .state
                        .command_target_rig
                        .clone()
                        .or_else(|| current_rig.clone())
                        .or_else(|| {
                            self.working_dir
                                .file_name()
                                .map(|name| name.to_string_lossy().to_string())
                        });

                    let sling_result = if auto_sling {
                        match target {
                            CommandTarget::Mayor => {
                                gastown.sling_existing_job_to_mayor(job_id, Some("resume hook"))
                            }
                            CommandTarget::Rig => match target_rig.clone() {
                                Some(rig) if current_rig.as_deref() == Some(rig.as_str()) => {
                                    gastown.sling_existing_job_to_rig(job_id, Some("resume hook"))
                                }
                                Some(rig) => gastown.sling_existing_job_to_named_rig(
                                    job_id,
                                    &rig,
                                    Some("resume hook"),
                                ),
                                None => gastown.sling_existing_job_to_rig(job_id, Some("resume hook")),
                            },
                        }
                    } else {
                        Ok(())
                    };
                    let after = gastown
                        .get_job_summary(job_id)
                        .ok()
                        .map(|j| format!("{:?}", j.status));
                    let status_note = match (before, after) {
                        (Some(prev), Some(next)) if prev == next => {
                            format!("status unchanged (still {})", prev)
                        }
                        (Some(prev), Some(next)) => format!("status {} → {}", prev, next),
                        (Some(prev), None) => format!("previous status {}", prev),
                        (None, Some(next)) => format!("status now {}", next),
                        _ => "status unknown".to_string(),
                    };
                    let sling_note = match sling_result {
                        Ok(_) => {
                            if auto_sling {
                                let label = match target {
                                    CommandTarget::Mayor => "slung to Mayor",
                                    CommandTarget::Rig => "slung to rig",
                                };
                                label.to_string()
                            } else {
                                "queued (auto-sling off)".to_string()
                            }
                        }
                        Err(e) => format!("sling failed: {}", e),
                    };
                    let note = format!("Retry sent: {}, {}", status_note, sling_note);
                    self.state.add_feed(FeedMessage::JobUpdate {
                        job_id: job_id.to_string(),
                        message: note.clone(),
                    });
                    self.state.set_status(note);
                    self.refresh_data(true);
                }
                Err(e) => {
                    let message = format!("Gastown retry failed: {}", e);
                    self.state.add_feed(FeedMessage::Error(message.clone()));
                    self.state.set_error(message);
                    self.refresh_data(true);
                }
            }
            return;
        }

        let jid = crate::engine::types::JobId::from_str(job_id);
        match self.ledger.retry_job(jid) {
            Ok(_) => self.state.add_feed(FeedMessage::JobUpdate {
                job_id: job_id.to_string(),
                message: "Job retry queued".into(),
            }),
            Err(e) => self
                .state
                .add_feed(FeedMessage::Error(format!("Retry failed: {}", e))),
        }
    }

    /// Draw the UI
    fn draw(&self, f: &mut Frame) {
        let size = f.area();

        // Main layout: header, content, footer
        let chunks = Layout::default()
            .direction(Direction::Vertical)
            .constraints([
                Constraint::Length(3),  // Header
                Constraint::Min(10),    // Content
                Constraint::Length(3),  // Footer
            ])
            .split(size);

        self.draw_header(f, chunks[0]);
        self.draw_content(f, chunks[1]);
        self.draw_footer(f, chunks[2]);

        // Draw modal if present
        if let Some(modal) = &self.state.modal {
            self.draw_modal(f, modal);
        }
    }

    /// Draw header with tabs and stats
    fn draw_header(&self, f: &mut Frame, area: Rect) {
        // Count unread mail for badge
        let unread_mail = self.state.mail_inbox.iter().filter(|m| m.unread).count();

        let titles: Vec<Line> = ActiveView::all()
            .iter()
            .map(|v| {
                let is_active = *v == self.state.active_view;
                let base_style = if is_active {
                    Style::default()
                        .fg(colors::NEON_CYAN)
                        .add_modifier(Modifier::BOLD)
                        .add_modifier(Modifier::UNDERLINED)
                } else {
                    Style::default().fg(colors::DIM_TEXT)
                };

                // Build tab label with optional badge
                let name = v.name();
                let label = if *v == ActiveView::Mail && unread_mail > 0 {
                    // Mail tab with unread badge
                    if is_active {
                        Line::from(vec![
                            Span::styled(format!("[ {} ", name), base_style),
                            Span::styled(
                                format!("📬{}", unread_mail),
                                Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
                            ),
                            Span::styled(" ]", base_style),
                        ])
                    } else {
                        Line::from(vec![
                            Span::styled(format!(" {} ", name), base_style),
                            Span::styled(
                                format!("📬{}", unread_mail),
                                Style::default().fg(colors::NEON_ORANGE),
                            ),
                            Span::styled(" ", base_style),
                        ])
                    }
                } else if is_active {
                    // Active tab with brackets
                    Line::from(Span::styled(format!("[ {} ]", name), base_style))
                } else {
                    // Inactive tab
                    Line::from(Span::styled(format!(" {} ", name), base_style))
                };
                label
            })
            .collect();

        let header_title = if self.gastown.is_some() {
            let town_name = self
                .state
                .town_roster
                .as_ref()
                .map(|t| t.town_name.as_str())
                .filter(|name| !name.is_empty())
                .unwrap_or("GASTOWN");
            let mayor_input_needed = self.state.mayor_prompt.is_some()
                || self
                    .state
                    .job_board
                    .iter()
                    .any(|job| self.state.job_waiting_for_input(job));
            let mayor_status = if mayor_input_needed {
                "Mayor: input needed"
            } else {
                self.state
                    .town_roster
                    .as_ref()
                    .and_then(|roster| roster.town_agents.iter().find(|a| is_mayor_agent(a)))
                    .map(|agent| if agent.running { "Mayor: online" } else { "Mayor: offline" })
                    .unwrap_or("Mayor: unknown")
            };
            let runtime_summary = self
                .state
                .runtime_summary
                .as_ref()
                .map(|summary| format!(" │ {}", summary))
                .unwrap_or_default();
            let swarm_banner = if self.state.swarm_mode {
                " │ SWARM ON"
            } else {
                ""
            };
            let input_banner = if mayor_input_needed {
                " │ ⚠ INPUT NEEDED"
            } else {
                ""
            };
            let refresh_age = self.last_refresh.elapsed().as_secs();
            let stale_banner = if refresh_age > 10 {
                format!(" │ ⚠ STALE ({}s)", refresh_age)
            } else if refresh_age > 3 {
                format!(" │ ↻ {}s", refresh_age)
            } else {
                " │ ●".to_string() // Green dot = recently refreshed
            };
            let maintenance_banner = if let Some(ref maint) = self.state.maintenance_status {
                if maint.needs_attention() {
                    let count = maint.total_issues();
                    let rigs_count = maint.rigs_needing_attention().len();
                    if rigs_count > 0 {
                        format!(" │ ⚠ CLEANUP: {} issues in {} rig(s)", count, rigs_count)
                    } else {
                        format!(" │ ⚠ CLEANUP: {} issues", count)
                    }
                } else {
                    String::new()
                }
            } else {
                String::new()
            };
            let mail_banner = if unread_mail > 0 {
                format!(" │ 📬 {} NEW MAIL", unread_mail)
            } else {
                String::new()
            };
            format!(
                " CIPHERPHALL ENGINE │ GASTOWN MODE │ Town: {} │ {}{}{}{}{}{}{} ",
                town_name, mayor_status, runtime_summary, swarm_banner, input_banner, stale_banner, maintenance_banner, mail_banner
            )
        } else {
            // Show active fixer in header
            let fixer_name = self.state.active_provider.fixer_name();
            let fixer_icon = match self.state.active_provider {
                ProviderType::Claude => "🔮",
                ProviderType::Codex => "📟",
                ProviderType::Custom(_) => "🤖",
            };
            format!(" CIPHERPHALL ENGINE │ {} {} [p] ", fixer_icon, fixer_name)
        };

        let tabs = Tabs::new(titles)
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_MAGENTA))
                .title(Span::styled(
                    header_title,
                    Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD)
                )))
            .select(ActiveView::all().iter().position(|v| *v == self.state.active_view).unwrap_or(0))
            .highlight_style(Style::default().fg(colors::NEON_CYAN));

        f.render_widget(tabs, area);

        if self.state.refresh_flash_ticks > 0 && self.state.refresh_flash_ticks % 2 == 0 {
            let text = "Updating...";
            let width = text.len().saturating_add(2) as u16;
            if area.width > width + 2 && area.height > 2 {
                let x = area.x + (area.width.saturating_sub(width)) / 2;
                let y = area.y + 1;
                let overlay_area = Rect {
                    x,
                    y,
                    width,
                    height: 1,
                };
                let overlay = Paragraph::new(text)
                    .style(Style::default().fg(colors::NEON_YELLOW).add_modifier(Modifier::BOLD));
                f.render_widget(overlay, overlay_area);
            }
        }

        if self.state.retry_flash_ticks > 0 && self.state.retry_flash_ticks % 2 == 0 {
            let text = "Retrying...";
            let width = text.len().saturating_add(2) as u16;
            if area.width > width + 2 && area.height > 2 {
                let x = area.x + (area.width.saturating_sub(width)) / 2;
                let y = area.y + 2;
                let overlay_area = Rect {
                    x,
                    y,
                    width,
                    height: 1,
                };
                let overlay = Paragraph::new(text)
                    .style(Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD));
                f.render_widget(overlay, overlay_area);
            }
        }
    }

    /// Draw main content based on active view
    fn draw_content(&self, f: &mut Frame, area: Rect) {
        let (banner_area, content_area) = if self.state.last_error.is_some() {
            let chunks = Layout::default()
                .direction(Direction::Vertical)
                .constraints([Constraint::Length(3), Constraint::Min(0)])
                .split(area);
            (Some(chunks[0]), chunks[1])
        } else {
            (None, area)
        };

        if let Some(banner) = banner_area {
            self.draw_error_banner(f, banner);
        }

        match self.state.active_view {
            ActiveView::Grid => self.draw_grid(f, content_area),
            ActiveView::Deck => self.draw_deck(f, content_area),
            ActiveView::Ops => self.draw_ops(f, content_area),
            ActiveView::Hooks => self.draw_hooks(f, content_area),
            ActiveView::Mail => self.draw_mail(f, content_area),
            ActiveView::Formulas => self.draw_formulas(f, content_area),
            ActiveView::Runners => self.draw_runners(f, content_area),
            ActiveView::Feed => self.draw_feed(f, content_area),
            ActiveView::Transcripts => self.draw_transcripts(f, content_area),
        }
    }

    fn draw_error_banner(&self, f: &mut Frame, area: Rect) {
        let message = self
            .state
            .last_error
            .as_deref()
            .unwrap_or("Unknown error");
        let line = format!(" ERROR: {} ", truncate(message, 96));
        let banner = Paragraph::new(line)
            .style(Style::default().fg(colors::NEON_RED))
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_RED))
                .title(Span::styled(
                    " ERROR STATUS ",
                    Style::default().fg(colors::NEON_RED).add_modifier(Modifier::BOLD),
                )));
        f.render_widget(banner, area);
    }

    /// Draw the Grid (Gastown roster)
    fn draw_grid(&self, f: &mut Frame, area: Rect) {
        let mut lines: Vec<Line> = Vec::new();
        if let Some(roster) = &self.state.town_roster {
            let town_title = if roster.town_name.is_empty() {
                "Town".to_string()
            } else {
                roster.town_name.clone()
            };
            if self.gastown.is_some() {
                lines.push(Line::from(Span::styled(
                    GASTOWN_WARNING,
                    Style::default().fg(colors::NEON_YELLOW),
                )));
                lines.push(Line::from(""));
            }
            lines.push(Line::from(Span::styled(
                format!(" {} - Town Roster ", town_title),
                Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD),
            )));
            lines.push(Line::from(Span::styled(
                format!(
                    " Rigs: {} | Polecats: {} | Crew: {} | Hooks: {}",
                    roster.summary.rig_count,
                    roster.summary.polecat_count,
                    roster.summary.crew_count,
                    roster.summary.active_hooks
                ),
                Style::default().fg(colors::DIM_TEXT),
            )));

            if let Some(overseer) = roster.overseer_name.as_ref() {
                lines.push(Line::from(Span::styled(
                    format!(" Overseer: {} ({} unread)", overseer, roster.overseer_unread),
                    Style::default().fg(colors::DIM_TEXT),
                )));
            }

            lines.push(Line::from(""));
            lines.push(Line::from(Span::styled(
                " B.O.O.T. Status",
                Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD),
            )));
            if let Some(boot) = &self.state.boot_status {
                let state = value_or_unknown(&boot.state);
                let mode = value_or_unknown(&boot.mode);
                let session = value_or_unknown(&boot.session);
                lines.push(Line::from(Span::styled(
                    format!(" State: {} | Mode: {} | Session: {}", state, mode, session),
                    Style::default().fg(colors::DIM_TEXT),
                )));

                if let Some(action) = boot.last_action.as_ref() {
                    lines.push(Line::from(Span::styled(
                        format!(" Action: {}", action),
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                }
                if let Some(duration) = boot.last_duration.as_ref() {
                    lines.push(Line::from(Span::styled(
                        format!(" Duration: {}", duration),
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                }
                if let Some(completed) = boot.last_completed.as_ref() {
                    lines.push(Line::from(Span::styled(
                        format!(" Last: {}", completed),
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                }
                if let Some(err) = boot.last_error.as_ref() {
                    lines.push(Line::from(Span::styled(
                        format!(" Error: {}", err),
                        Style::default().fg(colors::NEON_RED),
                    )));
                }
                if let Some(dir) = boot.dir.as_ref() {
                    lines.push(Line::from(Span::styled(
                        format!(" Dir: {}", dir),
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                }
            } else {
                lines.push(Line::from(Span::styled(
                    " Boot status unavailable. Run `gt boot status` to verify.",
                    Style::default().fg(colors::DIM_TEXT),
                )));
            }

            lines.push(Line::from(""));
            lines.push(Line::from(Span::styled(
                " Patrol Status",
                Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD),
            )));
            if let Some(deacon) = &self.state.deacon_status {
                let state = if deacon.running { "running" } else { "stopped" };
                lines.push(Line::from(Span::styled(
                    format!(" Deacon: {} ({})", state, deacon.status),
                    Style::default().fg(colors::DIM_TEXT),
                )));
            } else {
                lines.push(Line::from(Span::styled(
                    " Deacon: unknown",
                    Style::default().fg(colors::DIM_TEXT),
                )));
            }
            if let Some(witness) = &self.state.witness_status {
                let state = if witness.running { "running" } else { "stopped" };
                lines.push(Line::from(Span::styled(
                    format!(" Witness: {} ({})", state, witness.status),
                    Style::default().fg(colors::DIM_TEXT),
                )));
            } else {
                lines.push(Line::from(Span::styled(
                    " Witness: unknown",
                    Style::default().fg(colors::DIM_TEXT),
                )));
            }
            if let Some(refinery) = &self.state.refinery_status {
                lines.push(Line::from(Span::styled(
                    format!(" Refinery: {}", refinery.state),
                    Style::default().fg(colors::DIM_TEXT),
                )));
            }

            lines.push(Line::from(""));
            lines.push(Line::from(Span::styled(
                " Town Agents",
                Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
            )));

            for agent in &roster.town_agents {
                let mail = if agent.unread_mail > 0 {
                    format!(" | mail: {}", agent.unread_mail)
                } else {
                    String::new()
                };
                lines.push(Line::from(Span::raw(format!(
                    "  {} {} | {} | {}{}",
                    persona_label(&agent.role),
                    agent_name(agent),
                    agent_status(agent),
                    agent_work(agent),
                    mail,
                ))));
            }

            // Active Rigs section
            let active_rigs = roster.active_rigs();
            lines.push(Line::from(""));
            lines.push(Line::from(Span::styled(
                format!(" Active Rigs ({})", active_rigs.len()),
                Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
            )));

            if active_rigs.is_empty() {
                lines.push(Line::from(Span::styled(
                    "  (no active rigs)",
                    Style::default().fg(colors::DIM_TEXT),
                )));
            } else {
                for rig in active_rigs {
                    lines.push(Line::from(Span::styled(
                        format!(
                            " [{}] Polecats:{} Crew:{} Witness:{} Refinery:{}",
                            rig.name,
                            rig.polecat_count,
                            rig.crew_count,
                            if rig.has_witness { "yes" } else { "no" },
                            if rig.has_refinery { "yes" } else { "no" },
                        ),
                        Style::default().fg(colors::NEON_MAGENTA),
                    )));
                    for agent in roster
                        .rig_agents
                        .iter()
                        .filter(|a| a.address.starts_with(&rig.name))
                    {
                        let mail = if agent.unread_mail > 0 {
                            format!(" | mail: {}", agent.unread_mail)
                        } else {
                            String::new()
                        };
                        lines.push(Line::from(Span::raw(format!(
                            "  {} {} | {} | {}{}",
                            persona_label(&agent.role),
                            agent_name(agent),
                            agent_status(agent),
                            agent_work(agent),
                            mail,
                        ))));
                    }
                }
            }

            // Paused Rigs section
            let paused_rigs = roster.paused_rigs();
            if !paused_rigs.is_empty() {
                lines.push(Line::from(""));
                lines.push(Line::from(Span::styled(
                    format!(" Paused Rigs ({})", paused_rigs.len()),
                    Style::default().fg(colors::DIM_TEXT).add_modifier(Modifier::BOLD),
                )));

                for rig in paused_rigs {
                    let status_label = match rig.status {
                        crate::engine::gastown::RigOperationalStatus::Parked => "(parked)",
                        crate::engine::gastown::RigOperationalStatus::Docked => "(docked)",
                        _ => "",
                    };
                    lines.push(Line::from(Span::styled(
                        format!(
                            " [{}] {} Polecats:{} Crew:{} Witness:{} Refinery:{}",
                            rig.name,
                            status_label,
                            rig.polecat_count,
                            rig.crew_count,
                            if rig.has_witness { "yes" } else { "no" },
                            if rig.has_refinery { "yes" } else { "no" },
                        ),
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                    // Show agents in dimmed style for paused rigs
                    for agent in roster
                        .rig_agents
                        .iter()
                        .filter(|a| a.address.starts_with(&rig.name))
                    {
                        let mail = if agent.unread_mail > 0 {
                            format!(" | mail: {}", agent.unread_mail)
                        } else {
                            String::new()
                        };
                        lines.push(Line::from(Span::styled(
                            format!(
                                "  {} {} | {} | {}{}",
                                persona_label(&agent.role),
                                agent_name(agent),
                                agent_status(agent),
                                agent_work(agent),
                                mail,
                            ),
                            Style::default().fg(colors::DIM_TEXT),
                        )));
                    }
                }
            }
        } else {
            lines.push(Line::from(Span::styled(
                "Gastown roster unavailable. Ensure gt/bd are installed and GT_TOWN_ROOT is set.",
                Style::default().fg(colors::DIM_TEXT),
            )));
        }

        let grid = Paragraph::new(lines)
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_CYAN))
                .title(Span::styled(
                    " THE GRID - TOWN ROSTER ",
                    Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD),
                )))
            .style(Style::default().fg(colors::BRIGHT_TEXT));

        f.render_widget(grid, area);
    }

    /// Draw the Deck (job board)
    fn draw_deck(&self, f: &mut Frame, area: Rect) {
        // Split: telemetry panel at top (4 lines), jobs list below
        let chunks = Layout::default()
            .direction(Direction::Vertical)
            .constraints([Constraint::Length(6), Constraint::Min(5)])
            .split(area);

        // Draw telemetry panel
        self.draw_telemetry_panel(f, chunks[0]);

        // Jobs list in remaining space
        let job_area = chunks[1];
        let filtered_jobs = self.state.filtered_jobs();
        let total_jobs = self.state.job_board.len();
        let visible_jobs = filtered_jobs.len();
        let hidden_jobs = total_jobs.saturating_sub(visible_jobs);
        let filter_label = self.state.job_filter.label();
        let swarm_label = if self.state.swarm_mode { " SWARM" } else { "" };

        let items: Vec<ListItem> = filtered_jobs
            .iter()
            .enumerate()
            .map(|(i, job)| {
                let waiting_for_input = self.state.job_waiting_for_input(job);

                let status_color = match job.status {
                    crate::engine::types::JobStatus::Queued => colors::NEON_YELLOW,
                    crate::engine::types::JobStatus::Assigned { .. } => colors::NEON_YELLOW,
                    crate::engine::types::JobStatus::Running { .. } => {
                        if waiting_for_input {
                            colors::NEON_ORANGE
                        } else {
                            colors::NEON_CYAN
                        }
                    }
                    crate::engine::types::JobStatus::Extracted { .. } => colors::NEON_GREEN,
                    crate::engine::types::JobStatus::Flatlined { .. } => colors::NEON_RED,
                    crate::engine::types::JobStatus::Aborted { .. } => colors::DIM_TEXT,
                    crate::engine::types::JobStatus::PendingRetry { .. } => colors::NEON_YELLOW,
                };

                let status_label = match job.status {
                    crate::engine::types::JobStatus::Queued => "queued",
                    crate::engine::types::JobStatus::Assigned { .. } => "assigned",
                    crate::engine::types::JobStatus::Running { .. } => {
                        if waiting_for_input {
                            "awaiting"
                        } else {
                            "running"
                        }
                    }
                    crate::engine::types::JobStatus::Extracted { .. } => "done",
                    crate::engine::types::JobStatus::Flatlined { .. } => "failed",
                    crate::engine::types::JobStatus::Aborted { .. } => "aborted",
                    crate::engine::types::JobStatus::PendingRetry { .. } => "retry",
                };

                let style = if i == self.state.selected_index {
                    Style::default().bg(Color::Rgb(30, 40, 50)).fg(colors::BRIGHT_TEXT)
                } else {
                    Style::default().fg(colors::DIM_TEXT)
                };

                let content = format!(
                    "  {:8} │ {:32} │ {:8} │ {:12} │ ¥{}",
                    &job.id.to_string()[..8.min(job.id.to_string().len())],
                    truncate(&job.task_text, 32),
                    status_label,
                    format!("{:?}", job.threat_level),
                    job.nuyen
                );

                ListItem::new(Line::from(vec![
                    Span::styled("●", Style::default().fg(status_color)),
                    Span::styled(content, style),
                ]))
            })
            .collect();

        let title = if hidden_jobs > 0 && self.state.job_filter != JobFilter::All
        {
            format!(
                " THE DECK - {} {} ({} hidden) ",
                visible_jobs, filter_label, hidden_jobs
            )
        } else {
            format!(" THE DECK - {} {}{} ", visible_jobs, filter_label, swarm_label)
        };

        let list = List::new(items)
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_CYAN))
                .title(Span::styled(
                    title,
                    Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD)
                )))
            .highlight_symbol("▶ ")
            .highlight_style(
                Style::default()
                    .bg(colors::HIGHLIGHT_BG)
                    .add_modifier(Modifier::BOLD),
            );

        let mut list_state = ListState::default();
        if !filtered_jobs.is_empty() {
            list_state.select(Some(self.state.selected_index));
        }

        f.render_stateful_widget(list, job_area, &mut list_state);
    }

    /// Draw telemetry panel (persistent execution stats)
    fn draw_telemetry_panel(&self, f: &mut Frame, area: Rect) {
        use crate::engine::telemetry::Telemetry;

        let t = &self.telemetry;
        let c = &t.counters;
        let ts = &t.timestamps;

        // Build telemetry content
        let session_duration = t.session_duration();
        let last_convoy = Telemetry::format_relative(ts.last_convoy_spawned);
        let last_job = Telemetry::format_relative(ts.last_job_completed);
        let last_commit = Telemetry::format_relative(ts.last_git_commit);
        let last_action = Telemetry::format_relative(ts.last_agent_action);

        // Row 1: Counters
        let row1 = format!(
            " Convoys: {} ({} done) │ Plans: {} │ Phases: {} │ Jobs: {} ({} failed)",
            c.convoys_spawned, c.convoys_completed, c.plans_executed, c.phases_completed,
            c.jobs_completed, c.jobs_failed
        );

        // Row 2: Mail and commands
        let row2 = format!(
            " Mail: {} sent, {} rcvd │ Commands: {} │ Refreshes: {} │ Sessions: {}",
            c.mails_sent, c.mails_received, c.commands_executed, c.manual_refreshes, c.sessions_started
        );

        // Row 3: Activity tracking
        let row3 = format!(
            " Last commit: {} │ Last action: {} │ Last convoy: {} │ Last job: {}",
            last_commit, last_action, last_convoy, last_job
        );

        // Row 4: This session
        let row4 = format!(
            " Session: {} │ {} cmds, {} jobs, {} mails │ [T] to reset telemetry",
            session_duration, t.session.session_commands, t.session.session_jobs_completed, t.session.session_mails_sent
        );

        let text = vec![
            Line::from(Span::styled(row1, Style::default().fg(colors::DIM_TEXT))),
            Line::from(Span::styled(row2, Style::default().fg(colors::DIM_TEXT))),
            Line::from(Span::styled(row3, Style::default().fg(colors::DIM_TEXT))),
            Line::from(Span::styled(row4, Style::default().fg(colors::NEON_YELLOW))),
        ];

        let storage_indicator = t.storage_mode();
        let title = format!(" TELEMETRY [{}] ", storage_indicator);
        let block = Block::default()
            .borders(Borders::ALL)
            .border_style(Style::default().fg(colors::NEON_MAGENTA))
            .title(Span::styled(
                title,
                Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD)
            ));

        let paragraph = Paragraph::new(text).block(block);
        f.render_widget(paragraph, area);
    }

    /// Draw operations view
    fn draw_ops(&self, f: &mut Frame, area: Rect) {
        let chunks = Layout::default()
            .direction(Direction::Horizontal)
            .constraints([Constraint::Percentage(60), Constraint::Percentage(40)])
            .split(area);

        self.draw_ops_list(f, chunks[0]);

        let right = Layout::default()
            .direction(Direction::Vertical)
            .constraints([
                Constraint::Percentage(25),
                Constraint::Percentage(25),
                Constraint::Percentage(25),
                Constraint::Percentage(25),
            ])
            .split(chunks[1]);

        self.draw_plan_tracker(f, right[0]);
        self.draw_active_hooks(f, right[1]);
        self.draw_convoy_status(f, right[2]);
        self.draw_merge_queue(f, right[3]);
    }

    fn draw_ops_list(&self, f: &mut Frame, area: Rect) {
        let filtered_ops = self.state.filtered_operations();
        let items: Vec<ListItem> = filtered_ops
            .iter()
            .enumerate()
            .map(|(i, op)| {
                let status_color = match op.status {
                    crate::engine::types::OperationStatus::Planning => colors::NEON_YELLOW,
                    crate::engine::types::OperationStatus::Active => colors::NEON_CYAN,
                    crate::engine::types::OperationStatus::Completed => colors::NEON_GREEN,
                    crate::engine::types::OperationStatus::Burned => colors::NEON_RED,
                    crate::engine::types::OperationStatus::OnHold => colors::DIM_TEXT,
                };

                let style = if i == self.state.selected_index {
                    Style::default().bg(Color::Rgb(30, 40, 50)).fg(colors::BRIGHT_TEXT)
                } else {
                    Style::default().fg(colors::DIM_TEXT)
                };

                let progress_bar = format_progress_bar(op.progress_percent, 20);
                let jobs_text = if op.in_progress_jobs > 0 {
                    format!("{}/{} done, {} wip", op.completed_jobs, op.total_jobs, op.in_progress_jobs)
                } else {
                    format!("{}/{} jobs", op.completed_jobs, op.total_jobs)
                };
                let content = format!(
                    "  {:12} │ {} │ {} │ ¥{}",
                    op.codename,
                    progress_bar,
                    jobs_text,
                    op.total_nuyen
                );

                let mut lines = vec![Line::from(vec![
                    Span::styled("◆", Style::default().fg(status_color)),
                    Span::styled(content, style),
                ])];

                if i == self.state.selected_index {
                    if let Some(details) = &self.state.convoy_details {
                        if details.id == op.id.to_string() {
                            let tree_lines = build_convoy_tree_lines(
                                details,
                                &self.state.gates,
                                8,
                            );
                            for line in tree_lines {
                                lines.push(line);
                            }
                        }
                    }
                }

                ListItem::new(lines)
            })
            .collect();

        let filter_label = self.state.convoy_filter.label();
        let list = List::new(items)
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_MAGENTA))
                .title(Span::styled(
                    format!(
                        " CONVOYS - {} / {} ({}) ",
                        filtered_ops.len(),
                        self.state.operations.len(),
                        filter_label
                    ),
                    Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD)
                )))
            .highlight_symbol("▶ ")
            .highlight_style(
                Style::default()
                    .bg(colors::HIGHLIGHT_BG)
                    .add_modifier(Modifier::BOLD),
            );

        let mut list_state = ListState::default();
        list_state.select(Some(self.state.selected_index));

        f.render_stateful_widget(list, area, &mut list_state);
    }

    fn draw_plan_tracker(&self, f: &mut Frame, area: Rect) {
        let mut lines = Vec::new();

        // Find first active convoy from operations
        let active_convoy = self.state.operations.iter().find(|op| {
            matches!(op.status, crate::engine::types::OperationStatus::Active)
        });

        if let Some(convoy) = active_convoy {
            lines.push(Line::from(Span::styled(
                format!(" {}", convoy.codename),
                Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
            )));
            lines.push(Line::from(Span::styled(
                format!(" Convoy: {}", &convoy.id.to_string()[..8.min(convoy.id.to_string().len())]),
                Style::default().fg(colors::DIM_TEXT),
            )));

            // Progress
            lines.push(Line::from(Span::styled(
                format!(" Progress: {:.0}%", convoy.progress_percent),
                Style::default().fg(colors::NEON_CYAN),
            )));

            // Jobs status
            lines.push(Line::from(Span::styled(
                format!(" Jobs: {}/{} complete", convoy.completed_jobs, convoy.total_jobs),
                Style::default().fg(colors::NEON_YELLOW),
            )));

            if convoy.in_progress_jobs > 0 {
                lines.push(Line::from(Span::styled(
                    format!(" In progress: {}", convoy.in_progress_jobs),
                    Style::default().fg(colors::NEON_MAGENTA),
                )));
            }

            // Status
            lines.push(Line::from(""));
            lines.push(Line::from(Span::styled(
                format!(" Status: {:?}", convoy.status),
                Style::default().fg(colors::DIM_TEXT),
            )));
        } else if !self.state.operations.is_empty() {
            // Has convoys but none active
            lines.push(Line::from(Span::styled(
                " No active convoy.",
                Style::default().fg(colors::DIM_TEXT),
            )));
            lines.push(Line::from(Span::styled(
                format!(" {} convoys total", self.state.operations.len()),
                Style::default().fg(colors::DIM_TEXT),
            )));
        } else {
            lines.push(Line::from(Span::styled(
                " No active convoys.",
                Style::default().fg(colors::DIM_TEXT),
            )));
            lines.push(Line::from(Span::styled(
                " Use /convoy or gt sling to start work.",
                Style::default().fg(colors::DIM_TEXT),
            )));
        }

        let panel = Paragraph::new(lines)
            .style(Style::default().fg(colors::BRIGHT_TEXT))
            .wrap(ratatui::widgets::Wrap { trim: false })
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_CYAN))
                .title(Span::styled(
                    " ACTIVE CONVOY ",
                    Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD),
                )));

        f.render_widget(panel, area);
    }

    fn draw_active_hooks(&self, f: &mut Frame, area: Rect) {
        let mut lines = Vec::new();
        if self.state.active_hooks.is_empty() {
            lines.push(Line::from(Span::styled(
                " No active hooks.",
                Style::default().fg(colors::DIM_TEXT),
            )));
        } else {
            for hook in &self.state.active_hooks {
                lines.push(Line::from(Span::styled(
                    format!(
                        " {} → {} ({})",
                        hook.agent,
                        &hook.bead_id[..8.min(hook.bead_id.len())],
                        hook.status
                    ),
                    Style::default().fg(colors::NEON_ORANGE),
                )));
                lines.push(Line::from(format!("  {}", truncate(&hook.title, 48))));
                lines.push(Line::from(""));
            }
        }

        let panel = Paragraph::new(lines)
            .style(Style::default().fg(colors::BRIGHT_TEXT))
            .wrap(ratatui::widgets::Wrap { trim: false })
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_ORANGE))
                .title(Span::styled(
                    " ACTIVE HOOKS ",
                    Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
                )));

        f.render_widget(panel, area);
    }

    fn draw_convoy_status(&self, f: &mut Frame, area: Rect) {
        let mut lines = Vec::new();
        let selected_id = self
            .state
            .selected_operation()
            .map(|op| op.id.to_string());

        let mut rendered_details = false;
        if let Some(details) = &self.state.convoy_details {
            if selected_id
                .as_deref()
                .map(|id| id == details.id.as_str())
                .unwrap_or(true)
            {
                lines.push(Line::from(Span::styled(
                    format!(" {}", details.title),
                    Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD),
                )));
                lines.push(Line::from(Span::styled(
                    format!(" Status: {}", details.status),
                    Style::default().fg(colors::NEON_CYAN),
                )));
                let progress_text = if details.in_progress > 0 {
                    format!(" Progress: {}/{} completed, {} in progress",
                        details.completed, details.total, details.in_progress)
                } else {
                    format!(" Progress: {}/{}", details.completed, details.total)
                };
                lines.push(Line::from(Span::styled(
                    progress_text,
                    Style::default().fg(colors::NEON_GREEN),
                )));
                let gate_count = gate_count_for_convoy(details, &self.state.gates);
                if gate_count > 0 {
                    lines.push(Line::from(Span::styled(
                        format!(" Gates waiting: {}", gate_count),
                        Style::default().fg(colors::NEON_ORANGE),
                    )));
                }
                lines.push(Line::from(""));
                lines.push(Line::from(Span::styled(
                    " Tracked Issues",
                    Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
                )));
                for issue in details.tracked.iter().take(4) {
                    let worker = issue
                        .worker
                        .as_deref()
                        .or(issue.assignee.as_deref())
                        .unwrap_or("unassigned");
                    lines.push(Line::from(format!(
                        "  {} {} ({})",
                        issue.id,
                        issue.status,
                        truncate(worker, 18)
                    )));
                }
                if details.tracked.len() > 4 {
                    lines.push(Line::from(Span::styled(
                        "  ...",
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                }
                rendered_details = true;
            }
        }

        if !rendered_details {
            if self.state.operations.is_empty() {
                lines.push(Line::from(Span::styled(
                    " No active convoys.",
                    Style::default().fg(colors::DIM_TEXT),
                )));
            } else {
                let filtered_ops = self.state.filtered_operations();
                for op in filtered_ops.iter().take(5) {
                    let progress_bar = format_progress_bar(op.progress_percent, 14);
                    lines.push(Line::from(Span::styled(
                        format!(" {} {}", op.codename, progress_bar),
                        Style::default().fg(colors::NEON_MAGENTA),
                    )));
                    lines.push(Line::from(Span::styled(
                        format!("  {}/{} jobs", op.completed_jobs, op.total_jobs),
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                    lines.push(Line::from(""));
                }
                if let Some(op) = self.state.selected_operation() {
                    lines.push(Line::from(Span::styled(
                        format!(" Enter for convoy {}", op.id),
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                }
            }
        }

        let panel = Paragraph::new(lines)
            .style(Style::default().fg(colors::BRIGHT_TEXT))
            .wrap(ratatui::widgets::Wrap { trim: false })
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_MAGENTA))
                .title(Span::styled(
                    " CONVOY STATUS ",
                    Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD),
                )));

        f.render_widget(panel, area);
    }

    fn draw_merge_queue(&self, f: &mut Frame, area: Rect) {
        let mut lines = Vec::new();
        if let Some(refinery) = &self.state.refinery_status {
            lines.push(Line::from(Span::styled(
                format!(" State: {}", refinery.state),
                Style::default().fg(colors::NEON_GREEN),
            )));
            if let Some(queue_len) = refinery.queue_len {
                lines.push(Line::from(format!(" Queue: {}", queue_len)));
            }
            if let Some(current) = refinery.current.as_ref() {
                lines.push(Line::from(format!(
                    " Current: {}",
                    truncate(current, 24)
                )));
            }
            if let Some(error) = refinery.error.as_ref() {
                lines.push(Line::from(Span::styled(
                    format!(" Err: {}", truncate(error, 26)),
                    Style::default().fg(colors::NEON_RED),
                )));
            }
        } else {
            lines.push(Line::from(Span::styled(
                " Refinery: unknown",
                Style::default().fg(colors::DIM_TEXT),
            )));
        }

        if !self.state.merge_queue.is_empty() {
            lines.push(Line::from(" MQ:"));
            for item in self.state.merge_queue.iter().take(2) {
                let label = format!(" {} {}", item.id, item.status);
                lines.push(Line::from(truncate(&label, 30)));
            }
        }

        if !self.state.gates.is_empty() {
            lines.push(Line::from(" Gates:"));
            for gate in self.state.gates.iter().take(2) {
                let label = format!(" {} {}", gate.id, gate.status);
                lines.push(Line::from(truncate(&label, 30)));
            }
        }

        let panel = Paragraph::new(lines)
            .style(Style::default().fg(colors::BRIGHT_TEXT))
            .wrap(ratatui::widgets::Wrap { trim: false })
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_MAGENTA))
                .title(Span::styled(
                    " REFINERY / MQ ",
                    Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD),
                )));

        f.render_widget(panel, area);
    }

    fn draw_hooks(&self, f: &mut Frame, area: Rect) {
        let items: Vec<ListItem> = self
            .state
            .active_hooks
            .iter()
            .map(|hook| {
                let (lifecycle_label, lifecycle_color) = hook_lifecycle_label(&hook.status);
                let header = Line::from(vec![
                    Span::styled(
                        format!("{} ", hook.agent),
                        Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
                    ),
                    Span::styled(
                        format!("[{}]", lifecycle_label),
                        Style::default().fg(lifecycle_color),
                    ),
                ]);
                let title = Line::from(truncate(&hook.title, 60));
                let mut meta = format!(
                    "{} · {}",
                    hook.bead_id,
                    hook.updated_at.clone().unwrap_or_else(|| "unknown".to_string())
                );
                if hook.stale {
                    meta.push_str(" · STALE");
                }
                let meta = Line::from(Span::styled(
                    meta,
                    if hook.stale {
                        Style::default().fg(colors::NEON_RED)
                    } else {
                        Style::default().fg(colors::DIM_TEXT)
                    },
                ));
                ListItem::new(vec![header, title, meta])
            })
            .collect();

        let mut list_state = ListState::default();
        list_state.select(Some(self.state.selected_index));

        let list = List::new(items)
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_GREEN))
                .title(Span::styled(
                    format!(" HOOKS - {} active ", self.state.active_hooks.len()),
                    Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD)
                )))
            .highlight_symbol("▶ ")
            .highlight_style(
                Style::default()
                    .bg(colors::HIGHLIGHT_BG)
                    .add_modifier(Modifier::BOLD),
            );

        f.render_stateful_widget(list, area, &mut list_state);
    }

    fn draw_mail(&self, f: &mut Frame, area: Rect) {
        let unread = self
            .state
            .mail_inbox
            .iter()
            .filter(|msg| msg.unread)
            .count();

        let items: Vec<ListItem> = self
            .state
            .mail_inbox
            .iter()
            .map(|msg| {
                let subject_style = if msg.unread {
                    Style::default()
                        .fg(colors::NEON_ORANGE)
                        .add_modifier(Modifier::BOLD)
                } else {
                    Style::default().fg(colors::BRIGHT_TEXT)
                };
                let header = Line::from(vec![
                    Span::styled(msg.subject.clone(), subject_style),
                    Span::raw(" "),
                    Span::styled(
                        msg.from.clone().unwrap_or_else(|| "unknown".to_string()),
                        Style::default().fg(colors::NEON_CYAN),
                    ),
                ]);
                let preview = Line::from(truncate(&msg.preview, 80));
                let meta = Line::from(format!(
                    "{} · {}",
                    msg.id,
                    msg.created_at.clone().unwrap_or_else(|| "unknown".to_string())
                ));
                ListItem::new(vec![header, preview, meta])
            })
            .collect();

        let mut list_state = ListState::default();
        list_state.select(Some(self.state.selected_index));

        let list = List::new(items)
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_ORANGE))
                .title(Span::styled(
                    format!(
                        " MAIL - {} messages ({} unread) ",
                        self.state.mail_inbox.len(),
                        unread
                    ),
                    Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
                )))
            .highlight_symbol("▶ ")
            .highlight_style(
                Style::default()
                    .bg(colors::HIGHLIGHT_BG)
                    .add_modifier(Modifier::BOLD),
            );

        f.render_stateful_widget(list, area, &mut list_state);
    }

    fn draw_formulas(&self, f: &mut Frame, area: Rect) {
        let chunks = Layout::default()
            .direction(Direction::Horizontal)
            .constraints([Constraint::Percentage(60), Constraint::Percentage(40)])
            .split(area);

        self.draw_formula_list(f, chunks[0]);
        self.draw_molecule_panel(f, chunks[1]);
    }

    fn draw_formula_list(&self, f: &mut Frame, area: Rect) {
        if self.state.formula_catalog.is_empty() {
            let panel = Paragraph::new(" No formulas found.")
                .style(Style::default().fg(colors::DIM_TEXT))
                .block(Block::default()
                    .borders(Borders::ALL)
                    .border_style(Style::default().fg(colors::NEON_CYAN))
                    .title(Span::styled(
                        " FORMULAS ",
                        Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD),
                    )));
            f.render_widget(panel, area);
            return;
        }

        let items: Vec<ListItem> = self
            .state
            .formula_catalog
            .iter()
            .map(|formula| {
                let header = Line::from(Span::styled(
                    format!(" {}", formula.name),
                    Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD),
                ));
                let mut lines = vec![header];
                if let Some(path) = formula.path.as_ref() {
                    lines.push(Line::from(Span::styled(
                        truncate(path, 80),
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                }
                if let Some(desc) = formula.description.as_ref() {
                    lines.push(Line::from(truncate(desc, 90)));
                }
                ListItem::new(lines)
            })
            .collect();

        let mut list_state = ListState::default();
        list_state.select(Some(self.state.selected_index));

        let list = List::new(items)
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_CYAN))
                .title(Span::styled(
                    format!(" FORMULAS - {} ", self.state.formula_catalog.len()),
                    Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD),
                )))
            .highlight_symbol("▶ ")
            .highlight_style(
                Style::default()
                    .bg(colors::HIGHLIGHT_BG)
                    .add_modifier(Modifier::BOLD),
            );

        f.render_stateful_widget(list, area, &mut list_state);
    }

    fn draw_molecule_panel(&self, f: &mut Frame, area: Rect) {
        if self.state.molecules.is_empty() {
            let panel = Paragraph::new(" No molecule runs.")
                .style(Style::default().fg(colors::DIM_TEXT))
                .block(Block::default()
                    .borders(Borders::ALL)
                    .border_style(Style::default().fg(colors::NEON_MAGENTA))
                    .title(Span::styled(
                        " MOLECULES ",
                        Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD),
                    )));
            f.render_widget(panel, area);
            return;
        }

        let mut lines: Vec<Line> = Vec::new();
        for mol in self.state.molecules.iter().take(8) {
            let formula = mol
                .formula
                .as_ref()
                .map(|f| truncate(f, 18))
                .unwrap_or_else(|| "unknown".to_string());
            let status = truncate(&mol.status, 10);
            let progress = mol.percent.unwrap_or(0) as f32;
            let bar = format_progress_bar(progress, 12);
            let header = format!(
                " {} {} {}",
                &mol.id[..8.min(mol.id.len())],
                formula,
                status
            );
            lines.push(Line::from(Span::styled(
                header,
                Style::default().fg(colors::NEON_MAGENTA),
            )));
            lines.push(Line::from(Span::styled(
                format!("  {}", bar),
                Style::default().fg(colors::DIM_TEXT),
            )));
            if let (Some(step), Some(total)) = (mol.step, mol.total_steps) {
                lines.push(Line::from(Span::styled(
                    format!("  step {}/{}", step, total),
                    Style::default().fg(colors::DIM_TEXT),
                )));
            }
            lines.push(Line::from(""));
        }

        let panel = Paragraph::new(lines)
            .style(Style::default().fg(colors::BRIGHT_TEXT))
            .wrap(ratatui::widgets::Wrap { trim: false })
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_MAGENTA))
                .title(Span::styled(
                    format!(" MOLECULES - {} ", self.state.molecules.len()),
                    Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD),
                )));

        f.render_widget(panel, area);
    }

    /// Draw runners view
    fn draw_runners(&self, f: &mut Frame, area: Rect) {
        let items: Vec<ListItem> = self.state.runners
            .iter()
            .enumerate()
            .map(|(i, runner)| {
                let status_color = if runner.status.starts_with("available") || runner.status.starts_with("idle") {
                    colors::NEON_GREEN
                } else if runner.status.starts_with("busy") || runner.status.starts_with("running") {
                    colors::NEON_CYAN
                } else {
                    colors::DIM_TEXT
                };

                let style = if i == self.state.selected_index {
                    Style::default().bg(Color::Rgb(30, 40, 50)).fg(colors::BRIGHT_TEXT)
                } else {
                    Style::default().fg(colors::DIM_TEXT)
                };

                let provider_icon = match runner.provider.as_str() {
                    "claude" => "🔮",
                    "codex" => "📟",
                    "mayor" => "M",
                    "coordinator" => "M",
                    "deacon" => "D",
                    "health-check" => "D",
                    "witness" => "W",
                    "refinery" => "F",
                    "polecat" => "P",
                    "crew" => "C",
                    "dog" | "boot" => "B",
                    _ => "🤖",
                };

                let content = format!(
                    " {} {:12} │ {:10} │ {} jobs done",
                    provider_icon,
                    runner.callsign,
                    runner.status,
                    runner.completed_jobs
                );

                ListItem::new(Line::from(vec![
                    Span::styled("▶", Style::default().fg(status_color)),
                    Span::styled(content, style),
                ]))
            })
            .collect();

        let online = self.state.runners.iter().filter(|r| !r.status.starts_with("offline")).count();
        let list = List::new(items)
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_GREEN))
                .title(Span::styled(
                    format!(" RUNNERS - {}/{} online ", online, self.state.runners.len()),
                    Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD)
                )))
            .highlight_symbol("▶ ")
            .highlight_style(
                Style::default()
                    .bg(colors::HIGHLIGHT_BG)
                    .add_modifier(Modifier::BOLD),
            );

        let mut list_state = ListState::default();
        list_state.select(Some(self.state.selected_index));

        f.render_stateful_widget(list, area, &mut list_state);
    }

    /// Draw feed/chatter view
    fn draw_feed(&self, f: &mut Frame, area: Rect) {
        let mut items: Vec<ListItem> = Vec::new();
        let scope = self.state.activity_scope.as_ref().map(|s| s.to_lowercase());
        let filtered: Vec<_> = self
            .state
            .activity_events
            .iter()
            .filter(|event| {
                if !self.state.activity_filter.matches(event) {
                    return false;
                }
                if let Some(scope) = scope.as_ref() {
                    let issue_match = event.issue_id.to_lowercase().contains(scope);
                    let actor_match = event.actor.to_lowercase().contains(scope);
                    let msg_match = event.message.to_lowercase().contains(scope);
                    return issue_match || actor_match || msg_match;
                }
                true
            })
            .collect();

        if !filtered.is_empty() {
            for event in filtered.iter().rev() {
                let color = match event.kind.as_str() {
                    "create" => colors::NEON_GREEN,
                    "update" => colors::NEON_YELLOW,
                    "delete" => colors::NEON_RED,
                    "comment" => colors::NEON_CYAN,
                    _ => colors::DIM_TEXT,
                };
                let timestamp = format_activity_timestamp(&event.timestamp);
                let timestamp = if timestamp.is_empty() {
                    String::new()
                } else {
                    format!("{} ", timestamp)
                };
                let text = format!(
                    "{}{} {}",
                    timestamp,
                    if event.symbol.is_empty() {
                        "•"
                    } else {
                        event.symbol.as_str()
                    },
                    truncate(&event.message, 120)
                );
                items.push(ListItem::new(Line::from(Span::styled(
                    text,
                    Style::default().fg(color),
                ))));
            }
        } else if !self.state.activity_events.is_empty() {
            let scope_label = scope
                .as_ref()
                .map(|s| format!(" scope '{}'", s))
                .unwrap_or_default();
            items.push(ListItem::new(Line::from(Span::styled(
                format!(
                    "No activity for filter '{}'{}. Press f to cycle.",
                    self.state.activity_filter.label(),
                    scope_label
                ),
                Style::default().fg(colors::DIM_TEXT),
            ))));
        } else {
            items = self
                .state
                .feed
                .iter()
                .rev()
                .map(|msg| {
                    let (color, text) = match msg {
                        FeedMessage::System(s) => (colors::NEON_CYAN, format!("[SYS] {}", s)),
                        FeedMessage::JobUpdate { job_id, message } => {
                            (colors::NEON_YELLOW, format!("[JOB:{}] {}", &job_id[..8.min(job_id.len())], message))
                        }
                        FeedMessage::RunnerUpdate { runner_id, message } => {
                            (colors::NEON_MAGENTA, format!("[RUN:{}] {}", &runner_id[..8.min(runner_id.len())], message))
                        }
                        FeedMessage::Error(s) => (colors::NEON_RED, format!("[ERR] {}", s)),
                        FeedMessage::Success(s) => (colors::NEON_GREEN, format!("[OK!] {}", s)),
                    };
                    ListItem::new(Line::from(Span::styled(text, Style::default().fg(color))))
                })
                .collect();
        }

        let scope_label = self
            .state
            .activity_scope
            .as_ref()
            .map(|s| format!(" │ scope: {}", truncate(s, 18)))
            .unwrap_or_default();
        let title = format!(
            " ACTIVITY - {} events (filter: {}{}) ",
            filtered.len(),
            self.state.activity_filter.label(),
            scope_label
        );
        let list = List::new(items).block(
            Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_YELLOW))
                .title(Span::styled(
                    title,
                    Style::default()
                        .fg(colors::NEON_YELLOW)
                        .add_modifier(Modifier::BOLD),
                )),
        );

        f.render_widget(list, area);
    }

    fn append_town_log(&mut self, lines: Vec<String>) {
        if lines.is_empty() {
            return;
        }

        let mut start_index = 0usize;
        if let Some(last_line) = self.state.last_town_log_line.as_ref() {
            if let Some(pos) = lines.iter().position(|line| line == last_line) {
                start_index = pos + 1;
            }
        }
        if start_index == 0 && self.state.last_town_log_line.is_some() {
            start_index = lines.len().saturating_sub(10);
        }

        for line in lines.iter().skip(start_index) {
            let display = if line.len() > 180 {
                format!("{}...", &line[..177])
            } else {
                line.clone()
            };
            self.state
                .add_feed(FeedMessage::System(format!("[GT] {}", display)));
        }

        self.state.last_town_log_line = lines.last().cloned();
    }

    fn append_mayor_output(&mut self, lines: Vec<String>) {
        if lines.is_empty() {
            return;
        }

        let mut start_index = 0usize;
        if let Some(last_line) = self.state.last_mayor_output_line.as_ref() {
            if let Some(pos) = lines.iter().position(|line| line == last_line) {
                start_index = pos + 1;
            }
        }

        if start_index == 0 && self.state.last_mayor_output_line.is_some() {
            return;
        }

        let mut completed_jobs: HashSet<String> = HashSet::new();

        let job_id = self
            .state
            .mayor_prompt
            .as_ref()
            .map(|prompt| prompt.job_id.clone())
            .or_else(|| {
                self.state
                    .job_board
                    .iter()
                    .find(|job| self.state.job_waiting_for_input(job))
                    .map(|job| job.id.to_string())
            })
            .unwrap_or_else(|| "mayor".to_string());

        for line in lines.iter().skip(start_index) {
            let trimmed = line.trim();
            if trimmed.is_empty() {
                continue;
            }
            if let Some(completed_job_id) = Self::extract_completed_job_id(trimmed) {
                completed_jobs.insert(completed_job_id);
            }
            self.state.add_feed(FeedMessage::System(format!("[MAYOR] {}", trimmed)));
            self.state.push_mayor_console_line(trimmed.to_string(), Some(job_id.clone()));
            self.state.append_to_transcript(
                &format!("mayor:{}", job_id),
                "mayor",
                "Mayor conversation",
                super::state::TranscriptSource::Stdout,
                trimmed.to_string(),
            );
        }

        if !completed_jobs.is_empty() {
            self.close_completed_jobs(completed_jobs);
        }

        self.state.last_mayor_output_line = lines.last().cloned();
    }

    fn close_completed_jobs(&mut self, job_ids: HashSet<String>) {
        let Some(gastown) = &self.gastown else {
            return;
        };

        let mut closed_any = false;
        for job_id in job_ids {
            match gastown.close_job(&job_id) {
                Ok(_) => {
                    closed_any = true;
                    self.state.add_feed(FeedMessage::Success(format!(
                        "Marked {} complete.",
                        job_id
                    )));
                }
                Err(err) => {
                    self.state.add_feed(FeedMessage::Error(format!(
                        "Failed to close {}: {}",
                        job_id, err
                    )));
                }
            }
        }

        if closed_any {
            self.refresh_data(true);
        }
    }

    fn maybe_auto_ack_permissions(&mut self, lines: &[String]) {
        let Some(gastown) = &self.gastown else {
            return;
        };
        let mut signature: Option<String> = None;
        for line in lines {
            let lower = line.to_lowercase();
            if lower.contains("bypass permissions on") || lower.contains("bypass permissions") {
                signature = Some(line.trim().to_string());
                break;
            }
        }

        let Some(signature) = signature else {
            return;
        };

        if self
            .state
            .last_permission_prompt_signature
            .as_deref()
            == Some(signature.as_str())
        {
            return;
        }
        self.state.last_permission_prompt_signature = Some(signature.clone());

        if gastown.mayor_ack_permissions().is_ok() {
            self.state
                .push_mayor_console_line("~ auto-acknowledged permissions prompt".to_string(), None);
        } else {
            self.state.push_mayor_console_line(format!(
                "! failed to auto-ack permissions prompt: {}",
                signature
            ), None);
        }
    }

    fn extract_completed_job_id(line: &str) -> Option<String> {
        let trimmed = line
            .trim()
            .trim_start_matches('⏺')
            .trim_start_matches('•')
            .trim();

        if let Some(rest) = trimmed.strip_prefix("Bead ") {
            if let Some((id, _)) = rest.split_once(" complete") {
                let id = id.trim().trim_end_matches('.');
                if !id.is_empty() {
                    return Some(id.to_string());
                }
            }
        }

        if let Some(rest) = trimmed.strip_prefix("Work Complete:") {
            if let Some(id) = rest.trim().split_whitespace().next() {
                if !id.is_empty() {
                    return Some(id.to_string());
                }
            }
        }

        None
    }

    /// Draw transcripts view (full agent conversations)
    fn draw_transcripts(&self, f: &mut Frame, area: Rect) {
        use super::state::TranscriptSource;

        // Split into left (transcript list) and right (transcript content)
        let chunks = Layout::default()
            .direction(Direction::Horizontal)
            .constraints([
                Constraint::Percentage(30),  // Transcript list
                Constraint::Percentage(70),  // Transcript content
            ])
            .split(area);

        // Left panel: list of transcripts
        let items: Vec<ListItem> = self.state.transcripts
            .iter()
            .enumerate()
            .rev()  // Most recent first
            .map(|(i, transcript)| {
                let is_selected = i == self.state.selected_transcript;
                let status_icon = if transcript.is_active {
                    "▶"
                } else if transcript.exit_code == Some(0) {
                    "✓"
                } else {
                    "✗"
                };

                let status_color = if transcript.is_active {
                    colors::NEON_CYAN
                } else if transcript.exit_code == Some(0) {
                    colors::NEON_GREEN
                } else {
                    colors::NEON_RED
                };

                let style = if is_selected {
                    Style::default().bg(Color::Rgb(30, 40, 50)).fg(colors::BRIGHT_TEXT)
                } else {
                    Style::default().fg(colors::DIM_TEXT)
                };

                let job_id_short = &transcript.job_id[..8.min(transcript.job_id.len())];
                let content = format!(
                    " {} │ {} │ {}",
                    job_id_short,
                    transcript.provider,
                    transcript.duration_str()
                );

                ListItem::new(Line::from(vec![
                    Span::styled(format!("{} ", status_icon), Style::default().fg(status_color)),
                    Span::styled(content, style),
                ]))
            })
            .collect();

        let list = List::new(items)
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_MAGENTA))
                .title(Span::styled(
                    format!(" TRANSCRIPTS ({}) ", self.state.transcripts.len()),
                    Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD)
                )));

        f.render_widget(list, chunks[0]);

        // Right panel: selected transcript content
        if let Some(transcript) = self.state.selected_transcript() {
            // Build content lines
            let visible_height = (chunks[1].height as usize).saturating_sub(2);  // Account for border
            let total_lines = transcript.lines.len();
            let scroll = self.state.transcript_scroll;

            let lines: Vec<Line> = transcript.lines
                .iter()
                .skip(scroll)
                .take(visible_height)
                .map(|line| {
                    let (prefix, color) = match line.source {
                        TranscriptSource::Stdout => ("│ ", colors::BRIGHT_TEXT),
                        TranscriptSource::Stderr => ("│!", colors::NEON_RED),
                        TranscriptSource::System => ("│S ", colors::NEON_CYAN),
                        TranscriptSource::Prompt => ("│> ", colors::NEON_YELLOW),
                    };

                    // Truncate long lines for display (char-safe)
                    let max_width = (chunks[1].width as usize).saturating_sub(6);
                    let content = truncate(&line.content, max_width);

                    Line::from(vec![
                        Span::styled(prefix, Style::default().fg(color)),
                        Span::styled(content, Style::default().fg(color)),
                    ])
                })
                .collect();

            // Build title with scroll info
            let scroll_info = if total_lines > visible_height {
                format!(" [{}-{}/{}] ", scroll + 1, (scroll + visible_height).min(total_lines), total_lines)
            } else {
                String::new()
            };

            let title = format!(
                " {} │ {} │ {} lines{}",
                &transcript.job_id[..8.min(transcript.job_id.len())],
                transcript.provider,
                transcript.line_count(),
                scroll_info
            );

            let content_block = Paragraph::new(lines)
                .block(Block::default()
                    .borders(Borders::ALL)
                    .border_style(Style::default().fg(colors::NEON_CYAN))
                    .title(Span::styled(
                        title,
                        Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD)
                    )));

            f.render_widget(content_block, chunks[1]);
        } else {
            // No transcript selected
            let empty = Paragraph::new("\n\n  No transcripts yet.\n\n  Run a job with / to see agent conversations here.\n\n  Use ← → or h/l to switch between transcripts.\n  Use ↑ ↓ or j/k to scroll within a transcript.")
                .style(Style::default().fg(colors::DIM_TEXT))
                .block(Block::default()
                    .borders(Borders::ALL)
                    .border_style(Style::default().fg(colors::DIM_TEXT))
                    .title(Span::styled(
                        " TRANSCRIPT ",
                        Style::default().fg(colors::DIM_TEXT)
                    )));

            f.render_widget(empty, chunks[1]);
        }
    }

    /// Draw footer with stats and status
    fn draw_footer(&self, f: &mut Frame, area: Rect) {
        let stats = &self.state.stats;
        let status = self.state.status_message.as_deref().unwrap_or("Ready");
        let status = if self.gastown.is_some() {
            format!("{} | GASTOWN MODE", status)
        } else {
            status.to_string()
        };

        // Generate maintenance hints if cleanup needed
        let maint_hint = if let Some(ref maint) = self.state.maintenance_status {
            if maint.needs_attention() {
                let mut hints = Vec::new();
                // Check town status
                if let Some(ref town) = maint.town_status {
                    if town.stale_molecules > 0 {
                        hints.push("bd mol stale".to_string());
                    }
                    if town.tombstones > 10 {
                        hints.push("bd admin compact --purge-tombstones".to_string());
                    }
                    if town.duplicates > 0 {
                        hints.push("bd duplicates".to_string());
                    }
                    if town.orphaned_deps > 0 {
                        hints.push("bd repair".to_string());
                    }
                }
                // Check rig statuses
                for rig in &maint.rig_statuses {
                    if rig.needs_attention() {
                        if let Some(warning) = rig.warning_summary() {
                            hints.push(format!("{}: {}", rig.name, warning));
                        }
                    }
                }
                if !hints.is_empty() {
                    format!(" │ Run: {}", hints.join(", "))
                } else {
                    String::new()
                }
            } else {
                String::new()
            }
        } else {
            String::new()
        };

        let left = format!(
            " ¥{} earned │ {} runners │ {} queued │ {} running ",
            stats.total_nuyen,
            stats.runners_online,
            stats.jobs_queued,
            stats.jobs_running
        );

        let err_banner = if self.state.last_error.is_some() {
            " │ ERR"
        } else {
            ""
        };
        let right = format!(" {}{}{} │ ? for help ", status, err_banner, maint_hint);

        let footer_text = format!("{:width$}{}", left, right, width = (area.width as usize).saturating_sub(right.len()));

        let footer = Paragraph::new(footer_text)
            .style(Style::default().fg(colors::DIM_TEXT))
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::DIM_TEXT)));

        f.render_widget(footer, area);
    }

    /// Draw a modal dialog
    fn draw_modal(&self, f: &mut Frame, modal: &Modal) {
        match modal {
            Modal::Help => {
                let area = centered_rect(70, 70, f.area());
                f.render_widget(Clear, area);

                let outer = Block::default()
                    .borders(Borders::ALL)
                    .title(" HELP ")
                    .border_style(Style::default().fg(colors::NEON_MAGENTA))
                    .style(Style::default().bg(colors::DARKER_BG));
                f.render_widget(outer, area);

                let inner = area.inner(Margin { vertical: 1, horizontal: 2 });
                let columns = Layout::default()
                    .direction(Direction::Horizontal)
                    .constraints([Constraint::Percentage(50), Constraint::Percentage(50)])
                    .split(inner);

                let help = get_help_content(self.state.active_view);

                let left_text = help.left_lines.join("\n");
                let right_text = help.right_lines.join("\n");

                let left_max = help
                    .left_lines
                    .len()
                    .saturating_sub(columns[0].height as usize);
                let right_max = help
                    .right_lines
                    .len()
                    .saturating_sub(columns[1].height as usize);

                let left_scroll = self.state.help_scroll_left.min(left_max) as u16;
                let right_scroll = self.state.help_scroll_right.min(right_max) as u16;

                let left_active = self.state.help_focus == super::state::HelpPane::Left;
                let right_active = self.state.help_focus == super::state::HelpPane::Right;

                let left_block = Block::default()
                    .borders(Borders::ALL)
                    .title(help.left_title)
                    .border_style(Style::default().fg(if left_active {
                        colors::NEON_CYAN
                    } else {
                        colors::NEON_MAGENTA
                    }))
                    .style(Style::default().bg(colors::DARK_BG));

                let right_block = Block::default()
                    .borders(Borders::ALL)
                    .title(help.right_title)
                    .border_style(Style::default().fg(if right_active {
                        colors::NEON_CYAN
                    } else {
                        colors::NEON_MAGENTA
                    }))
                    .style(Style::default().bg(colors::DARK_BG));

                let left = Paragraph::new(left_text)
                    .style(Style::default().fg(colors::NEON_CYAN))
                    .block(left_block)
                    .wrap(Wrap { trim: false })
                    .scroll((left_scroll, 0));
                f.render_widget(left, columns[0]);

                let right = Paragraph::new(right_text)
                    .style(Style::default().fg(colors::NEON_CYAN))
                    .block(right_block)
                    .wrap(Wrap { trim: false })
                    .scroll((right_scroll, 0));
                f.render_widget(right, columns[1]);
            }
            Modal::ConfirmQuit => {
                let small_area = centered_rect(40, 20, f.area());
                f.render_widget(Clear, small_area);
                f.render_widget(
                    Block::default().style(Style::default().bg(colors::DARKER_BG)),
                    small_area,
                );
                let quit = Paragraph::new("\n\n  Jack out of the Matrix? (y/n)\n")
                    .style(Style::default().fg(colors::NEON_YELLOW))
                    .block(Block::default()
                        .borders(Borders::ALL)
                        .border_style(Style::default().fg(colors::NEON_RED))
                        .title(" CONFIRM JACK OUT ")
                        .style(Style::default().bg(colors::DARK_BG)));
                f.render_widget(quit, small_area);
            }
            Modal::ConfirmTelemetryReset => {
                let small_area = centered_rect(50, 20, f.area());
                f.render_widget(Clear, small_area);
                f.render_widget(
                    Block::default().style(Style::default().bg(colors::DARKER_BG)),
                    small_area,
                );
                let reset = Paragraph::new("\n\n  Wipe all telemetry counters? (y/n)\n\n  This clears session and cumulative stats.\n")
                    .style(Style::default().fg(colors::NEON_YELLOW))
                    .block(Block::default()
                        .borders(Borders::ALL)
                        .border_style(Style::default().fg(colors::NEON_MAGENTA))
                        .title(" RESET TELEMETRY ")
                        .style(Style::default().bg(colors::DARK_BG)));
                f.render_widget(reset, small_area);
            }
            Modal::NewOperation => {
                let small_area = centered_rect(50, 25, f.area());
                f.render_widget(Clear, small_area);
                f.render_widget(
                    Block::default().style(Style::default().bg(colors::DARKER_BG)),
                    small_area,
                );
                let dialog = Paragraph::new("\n  New operation coming soon...\n\n  Press ESC to close")
                    .style(Style::default().fg(colors::NEON_GREEN))
                    .block(Block::default()
                        .borders(Borders::ALL)
                        .border_style(Style::default().fg(colors::NEON_GREEN))
                        .title(" NEW OPERATION ")
                        .style(Style::default().bg(colors::DARK_BG)));
                f.render_widget(dialog, small_area);
            }
            Modal::JobDetails(job_id) => {
                let area = centered_rect(60, 60, f.area());
                f.render_widget(Clear, area);
                f.render_widget(
                    Block::default().style(Style::default().bg(colors::DARKER_BG)),
                    area,
                );
                let mut lines: Vec<Line> = Vec::new();
                if let Some(details) = &self.state.job_details {
                    lines.push(Line::from(Span::styled(
                        format!(" {}", details.title),
                        Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
                    )));
                    lines.push(Line::from(Span::styled(
                        format!(" Job ID: {}", details.id),
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                    lines.push(Line::from(Span::styled(
                        format!(" Status: {}", details.status),
                        Style::default().fg(colors::NEON_CYAN),
                    )));

                    if let Some(assignee) = &details.assignee {
                        lines.push(Line::from(Span::styled(
                            format!(" Runner: {}", assignee),
                            Style::default().fg(colors::NEON_CYAN),
                        )));
                    }

                    if !details.labels.is_empty() {
                        lines.push(Line::from(Span::styled(
                            format!(" Labels: {}", details.labels.join(", ")),
                            Style::default().fg(colors::DIM_TEXT),
                        )));
                    }

                    if let Some(updated) = details.updated_at.as_ref() {
                        lines.push(Line::from(Span::styled(
                            format!(" Updated: {}", updated),
                            Style::default().fg(colors::DIM_TEXT),
                        )));
                    }

                    if let Some(closed) = details.closed_at.as_ref() {
                        lines.push(Line::from(Span::styled(
                            format!(" Closed: {}", closed),
                            Style::default().fg(colors::DIM_TEXT),
                        )));
                    }

                    lines.push(Line::from(""));
                    lines.push(Line::from(Span::styled(
                        " Synopsis",
                        Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD),
                    )));
                    let synopsis = details
                        .synopsis
                        .as_ref()
                        .map(|s| s.as_str())
                        .unwrap_or("No synopsis recorded.");
                    lines.push(Line::from(synopsis.to_string()));

                    if !details.artifacts.is_empty() {
                        lines.push(Line::from(""));
                        lines.push(Line::from(Span::styled(
                            " Artifacts",
                            Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD),
                        )));
                        for artifact in &details.artifacts {
                            lines.push(Line::from(format!("  - {}", artifact)));
                        }
                    }

                    if !self.state.job_details_files.is_empty() {
                        lines.push(Line::from(""));
                        lines.push(Line::from(Span::styled(
                            " Files (workspace)",
                            Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD),
                        )));
                        for file in self.state.job_details_files.iter().take(12) {
                            lines.push(Line::from(format!("  - {}", file)));
                        }
                        if self.state.job_details_files.len() > 12 {
                            lines.push(Line::from(Span::styled(
                                "  ...",
                                Style::default().fg(colors::DIM_TEXT),
                            )));
                        }
                    }

                    if let Some(workflow) = &self.state.job_details_workflow {
                        if !workflow.is_empty() {
                            lines.push(Line::from(""));
                            lines.push(Line::from(Span::styled(
                                " Workflow progress",
                                Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
                            )));
                            for line in workflow.iter().take(12) {
                                lines.push(Line::from(line.clone()));
                            }
                            if workflow.len() > 12 {
                                lines.push(Line::from(Span::styled(
                                    "  ...",
                                    Style::default().fg(colors::DIM_TEXT),
                                )));
                            }
                        }
                    }
                } else {
                    lines.push(Line::from(Span::styled(
                        format!(" Job ID: {}", job_id),
                        Style::default().fg(colors::NEON_CYAN),
                    )));
                    lines.push(Line::from(Span::styled(
                        " No details available.",
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                }

                lines.push(Line::from(""));
                lines.push(Line::from(Span::styled(
                    " Press ESC to close",
                    Style::default().fg(colors::DIM_TEXT),
                )));

                let dialog = Paragraph::new(lines)
                    .style(Style::default().fg(colors::NEON_CYAN))
                    .wrap(ratatui::widgets::Wrap { trim: false })
                    .block(Block::default()
                        .borders(Borders::ALL)
                        .border_style(Style::default().fg(colors::NEON_CYAN))
                        .title(" JOB DETAILS ")
                        .style(Style::default().bg(colors::DARK_BG)));
                f.render_widget(dialog, area);
            }
            Modal::ConvoyDetails(convoy_id) => {
                let area = centered_rect(70, 70, f.area());
                f.render_widget(Clear, area);
                f.render_widget(
                    Block::default().style(Style::default().bg(colors::DARKER_BG)),
                    area,
                );

                let mut lines: Vec<Line> = Vec::new();
                if let Some(details) = &self.state.convoy_details {
                    lines.push(Line::from(Span::styled(
                        format!(" {}", details.title),
                        Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
                    )));
                    lines.push(Line::from(Span::styled(
                        format!(" Convoy ID: {}", details.id),
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                    lines.push(Line::from(Span::styled(
                        format!(" Status: {}", details.status),
                        Style::default().fg(colors::NEON_CYAN),
                    )));
                    let progress_text = if details.in_progress > 0 {
                        format!(" Progress: {}/{} completed, {} in progress",
                            details.completed, details.total, details.in_progress)
                    } else {
                        format!(" Progress: {}/{}", details.completed, details.total)
                    };
                    lines.push(Line::from(Span::styled(
                        progress_text,
                        Style::default().fg(colors::NEON_MAGENTA),
                    )));
                    lines.push(Line::from(""));
                    lines.push(Line::from(Span::styled(
                        " Tracked Issues",
                        Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
                    )));
                    let tree_lines = build_convoy_tree_lines(details, &self.state.gates, 24);
                    if tree_lines.is_empty() {
                        lines.push(Line::from(Span::styled(
                            "  No tracked issues found.",
                            Style::default().fg(colors::DIM_TEXT),
                        )));
                    } else {
                        lines.extend(tree_lines);
                        if details.tracked.len() > 24 {
                            lines.push(Line::from(Span::styled(
                                "  ...",
                                Style::default().fg(colors::DIM_TEXT),
                            )));
                        }
                    }
                    if !self.state.gates.is_empty() {
                        lines.push(Line::from(""));
                        lines.push(Line::from(Span::styled(
                            " Gates",
                            Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
                        )));
                        for gate in self.state.gates.iter().take(6) {
                            let label = format!("  {} {}", gate.id, gate.status);
                            lines.push(Line::from(truncate(&label, 60)));
                        }
                    }
                } else {
                    lines.push(Line::from(Span::styled(
                        format!(" Convoy ID: {}", convoy_id),
                        Style::default().fg(colors::NEON_CYAN),
                    )));
                    lines.push(Line::from(Span::styled(
                        " No convoy details available.",
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                }

                lines.push(Line::from(""));
                lines.push(Line::from(Span::styled(
                    " Press ESC to close",
                    Style::default().fg(colors::DIM_TEXT),
                )));

                let dialog = Paragraph::new(lines)
                    .style(Style::default().fg(colors::NEON_CYAN))
                    .wrap(ratatui::widgets::Wrap { trim: false })
                    .block(Block::default()
                        .borders(Borders::ALL)
                        .border_style(Style::default().fg(colors::NEON_CYAN))
                        .title(" CONVOY DETAILS ")
                        .style(Style::default().bg(colors::DARK_BG)));
                f.render_widget(dialog, area);
            }
            Modal::MailDetail(message_id) => {
                let area = centered_rect(80, 80, f.area());
                f.render_widget(Clear, area);
                f.render_widget(
                    Block::default().style(Style::default().bg(colors::DARKER_BG)),
                    area,
                );

                // Split into header and body areas
                let inner = area.inner(ratatui::layout::Margin { horizontal: 1, vertical: 1 });
                let chunks = Layout::default()
                    .direction(Direction::Vertical)
                    .constraints([
                        Constraint::Length(6), // Header (subject, from, to, date, separator)
                        Constraint::Min(5),    // Body (scrollable)
                        Constraint::Length(2), // Footer (help text)
                    ])
                    .split(inner);

                let header_area = chunks[0];
                let body_area = chunks[1];
                let footer_area = chunks[2];

                if let Some(detail) = &self.state.mail_detail {
                    // === HEADER ===
                    let mut header_lines: Vec<Line> = Vec::new();
                    header_lines.push(Line::from(vec![
                        Span::styled(
                            "Subject: ",
                            Style::default().fg(colors::DIM_TEXT),
                        ),
                        Span::styled(
                            detail.subject.clone(),
                            Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
                        ),
                    ]));
                    // Display From/To, handling the case where both are "overseer" (TUI self-mail)
                    let from_val = detail.from.as_deref();
                    let to_val = detail.to.as_deref();
                    let is_self_mail = from_val == to_val && from_val == Some("overseer");

                    if let Some(from) = &detail.from {
                        let from_display = if is_self_mail {
                            "overseer (TUI)".to_string()
                        } else {
                            from.clone()
                        };
                        header_lines.push(Line::from(vec![
                            Span::styled("From:    ", Style::default().fg(colors::DIM_TEXT)),
                            Span::styled(from_display, Style::default().fg(colors::NEON_CYAN)),
                        ]));
                    }
                    // Skip "To:" when it's the same as "From:" (self-mail case)
                    if let Some(to) = &detail.to {
                        if !is_self_mail {
                            header_lines.push(Line::from(vec![
                                Span::styled("To:      ", Style::default().fg(colors::DIM_TEXT)),
                                Span::styled(to.clone(), Style::default().fg(colors::BRIGHT_TEXT)),
                            ]));
                        }
                    }
                    if let Some(created) = &detail.created_at {
                        header_lines.push(Line::from(vec![
                            Span::styled("Date:    ", Style::default().fg(colors::DIM_TEXT)),
                            Span::styled(created.clone(), Style::default().fg(colors::DIM_TEXT)),
                        ]));
                    }
                    header_lines.push(Line::from(Span::styled(
                        "─".repeat(header_area.width.saturating_sub(2) as usize),
                        Style::default().fg(colors::NEON_MAGENTA),
                    )));

                    let header = Paragraph::new(header_lines)
                        .style(Style::default().fg(colors::BRIGHT_TEXT));
                    f.render_widget(header, header_area);

                    // === BODY (scrollable) ===
                    let body_lines: Vec<Line> = detail
                        .body
                        .lines()
                        .map(|line| Line::from(line.to_string()))
                        .collect();

                    let total_lines = body_lines.len();
                    let visible_height = body_area.height.saturating_sub(2) as usize;
                    let max_scroll = total_lines.saturating_sub(visible_height);
                    let scroll = self.state.mail_detail_scroll.min(max_scroll);

                    // Scroll indicator
                    let scroll_indicator = if total_lines > visible_height {
                        format!(" [{}/{}] ", scroll + 1, max_scroll + 1)
                    } else {
                        String::new()
                    };

                    let body = Paragraph::new(body_lines)
                        .style(Style::default().fg(colors::BRIGHT_TEXT))
                        .wrap(ratatui::widgets::Wrap { trim: false })
                        .scroll((scroll as u16, 0))
                        .block(Block::default()
                            .borders(Borders::TOP | Borders::BOTTOM)
                            .border_style(Style::default().fg(colors::NEON_MAGENTA))
                            .title(Span::styled(
                                scroll_indicator,
                                Style::default().fg(colors::DIM_TEXT),
                            )));
                    f.render_widget(body, body_area);

                    // === FOOTER ===
                    let footer_text = if total_lines > visible_height {
                        " [r] Reply · [↑/↓] Scroll · [PgUp/PgDn] Page · [ESC] Close"
                    } else {
                        " [r] Reply · [ESC] Close"
                    };
                    let footer = Paragraph::new(Line::from(Span::styled(
                        footer_text,
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                    f.render_widget(footer, footer_area);
                } else {
                    // No detail available
                    let mut lines: Vec<Line> = Vec::new();
                    lines.push(Line::from(Span::styled(
                        format!(" Message ID: {}", message_id),
                        Style::default().fg(colors::NEON_CYAN),
                    )));
                    lines.push(Line::from(""));
                    lines.push(Line::from(Span::styled(
                        " Loading message details...",
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                    lines.push(Line::from(""));
                    lines.push(Line::from(Span::styled(
                        " [ESC] Close",
                        Style::default().fg(colors::DIM_TEXT),
                    )));

                    let dialog = Paragraph::new(lines)
                        .style(Style::default().fg(colors::NEON_CYAN));
                    f.render_widget(dialog, inner);
                }

                // Outer border
                let border = Block::default()
                    .borders(Borders::ALL)
                    .border_style(Style::default().fg(colors::NEON_ORANGE))
                    .title(Span::styled(
                        " 📧 MAIL READER ",
                        Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
                    ))
                    .style(Style::default().bg(colors::DARK_BG));
                f.render_widget(border, area);
            }
            Modal::FormulaDetail(name) => {
                let area = centered_rect(70, 70, f.area());
                f.render_widget(Clear, area);
                f.render_widget(
                    Block::default().style(Style::default().bg(colors::DARKER_BG)),
                    area,
                );

                let mut lines: Vec<Line> = Vec::new();
                if let Some(detail) = &self.state.formula_detail {
                    lines.push(Line::from(Span::styled(
                        format!(" {}", name),
                        Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD),
                    )));
                    lines.push(Line::from(""));
                    for line in detail.iter().take(24) {
                        lines.push(Line::from(line.clone()));
                    }
                } else {
                    lines.push(Line::from(Span::styled(
                        format!(" Formula: {}", name),
                        Style::default().fg(colors::NEON_CYAN),
                    )));
                    lines.push(Line::from(Span::styled(
                        " No formula details available.",
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                }

                lines.push(Line::from(""));
                lines.push(Line::from(Span::styled(
                    " Press r to run · ESC to close",
                    Style::default().fg(colors::DIM_TEXT),
                )));

                let dialog = Paragraph::new(lines)
                    .style(Style::default().fg(colors::NEON_CYAN))
                    .wrap(ratatui::widgets::Wrap { trim: false })
                    .block(Block::default()
                        .borders(Borders::ALL)
                        .border_style(Style::default().fg(colors::NEON_CYAN))
                        .title(" FORMULA DETAIL ")
                        .style(Style::default().bg(colors::DARK_BG)));
                f.render_widget(dialog, area);
            }
            Modal::RunnerDetails(runner_id) => {
                let area = centered_rect(60, 60, f.area());
                f.render_widget(Clear, area);
                f.render_widget(
                    Block::default().style(Style::default().bg(colors::DARKER_BG)),
                    area,
                );
                let content = format!("\n  Runner ID: {}\n\n  Press ESC to close", runner_id);
                let dialog = Paragraph::new(content)
                    .style(Style::default().fg(colors::NEON_GREEN))
                    .block(Block::default()
                        .borders(Borders::ALL)
                        .border_style(Style::default().fg(colors::NEON_GREEN))
                        .title(" RUNNER DETAILS ")
                        .style(Style::default().bg(colors::DARK_BG)));
                f.render_widget(dialog, area);
            }
            Modal::FormulaRun => {
                let area = centered_rect(60, 50, f.area());
                f.render_widget(Clear, area);
                f.render_widget(
                    Block::default().style(Style::default().bg(colors::DARKER_BG)),
                    area,
                );

                let mut lines: Vec<Line> = Vec::new();
                if let Some(prompt) = self.state.formula_run_prompt.as_ref() {
                    let total = prompt.vars.len().max(1);
                    let index = prompt.index.min(prompt.vars.len().saturating_sub(1));
                    let current = prompt.vars.get(index);
                    lines.push(Line::from(Span::styled(
                        format!(" Run formula: {}", prompt.name),
                        Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD),
                    )));
                    lines.push(Line::from(Span::styled(
                        format!(" Var {}/{}", index + 1, total),
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                    lines.push(Line::from(""));
                    if let Some(var) = current {
                        lines.push(Line::from(Span::styled(
                            format!(" {}", var.name),
                            Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
                        )));
                        if let Some(desc) = var.description.as_ref() {
                            lines.push(Line::from(Span::styled(
                                format!(" {}", truncate(desc, 64)),
                                Style::default().fg(colors::DIM_TEXT),
                            )));
                        }
                        let required = if var.required { "required" } else { "optional" };
                        let default = var
                            .default
                            .as_ref()
                            .map(|d| format!(" default: {}", d))
                            .unwrap_or_default();
                        lines.push(Line::from(Span::styled(
                            format!(" {}{}", required, default),
                            Style::default().fg(colors::DIM_TEXT),
                        )));
                        lines.push(Line::from(""));
                    }

                    let input = self.state.formula_run_input.clone();
                    lines.push(Line::from(Span::styled(
                        format!("> {}", input),
                        Style::default().fg(colors::BRIGHT_TEXT),
                    )));
                    lines.push(Line::from(""));
                    lines.push(Line::from(Span::styled(
                        " Enter = next/run • Esc = cancel",
                        Style::default().fg(colors::DIM_TEXT),
                    )));

                    if !prompt.values.is_empty() {
                        lines.push(Line::from(""));
                        lines.push(Line::from(Span::styled(
                            " Vars",
                            Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
                        )));
                        for (idx, var) in prompt.vars.iter().enumerate().take(6) {
                            let value = prompt
                                .values
                                .get(idx)
                                .and_then(|v| v.as_ref())
                                .map(|v| v.as_str())
                                .unwrap_or("");
                            let line = format!("  {} = {}", var.name, truncate(value, 24));
                            lines.push(Line::from(Span::styled(
                                line,
                                Style::default().fg(colors::DIM_TEXT),
                            )));
                        }
                    }
                } else {
                    lines.push(Line::from(Span::styled(
                        " Formula prompt not available.",
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                }

                let dialog = Paragraph::new(lines)
                    .style(Style::default().fg(colors::NEON_CYAN))
                    .wrap(ratatui::widgets::Wrap { trim: false })
                    .block(Block::default()
                        .borders(Borders::ALL)
                        .border_style(Style::default().fg(colors::NEON_CYAN))
                        .title(" FORMULA RUN ")
                        .style(Style::default().bg(colors::DARK_BG)));
                f.render_widget(dialog, area);
            }
            Modal::CommandInput => {
                let input_area = centered_rect(90, 80, f.area());
                f.render_widget(Clear, input_area);
                f.render_widget(
                    Block::default().style(Style::default().bg(colors::DARKER_BG)),
                    input_area,
                );

                let raw_lines: Vec<&str> = if self.state.command_input.is_empty() {
                    vec![""]
                } else {
                    self.state.command_input.split('\n').collect()
                };
                let total_lines = raw_lines.len().max(1);
                let max_visible = input_area.height.saturating_sub(8).max(1) as usize;
                let max_scroll = total_lines.saturating_sub(max_visible);
                let scroll = self.state.command_input_scroll.min(max_scroll);
                let visible_count = max_visible.min(total_lines);
                let visible = &raw_lines[scroll..scroll + visible_count];

                let mut visible_lines: Vec<String> = visible.iter().map(|line| line.to_string()).collect();
                if visible_lines.is_empty() {
                    visible_lines.push(String::new());
                }
                if let Some(last) = visible_lines.last_mut() {
                    last.push('█');
                }

                let mut lines: Vec<Line> = Vec::new();
                lines.push(Line::from(""));
                let mode_label = if self.state.command_auto_sling {
                    "auto-sling"
                } else {
                    "queue"
                };
                let target_line = if self.state.command_target == CommandTarget::Rig {
                    format!(
                        " Target: {} ({})  Mode: {}",
                        self.state.command_target.label(),
                        self.state.command_target_rig_label(),
                        mode_label
                    )
                } else {
                    format!(
                        " Target: {}  Mode: {}",
                        self.state.command_target.label(),
                        mode_label
                    )
                };
                lines.push(Line::from(Span::styled(
                    target_line,
                    Style::default().fg(colors::DIM_TEXT),
                )));
                lines.push(Line::from(Span::styled(
                    " Tab=target  Shift+Tab=mode  Ctrl+Up/Down=rig",
                    Style::default().fg(colors::DIM_TEXT),
                )));
                lines.push(Line::from(""));
                for (idx, line) in visible_lines.iter().enumerate() {
                    let prefix = if idx == 0 { "> " } else { "  " };
                    lines.push(Line::from(Span::styled(
                        format!("{}{}", prefix, line),
                        Style::default().fg(colors::BRIGHT_TEXT),
                    )));
                }
                lines.push(Line::from(""));

                let char_count = self.state.command_input.len();
                let mut status = if self.state.command_input.is_empty() {
                    "Type a prompt to queue as job, or /command...".to_string()
                } else {
                    format!("{} lines, {} chars", total_lines, char_count)
                };
                if total_lines > max_visible {
                    status = format!("{}  (scroll {}/{})", status, scroll + 1, max_scroll + 1);
                }

                lines.push(Line::from(Span::styled(
                    status,
                    Style::default().fg(colors::DIM_TEXT),
                )));
                lines.push(Line::from(Span::styled(
                    "[Enter] Submit  [Shift+Enter] New line  [PgUp/PgDn] Scroll  [Esc] Cancel",
                    Style::default().fg(colors::DIM_TEXT),
                )));

                let dialog = Paragraph::new(lines)
                    .style(Style::default().fg(colors::NEON_CYAN))
                    .wrap(ratatui::widgets::Wrap { trim: false })
                    .block(Block::default()
                        .borders(Borders::ALL)
                        .border_style(Style::default().fg(colors::NEON_CYAN))
                        .title(" THE DECK - COMMAND INPUT ")
                        .style(Style::default().bg(colors::DARK_BG)));
                f.render_widget(dialog, input_area);
            }
            Modal::MayorPrompt => {
                let area = centered_rect(70, 70, f.area());
                f.render_widget(Clear, area);
                f.render_widget(
                    Block::default().style(Style::default().bg(colors::DARKER_BG)),
                    area,
                );

                let mut lines: Vec<Line> = Vec::new();
                if let Some(prompt) = &self.state.mayor_prompt {
                    lines.push(Line::from(Span::styled(
                        format!(" Mayor needs input for job {}", prompt.job_id),
                        Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
                    )));
                    lines.push(Line::from(Span::styled(
                        format!(" Request: {}", prompt.question),
                        Style::default().fg(colors::NEON_CYAN),
                    )));
                    lines.push(Line::from(""));
                    if !prompt.context.is_empty() {
                        lines.push(Line::from(Span::styled(
                            " Context (latest Mayor output)",
                            Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD),
                        )));
                        for line in &prompt.context {
                            lines.push(Line::from(line.clone()));
                        }
                        lines.push(Line::from(""));
                    }
                } else {
                    lines.push(Line::from(Span::styled(
                        " Mayor prompt unavailable.",
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                    lines.push(Line::from(""));
                }

                lines.push(Line::from(Span::styled(
                    " Response",
                    Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
                )));

                let response_lines: Vec<&str> = if self.state.mayor_input.is_empty() {
                    vec![""]
                } else {
                    self.state.mayor_input.split('\n').collect()
                };
                let response_total = response_lines.len().max(1);
                let reserved = lines.len() + 3;
                let max_visible = area
                    .height
                    .saturating_sub(reserved as u16)
                    .max(1) as usize;
                let max_scroll = response_total.saturating_sub(max_visible);
                let scroll = self.state.mayor_input_scroll.min(max_scroll);
                let visible_count = max_visible.min(response_total);
                let visible = &response_lines[scroll..scroll + visible_count];

                let mut visible_response: Vec<String> =
                    visible.iter().map(|line| line.to_string()).collect();
                if visible_response.is_empty() {
                    visible_response.push(String::new());
                }
                if let Some(last) = visible_response.last_mut() {
                    last.push('█');
                }

                for (idx, line) in visible_response.iter().enumerate() {
                    let prefix = if idx == 0 { "> " } else { "  " };
                    lines.push(Line::from(Span::styled(
                        format!("{}{}", prefix, line),
                        Style::default().fg(colors::NEON_GREEN),
                    )));
                }

                lines.push(Line::from(""));
                let char_count = self.state.mayor_input.len();
                let mut status = if self.state.mayor_input.is_empty() {
                    "Type a response for Mayor.".to_string()
                } else {
                    format!("{} lines, {} chars", response_total, char_count)
                };
                if response_total > max_visible {
                    status = format!("{}  (scroll {}/{})", status, scroll + 1, max_scroll + 1);
                }
                lines.push(Line::from(Span::styled(
                    status,
                    Style::default().fg(colors::DIM_TEXT),
                )));
                lines.push(Line::from(Span::styled(
                    "[Enter] Send  [Shift+Enter] New line  [PgUp/PgDn] Scroll  [Esc] Cancel",
                    Style::default().fg(colors::DIM_TEXT),
                )));

                let dialog = Paragraph::new(lines)
                    .style(Style::default().fg(colors::NEON_CYAN))
                    .wrap(ratatui::widgets::Wrap { trim: false })
                    .block(Block::default()
                        .borders(Borders::ALL)
                        .border_style(Style::default().fg(colors::NEON_ORANGE))
                        .title(" MAYOR INPUT ")
                        .style(Style::default().bg(colors::DARK_BG)));
                f.render_widget(dialog, area);
            }
            Modal::MayorConsole => {
                let area = centered_rect(90, 80, f.area());
                f.render_widget(Clear, area);
                f.render_widget(
                    Block::default().style(Style::default().bg(colors::DARKER_BG)),
                    area,
                );

                let chunks = Layout::default()
                    .direction(Direction::Vertical)
                    .constraints([
                        Constraint::Percentage(70),
                        Constraint::Percentage(30),
                    ])
                    .split(area);

                let output_area = chunks[0];
                let input_area = chunks[1];

                // Get the selected job for filtering (if any)
                let filter_job_id = self.state.selected_job().map(|j| j.id.to_string());

                let output_lines: Vec<Line> = if self.state.mayor_console_lines.is_empty() {
                    vec![Line::from(Span::styled(
                        " No Mayor output yet.",
                        Style::default().fg(colors::DIM_TEXT),
                    ))]
                } else {
                    self.state
                        .mayor_console_lines
                        .iter()
                        .filter(|line| {
                            // If no filter set, show all; otherwise match job_id
                            filter_job_id.as_ref().map_or(true, |filter| {
                                line.job_id.as_ref().map_or(true, |jid| jid == filter)
                            })
                        })
                        .map(|line| {
                            // Show job prefix for context when not filtered
                            if filter_job_id.is_none() {
                                if let Some(ref jid) = line.job_id {
                                    let short_id = &jid[..8.min(jid.len())];
                                    Line::from(vec![
                                        Span::styled(
                                            format!("[{}] ", short_id),
                                            Style::default().fg(colors::DIM_TEXT),
                                        ),
                                        Span::raw(line.content.clone()),
                                    ])
                                } else {
                                    Line::from(line.content.clone())
                                }
                            } else {
                                Line::from(line.content.clone())
                            }
                        })
                        .collect()
                };

                let output_height = output_area.height.saturating_sub(2).max(1) as usize;
                let total_output = output_lines.len();
                let max_scroll = total_output.saturating_sub(output_height);
                let scroll_from_top = if max_scroll == 0 {
                    0
                } else {
                    let offset = self.state.mayor_console_scroll.min(max_scroll);
                    max_scroll.saturating_sub(offset)
                };

                // Build title showing filter status
                let console_title = if let Some(ref jid) = filter_job_id {
                    let short_id = &jid[..8.min(jid.len())];
                    format!(" MAYOR CONSOLE [{}] ", short_id)
                } else {
                    " MAYOR CONSOLE ".to_string()
                };

                let output = Paragraph::new(output_lines)
                    .style(Style::default().fg(colors::BRIGHT_TEXT))
                    .wrap(ratatui::widgets::Wrap { trim: false })
                    .scroll((scroll_from_top as u16, 0))
                    .block(
                        Block::default()
                            .borders(Borders::ALL)
                            .border_style(Style::default().fg(colors::NEON_MAGENTA))
                            .title(console_title),
                    );
                f.render_widget(output, output_area);

                let raw_lines: Vec<&str> = if self.state.mayor_console_input.is_empty() {
                    vec![""]
                } else {
                    self.state.mayor_console_input.split('\n').collect()
                };
                let total_lines = raw_lines.len().max(1);
                let max_visible = input_area.height.saturating_sub(6).max(1) as usize;
                let max_input_scroll = total_lines.saturating_sub(max_visible);
                let input_scroll = self.state.mayor_console_input_scroll.min(max_input_scroll);
                let visible_count = max_visible.min(total_lines);
                let visible = &raw_lines[input_scroll..input_scroll + visible_count];

                let mut visible_input: Vec<String> =
                    visible.iter().map(|line| line.to_string()).collect();
                if visible_input.is_empty() {
                    visible_input.push(String::new());
                }
                if let Some(last) = visible_input.last_mut() {
                    last.push('█');
                }

                let mut input_lines: Vec<Line> = Vec::new();
                input_lines.push(Line::from(Span::styled(
                    " Input",
                    Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
                )));
                for (idx, line) in visible_input.iter().enumerate() {
                    let prefix = if idx == 0 { "> " } else { "  " };
                    input_lines.push(Line::from(Span::styled(
                        format!("{}{}", prefix, line),
                        Style::default().fg(colors::NEON_GREEN),
                    )));
                }
                input_lines.push(Line::from(""));

                let char_count = self.state.mayor_console_input.len();
                let mut status = if self.state.mayor_console_input.is_empty() {
                    "Type a message to Mayor.".to_string()
                } else {
                    format!("{} lines, {} chars", total_lines, char_count)
                };
                if total_lines > max_visible {
                    status = format!(
                        "{}  (scroll {}/{})",
                        status,
                        input_scroll + 1,
                        max_input_scroll + 1
                    );
                }
                input_lines.push(Line::from(Span::styled(
                    status,
                    Style::default().fg(colors::DIM_TEXT),
                )));
                input_lines.push(Line::from(Span::styled(
                    "[Enter] Send  [Shift+Enter] New line  [PgUp/PgDn] Scroll input  [Ctrl+Up/Down] Scroll output  [Esc] Close",
                    Style::default().fg(colors::DIM_TEXT),
                )));

                let input = Paragraph::new(input_lines)
                    .style(Style::default().fg(colors::NEON_CYAN))
                    .wrap(ratatui::widgets::Wrap { trim: false })
                    .block(
                        Block::default()
                            .borders(Borders::ALL)
                            .border_style(Style::default().fg(colors::NEON_GREEN))
                            .style(Style::default().bg(colors::DARK_BG)),
                    );
                f.render_widget(input, input_area);
            }
            Modal::ProviderSelect => {
                let small_area = centered_rect(50, 35, f.area());
                f.render_widget(Clear, small_area);
                f.render_widget(
                    Block::default().style(Style::default().bg(colors::DARKER_BG)),
                    small_area,
                );

                let claude_mark = if matches!(self.state.active_provider, ProviderType::Claude) { "▶" } else { " " };
                let codex_mark = if matches!(self.state.active_provider, ProviderType::Codex) { "▶" } else { " " };

                let mode_note = if self.gastown.is_some() {
                    "\n  (Gastown mode: selection applies to non-Gastown runs)"
                } else {
                    ""
                };

                let content = format!(
                    "\n\n  SELECT FIXER\n\n  {} [1/c] 🔮 Ms. Claude (Claude Code)\n\n  {} [2/x] 📟 Mr. Codex (Codex CLI){}\n\n\n  [Tab/Enter] Toggle  [Esc] Cancel",
                    claude_mark, codex_mark, mode_note
                );

                let dialog = Paragraph::new(content)
                    .style(Style::default().fg(colors::NEON_MAGENTA))
                    .block(Block::default()
                        .borders(Borders::ALL)
                        .border_style(Style::default().fg(colors::NEON_MAGENTA))
                        .title(" FIXER SELECT ")
                        .style(Style::default().bg(colors::DARK_BG)));
                f.render_widget(dialog, small_area);
            }
            Modal::MailCompose => {
                self.draw_mail_compose_modal(f);
            }
            Modal::FleetSelect => {
                self.draw_fleet_select_modal(f);
            }
            Modal::RigOnboarding => {
                self.draw_rig_onboarding_modal(f);
            }
            Modal::Dashboard(dashboard_type) => {
                let town_root = self.gastown.as_ref().and_then(|g| g.config().town_root.as_deref());
                dashboard::draw_dashboard(f, &self.state, dashboard_type, town_root);
            }
        }
    }

    fn draw_fleet_select_modal(&self, f: &mut Frame) {
        let area = centered_rect(70, 70, f.area());
        f.render_widget(Clear, area);
        f.render_widget(
            Block::default().style(Style::default().bg(colors::DARKER_BG)),
            area,
        );

        let state = &self.state.fleet_select;
        let mut lines: Vec<Line> = Vec::new();

        lines.push(Line::from(""));
        lines.push(Line::from(Span::styled(
            "  FLEET SCHEDULER",
            Style::default()
                .fg(colors::NEON_CYAN)
                .add_modifier(Modifier::BOLD),
        )));
        lines.push(Line::from(""));
        lines.push(Line::from(Span::styled(
            "  Select execution mode:",
            Style::default().fg(colors::BRIGHT_TEXT),
        )));
        lines.push(Line::from(""));

        // Mode options
        for mode in FleetMode::all() {
            let is_selected = *mode == state.mode;
            let marker = if is_selected { "▶ " } else { "  " };
            let key = match mode {
                FleetMode::Sloth => "[1/s]",
                FleetMode::Normal => "[2/n]",
                FleetMode::Beast => "[3/b]",
            };

            let style = if is_selected {
                Style::default()
                    .fg(colors::NEON_GREEN)
                    .add_modifier(Modifier::BOLD)
            } else {
                Style::default().fg(colors::BRIGHT_TEXT)
            };

            lines.push(Line::from(vec![
                Span::raw("  "),
                Span::styled(marker, style),
                Span::styled(format!("{} {} ", key, mode.name()), style),
                Span::styled(
                    format!("({} parallel)", mode.max_parallel()),
                    Style::default().fg(colors::DIM_TEXT),
                ),
            ]));
            lines.push(Line::from(Span::styled(
                format!("       {}", mode.description()),
                Style::default().fg(colors::DIM_TEXT),
            )));
        }

        lines.push(Line::from(""));
        lines.push(Line::from(Span::styled(
            "  ─────────────────────────────────────────────",
            Style::default().fg(colors::NEON_CYAN),
        )));
        lines.push(Line::from(""));

        // Preview of plans to be queued
        let max_to_show = state.mode.max_parallel();
        let total_eligible = state.queued_plans.len();

        lines.push(Line::from(Span::styled(
            format!(
                "  Plans to queue ({} of {} eligible):",
                max_to_show.min(total_eligible),
                total_eligible
            ),
            Style::default()
                .fg(colors::NEON_ORANGE)
                .add_modifier(Modifier::BOLD),
        )));
        lines.push(Line::from(""));

        if state.queued_plans.is_empty() {
            lines.push(Line::from(Span::styled(
                "    No eligible plans found",
                Style::default().fg(colors::DIM_TEXT),
            )));
        } else {
            for (i, plan) in state.queued_plans.iter().take(max_to_show).enumerate() {
                let status_style = match plan.status.as_str() {
                    "in_progress" => Style::default().fg(colors::NEON_YELLOW),
                    _ => Style::default().fg(colors::DIM_TEXT),
                };

                lines.push(Line::from(vec![
                    Span::styled(
                        format!("    {}. ", i + 1),
                        Style::default().fg(colors::NEON_GREEN),
                    ),
                    Span::styled(&plan.title, Style::default().fg(colors::BRIGHT_TEXT)),
                ]));
                lines.push(Line::from(vec![
                    Span::raw("       "),
                    Span::styled(
                        format!("formula: {} ", plan.formula),
                        Style::default().fg(colors::NEON_CYAN),
                    ),
                    Span::styled(format!("[{}]", plan.status), status_style),
                ]));
            }

            if total_eligible > max_to_show {
                lines.push(Line::from(Span::styled(
                    format!("    ... and {} more waiting", total_eligible - max_to_show),
                    Style::default().fg(colors::DIM_TEXT),
                )));
            }
        }

        lines.push(Line::from(""));
        lines.push(Line::from(Span::styled(
            "  [Enter] Launch fleet  [j/k] Change mode  [Esc] Cancel",
            Style::default().fg(colors::DIM_TEXT),
        )));

        let dialog = Paragraph::new(lines)
            .style(Style::default().fg(colors::NEON_CYAN))
            .wrap(ratatui::widgets::Wrap { trim: false })
            .block(
                Block::default()
                    .borders(Borders::ALL)
                    .border_style(Style::default().fg(colors::NEON_CYAN))
                    .title(" 🚀 FLEET SELECT ")
                    .style(Style::default().bg(colors::DARK_BG)),
            );
        f.render_widget(dialog, area);
    }

    fn draw_rig_onboarding_modal(&self, f: &mut Frame) {
        let area = centered_rect(75, 80, f.area());
        f.render_widget(Clear, area);
        f.render_widget(
            Block::default().style(Style::default().bg(colors::DARKER_BG)),
            area,
        );

        let state = &self.state.rig_onboarding;
        let mut lines: Vec<Line> = Vec::new();

        lines.push(Line::from(""));

        // Title
        lines.push(Line::from(Span::styled(
            "  RIG ONBOARDING WIZARD",
            Style::default()
                .fg(colors::NEON_CYAN)
                .add_modifier(Modifier::BOLD),
        )));
        lines.push(Line::from(""));

        // If showing result, just display it
        if let Some(result_msg) = &state.result_message {
            let is_success = result_msg.contains("Successfully");
            let color = if is_success {
                colors::NEON_GREEN
            } else {
                colors::NEON_RED
            };

            for line in result_msg.lines() {
                lines.push(Line::from(Span::styled(
                    format!("  {}", line),
                    Style::default().fg(color),
                )));
            }
            lines.push(Line::from(""));
            lines.push(Line::from(Span::styled(
                "  Press any key to close",
                Style::default().fg(colors::DIM_TEXT),
            )));

            let dialog = Paragraph::new(lines)
                .style(Style::default().fg(colors::NEON_CYAN))
                .wrap(ratatui::widgets::Wrap { trim: false })
                .block(
                    Block::default()
                        .borders(Borders::ALL)
                        .border_style(Style::default().fg(colors::NEON_CYAN))
                        .title(" RESULT ")
                        .style(Style::default().bg(colors::DARK_BG)),
                );
            f.render_widget(dialog, area);
            return;
        }

        // Show progress bar
        let steps = ["Path", "Name", "Prefix", "Options", "Confirm"];
        let mut progress_line = vec![Span::raw("  ")];
        for (i, step_name) in steps.iter().enumerate() {
            let style = if i < state.step {
                Style::default().fg(colors::NEON_GREEN)
            } else if i == state.step {
                Style::default()
                    .fg(colors::NEON_CYAN)
                    .add_modifier(Modifier::BOLD)
            } else {
                Style::default().fg(colors::DIM_TEXT)
            };

            let marker = if i < state.step {
                "✓"
            } else if i == state.step {
                "▶"
            } else {
                "○"
            };

            progress_line.push(Span::styled(format!("{} {} ", marker, step_name), style));
            if i < steps.len() - 1 {
                progress_line.push(Span::styled(" → ", Style::default().fg(colors::DIM_TEXT)));
            }
        }
        lines.push(Line::from(progress_line));
        lines.push(Line::from(""));
        lines.push(Line::from(Span::styled(
            "  ────────────────────────────────────────────────────",
            Style::default().fg(colors::NEON_CYAN),
        )));
        lines.push(Line::from(""));

        // Step-specific content
        match state.step {
            0 => {
                // Path input
                lines.push(Line::from(Span::styled(
                    "  Step 1: Repository Path",
                    Style::default()
                        .fg(colors::NEON_ORANGE)
                        .add_modifier(Modifier::BOLD),
                )));
                lines.push(Line::from(""));
                lines.push(Line::from(Span::styled(
                    "  Enter the full path to your git repository:",
                    Style::default().fg(colors::BRIGHT_TEXT),
                )));
                lines.push(Line::from(""));
                lines.push(Line::from(vec![
                    Span::raw("  ▶ "),
                    Span::styled(
                        &state.path,
                        Style::default()
                            .fg(colors::NEON_GREEN)
                            .add_modifier(Modifier::BOLD),
                    ),
                    Span::styled("█", Style::default().fg(colors::NEON_GREEN)),
                ]));
                lines.push(Line::from(""));
                lines.push(Line::from(Span::styled(
                    "  Example: /Users/you/Code/my-project",
                    Style::default().fg(colors::DIM_TEXT),
                )));
            }
            1 => {
                // Name input
                lines.push(Line::from(Span::styled(
                    "  Step 2: Rig Name",
                    Style::default()
                        .fg(colors::NEON_ORANGE)
                        .add_modifier(Modifier::BOLD),
                )));
                lines.push(Line::from(""));
                lines.push(Line::from(Span::styled(
                    "  Choose a unique name for this rig:",
                    Style::default().fg(colors::BRIGHT_TEXT),
                )));
                lines.push(Line::from(""));
                lines.push(Line::from(vec![
                    Span::raw("  ▶ "),
                    Span::styled(
                        &state.name,
                        Style::default()
                            .fg(colors::NEON_GREEN)
                            .add_modifier(Modifier::BOLD),
                    ),
                    Span::styled("█", Style::default().fg(colors::NEON_GREEN)),
                ]));
                lines.push(Line::from(""));
                if !state.existing_rigs.is_empty() {
                    lines.push(Line::from(Span::styled(
                        format!("  Existing rigs: {}", state.existing_rigs.join(", ")),
                        Style::default().fg(colors::DIM_TEXT),
                    )));
                }
            }
            2 => {
                // Prefix input
                lines.push(Line::from(Span::styled(
                    "  Step 3: Beads Prefix",
                    Style::default()
                        .fg(colors::NEON_ORANGE)
                        .add_modifier(Modifier::BOLD),
                )));
                lines.push(Line::from(""));
                lines.push(Line::from(Span::styled(
                    "  Enter a 2-3 character prefix (alphanumeric only):",
                    Style::default().fg(colors::BRIGHT_TEXT),
                )));
                lines.push(Line::from(""));
                lines.push(Line::from(vec![
                    Span::raw("  ▶ "),
                    Span::styled(
                        &state.prefix,
                        Style::default()
                            .fg(colors::NEON_GREEN)
                            .add_modifier(Modifier::BOLD),
                    ),
                    Span::styled("█", Style::default().fg(colors::NEON_GREEN)),
                ]));
                lines.push(Line::from(""));
                lines.push(Line::from(Span::styled(
                    "  This prefix will be used for bead IDs (e.g., ci-abc123)",
                    Style::default().fg(colors::DIM_TEXT),
                )));
                lines.push(Line::from(""));
                if !state.existing_prefixes.is_empty() {
                    lines.push(Line::from(Span::styled(
                        format!("  Already in use: {}", state.existing_prefixes.join(", ")),
                        Style::default().fg(colors::NEON_RED),
                    )));
                }
            }
            3 => {
                // Options
                lines.push(Line::from(Span::styled(
                    "  Step 4: Options",
                    Style::default()
                        .fg(colors::NEON_ORANGE)
                        .add_modifier(Modifier::BOLD),
                )));
                lines.push(Line::from(""));
                lines.push(Line::from(Span::styled(
                    "  Configure rig setup options:",
                    Style::default().fg(colors::BRIGHT_TEXT),
                )));
                lines.push(Line::from(""));

                let minimal_marker = if state.minimal { "[x]" } else { "[ ]" };
                let minimal_style = if state.minimal {
                    Style::default().fg(colors::NEON_GREEN)
                } else {
                    Style::default().fg(colors::BRIGHT_TEXT)
                };
                lines.push(Line::from(vec![
                    Span::raw("  "),
                    Span::styled(minimal_marker, minimal_style),
                    Span::raw(" "),
                    Span::styled("Minimal setup", minimal_style),
                    Span::raw("  "),
                    Span::styled("[m]", Style::default().fg(colors::DIM_TEXT)),
                ]));
                lines.push(Line::from(Span::styled(
                    "      Skip optional directories (formulas/, plans/)",
                    Style::default().fg(colors::DIM_TEXT),
                )));
                lines.push(Line::from(""));

                let claude_marker = if state.with_claude { "[x]" } else { "[ ]" };
                let claude_style = if state.with_claude {
                    Style::default().fg(colors::NEON_GREEN)
                } else {
                    Style::default().fg(colors::BRIGHT_TEXT)
                };
                lines.push(Line::from(vec![
                    Span::raw("  "),
                    Span::styled(claude_marker, claude_style),
                    Span::raw(" "),
                    Span::styled("Generate Claude docs", claude_style),
                    Span::raw("  "),
                    Span::styled("[c]", Style::default().fg(colors::DIM_TEXT)),
                ]));
                lines.push(Line::from(Span::styled(
                    "      Create .claude/ directory and CLAUDE.md/AGENTS.md",
                    Style::default().fg(colors::DIM_TEXT),
                )));
            }
            4 => {
                // Confirm
                lines.push(Line::from(Span::styled(
                    "  Step 5: Confirm",
                    Style::default()
                        .fg(colors::NEON_ORANGE)
                        .add_modifier(Modifier::BOLD),
                )));
                lines.push(Line::from(""));
                lines.push(Line::from(Span::styled(
                    "  Review your rig configuration:",
                    Style::default().fg(colors::BRIGHT_TEXT),
                )));
                lines.push(Line::from(""));

                lines.push(Line::from(vec![
                    Span::styled("  Path:    ", Style::default().fg(colors::DIM_TEXT)),
                    Span::styled(&state.path, Style::default().fg(colors::NEON_GREEN)),
                ]));
                lines.push(Line::from(vec![
                    Span::styled("  Name:    ", Style::default().fg(colors::DIM_TEXT)),
                    Span::styled(&state.name, Style::default().fg(colors::NEON_GREEN)),
                ]));
                lines.push(Line::from(vec![
                    Span::styled("  Prefix:  ", Style::default().fg(colors::DIM_TEXT)),
                    Span::styled(&state.prefix, Style::default().fg(colors::NEON_GREEN)),
                ]));
                lines.push(Line::from(vec![
                    Span::styled("  Minimal: ", Style::default().fg(colors::DIM_TEXT)),
                    Span::styled(
                        if state.minimal { "yes" } else { "no" },
                        Style::default().fg(colors::NEON_GREEN),
                    ),
                ]));
                lines.push(Line::from(vec![
                    Span::styled("  Claude:  ", Style::default().fg(colors::DIM_TEXT)),
                    Span::styled(
                        if state.with_claude { "yes" } else { "no" },
                        Style::default().fg(colors::NEON_GREEN),
                    ),
                ]));
                lines.push(Line::from(""));
                lines.push(Line::from(Span::styled(
                    "  Press Enter to create rig, or Backspace to go back",
                    Style::default()
                        .fg(colors::NEON_YELLOW)
                        .add_modifier(Modifier::BOLD),
                )));
            }
            _ => {}
        }

        // Validation error
        if let Some(error) = &state.validation_error {
            lines.push(Line::from(""));
            lines.push(Line::from(Span::styled(
                format!("  ⚠ Error: {}", error),
                Style::default()
                    .fg(colors::NEON_RED)
                    .add_modifier(Modifier::BOLD),
            )));
        }

        // Show expanded help if toggled, otherwise show contextual help
        if state.show_expanded_help {
            lines.push(Line::from(""));
            lines.push(Line::from(Span::styled(
                "  ════════════════════════════════════════════════════",
                Style::default().fg(colors::NEON_YELLOW),
            )));
            lines.push(Line::from(""));
            for help_line in state.get_expanded_help() {
                lines.push(Line::from(Span::styled(
                    format!("  {}", help_line),
                    Style::default().fg(colors::BRIGHT_TEXT),
                )));
            }
            lines.push(Line::from(""));
            lines.push(Line::from(Span::styled(
                "  ════════════════════════════════════════════════════",
                Style::default().fg(colors::NEON_YELLOW),
            )));
            lines.push(Line::from(""));
            lines.push(Line::from(Span::styled(
                "  Press [?] or [Esc] to close help",
                Style::default().fg(colors::NEON_YELLOW),
            )));
        } else {
            // Contextual help hint (subtle, at bottom)
            lines.push(Line::from(""));
            lines.push(Line::from(Span::styled(
                format!("  {}", state.get_help_text()),
                Style::default().fg(colors::DIM_TEXT).add_modifier(Modifier::ITALIC),
            )));

            // Help text separator
            lines.push(Line::from(""));
            lines.push(Line::from(Span::styled(
                "  ────────────────────────────────────────────────────",
                Style::default().fg(colors::NEON_CYAN),
            )));
            lines.push(Line::from(""));

            let help_text = match state.step {
                0..=2 => "  [Enter] Next  [Backspace] Edit  [?] Help  [Esc] Cancel",
                3 => "  [Enter] Next  [m/c] Toggle options  [?] Help  [Backspace] Back  [Esc] Cancel",
                4 => "  [Enter] Create  [?] Help  [Backspace] Back  [Esc] Cancel",
                _ => "  [Esc] Cancel",
            };
            lines.push(Line::from(Span::styled(
                help_text,
                Style::default().fg(colors::DIM_TEXT),
            )));
        }

        let dialog = Paragraph::new(lines)
            .style(Style::default().fg(colors::NEON_CYAN))
            .wrap(ratatui::widgets::Wrap { trim: false })
            .block(
                Block::default()
                    .borders(Borders::ALL)
                    .border_style(Style::default().fg(colors::NEON_CYAN))
                    .title(" RIG ONBOARDING ")
                    .style(Style::default().bg(colors::DARK_BG)),
            );
        f.render_widget(dialog, area);
    }

    fn draw_mail_compose_modal(&self, f: &mut Frame) {
        let area = centered_rect(60, 50, f.area());
        f.render_widget(Clear, area);
        f.render_widget(
            Block::default().style(Style::default().bg(colors::DARKER_BG)),
            area,
        );

        let compose = &self.state.mail_compose;
        let field_labels = ["To:", "Subject:", "Message:"];
        let field_hints = [
            "mayor/, <rig>/, <rig>/polecat, list:overseer",
            "Mail subject",
            "Mail body (Shift+Enter for newline)",
        ];

        let mut lines: Vec<Line> = Vec::new();
        lines.push(Line::from(""));

        for (i, label) in field_labels.iter().enumerate() {
            let is_active = compose.field_index == i;
            let marker = if is_active { "▶ " } else { "  " };

            let label_style = if is_active {
                Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD)
            } else {
                Style::default().fg(colors::BRIGHT_TEXT)
            };

            lines.push(Line::from(vec![
                Span::raw(marker),
                Span::styled(*label, label_style),
            ]));

            let value = match i {
                0 => &compose.recipient,
                1 => &compose.subject,
                _ => &compose.body,
            };

            let content = if value.is_empty() {
                Span::styled(
                    format!("  ({})", field_hints[i]),
                    Style::default().fg(colors::DIM_TEXT),
                )
            } else {
                Span::styled(
                    format!("  {}", value),
                    Style::default().fg(colors::NEON_GREEN),
                )
            };
            lines.push(Line::from(content));
            lines.push(Line::from(""));
        }

        // Status line
        let can_send = compose.can_send();
        let status = if can_send {
            Span::styled(
                "  [Enter] Send  [Tab] Next field  [Esc] Cancel",
                Style::default().fg(colors::NEON_GREEN),
            )
        } else {
            Span::styled(
                "  Fill all fields to send  [Tab] Next field  [Esc] Cancel",
                Style::default().fg(colors::DIM_TEXT),
            )
        };
        lines.push(Line::from(""));
        lines.push(Line::from(status));

        let dialog = Paragraph::new(lines)
            .style(Style::default().fg(colors::BRIGHT_TEXT))
            .block(Block::default()
                .borders(Borders::ALL)
                .border_style(Style::default().fg(colors::NEON_ORANGE))
                .title(" COMPOSE MAIL ")
                .style(Style::default().bg(colors::DARK_BG)));
        f.render_widget(dialog, area);
    }
}

/// Truncate a string to max length
fn truncate(s: &str, max: usize) -> String {
    if max == 0 {
        return String::new();
    }

    let char_count = s.chars().count();
    if char_count <= max {
        let mut out = String::with_capacity(s.len().max(max));
        out.push_str(s);
        let pad = max.saturating_sub(char_count);
        for _ in 0..pad {
            out.push(' ');
        }
        return out;
    }

    if max <= 3 {
        return s.chars().take(max).collect();
    }

    let mut out: String = s.chars().take(max - 3).collect();
    out.push_str("...");
    out
}

/// Parse a timeframe string like "24h", "12h", "48h", "7d" into hours
/// Note: Currently unused but kept for potential future use.
#[allow(dead_code)]
fn parse_timeframe(s: &str) -> Option<u64> {
    let s = s.trim().to_lowercase();
    if s.is_empty() {
        return Some(24); // default
    }

    if let Some(hours) = s.strip_suffix('h') {
        return hours.parse().ok();
    }

    if let Some(days) = s.strip_suffix('d') {
        return days.parse::<u64>().ok().map(|d| d * 24);
    }

    // Try parsing as plain number (assume hours)
    s.parse().ok()
}

fn format_formula_detail(spec: &crate::engine::gastown::FormulaSpec) -> Vec<String> {
    let mut lines = Vec::new();
    lines.push(format!("Formula: {}", spec.name));
    if let Some(desc) = spec.description.as_ref() {
        lines.push(format!("Description: {}", desc));
    }
    if !spec.vars.is_empty() {
        lines.push(String::new());
        lines.push("Vars:".to_string());
        for var in spec.vars.iter() {
            let mut suffix = String::new();
            if var.required {
                suffix.push_str(" required");
            }
            if let Some(default) = var.default.as_ref() {
                suffix.push_str(&format!(" default={}", default));
            }
            let detail = if suffix.is_empty() {
                String::new()
            } else {
                format!(" ({})", suffix.trim())
            };
            let desc = var
                .description
                .as_ref()
                .map(|d| format!(" - {}", d))
                .unwrap_or_default();
            lines.push(format!("  {}{}{}", var.name, detail, desc));
        }
    }
    if !spec.steps.is_empty() {
        lines.push(String::new());
        lines.push("Steps:".to_string());
        for step in spec.steps.iter() {
            lines.push(format!("  - {}", step));
        }
    }
    lines
}

fn gate_count_for_convoy(
    convoy: &crate::engine::gastown::ConvoyStatus,
    gates: &[crate::engine::gastown::GateEntry],
) -> usize {
    if gates.is_empty() || convoy.tracked.is_empty() {
        return 0;
    }
    let issue_ids: Vec<&str> = convoy.tracked.iter().map(|issue| issue.id.as_str()).collect();
    gates
        .iter()
        .filter(|gate| {
            if let Some(target) = gate.target.as_ref() {
                issue_ids.iter().any(|id| target.contains(id))
            } else {
                false
            }
        })
        .count()
}

fn build_convoy_tree_lines(
    convoy: &crate::engine::gastown::ConvoyStatus,
    gates: &[crate::engine::gastown::GateEntry],
    max_lines: usize,
) -> Vec<Line<'static>> {
    if convoy.tracked.is_empty() {
        return Vec::new();
    }

    let mut index = HashMap::new();
    for (idx, issue) in convoy.tracked.iter().enumerate() {
        index.insert(issue.id.clone(), idx);
    }

    let gate_targets: HashSet<String> = gates
        .iter()
        .filter_map(|gate| gate.target.as_ref().map(|t| t.to_string()))
        .collect();

    let mut children: HashMap<String, Vec<&crate::engine::gastown::TrackedIssue>> = HashMap::new();
    let mut roots: Vec<&crate::engine::gastown::TrackedIssue> = Vec::new();

    for issue in &convoy.tracked {
        let deps: Vec<&String> = issue
            .depends_on
            .iter()
            .filter(|dep| index.contains_key(*dep))
            .collect();
        if deps.is_empty() {
            roots.push(issue);
        } else {
            for dep in deps {
                children.entry(dep.clone()).or_default().push(issue);
            }
        }
    }

    if roots.is_empty() {
        roots.extend(convoy.tracked.iter());
    }

    let order = |issue: &&crate::engine::gastown::TrackedIssue| index.get(&issue.id).copied().unwrap_or(usize::MAX);
    roots.sort_by_key(order);
    for list in children.values_mut() {
        list.sort_by_key(order);
    }

    let mut lines: Vec<Line<'static>> = Vec::new();
    let mut visited = HashSet::new();

    for (idx, root) in roots.iter().enumerate() {
        let is_last = idx + 1 == roots.len();
        append_convoy_issue(
            root,
            "",
            is_last,
            &children,
            &gate_targets,
            &mut visited,
            &mut lines,
            max_lines,
        );
        if lines.len() >= max_lines {
            break;
        }
    }

    lines
}

fn append_convoy_issue(
    issue: &crate::engine::gastown::TrackedIssue,
    prefix: &str,
    is_last: bool,
    children: &HashMap<String, Vec<&crate::engine::gastown::TrackedIssue>>,
    gate_targets: &HashSet<String>,
    visited: &mut HashSet<String>,
    lines: &mut Vec<Line<'static>>,
    max_lines: usize,
) {
    if lines.len() >= max_lines {
        return;
    }
    if !visited.insert(issue.id.clone()) {
        return;
    }

    let branch = if is_last { "└─" } else { "├─" };
    let worker = issue
        .worker
        .as_deref()
        .or(issue.assignee.as_deref())
        .unwrap_or("unassigned");
    let status_lower = issue.status.to_lowercase();
    let gated = gate_targets.contains(&issue.id)
        || issue.dependency_type.to_lowercase().contains("gate")
        || status_lower.contains("blocked")
        || status_lower.contains("waiting")
        || status_lower.contains("hold");
    let done = matches!(
        status_lower.as_str(),
        "done" | "closed" | "complete" | "completed" | "merged" | "extracted" | "resolved"
    );
    let marker = if gated { " ⏳" } else { "" };
    let line = format!(
        "{}{} {} [{}] {} ({}){}",
        prefix,
        branch,
        issue.id,
        issue.status,
        truncate(&issue.title, 32),
        truncate(worker, 16),
        marker
    );
    let color = if gated {
        colors::NEON_ORANGE
    } else if done {
        colors::NEON_GREEN
    } else {
        colors::DIM_TEXT
    };
    lines.push(Line::from(Span::styled(line, Style::default().fg(color))));

    let next_prefix = if is_last {
        format!("{prefix}   ")
    } else {
        format!("{prefix}│  ")
    };
    if let Some(kids) = children.get(&issue.id) {
        for (idx, child) in kids.iter().enumerate() {
            append_convoy_issue(
                child,
                &next_prefix,
                idx + 1 == kids.len(),
                children,
                gate_targets,
                visited,
                lines,
                max_lines,
            );
            if lines.len() >= max_lines {
                return;
            }
        }
    }
}

fn hook_lifecycle_label(status: &str) -> (&'static str, Color) {
    let lower = status.to_lowercase();
    if lower.contains("suspend") {
        ("Suspended", colors::NEON_RED)
    } else if lower.contains("park") || lower.contains("pause") {
        ("Paused", colors::NEON_ORANGE)
    } else if lower.contains("hook") || lower.contains("active") {
        ("Active", colors::NEON_GREEN)
    } else if lower.contains("idle") || lower.contains("empty") {
        ("Idle", colors::DIM_TEXT)
    } else if lower.contains("done") || lower.contains("complete") || lower.contains("closed") {
        ("Completed", colors::NEON_CYAN)
    } else {
        ("Unknown", colors::DIM_TEXT)
    }
}

/// Format a progress bar
fn format_progress_bar(percent: f32, width: usize) -> String {
    let filled = ((percent / 100.0) * width as f32) as usize;
    let empty = width.saturating_sub(filled);
    format!("[{}{}] {:>3.0}%", "█".repeat(filled), "░".repeat(empty), percent)
}

fn should_refresh(last: &Instant, interval: Duration) -> bool {
    last.elapsed() >= interval
}

fn extract_mayor_prompt(lines: Vec<String>) -> (Vec<String>, String) {
    if lines.is_empty() {
        return (Vec::new(), String::new());
    }

    if let Some(idx) = lines.iter().rposition(|line| line.contains("[INPUT NEEDED]")) {
        let line = lines[idx].clone();
        let question = line
            .split("[INPUT NEEDED]")
            .nth(1)
            .unwrap_or("")
            .trim()
            .to_string();
        let start = idx.saturating_sub(6);
        let context = lines[start..].to_vec();
        return (context, question);
    }

    let start = lines.len().saturating_sub(12);
    let context = lines[start..].to_vec();
    (context, String::new())
}

fn value_or_unknown(value: &str) -> &str {
    if value.trim().is_empty() {
        "unknown"
    } else {
        value
    }
}

fn is_mayor_agent(agent: &AgentRuntime) -> bool {
    let name = agent.name.to_lowercase();
    let role = agent.role.to_lowercase();
    name == "mayor" || role == "coordinator"
}

fn inject_boot_runner(runners: &mut Vec<RunnerSummary>, boot: &BootStatus) {
    let status = if boot.state.trim().is_empty() {
        "idle".to_string()
    } else {
        boot.state.clone()
    };
    let current_job = boot
        .last_action
        .clone()
        .or_else(|| boot.last_error.clone());
    let summary = RunnerSummary {
        id: "runner-boot".to_string(),
        callsign: "BOOT".to_string(),
        provider: "boot".to_string(),
        status,
        current_job,
        completed_jobs: 0,
    };

    if let Some(existing) = runners.iter_mut().find(|runner| runner.id == summary.id) {
        *existing = summary;
    } else {
        runners.push(summary);
    }
}

fn persona_label(role: &str) -> &'static str {
    match role {
        "mayor" | "coordinator" => "[GRID MASTER]",
        "deacon" | "health-check" => "[PHOENIX]",
        "witness" => "[CHRONICLER]",
        "refinery" => "[FORGE]",
        "polecat" => "[DATA RUNNER]",
        "crew" => "[FIXER]",
        "dog" | "boot" => "[B.O.O.T]",
        _ => "[AGENT]",
    }
}

fn agent_name(agent: &AgentRuntime) -> String {
    if !agent.name.is_empty() {
        agent.name.clone()
    } else if !agent.address.is_empty() {
        agent.address.clone()
    } else {
        "unknown".to_string()
    }
}

fn agent_status(agent: &AgentRuntime) -> String {
    if !agent.running {
        "offline".to_string()
    } else if agent.has_work {
        "working".to_string()
    } else {
        "idle".to_string()
    }
}

fn agent_work(agent: &AgentRuntime) -> String {
    if let Some(title) = &agent.work_title {
        if title.is_empty() {
            "hooked".to_string()
        } else {
            title.clone()
        }
    } else if let Some(hook) = &agent.hook_bead {
        hook.clone()
    } else {
        "no hook".to_string()
    }
}

const MASTERPLAN_PROMPT: &str = "I want you to start the master plan operation.  defintion of done is all plans in repo are fully complete.  ensure you follow all repo directions, planning guidelines and agent instructions.";
const MAYOR_PROMPT_PROTOCOL: &str = "OPERATOR PROTOCOL — If you need operator direction, do ALL of the following:\n1) Add label `ch:input` to this bead\n2) Set status to `hooked`\n3) Print a line that begins with \"[INPUT NEEDED]\" followed by your question.";
const MAYOR_GUARDRAILS: &str = "GUARDRAILS — Do not run destructive commands (rm -rf, git reset --hard, force-push, delete branches) outside the allowed roots below. If a task requires changes outside allowed roots, stop and request explicit operator approval.";
const MAYOR_RIG_BOOTSTRAP: &str = "RIG BOOTSTRAP — If a task requires a new rig, run `gt rig add <rig> <path>` from the town root before starting the work.";
const MAYOR_FOCUS: &str = "FOCUS — This bead is the single source of truth. Ignore prior tasks and do NOT open plan files unless this bead explicitly requests them.";
// Swarm formula name is constructed dynamically as "{rig}-swarm"
fn swarm_formula_name(rig_name: Option<&str>) -> String {
    match rig_name {
        Some(name) => format!("{}-swarm", name),
        None => "rig-swarm".to_string(),
    }
}

fn build_mayor_prompt_protocol(working_dir: &std::path::Path, gastown: Option<&GastownBackend>) -> String {
    let mut allowed: Vec<String> = Vec::new();
    allowed.push(working_dir.display().to_string());
    if let Ok(home) = std::env::var("HOME") {
        let home_path = std::path::PathBuf::from(home);
        let code_root = home_path.join("Code");
        allowed.push(code_root.display().to_string());
        allowed.push(code_root.join("gt").display().to_string());
        allowed.push(home_path.join("gt").display().to_string());
    }
    if let Some(gt) = gastown {
        if let Some(root) = gt.config().town_root.as_ref() {
            allowed.push(root.display().to_string());
        }
        allowed.push(gt.config().rig_root.display().to_string());
    }

    allowed.sort();
    allowed.dedup();

    let allowed_lines = allowed
        .into_iter()
        .map(|path| format!("- {}", path))
        .collect::<Vec<_>>()
        .join("\n");

    format!(
        "{}\n\n{}\n{}\n{}\nAllowed roots:\n{}",
        MAYOR_PROMPT_PROTOCOL,
        MAYOR_GUARDRAILS,
        MAYOR_RIG_BOOTSTRAP,
        MAYOR_FOCUS,
        allowed_lines
    )
}

/// Create a centered rectangle
fn centered_rect(percent_x: u16, percent_y: u16, r: Rect) -> Rect {
    let popup_layout = Layout::default()
        .direction(Direction::Vertical)
        .constraints([
            Constraint::Percentage((100 - percent_y) / 2),
            Constraint::Percentage(percent_y),
            Constraint::Percentage((100 - percent_y) / 2),
        ])
        .split(r);

    Layout::default()
        .direction(Direction::Horizontal)
        .constraints([
            Constraint::Percentage((100 - percent_x) / 2),
            Constraint::Percentage(percent_x),
            Constraint::Percentage((100 - percent_x) / 2),
        ])
        .split(popup_layout[1])[1]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_truncate() {
        assert_eq!(truncate("hello", 10), "hello     ");
        assert_eq!(truncate("hello world test", 10), "hello w...");
    }

    #[test]
    fn test_truncate_unicode() {
        let out = truncate("“test”", 5);
        assert_eq!(out.chars().count(), 5);
        assert_eq!(out, "“t...");
    }

    #[test]
    fn test_progress_bar() {
        let bar = format_progress_bar(50.0, 10);
        assert!(bar.contains("█████"));
        assert!(bar.contains("░░░░░"));
        assert!(bar.contains("50%"));
    }
}
