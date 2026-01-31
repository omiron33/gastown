//! Deck Telemetry - Persistent execution tracking
//!
//! Tracks cumulative Gastown activity metrics that persist across TUI sessions.
//! Data is stored in PostgreSQL database with JSON file fallback.

use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::{SystemTime, UNIX_EPOCH};

use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};

use crate::db;

/// Schema version for migrations
const TELEMETRY_SCHEMA_VERSION: u32 = 1;

/// Default telemetry filename (fallback)
const TELEMETRY_FILENAME: &str = ".gt-engine-telemetry.json";

/// Persistent telemetry data
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Telemetry {
    /// Schema version for future migrations
    pub schema_version: u32,

    /// Execution counters
    pub counters: TelemetryCounters,

    /// Timestamps for last activity
    pub timestamps: TelemetryTimestamps,

    /// Session info
    pub session: SessionInfo,

    /// Whether we're using database storage (vs JSON fallback)
    #[serde(skip)]
    pub using_database: bool,
}

/// Cumulative counters that persist across sessions
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct TelemetryCounters {
    /// Total convoys spawned
    pub convoys_spawned: u64,

    /// Total convoys completed
    pub convoys_completed: u64,

    /// Total plans executed
    pub plans_executed: u64,

    /// Total phases completed
    pub phases_completed: u64,

    /// Total jobs/tasks completed
    pub jobs_completed: u64,

    /// Total jobs failed
    pub jobs_failed: u64,

    /// Total mails sent (by overseer)
    pub mails_sent: u64,

    /// Total mails received
    pub mails_received: u64,

    /// Total mails read
    pub mails_read: u64,

    /// Total commands executed in TUI
    pub commands_executed: u64,

    /// Total polecats spawned
    pub polecats_spawned: u64,

    /// Total gates resolved
    pub gates_resolved: u64,

    /// Total manual refreshes
    pub manual_refreshes: u64,

    /// Total dashboard views
    pub dashboard_views: u64,

    /// Total TUI sessions started
    pub sessions_started: u64,
}

/// Timestamps for last activity events
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct TelemetryTimestamps {
    /// Last convoy spawned (unix timestamp)
    pub last_convoy_spawned: Option<u64>,

    /// Last convoy completed
    pub last_convoy_completed: Option<u64>,

    /// Last job completed
    pub last_job_completed: Option<u64>,

    /// Last mail sent
    pub last_mail_sent: Option<u64>,

    /// Last mail received
    pub last_mail_received: Option<u64>,

    /// Last TUI refresh
    pub last_refresh: Option<u64>,

    /// Last dashboard view
    pub last_dashboard_view: Option<u64>,

    /// Last telemetry save
    pub last_saved: Option<u64>,

    /// Telemetry first created
    pub created_at: Option<u64>,

    /// Last reset
    pub last_reset: Option<u64>,

    /// Last agent action (any activity - tool call, message, etc.)
    pub last_agent_action: Option<u64>,

    /// Last git commit timestamp (from repo, not from us)
    #[serde(skip)]
    pub last_git_commit: Option<u64>,
}

/// Current session info (not persisted across restarts)
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct SessionInfo {
    /// Session start time (unix timestamp)
    pub started_at: Option<u64>,

    /// Commands this session
    pub session_commands: u64,

    /// Refreshes this session
    pub session_refreshes: u64,

    /// Jobs completed this session
    pub session_jobs_completed: u64,

    /// Mails sent this session
    pub session_mails_sent: u64,

    /// Dashboard views this session
    pub session_dashboard_views: u64,
}

impl Default for Telemetry {
    fn default() -> Self {
        let now = current_timestamp();
        Self {
            schema_version: TELEMETRY_SCHEMA_VERSION,
            counters: TelemetryCounters::default(),
            timestamps: TelemetryTimestamps {
                created_at: Some(now),
                ..Default::default()
            },
            session: SessionInfo {
                started_at: Some(now),
                ..Default::default()
            },
            using_database: false,
        }
    }
}

impl Telemetry {
    /// Load telemetry from database, falling back to JSON file
    pub fn load(root: &Path) -> Result<Self> {
        // Try database first
        if let Some(mut telemetry) = Self::load_from_db() {
            telemetry.using_database = true;
            // Reset session info for new session
            telemetry.session = SessionInfo {
                started_at: Some(current_timestamp()),
                ..Default::default()
            };
            telemetry.counters.sessions_started += 1;
            // Save the incremented session count
            let _ = telemetry.save_to_db();
            return Ok(telemetry);
        }

        // Fall back to JSON file
        let path = telemetry_path(root);
        Self::load_from_file(&path)
    }

    /// Load from database
    fn load_from_db() -> Option<Self> {
        let mut client = db::try_connect()?;

        let row = client
            .query_one(
                r#"
                SELECT
                    schema_version,
                    convoys_spawned, convoys_completed, plans_executed, phases_completed,
                    jobs_completed, jobs_failed, mails_sent, mails_received, mails_read,
                    commands_executed, polecats_spawned, gates_resolved, manual_refreshes,
                    dashboard_views, sessions_started,
                    last_convoy_spawned, last_convoy_completed, last_job_completed,
                    last_mail_sent, last_mail_received, last_refresh, last_dashboard_view,
                    last_saved, created_at, last_reset, last_agent_action
                FROM deck_telemetry
                WHERE id = 1
                "#,
                &[],
            )
            .ok()?;

        Some(Telemetry {
            schema_version: row.get::<_, i32>("schema_version") as u32,
            counters: TelemetryCounters {
                convoys_spawned: row.get::<_, i64>("convoys_spawned") as u64,
                convoys_completed: row.get::<_, i64>("convoys_completed") as u64,
                plans_executed: row.get::<_, i64>("plans_executed") as u64,
                phases_completed: row.get::<_, i64>("phases_completed") as u64,
                jobs_completed: row.get::<_, i64>("jobs_completed") as u64,
                jobs_failed: row.get::<_, i64>("jobs_failed") as u64,
                mails_sent: row.get::<_, i64>("mails_sent") as u64,
                mails_received: row.get::<_, i64>("mails_received") as u64,
                mails_read: row.get::<_, i64>("mails_read") as u64,
                commands_executed: row.get::<_, i64>("commands_executed") as u64,
                polecats_spawned: row.get::<_, i64>("polecats_spawned") as u64,
                gates_resolved: row.get::<_, i64>("gates_resolved") as u64,
                manual_refreshes: row.get::<_, i64>("manual_refreshes") as u64,
                dashboard_views: row.get::<_, i64>("dashboard_views") as u64,
                sessions_started: row.get::<_, i64>("sessions_started") as u64,
            },
            timestamps: TelemetryTimestamps {
                last_convoy_spawned: row.get::<_, Option<i64>>("last_convoy_spawned").map(|v| v as u64),
                last_convoy_completed: row.get::<_, Option<i64>>("last_convoy_completed").map(|v| v as u64),
                last_job_completed: row.get::<_, Option<i64>>("last_job_completed").map(|v| v as u64),
                last_mail_sent: row.get::<_, Option<i64>>("last_mail_sent").map(|v| v as u64),
                last_mail_received: row.get::<_, Option<i64>>("last_mail_received").map(|v| v as u64),
                last_refresh: row.get::<_, Option<i64>>("last_refresh").map(|v| v as u64),
                last_dashboard_view: row.get::<_, Option<i64>>("last_dashboard_view").map(|v| v as u64),
                last_saved: row.get::<_, Option<i64>>("last_saved").map(|v| v as u64),
                created_at: row.get::<_, Option<i64>>("created_at").map(|v| v as u64),
                last_reset: row.get::<_, Option<i64>>("last_reset").map(|v| v as u64),
                last_agent_action: row.get::<_, Option<i64>>("last_agent_action").map(|v| v as u64),
                last_git_commit: None, // Not persisted, calculated on-demand
            },
            session: SessionInfo::default(),
            using_database: true,
        })
    }

    /// Load telemetry from JSON file
    fn load_from_file(path: &Path) -> Result<Self> {
        let mut telemetry = if path.exists() {
            let content = fs::read_to_string(path)
                .with_context(|| format!("reading telemetry from {}", path.display()))?;

            let mut t: Telemetry = serde_json::from_str(&content)
                .with_context(|| "parsing telemetry JSON")?;

            // Migrate if needed
            if t.schema_version < TELEMETRY_SCHEMA_VERSION {
                t = Self::migrate(t);
            }
            t
        } else {
            Self::default()
        };

        // Reset session info for new session and count this session
        telemetry.session = SessionInfo {
            started_at: Some(current_timestamp()),
            ..Default::default()
        };
        telemetry.counters.sessions_started += 1;
        telemetry.using_database = false;

        Ok(telemetry)
    }

    /// Save telemetry to database and JSON file (belt and suspenders)
    pub fn save(&mut self, root: &Path) -> Result<()> {
        self.timestamps.last_saved = Some(current_timestamp());

        // Try database first
        match self.save_to_db() {
            Ok(()) => {
                self.using_database = true;
            }
            Err(e) => {
                eprintln!("[telemetry] DB save failed: {e}");
            }
        }

        // Also save to JSON as backup
        let path = telemetry_path(root);
        self.save_to_file(&path)
    }

    /// Save to database
    fn save_to_db(&self) -> Result<()> {
        let mut client = db::try_connect()
            .ok_or_else(|| anyhow::anyhow!("Database not available"))?;

        client.execute(
            r#"
            UPDATE deck_telemetry SET
                schema_version = $1,
                convoys_spawned = $2, convoys_completed = $3, plans_executed = $4,
                phases_completed = $5, jobs_completed = $6, jobs_failed = $7,
                mails_sent = $8, mails_received = $9, mails_read = $10,
                commands_executed = $11, polecats_spawned = $12, gates_resolved = $13,
                manual_refreshes = $14, dashboard_views = $15, sessions_started = $16,
                last_convoy_spawned = $17, last_convoy_completed = $18, last_job_completed = $19,
                last_mail_sent = $20, last_mail_received = $21, last_refresh = $22,
                last_dashboard_view = $23, last_saved = $24, created_at = $25,
                last_reset = $26, last_agent_action = $27
            WHERE id = 1
            "#,
            &[
                &(self.schema_version as i32),                              // $1
                &(self.counters.convoys_spawned as i64),                    // $2
                &(self.counters.convoys_completed as i64),                  // $3
                &(self.counters.plans_executed as i64),                     // $4
                &(self.counters.phases_completed as i64),                   // $5
                &(self.counters.jobs_completed as i64),                     // $6
                &(self.counters.jobs_failed as i64),                        // $7
                &(self.counters.mails_sent as i64),                         // $8
                &(self.counters.mails_received as i64),                     // $9
                &(self.counters.mails_read as i64),                         // $10
                &(self.counters.commands_executed as i64),                   // $11
                &(self.counters.polecats_spawned as i64),                   // $12
                &(self.counters.gates_resolved as i64),                     // $13
                &(self.counters.manual_refreshes as i64),                   // $14
                &(self.counters.dashboard_views as i64),                    // $15
                &(self.counters.sessions_started as i64),                   // $16
                &self.timestamps.last_convoy_spawned.map(|v| v as i64),     // $17
                &self.timestamps.last_convoy_completed.map(|v| v as i64),   // $18
                &self.timestamps.last_job_completed.map(|v| v as i64),      // $19
                &self.timestamps.last_mail_sent.map(|v| v as i64),          // $20
                &self.timestamps.last_mail_received.map(|v| v as i64),      // $21
                &self.timestamps.last_refresh.map(|v| v as i64),            // $22
                &self.timestamps.last_dashboard_view.map(|v| v as i64),     // $23
                &self.timestamps.last_saved.map(|v| v as i64),              // $24
                &self.timestamps.created_at.map(|v| v as i64),              // $25
                &self.timestamps.last_reset.map(|v| v as i64),              // $26
                &self.timestamps.last_agent_action.map(|v| v as i64),       // $27
            ],
        ).context("updating deck_telemetry")?;

        Ok(())
    }

    /// Save telemetry to JSON file
    fn save_to_file(&self, path: &Path) -> Result<()> {
        let content = serde_json::to_string_pretty(self)
            .context("serializing telemetry")?;

        // Ensure parent directory exists
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).ok();
        }

        fs::write(path, content)
            .with_context(|| format!("writing telemetry to {}", path.display()))?;

        Ok(())
    }

    /// Reset all counters and timestamps (keeps schema version)
    pub fn reset(&mut self) {
        let now = current_timestamp();
        self.counters = TelemetryCounters::default();
        self.timestamps = TelemetryTimestamps {
            created_at: Some(now),
            last_reset: Some(now),
            ..Default::default()
        };
        self.session = SessionInfo {
            started_at: Some(now),
            ..Default::default()
        };
    }

    /// Migrate from older schema versions
    fn migrate(mut old: Telemetry) -> Telemetry {
        // Future migrations go here
        old.schema_version = TELEMETRY_SCHEMA_VERSION;
        old
    }

    /// Get storage mode indicator for display
    pub fn storage_mode(&self) -> &'static str {
        if self.using_database {
            "DB"
        } else {
            "JSON"
        }
    }

    // --- Counter increment methods ---

    pub fn record_convoy_spawned(&mut self) {
        self.counters.convoys_spawned += 1;
        self.timestamps.last_convoy_spawned = Some(current_timestamp());
    }

    pub fn record_convoy_completed(&mut self) {
        self.counters.convoys_completed += 1;
        self.timestamps.last_convoy_completed = Some(current_timestamp());
    }

    pub fn record_plan_executed(&mut self) {
        self.counters.plans_executed += 1;
    }

    pub fn record_phase_completed(&mut self) {
        self.counters.phases_completed += 1;
    }

    pub fn record_job_completed(&mut self) {
        self.counters.jobs_completed += 1;
        self.session.session_jobs_completed += 1;
        self.timestamps.last_job_completed = Some(current_timestamp());
    }

    pub fn record_job_failed(&mut self) {
        self.counters.jobs_failed += 1;
    }

    pub fn record_mail_sent(&mut self) {
        self.counters.mails_sent += 1;
        self.session.session_mails_sent += 1;
        self.timestamps.last_mail_sent = Some(current_timestamp());
    }

    pub fn record_mail_received(&mut self) {
        self.counters.mails_received += 1;
        self.timestamps.last_mail_received = Some(current_timestamp());
    }

    pub fn record_mail_read(&mut self) {
        self.counters.mails_read += 1;
    }

    pub fn record_command(&mut self) {
        self.counters.commands_executed += 1;
        self.session.session_commands += 1;
    }

    pub fn record_polecat_spawned(&mut self) {
        self.counters.polecats_spawned += 1;
    }

    pub fn record_gate_resolved(&mut self) {
        self.counters.gates_resolved += 1;
    }

    pub fn record_refresh(&mut self) {
        self.counters.manual_refreshes += 1;
        self.session.session_refreshes += 1;
        self.timestamps.last_refresh = Some(current_timestamp());
    }

    /// Record a dashboard view event (summary, focus, reminder, etc.)
    pub fn record_dashboard_viewed(&mut self, dashboard_type: &str) {
        self.counters.dashboard_views += 1;
        self.session.session_dashboard_views += 1;
        self.timestamps.last_dashboard_view = Some(current_timestamp());
        // Store last dashboard type for debugging/analytics
        let _ = dashboard_type; // Used for future per-type tracking
    }

    /// Record any agent action (tool call, message, output, etc.)
    pub fn record_agent_action(&mut self) {
        self.timestamps.last_agent_action = Some(current_timestamp());
    }

    // --- Display helpers ---

    /// Format a timestamp as relative time (e.g., "2m ago", "3h ago")
    pub fn format_relative(timestamp: Option<u64>) -> String {
        let Some(ts) = timestamp else {
            return "never".to_string();
        };

        let now = current_timestamp();
        if ts > now {
            return "just now".to_string();
        }

        let elapsed = now - ts;

        if elapsed < 60 {
            format!("{}s ago", elapsed)
        } else if elapsed < 3600 {
            format!("{}m ago", elapsed / 60)
        } else if elapsed < 86400 {
            format!("{}h ago", elapsed / 3600)
        } else {
            format!("{}d ago", elapsed / 86400)
        }
    }

    /// Get session duration as formatted string
    pub fn session_duration(&self) -> String {
        let Some(started) = self.session.started_at else {
            return "unknown".to_string();
        };

        let now = current_timestamp();
        let elapsed = now.saturating_sub(started);

        if elapsed < 60 {
            format!("{}s", elapsed)
        } else if elapsed < 3600 {
            format!("{}m {}s", elapsed / 60, elapsed % 60)
        } else {
            format!("{}h {}m", elapsed / 3600, (elapsed % 3600) / 60)
        }
    }

    /// Update last git commit timestamp by querying the repo
    pub fn update_git_commit_time(&mut self, repo_path: &Path) {
        self.timestamps.last_git_commit = get_last_commit_timestamp(repo_path);
    }
}

/// Get the timestamp of the last git commit in the repository
fn get_last_commit_timestamp(repo_path: &Path) -> Option<u64> {
    let output = Command::new("git")
        .current_dir(repo_path)
        .args(["log", "-1", "--format=%ct"])
        .output()
        .ok()?;

    if !output.status.success() {
        return None;
    }

    let timestamp_str = String::from_utf8_lossy(&output.stdout);
    timestamp_str.trim().parse::<u64>().ok()
}

/// Get current unix timestamp
fn current_timestamp() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

/// Get the telemetry file path for a given root
fn telemetry_path(root: &Path) -> PathBuf {
    root.join(TELEMETRY_FILENAME)
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn test_telemetry_default() {
        let t = Telemetry::default();
        assert_eq!(t.schema_version, TELEMETRY_SCHEMA_VERSION);
        assert_eq!(t.counters.convoys_spawned, 0);
        assert!(t.timestamps.created_at.is_some());
    }

    #[test]
    fn test_telemetry_save_load_file() {
        let dir = tempdir().unwrap();
        let path = dir.path().join(TELEMETRY_FILENAME);

        let mut t = Telemetry::default();
        t.counters.convoys_spawned = 5;
        t.counters.mails_sent = 10;

        t.save_to_file(&path).unwrap();

        let loaded = Telemetry::load_from_file(&path).unwrap();
        assert_eq!(loaded.counters.convoys_spawned, 5);
        assert_eq!(loaded.counters.mails_sent, 10);
        // Session is reset on load
        assert_eq!(loaded.session.session_mails_sent, 0);
    }

    #[test]
    fn test_telemetry_reset() {
        let mut t = Telemetry::default();
        t.counters.convoys_spawned = 100;
        t.counters.mails_sent = 50;

        t.reset();

        assert_eq!(t.counters.convoys_spawned, 0);
        assert_eq!(t.counters.mails_sent, 0);
        assert!(t.timestamps.last_reset.is_some());
    }

    #[test]
    fn test_format_relative() {
        let now = current_timestamp();
        assert_eq!(Telemetry::format_relative(None), "never");
        assert_eq!(Telemetry::format_relative(Some(now)), "0s ago");
        assert_eq!(Telemetry::format_relative(Some(now - 30)), "30s ago");
        assert_eq!(Telemetry::format_relative(Some(now - 120)), "2m ago");
        assert_eq!(Telemetry::format_relative(Some(now - 7200)), "2h ago");
    }

    #[test]
    fn test_storage_mode() {
        let mut t = Telemetry::default();
        assert_eq!(t.storage_mode(), "JSON");

        t.using_database = true;
        assert_eq!(t.storage_mode(), "DB");
    }
}
