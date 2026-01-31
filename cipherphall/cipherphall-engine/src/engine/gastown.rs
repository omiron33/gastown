//! Gastown CLI integration
//!
//! Provides a lightweight wrapper around `gt` + `bd` for Cipherphall to
//! surface real Gastown orchestration data in the TUI and Tauri APIs.

use std::path::{Path, PathBuf};
use std::fs;
use std::process::{Command, Stdio};
use std::sync::{Arc, atomic::{AtomicBool, Ordering}};
use std::time::{Duration, Instant};

use anyhow::{anyhow, Context, Result};
use serde::Deserialize;
use serde_json::Value;
use chrono::{DateTime, Utc};

use super::types::{
    JobStatus, JobSummary, OperationId, OperationStatus, OperationSummary, RunnerId, RunnerSummary,
    ThreatLevel,
};

/// Warning banner text reflecting the author's usage stance.
pub const GASTOWN_WARNING: &str =
    "WARN: Gastown mode is advanced/unsafe/expensive. Use only if you know what you are doing.";

const COMMAND_TIMEOUT: Duration = Duration::from_secs(30);

/// Gastown configuration.
#[derive(Debug, Clone)]
pub struct GastownConfig {
    pub town_root: Option<PathBuf>,
    pub rig_root: PathBuf,
}

impl GastownConfig {
    pub fn new(rig_root: PathBuf, town_root: Option<PathBuf>) -> Self {
        Self { town_root, rig_root }
    }
}

pub fn resolve_rig_root(working_dir: &Path, town_root: Option<&PathBuf>) -> PathBuf {
    if let Some(root) = town_root {
        if let Ok(working_canon) = working_dir.canonicalize() {
            let rigs_path = root.join("mayor").join("rigs.json");
            if let Ok(contents) = fs::read_to_string(&rigs_path) {
                if let Ok(value) = serde_json::from_str::<Value>(&contents) {
                    if let Some(rigs) = value.get("rigs").and_then(|v| v.as_object()) {
                        let mut rig_candidates: Vec<PathBuf> = Vec::new();
                        for (rig_name, rig_info) in rigs.iter() {
                            let Some(git_url) = rig_info.get("git_url").and_then(|v| v.as_str()) else {
                                continue;
                            };
                            if let Ok(rig_canon) = Path::new(git_url).canonicalize() {
                                if working_canon == rig_canon || working_canon.starts_with(&rig_canon) {
                                    return rig_canon;
                                }

                                if working_dir.starts_with(root) {
                                    if let Some(name) = working_dir.file_name() {
                                        if name.to_string_lossy() == rig_name.as_str() {
                                            let candidate = root.join(rig_name);
                                            if candidate.join(".beads").is_dir() {
                                                return candidate;
                                            }
                                            return rig_canon;
                                        }
                                    }
                                }

                                // Check rig workspace (town_root/rig_name) for .beads, not git_url
                                let rig_workspace = root.join(rig_name);
                                if rig_workspace.join(".beads").is_dir() {
                                    rig_candidates.push(rig_workspace);
                                }
                            }
                        }
                        if rig_candidates.len() == 1 {
                            return rig_candidates.remove(0);
                        }
                    }
                }
            }
        }
        if let Some(name) = working_dir.file_name() {
            let candidate = root.join(name);
            if candidate.join(".beads").is_dir() {
                return candidate;
            }
        }
    }

    if let Ok(canon) = working_dir.canonicalize() {
        return canon;
    }
    working_dir.to_path_buf()
}

/// Gastown CLI client.
#[derive(Debug, Clone)]
pub struct GastownBackend {
    config: GastownConfig,
    bd_init_attempted: Arc<AtomicBool>,
}

impl GastownBackend {
    pub fn new(config: GastownConfig) -> Self {
        Self {
            config,
            bd_init_attempted: Arc::new(AtomicBool::new(false)),
        }
    }

    pub fn config(&self) -> &GastownConfig {
        &self.config
    }

    pub fn rig_name(&self) -> Option<String> {
        // Only return a rig name if we're actually in a rig (has .beads/)
        if !self.config.rig_root.join(".beads").is_dir() {
            return None;
        }
        // Don't treat the town root itself as a rig
        if let Some(town_root) = &self.config.town_root {
            if self.config.rig_root == *town_root {
                return None;
            }
        }
        self.config
            .rig_root
            .file_name()
            .map(|name| name.to_string_lossy().to_string())
    }

    fn rig_root_for_name(&self, rig_name: &str) -> Option<PathBuf> {
        if let Some(current) = self.rig_name() {
            if current == rig_name {
                return Some(self.config.rig_root.clone());
            }
        }
        let root = self.config.town_root.as_ref()?;
        let rigs_path = root.join("mayor").join("rigs.json");
        let contents = fs::read_to_string(&rigs_path).ok()?;
        let value: Value = serde_json::from_str(&contents).ok()?;
        let rig_info = value.get("rigs")?.get(rig_name)?;
        let git_url = rig_info.get("git_url")?.as_str()?;
        Some(PathBuf::from(git_url))
    }

    fn gt_command(&self) -> Command {
        let mut cmd = Command::new("gt");
        if let Some(root) = &self.config.town_root {
            cmd.current_dir(root);
            cmd.env("GT_TOWN_ROOT", root);
            cmd.env("GT_ROOT", root);
        }
        cmd.env("BD_NO_DAEMON", "1");
        cmd
    }

    fn gt_command_in_dir(&self, dir: &Path, set_town_root: bool) -> Command {
        let mut cmd = Command::new("gt");
        cmd.current_dir(dir);
        if set_town_root {
            if let Some(root) = &self.config.town_root {
                cmd.env("GT_TOWN_ROOT", root);
                cmd.env("GT_ROOT", root);
            }
        }
        cmd.env("BD_NO_DAEMON", "1");
        cmd
    }

    fn bd_command(&self) -> Command {
        let mut cmd = Command::new("bd");
        cmd.current_dir(&self.config.rig_root);
        // Use rig name as BD_ACTOR for proper bead attribution
        let actor = self.rig_name().unwrap_or_else(|| "rig".to_string());
        cmd.env("BD_ACTOR", actor);
        // Use daemon if available
        cmd.env_remove("BD_NO_DAEMON");
        cmd
    }

    fn bd_command_in_dir(&self, dir: &Path) -> Command {
        let mut cmd = Command::new("bd");
        cmd.current_dir(dir);
        let actor = self.rig_name().unwrap_or_else(|| "rig".to_string());
        cmd.env("BD_ACTOR", actor);
        // Use daemon if available
        cmd.env_remove("BD_NO_DAEMON");
        cmd
    }

    fn bd_command_daemon_in_dir(&self, dir: &Path) -> Command {
        let mut cmd = Command::new("bd");
        cmd.current_dir(dir);
        let actor = self.rig_name().unwrap_or_else(|| "rig".to_string());
        cmd.env("BD_ACTOR", actor);
        // Override gtrun's BD_NO_DAEMON so activity can use the daemon.
        cmd.env_remove("BD_NO_DAEMON");
        cmd
    }

    fn command_exists(command: &str) -> bool {
        Command::new("which")
            .arg(command)
            .output()
            .map(|o| o.status.success())
            .unwrap_or(false)
    }

    pub fn tmux_available(&self) -> bool {
        Self::command_exists("tmux")
    }

    pub fn mayor_output(&self, max_lines: usize) -> Result<Vec<String>> {
        if !Self::command_exists("tmux") {
            return Ok(Vec::new());
        }

        let max_lines = max_lines.max(1);
        let start = format!("-{}", max_lines);
        let output = Command::new("tmux")
            .args(["capture-pane", "-pt", "hq-mayor", "-S", start.as_str()])
            .output()
            .context("failed to spawn tmux capture-pane")?;

        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            let message = stderr.trim();
            if message.contains("no such session") || message.contains("can't find session") {
                return Ok(Vec::new());
            }
            let stdout = String::from_utf8_lossy(&output.stdout);
            let fallback = if !message.is_empty() {
                message.to_string()
            } else if !stdout.trim().is_empty() {
                stdout.trim().to_string()
            } else {
                format!("exit status: {}", output.status)
            };
            return Err(anyhow!(fallback));
        }

        let stdout = String::from_utf8_lossy(&output.stdout);
        let mut lines: Vec<String> = stdout
            .lines()
            .map(|line| line.trim_end_matches('\r').to_string())
            .collect();
        while lines.last().map(|line| line.trim().is_empty()).unwrap_or(false) {
            lines.pop();
        }
        Ok(lines)
    }

    pub fn mayor_send(&self, message: &str) -> Result<()> {
        if !Self::command_exists("tmux") {
            return Err(anyhow!("tmux not found; cannot send to Mayor"));
        }
        let message = message.trim();
        if message.is_empty() {
            return Ok(());
        }

        let output = Command::new("tmux")
            .args(["send-keys", "-t", "hq-mayor", message, "Enter"])
            .output()
            .context("failed to spawn tmux send-keys")?;

        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            let stdout = String::from_utf8_lossy(&output.stdout);
            let message = if !stderr.trim().is_empty() {
                stderr.trim().to_string()
            } else if !stdout.trim().is_empty() {
                stdout.trim().to_string()
            } else {
                format!("exit status: {}", output.status)
            };
            return Err(anyhow!(message));
        }

        Ok(())
    }

    pub fn respond_to_mayor(&self, job_id: &str, message: &str) -> Result<()> {
        self.mayor_send(message)?;
        let args = ["update", job_id, "--status=in_progress", "--add-label", "ch:job"];
        let _ = self.run_bd_json(&args)?;
        Ok(())
    }

    pub fn mayor_send_keys(&self, keys: &[&str]) -> Result<()> {
        if !Self::command_exists("tmux") {
            return Err(anyhow!("tmux not found; cannot send to Mayor"));
        }
        if keys.is_empty() {
            return Ok(());
        }

        let output = Command::new("tmux")
            .args(["send-keys", "-t", "hq-mayor"])
            .args(keys)
            .output()
            .context("failed to spawn tmux send-keys")?;

        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            let stdout = String::from_utf8_lossy(&output.stdout);
            let message = if !stderr.trim().is_empty() {
                stderr.trim().to_string()
            } else if !stdout.trim().is_empty() {
                stdout.trim().to_string()
            } else {
                format!("exit status: {}", output.status)
            };
            return Err(anyhow!(message));
        }

        Ok(())
    }

    pub fn mayor_ack_permissions(&self) -> Result<()> {
        self.mayor_send_keys(&["Enter"])
    }

    pub fn mayor_hook_id(&self) -> Result<Option<String>> {
        let raw = self.run_gt_json(&["hook", "show", "mayor", "--json"])?;
        let status: HookShow = serde_json::from_str(&raw).context("parse gt hook show")?;
        if status.status == "empty" || status.bead_id.trim().is_empty() {
            return Ok(None);
        }
        Ok(Some(status.bead_id))
    }

    pub fn mayor_interrupt(&self) -> Result<()> {
        if !Self::command_exists("tmux") {
            return Err(anyhow!("tmux not found; cannot interrupt Mayor"));
        }

        let output = Command::new("tmux")
            .args(["send-keys", "-t", "hq-mayor", "C-c"])
            .output()
            .context("failed to spawn tmux send-keys")?;

        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            let stdout = String::from_utf8_lossy(&output.stdout);
            let message = if !stderr.trim().is_empty() {
                stderr.trim().to_string()
            } else if !stdout.trim().is_empty() {
                stdout.trim().to_string()
            } else {
                format!("exit status: {}", output.status)
            };
            return Err(anyhow!(message));
        }

        Ok(())
    }

    pub fn molecule_progress(&self, job_id: &str) -> Result<Option<Vec<String>>> {
        let raw = match self.run_gt_json(&["mol", "progress", job_id, "--json"]) {
            Ok(raw) => raw,
            Err(err) => {
                let message = err.to_string().to_lowercase();
                if message.contains("no steps found") || message.contains("not a molecule") {
                    return Ok(None);
                }
                return Err(err);
            }
        };

        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed == "null" {
            return Ok(None);
        }

        let value: serde_json::Value =
            serde_json::from_str(trimmed).context("parse gt mol progress")?;
        let pretty = serde_json::to_string_pretty(&value).unwrap_or_else(|_| trimmed.to_string());
        let lines = pretty
            .lines()
            .map(|line| line.to_string())
            .collect::<Vec<_>>();
        Ok(Some(lines))
    }

    pub fn formula_list(&self) -> Result<Vec<String>> {
        let raw = self.run_gt_json(&["formula", "list", "--json"])?;
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed == "null" {
            return Ok(Vec::new());
        }
        let value: serde_json::Value =
            serde_json::from_str(trimmed).context("parse gt formula list")?;
        let pretty = serde_json::to_string_pretty(&value).unwrap_or_else(|_| trimmed.to_string());
        Ok(pretty.lines().map(|line| line.to_string()).collect())
    }

    pub fn formula_catalog(&self) -> Result<Vec<FormulaEntry>> {
        let raw = self.run_gt_json(&["formula", "list", "--json"])?;
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed == "null" {
            return Ok(Vec::new());
        }
        let value: Value = serde_json::from_str(trimmed).context("parse gt formula list")?;
        Ok(parse_formula_catalog(&value))
    }

    pub fn formula_show(&self, name: &str) -> Result<Vec<String>> {
        let raw = self.run_gt_json(&["formula", "show", name, "--json"])?;
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed == "null" {
            return Ok(Vec::new());
        }
        let value: serde_json::Value =
            serde_json::from_str(trimmed).context("parse gt formula show")?;
        let pretty = serde_json::to_string_pretty(&value).unwrap_or_else(|_| trimmed.to_string());
        Ok(pretty.lines().map(|line| line.to_string()).collect())
    }

    pub fn formula_spec(&self, name: &str) -> Result<Option<FormulaSpec>> {
        let raw = self.run_gt_json(&["formula", "show", name, "--json"])?;
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed == "null" {
            return Ok(None);
        }
        let value: Value = serde_json::from_str(trimmed).context("parse gt formula show")?;
        Ok(Some(parse_formula_spec(&value, name)))
    }

    pub fn formula_run(&self, name: &str, vars: &[(String, String)]) -> Result<String> {
        let mut args = vec!["formula".to_string(), "run".to_string(), name.to_string()];
        for (key, value) in vars {
            args.push(format!("--{}={}", key, value));
        }
        let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
        self.run_gt_json(&arg_refs)
    }

    pub fn molecule_list(&self, limit: usize) -> Result<Vec<MoleculeEntry>> {
        let limit = limit.max(1).min(200).to_string();
        let args = ["mol", "list", "--json", "--limit", &limit];
        let raw = match self.run_gt_json(&args) {
            Ok(raw) => raw,
            Err(_) => {
                let raw = self.run_bd_json(&["mol", "list", "--json"])?;
                raw
            }
        };
        parse_molecule_list(&raw)
    }

    pub fn activity_feed(&self, limit: usize) -> Result<Vec<ActivityEvent>> {
        let limit = limit.max(1).min(200);
        let limit_arg = limit.to_string();
        let args = ["activity", "--json", "--limit", &limit_arg];
        let raw = match self.run_bd_json(&args) {
            Ok(raw) => raw,
            Err(err) => {
                // Use Debug format to get full error chain, not just the context
                let message = format!("{:?}", err).to_lowercase();
                if message.contains("requires daemon") || message.contains("timed out") || message.contains("activity") {
                    let fallback_dir = self
                        .config
                        .town_root
                        .as_ref()
                        .unwrap_or(&self.config.rig_root);
                    let _ = self.ensure_bd_daemon(fallback_dir);
                    match self.run_bd_json_with_daemon_in_dir(fallback_dir, &args) {
                        Ok(raw) => raw,
                        Err(_) => return Ok(Vec::new()),
                    }
                } else {
                    return Err(err);
                }
            }
        };
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed == "null" {
            return Ok(Vec::new());
        }
        let events: Vec<ActivityEvent> =
            serde_json::from_str(trimmed).context("parse bd activity")?;
        Ok(events)
    }

    pub fn mail_inbox(&self, address: Option<&str>, unread_only: bool) -> Result<Vec<MailEntry>> {
        let mut args = vec!["mail".to_string(), "inbox".to_string()];
        if let Some(addr) = address {
            args.push(addr.to_string());
        }
        if unread_only {
            args.push("--unread".to_string());
        }
        args.push("--json".to_string());
        let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
        let raw = self.run_gt_json(&arg_refs)?;
        parse_mail_inbox(&raw)
    }

    pub fn mail_read(&self, message_id: &str) -> Result<MailDetail> {
        let raw = self.run_gt_json(&["mail", "read", message_id, "--json"])?;
        parse_mail_detail(&raw).with_context(|| format!("mail read {}", message_id))
    }

    pub fn mail_mark_read(&self, message_id: &str) -> Result<()> {
        let _ = self.run_gt_json(&["mail", "mark-read", message_id])?;
        Ok(())
    }

    pub fn mail_send(
        &self,
        address: &str,
        subject: &str,
        message: &str,
    ) -> Result<()> {
        let _ = self.run_gt_json(&[
            "mail",
            "send",
            address,
            "-s",
            subject,
            "-m",
            message,
        ])?;
        Ok(())
    }

    pub fn mail_reply(
        &self,
        message_id: &str,
        subject: Option<&str>,
        message: &str,
    ) -> Result<()> {
        let mut args = vec!["mail".to_string(), "reply".to_string(), message_id.to_string()];
        if let Some(subject) = subject {
            args.push("-s".to_string());
            args.push(subject.to_string());
        }
        args.push("-m".to_string());
        args.push(message.to_string());
        let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
        let _ = self.run_gt_json(&arg_refs)?;
        Ok(())
    }

    pub fn nudge(&self, target: &str, message: &str) -> Result<String> {
        let args = ["nudge", target, "-m", message];
        self.run_gt_json(&args)
    }

    pub fn seance_list(&self, role: Option<&str>, rig: Option<&str>) -> Result<Value> {
        let mut args = vec!["seance".to_string(), "--json".to_string()];
        if let Some(role) = role {
            args.push("--role".to_string());
            args.push(role.to_string());
        }
        if let Some(rig) = rig {
            args.push("--rig".to_string());
            args.push(rig.to_string());
        }
        let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
        let raw = self.run_gt_json(&arg_refs)?;
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed == "null" {
            return Ok(Value::Null);
        }
        let value: Value = serde_json::from_str(trimmed).context("parse gt seance")?;
        Ok(value)
    }

    pub fn seance_talk(&self, session_id: &str, prompt: &str) -> Result<String> {
        let mut args = vec!["seance".to_string(), "--talk".to_string(), session_id.to_string()];
        if !prompt.trim().is_empty() {
            args.push("-p".to_string());
            args.push(prompt.to_string());
        }
        let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
        self.run_gt_json(&arg_refs)
    }

    pub fn handoff(&self, target: &str, message: Option<&str>, subject: Option<&str>) -> Result<String> {
        let mut args = vec!["handoff".to_string(), target.to_string(), "-c".to_string()];
        if let Some(subject) = subject {
            args.push("-s".to_string());
            args.push(subject.to_string());
        }
        if let Some(message) = message {
            args.push("-m".to_string());
            args.push(message.to_string());
        }
        let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
        self.run_gt_json(&arg_refs)
    }

    pub fn gate_list(&self, include_closed: bool, limit: usize) -> Result<Vec<GateEntry>> {
        let mut args = vec!["gate".to_string(), "list".to_string()];
        if include_closed {
            args.push("--all".to_string());
        }
        args.push("--json".to_string());
        args.push("--limit".to_string());
        args.push(limit.max(1).min(200).to_string());
        let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
        let raw = self.run_bd_json(&arg_refs)?;
        parse_gate_list(&raw)
    }

    pub fn gate_check(&self, gate_type: Option<&str>) -> Result<String> {
        let mut args = vec!["gate".to_string(), "check".to_string()];
        if let Some(kind) = gate_type {
            args.push(format!("--type={}", kind));
        }
        let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
        self.run_bd_json(&arg_refs)
    }

    pub fn gate_show(&self, gate_id: &str) -> Result<Option<GateEntry>> {
        let raw = self.run_bd_json(&["gate", "show", gate_id, "--json"])?;
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed == "null" {
            return Ok(None);
        }
        let value: Value = serde_json::from_str(trimmed).context("parse bd gate show")?;
        let list_value = if value.is_array() {
            value
        } else {
            Value::Array(vec![value])
        };
        let raw_list = serde_json::to_string(&list_value).unwrap_or_default();
        let mut list = parse_gate_list(&raw_list)?;
        Ok(list.pop())
    }

    pub fn gate_resolve(&self, gate_id: &str) -> Result<String> {
        self.run_bd_json(&["gate", "resolve", gate_id])
    }

    pub fn merge_queue_list(&self) -> Result<Vec<MergeQueueItem>> {
        let Some(rig) = self.rig_name() else {
            return Ok(Vec::new());
        };
        let raw = self.run_gt_json(&["mq", "list", &rig, "--json"])?;
        parse_merge_queue(&raw)
    }

    pub fn refinery_status(&self) -> Result<Option<RefineryStatus>> {
        let Some(rig) = self.rig_name() else {
            return Ok(None);
        };
        let raw = self.run_gt_json(&["refinery", "status", &rig, "--json"])?;
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed == "null" {
            return Ok(None);
        }
        let value: Value = serde_json::from_str(trimmed).context("parse gt refinery status")?;
        Ok(Some(parse_refinery_status(&value)))
    }

    pub fn convoy_status(&self, convoy_id: &str) -> Result<ConvoyStatus> {
        let raw = self.run_gt_json(&["convoy", "status", convoy_id, "--json"])?;
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed == "null" {
            return Err(anyhow!("convoy status empty"));
        }
        let value: Value = serde_json::from_str(trimmed).context("parse gt convoy status")?;
        Ok(parse_convoy_status(&value))
    }

    pub fn convoy_check(&self) -> Result<String> {
        self.run_gt_json(&["convoy", "check"])
    }

    /// Kick a stuck convoy by re-slinging its orphaned tracked issues.
    /// Returns a summary of what was done.
    pub fn convoy_kick(&self, convoy_id: &str) -> Result<String> {
        let status = self.convoy_status(convoy_id)?;
        let rig_name = self.rig_name().unwrap_or_else(|| "rig".to_string());

        let mut kicked = Vec::new();
        let mut skipped = Vec::new();

        for issue in &status.tracked {
            // Skip closed/completed issues
            if issue.status == "closed" || issue.status == "done" || issue.status == "merged" {
                skipped.push(format!("{} ({})", issue.id, issue.status));
                continue;
            }

            // Try to sling the issue to the rig
            let sling_result = self.run_gt_json(&["sling", &issue.id, &rig_name]);
            match sling_result {
                Ok(_) => kicked.push(issue.id.clone()),
                Err(e) => {
                    // If sling fails, note it but continue
                    skipped.push(format!("{} (error: {})", issue.id, e));
                }
            }
        }

        let mut summary = format!("Convoy {} kick summary:\n", convoy_id);
        if kicked.is_empty() {
            summary.push_str("  No issues kicked.\n");
        } else {
            summary.push_str(&format!("  Kicked {} issue(s): {}\n", kicked.len(), kicked.join(", ")));
        }
        if !skipped.is_empty() {
            summary.push_str(&format!("  Skipped: {}\n", skipped.join(", ")));
        }

        Ok(summary)
    }

    fn run_json(&self, mut cmd: Command) -> Result<String> {
        cmd.stdout(Stdio::piped()).stderr(Stdio::piped());
        let mut child = cmd.spawn().context("failed to spawn command")?;
        let start = Instant::now();

        loop {
            if let Some(_) = child.try_wait()? {
                break;
            }
            if start.elapsed() > COMMAND_TIMEOUT {
                let _ = child.kill();
                let _ = child.wait();
                return Err(anyhow!(format!(
                    "command timed out after {}s",
                    COMMAND_TIMEOUT.as_secs()
                )));
            }
            std::thread::sleep(Duration::from_millis(20));
        }

        let output = child.wait_with_output().context("failed to read command output")?;
        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            let stdout = String::from_utf8_lossy(&output.stdout);
            let message = if !stderr.trim().is_empty() {
                stderr.trim().to_string()
            } else {
                let trimmed = stdout.trim();
                if !trimmed.is_empty() {
                    trimmed.to_string()
                } else {
                    format!("exit status: {}", output.status)
                }
            };
            return Err(anyhow!(message));
        }
        Ok(String::from_utf8_lossy(&output.stdout).to_string())
    }

    fn run_gt_json(&self, args: &[&str]) -> Result<String> {
        let mut cmd = self.gt_command();
        cmd.args(args);
        self.run_json(cmd).with_context(|| format!("gt {}", args.join(" ")))
    }

    fn run_gt_json_with_root(&self, args: &[&str], root: &Path) -> Result<String> {
        let mut cmd = Command::new("gt");
        cmd.current_dir(root);
        cmd.env("GT_TOWN_ROOT", root);
        cmd.env("GT_ROOT", root);
        cmd.env("BD_NO_DAEMON", "1");
        cmd.args(args);
        self.run_json(cmd).with_context(|| format!("gt {}", args.join(" ")))
    }

    fn run_gt_json_in_dir(
        &self,
        args: &[&str],
        dir: &Path,
        set_town_root: bool,
    ) -> Result<String> {
        let mut cmd = self.gt_command_in_dir(dir, set_town_root);
        cmd.args(args);
        self.run_json(cmd).with_context(|| format!("gt {}", args.join(" ")))
    }

    fn ensure_mayor_running(&self) -> Result<()> {
        // Best-effort: check status, attempt start if missing.
        if self.run_gt_json(&["mayor", "status"]).is_ok() {
            return Ok(());
        }

        let _ = self.run_gt_json(&["mayor", "start"]).with_context(|| "gt mayor start".to_string())?;

        self.run_gt_json(&["mayor", "status"]).with_context(|| "gt mayor status".to_string())?;
        Ok(())
    }

    fn ensure_rig_registered(&self) -> Result<()> {
        let Some(rig) = self.rig_name() else {
            return Ok(());
        };
        if self.run_gt_json(&["rig", "status", &rig]).is_ok() {
            return Ok(());
        }
        let Some(town_root) = self.config.town_root.as_ref() else {
            return Ok(());
        };
        let rig_path = self.config.rig_root.display().to_string();
        let add_result =
            self.run_gt_json_in_dir(&["rig", "add", &rig, &rig_path], town_root, true);
        if add_result.is_ok() {
            return Ok(());
        }
        if self.run_gt_json(&["rig", "status", &rig]).is_ok() {
            return Ok(());
        }
        let message = add_result
            .err()
            .map(|e| e.to_string())
            .unwrap_or_else(|| "unknown error".to_string());
        Err(anyhow!("gt rig add failed: {}", message))
    }

    fn run_bd_json(&self, args: &[&str]) -> Result<String> {
        let mut cmd = self.bd_command();
        cmd.args(args);
        match self.run_json(cmd) {
            Ok(output) => Ok(output),
            Err(err) => {
                let message = err.to_string();
                if message.to_lowercase().contains("no beads database found")
                    && !self.bd_init_attempted.swap(true, Ordering::SeqCst)
                {
                    let mut init_cmd = self.bd_command();
                    init_cmd.args(["init"]);
                    let _ = self.run_json(init_cmd).with_context(|| "bd init".to_string())?;

                    let mut retry_cmd = self.bd_command();
                    retry_cmd.args(args);
                    return self.run_json(retry_cmd)
                        .with_context(|| format!("bd {}", args.join(" ")));
                }

                Err(err).with_context(|| format!("bd {}", args.join(" ")))
            }
        }
    }

    fn run_bd_json_in_dir(&self, dir: &Path, args: &[&str]) -> Result<String> {
        let mut cmd = self.bd_command_in_dir(dir);
        cmd.args(args);
        self.run_json(cmd).with_context(|| {
            format!("bd {} (dir {})", args.join(" "), dir.display())
        })
    }

    fn run_bd_json_with_daemon_in_dir(&self, dir: &Path, args: &[&str]) -> Result<String> {
        let mut cmd = self.bd_command_daemon_in_dir(dir);
        cmd.args(args);
        self.run_json(cmd).with_context(|| {
            format!("bd {} (daemon dir {})", args.join(" "), dir.display())
        })
    }

    fn ensure_bd_daemon(&self, dir: &Path) -> Result<()> {
        let mut cmd = self.bd_command_daemon_in_dir(dir);
        cmd.args(["daemon", "start", "--local"]);
        let _ = self.run_json(cmd);
        Ok(())
    }

    fn parse_json_value(raw: &str, context: &str) -> Result<Value> {
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed == "null" {
            return Err(anyhow!("{} empty", context));
        }

        let candidate = match trimmed.find(|c| c == '{' || c == '[') {
            Some(idx) => &trimmed[idx..],
            None => trimmed,
        };

        let mut deserializer = serde_json::Deserializer::from_str(candidate);
        let value = Value::deserialize(&mut deserializer).with_context(|| context.to_string())?;
        Ok(value)
    }

    fn parse_bd_show_value(raw: &str) -> Result<Option<Value>> {
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed == "null" {
            return Ok(None);
        }

        let value = Self::parse_json_value(raw, "parse bd show")?;
        match value {
            Value::Array(mut items) => Ok(items.pop()),
            Value::Object(_) => Ok(Some(value)),
            _ => Err(anyhow!("bd show returned unexpected JSON")),
        }
    }

    fn parse_bd_show_issue(raw: &str) -> Result<Option<BdIssue>> {
        let Some(value) = Self::parse_bd_show_value(raw)? else {
            return Ok(None);
        };
        let issue = serde_json::from_value(value).context("parse bd show issue")?;
        Ok(Some(issue))
    }

    pub fn town_roster(&self) -> Result<TownRoster> {
        let raw = self.run_gt_json(&["status", "--json", "--fast"]).or_else(|err| {
            let fallback = std::env::var("CIPHERPHALL_GASTOWN_TOWN_ROOT")
                .ok()
                .or_else(|| std::env::var("GT_TOWN_ROOT").ok());
            if let Some(root) = fallback {
                return self.run_gt_json_with_root(&["status", "--json", "--fast"], Path::new(&root));
            }
            Err(err)
        })?;
        let status: TownStatus = serde_json::from_str(&raw).context("parse gt status")?;
        Ok(TownRoster::from(status))
    }

    pub fn boot_status(&self) -> Result<BootStatus> {
        let raw = if let Some(root) = self.config.town_root.as_ref() {
            self.run_gt_json_with_root(&["boot", "status"], root)
        } else {
            self.run_gt_json_in_dir(&["boot", "status"], &self.config.rig_root, false)
        }
        .or_else(|_| self.run_gt_json(&["boot", "status"]))?;
        Ok(parse_boot_status(&raw))
    }

    pub fn boot_spawn(&self) -> Result<()> {
        let _ = if let Some(root) = self.config.town_root.as_ref() {
            self.run_gt_json_with_root(&["boot", "spawn"], root)
        } else {
            self.run_gt_json_in_dir(&["boot", "spawn"], &self.config.rig_root, false)
        }
        .or_else(|_| self.run_gt_json(&["boot", "spawn"]))?;
        Ok(())
    }

    pub fn deacon_status(&self) -> Result<DeaconStatus> {
        let raw = self.run_gt_json(&["deacon", "status"])?;
        Ok(parse_deacon_status(&raw))
    }

    pub fn witness_status(&self) -> Result<Option<WitnessStatus>> {
        let Some(rig) = self.rig_name() else {
            return Ok(None);
        };
        let raw = self.run_gt_json(&["witness", "status", &rig, "--json"])?;
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed == "null" {
            return Ok(None);
        }
        let value: Value = serde_json::from_str(trimmed).context("parse gt witness status")?;
        Ok(Some(parse_witness_status(&value)))
    }

    /// Get the operational status for a specific rig (parked/docked/operational).
    /// Parses text output from `gt rig status <rig>`.
    pub fn rig_operational_status(&self, rig_name: &str) -> RigOperationalStatus {
        let output = self.run_gt_json(&["rig", "status", rig_name]);
        match output {
            Ok(raw) => parse_rig_operational_status(&raw),
            Err(_) => RigOperationalStatus::Operational, // Default to operational on error
        }
    }

    /// Get operational statuses for all rigs in the town.
    /// Returns a map from rig name to status.
    pub fn all_rig_statuses(&self) -> std::collections::HashMap<String, RigOperationalStatus> {
        let mut statuses = std::collections::HashMap::new();

        // Get list of rigs from rigs.json
        if let Some(root) = &self.config.town_root {
            let rigs_path = root.join("mayor").join("rigs.json");
            if let Ok(contents) = fs::read_to_string(&rigs_path) {
                if let Ok(value) = serde_json::from_str::<Value>(&contents) {
                    if let Some(rigs) = value.get("rigs").and_then(|v| v.as_object()) {
                        for rig_name in rigs.keys() {
                            let status = self.rig_operational_status(rig_name);
                            statuses.insert(rig_name.clone(), status);
                        }
                    }
                }
            }
        }

        // Also check current rig if not already in list
        if let Some(rig_name) = self.rig_name() {
            if !statuses.contains_key(&rig_name) {
                let status = self.rig_operational_status(&rig_name);
                statuses.insert(rig_name, status);
            }
        }

        statuses
    }

    pub fn town_log(&self, limit: usize) -> Result<Vec<String>> {
        let limit = limit.max(1);
        let limit_string = limit.to_string();
        let args = vec!["log".to_string(), "-n".to_string(), limit_string];
        let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
        let raw = self.run_gt_json(&arg_refs)?;
        let mut lines = Vec::new();
        for line in raw.lines() {
            let trimmed = line.trim_end();
            if trimmed.is_empty() {
                continue;
            }
            if trimmed.to_lowercase().contains("no log file yet") {
                return Ok(Vec::new());
            }
            lines.push(trimmed.to_string());
        }
        Ok(lines)
    }

    pub fn list_jobs(&self, status_filter: Option<&str>) -> Result<Vec<JobSummary>> {
        let args = vec![
            "list".to_string(),
            "--json".to_string(),
            "--status=all".to_string(),
        ];
        let arg_refs: Vec<&str> = args.iter().map(|s| s.as_str()).collect();
        let raw = self.run_bd_json(&arg_refs)?;
        let issues: Vec<BdIssue> = serde_json::from_str(&raw).context("parse bd list")?;
        // Filter out non-job issues (convoys, agents, messages, wisps, etc.)
        let job_issues: Vec<&BdIssue> = issues
            .iter()
            .filter(|issue| {
                // Skip ephemeral issues (wisps) - these are workflow steps, not jobs
                if issue.ephemeral {
                    return false;
                }
                let t = issue.issue_type.to_lowercase();
                // Only include tasks/jobs, exclude convoys, agents, messages, gates, etc.
                t.is_empty() || t == "task" || t == "job" || t == "work"
            })
            .collect();
        let mut jobs: Vec<JobSummary> = job_issues.iter().map(|i| issue_to_job_summary(i)).collect();
        if let Some(filter) = status_filter {
            let filter = filter.to_lowercase();
            jobs = jobs
                .into_iter()
                .filter(|job| match filter.as_str() {
                    "queued" => matches!(job.status, JobStatus::Queued),
                    "running" => matches!(job.status, JobStatus::Running { .. } | JobStatus::Assigned { .. }),
                    "extracted" | "done" => matches!(job.status, JobStatus::Extracted { .. }),
                    "flatlined" | "failed" => matches!(job.status, JobStatus::Flatlined { .. }),
                    "aborted" => matches!(job.status, JobStatus::Aborted { .. }),
                    _ => true,
                })
                .collect();
        }
        Ok(jobs)
    }

    pub fn list_job_board(&self) -> Result<Vec<JobSummary>> {
        self.list_jobs(None)
    }

    pub fn get_job(&self, job_id: &str) -> Result<Option<JobSummary>> {
        let raw = self.run_bd_json(&["show", "--json", job_id])?;
        if let Some(issue) = Self::parse_bd_show_issue(&raw)? {
            return Ok(Some(issue_to_job_summary(&issue)));
        }
        Ok(None)
    }

    pub fn job_details(&self, job_id: &str) -> Result<JobDetails> {
        let raw = self.run_bd_json(&["show", "--json", job_id])?;
        let value = Self::parse_bd_show_value(&raw)?
            .ok_or_else(|| anyhow!("job not found: {}", job_id))?;
        let issue: BdIssue =
            serde_json::from_value(value.clone()).context("parse bd show issue")?;

        let synopsis = pick_summary(&value);
        let mut artifacts = Vec::new();
        for key in ["artifacts", "attachments", "files", "links"] {
            artifacts.extend(value_string_array(&value, key));
        }
        artifacts.sort();
        artifacts.dedup();

        Ok(JobDetails {
            id: issue.id.clone(),
            title: issue.title.clone(),
            status: value_string(&value, "status").unwrap_or_else(|| issue.status.clone()),
            assignee: issue.assignee.clone(),
            labels: issue.labels.clone(),
            synopsis,
            artifacts,
            updated_at: value_string(&value, "updated_at")
                .or_else(|| value_string(&value, "updatedAt")),
            closed_at: value_string(&value, "closed_at")
                .or_else(|| value_string(&value, "closedAt")),
        })
    }

    pub fn list_operations(&self, active_only: bool) -> Result<Vec<OperationSummary>> {
        let mut args = vec!["convoy", "list", "--json"];
        if !active_only {
            args.push("--all");
        }
        let raw = self.run_gt_json(&args)?;
        let convoys: Vec<ConvoyListItem> =
            serde_json::from_str(&raw).context("parse gt convoy list")?;

        let mut ops = Vec::new();
        for convoy in convoys {
            let status_raw = match self.run_gt_json(&["convoy", "status", &convoy.id, "--json"]) {
                Ok(raw) => raw,
                Err(_) => continue,
            };
            let trimmed = status_raw.trim();
            if trimmed.is_empty() || trimmed == "null" {
                continue;
            }
            let value: Value = match serde_json::from_str(trimmed) {
                Ok(parsed) => parsed,
                Err(_) => continue,
            };
            let status = parse_convoy_status(&value);
            ops.push(convoy_status_to_operation(&convoy, &status));
        }
        Ok(ops)
    }

    pub fn list_runners(&self, available_only: bool) -> Result<Vec<RunnerSummary>> {
        let roster = self.town_roster()?;
        let mut runners = Vec::new();

        for agent in roster.town_agents.iter().chain(roster.rig_agents.iter()) {
            let summary = agent_to_runner_summary(agent);
            if available_only {
                if summary.status.starts_with("available") || summary.status.starts_with("idle") {
                    runners.push(summary);
                }
            } else {
                runners.push(summary);
            }
        }

        Ok(runners)
    }

    pub fn queue_job(
        &self,
        task_text: &str,
        prompt: Option<&str>,
        operation_id: Option<&str>,
    ) -> Result<JobSummary> {
        let mut args = vec!["create", "--json", "--title", task_text];
        if let Some(body) = prompt {
            args.push("--description");
            args.push(body);
        }
        args.push("--labels");
        args.push("ch:job");

        let raw = self.run_bd_json(&args)?;
        let issue: BdIssue = serde_json::from_str(&raw).context("parse bd create")?;

        if let Some(op_id) = operation_id {
            let _ = self.run_gt_json(&["convoy", "add", op_id, &issue.id]);
        }

        Ok(issue_to_job_summary(&issue))
    }

    pub fn queue_job_in_rig(
        &self,
        rig_name: &str,
        task_text: &str,
        prompt: Option<&str>,
        operation_id: Option<&str>,
    ) -> Result<JobSummary> {
        let rig_root = self
            .rig_root_for_name(rig_name)
            .ok_or_else(|| anyhow!("rig not found: {}", rig_name))?;

        let mut args = vec!["create", "--json", "--title", task_text];
        if let Some(body) = prompt {
            args.push("--description");
            args.push(body);
        }
        args.push("--labels");
        args.push("ch:job");

        let raw = self.run_bd_json_in_dir(&rig_root, &args)?;
        let issue: BdIssue = serde_json::from_str(&raw).context("parse bd create")?;

        if let Some(op_id) = operation_id {
            let _ = self.run_gt_json(&["convoy", "add", op_id, &issue.id]);
        }

        Ok(issue_to_job_summary(&issue))
    }

    pub fn sling_job_to_mayor(&self, task_text: &str, prompt: &str) -> Result<JobSummary> {
        if !Self::command_exists("tmux") {
            return Err(anyhow!("tmux not found; gt sling requires tmux in PATH"));
        }

        self.ensure_rig_registered()
            .with_context(|| "gt rig add (auto-register rig)".to_string())?;

        self.ensure_mayor_running()
            .with_context(|| "Mayor session not running; try `gt mayor start`".to_string())?;

        let issue = self.queue_job(task_text, Some(prompt), None)?;
        let issue_id = issue.id.clone();

        let _ = self.mayor_send(&format!(
            "CONTEXT RESET — Focus ONLY on bead {}. Ignore any plan work unless this bead explicitly asks for it.",
            issue_id
        ));

        let mut args = vec![
            "sling".to_string(),
            issue_id.to_string(),
            "mayor".to_string(),
        ];
        let prompt_args = prompt.trim();
        if !prompt_args.is_empty() {
            let max_len = 200usize;
            let truncated = if prompt_args.len() > max_len {
                format!("{}...", &prompt_args[..max_len])
            } else {
                prompt_args.to_string()
            };
            args.push("--args".to_string());
            args.push(truncated);
        }

        let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
        let run_result = self.run_gt_json_in_dir(&arg_refs, &self.config.rig_root, true);
        if let Err(err) = run_result {
            if self.mayor_hook_matches(issue_id.0.as_str()).unwrap_or(false) {
                return Ok(issue);
            }
            return Err(err);
        }
        Ok(issue)
    }

    pub fn sling_job_to_rig(&self, task_text: &str, prompt: &str) -> Result<JobSummary> {
        self.ensure_rig_registered()
            .with_context(|| "gt rig add (auto-register rig)".to_string())?;

        let rig = self
            .rig_name()
            .ok_or_else(|| anyhow!("rig name not found for rig root"))?;

        let issue = self.queue_job(task_text, Some(prompt), None)?;
        let issue_id = issue.id.clone();

        let mut args = vec!["sling".to_string(), issue_id.to_string(), rig];
        let prompt_args = prompt.trim();
        if !prompt_args.is_empty() {
            let max_len = 200usize;
            let truncated = if prompt_args.len() > max_len {
                format!("{}...", &prompt_args[..max_len])
            } else {
                prompt_args.to_string()
            };
            args.push("--args".to_string());
            args.push(truncated);
        }

        let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
        self.run_gt_json_in_dir(&arg_refs, &self.config.rig_root, true)?;
        Ok(issue)
    }

    pub fn sling_job_to_named_rig(
        &self,
        rig_name: &str,
        task_text: &str,
        prompt: &str,
    ) -> Result<JobSummary> {
        let rig_root = self
            .rig_root_for_name(rig_name)
            .ok_or_else(|| anyhow!("rig not found: {}", rig_name))?;

        let issue = if self.rig_name().as_deref() == Some(rig_name) {
            self.queue_job(task_text, Some(prompt), None)?
        } else {
            self.queue_job_in_rig(rig_name, task_text, Some(prompt), None)?
        };
        let issue_id = issue.id.clone();

        let mut args = vec!["sling".to_string(), issue_id.to_string(), rig_name.to_string()];
        let prompt_args = prompt.trim();
        if !prompt_args.is_empty() {
            let max_len = 200usize;
            let truncated = if prompt_args.len() > max_len {
                format!("{}...", &prompt_args[..max_len])
            } else {
                prompt_args.to_string()
            };
            args.push("--args".to_string());
            args.push(truncated);
        }

        let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
        self.run_gt_json_in_dir(&arg_refs, &rig_root, true)?;
        Ok(issue)
    }

    pub fn cancel_job(&self, job_id: &str, reason: Option<&str>) -> Result<bool> {
        let mut args = vec!["update", job_id, "--status=closed"];
        args.push("--add-label");
        args.push("ch:aborted");
        if let Some(reason) = reason {
            args.push("--description");
            args.push(reason);
        }
        let _ = self.run_bd_json(&args)?;
        Ok(true)
    }

    pub fn close_job(&self, job_id: &str) -> Result<()> {
        let _ = self.run_bd_json(&["update", job_id, "--status=closed"])?;
        Ok(())
    }

    pub fn retry_job(&self, job_id: &str) -> Result<JobSummary> {
        let args = ["update", job_id, "--status=open", "--add-label", "ch:job"];
        let _ = self.run_bd_json(&args)?;
        // Fetch updated issue
        let raw = self.run_bd_json(&["show", "--json", job_id])?;
        let issue = Self::parse_bd_show_issue(&raw)?
            .ok_or_else(|| anyhow!("job not found after retry: {}", job_id))?;
        Ok(issue_to_job_summary(&issue))
    }

    pub fn get_job_summary(&self, job_id: &str) -> Result<JobSummary> {
        let raw = self.run_bd_json(&["show", "--json", job_id])?;
        let issue = Self::parse_bd_show_issue(&raw)?
            .ok_or_else(|| anyhow!("job not found: {}", job_id))?;
        Ok(issue_to_job_summary(&issue))
    }

    pub fn sling_existing_job_to_mayor(&self, job_id: &str, prompt: Option<&str>) -> Result<()> {
        if !Self::command_exists("tmux") {
            return Err(anyhow!("tmux not found; gt sling requires tmux in PATH"));
        }

        self.ensure_rig_registered()
            .with_context(|| "gt rig add (auto-register rig)".to_string())?;

        self.ensure_mayor_running()
            .with_context(|| "Mayor session not running; try `gt mayor start`".to_string())?;

        let mut args = vec!["sling".to_string(), job_id.to_string(), "mayor".to_string()];
        if let Some(prompt) = prompt {
            let prompt_args = prompt.trim();
            if !prompt_args.is_empty() {
                let max_len = 200usize;
                let truncated = if prompt_args.len() > max_len {
                    format!("{}...", &prompt_args[..max_len])
                } else {
                    prompt_args.to_string()
                };
                args.push("--args".to_string());
                args.push(truncated);
            }
        }

        let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
        if let Err(err) = self.run_gt_json_in_dir(&arg_refs, &self.config.rig_root, true) {
            if self.mayor_hook_matches(job_id).unwrap_or(false) {
                return Ok(());
            }
            return Err(err);
        }
        Ok(())
    }

    pub fn sling_existing_job_to_rig(&self, job_id: &str, prompt: Option<&str>) -> Result<()> {
        let Some(rig) = self.rig_name() else {
            return Err(anyhow!("rig name not found for rig root"));
        };
        self.sling_existing_job_to_named_rig(job_id, &rig, prompt)
    }

    pub fn sling_existing_job_to_named_rig(
        &self,
        job_id: &str,
        rig_name: &str,
        prompt: Option<&str>,
    ) -> Result<()> {
        self.ensure_rig_registered()
            .with_context(|| "gt rig add (auto-register rig)".to_string())?;

        let rig_root = self
            .rig_root_for_name(rig_name)
            .ok_or_else(|| anyhow!("rig not found: {}", rig_name))?;

        let mut args = vec!["sling".to_string(), job_id.to_string(), rig_name.to_string()];
        if let Some(prompt) = prompt {
            let prompt_args = prompt.trim();
            if !prompt_args.is_empty() {
                let max_len = 200usize;
                let truncated = if prompt_args.len() > max_len {
                    format!("{}...", &prompt_args[..max_len])
                } else {
                    prompt_args.to_string()
                };
                args.push("--args".to_string());
                args.push(truncated);
            }
        }

        let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
        self.run_gt_json_in_dir(&arg_refs, &rig_root, true)?;
        Ok(())
    }

    pub fn clear_open_jobs(&self, reason: &str) -> Result<usize> {
        let summary = self.flush_jobs(reason)?;
        Ok(summary.closed + summary.aborted)
    }

    pub fn flush_jobs(&self, reason: &str) -> Result<FlushSummary> {
        let raw = self.run_bd_json(&["list", "--json", "--status=all"])?;
        let issues: Vec<BdIssue> = serde_json::from_str(&raw).context("parse bd list")?;

        let mut summary = FlushSummary::default();

        for issue in issues
            .into_iter()
            .filter(|issue| issue.labels.iter().any(|label| label == "ch:job"))
        {
            if issue.status == "closed" {
                continue;
            }
            if matches!(issue.status.as_str(), "in_progress" | "hooked") {
                if self.cancel_job(&issue.id, Some(reason)).is_ok() {
                    summary.aborted += 1;
                    summary.interrupt_mayor = true;
                }
            } else {
                let args = ["close", issue.id.as_str(), "--reason", reason];
                if self.run_bd_json(&args).is_ok() {
                    summary.closed += 1;
                }
            }
        }

        if summary.interrupt_mayor {
            let _ = self.mayor_interrupt();
        }

        Ok(summary)
    }

    pub fn stats(&self) -> Result<GastownStats> {
        let roster = self.town_roster()?;
        let jobs = self.list_jobs(None)?;
        let ops = self.list_operations(true)?;

        let mut stats = GastownStats::default();
        stats.operations_active = ops.len();

        for job in jobs {
            match job.status {
                JobStatus::Queued => stats.jobs_queued += 1,
                JobStatus::Assigned { .. } | JobStatus::Running { .. } => stats.jobs_running += 1,
                JobStatus::Extracted { .. } => stats.jobs_completed += 1,
                JobStatus::Flatlined { .. } | JobStatus::Aborted { .. } => stats.jobs_failed += 1,
                JobStatus::PendingRetry { .. } => stats.jobs_queued += 1,
            }
        }

        stats.runners_total = roster.total_agents();
        stats.runners_online = roster
            .town_agents
            .iter()
            .chain(roster.rig_agents.iter())
            .filter(|agent| agent.running)
            .count();
        Ok(stats)
    }

    /// Check maintenance status for a single path (town or rig)
    fn check_maintenance_for_path(&self, name: &str, path: &Path) -> RigMaintenanceStatus {
        let mut status = RigMaintenanceStatus {
            name: name.to_string(),
            path: path.to_path_buf(),
            ..Default::default()
        };

        // Check for .beads directory
        if !path.join(".beads").is_dir() {
            return status;
        }

        // Run bd mol stale to count stale molecules
        let mut cmd = self.bd_command_in_dir(path);
        cmd.args(["mol", "stale", "--json"]);
        if let Ok(output) = cmd.output() {
            if output.status.success() {
                let stdout = String::from_utf8_lossy(&output.stdout);
                // Count lines that look like molecule entries
                if let Ok(value) = serde_json::from_str::<Value>(&stdout) {
                    if let Some(arr) = value.as_array() {
                        status.stale_molecules = arr.len() as u32;
                    }
                }
            }
        }

        // Run bd doctor --json to get overall health
        let mut cmd = self.bd_command_in_dir(path);
        cmd.args(["doctor", "--json"]);
        if let Ok(output) = cmd.output() {
            let stdout = String::from_utf8_lossy(&output.stdout);
            if let Ok(value) = serde_json::from_str::<Value>(&stdout) {
                // Parse doctor output for maintenance issues
                if let Some(checks) = value.get("checks").and_then(|v| v.as_array()) {
                    for check in checks {
                        let name = check.get("name").and_then(|v| v.as_str()).unwrap_or("");
                        let status_str = check.get("status").and_then(|v| v.as_str()).unwrap_or("");

                        if status_str == "warning" || status_str == "error" {
                            match name {
                                "Stale Molecules" => {
                                    // Already handled above, but double-check
                                    if let Some(count) = check.get("details")
                                        .and_then(|d| d.as_str())
                                        .and_then(|s| s.split_whitespace().next())
                                        .and_then(|n| n.parse::<u32>().ok())
                                    {
                                        if status.stale_molecules == 0 {
                                            status.stale_molecules = count;
                                        }
                                    }
                                }
                                "Tombstones" | "Expired Tombstones" => {
                                    if let Some(count) = check.get("details")
                                        .and_then(|d| d.as_str())
                                        .and_then(|s| s.split_whitespace().next())
                                        .and_then(|n| n.parse::<u32>().ok())
                                    {
                                        status.tombstones = count;
                                    }
                                }
                                "Duplicate Issues" => {
                                    if let Some(count) = check.get("details")
                                        .and_then(|d| d.as_str())
                                        .and_then(|s| s.split_whitespace().next())
                                        .and_then(|n| n.parse::<u32>().ok())
                                    {
                                        status.duplicates = count;
                                    }
                                }
                                "Orphaned Dependencies" => {
                                    if let Some(count) = check.get("details")
                                        .and_then(|d| d.as_str())
                                        .and_then(|s| s.split_whitespace().next())
                                        .and_then(|n| n.parse::<u32>().ok())
                                    {
                                        status.orphaned_deps = count;
                                    }
                                }
                                "DB-JSONL Sync" => {
                                    status.db_jsonl_mismatch = true;
                                }
                                _ => {}
                            }
                        }
                    }
                }
            }
        }

        status
    }

    /// Check maintenance status across town and all rigs
    pub fn maintenance_status(&self) -> Result<MaintenanceStatus> {
        let mut result = MaintenanceStatus {
            last_checked: Some(Instant::now()),
            ..Default::default()
        };

        // Check town root if available
        if let Some(town_root) = &self.config.town_root {
            if town_root.join(".beads").is_dir() {
                let town_name = town_root
                    .file_name()
                    .map(|n| n.to_string_lossy().to_string())
                    .unwrap_or_else(|| "town".to_string());
                result.town_status = Some(self.check_maintenance_for_path(&town_name, town_root));
            }
        }

        // Check current rig
        if self.config.rig_root.join(".beads").is_dir() {
            let rig_name = self.rig_name().unwrap_or_else(|| "rig".to_string());
            let rig_status = self.check_maintenance_for_path(&rig_name, &self.config.rig_root);
            result.rig_statuses.push(rig_status);
        }

        // Check other rigs from town roster
        if let Some(town_root) = &self.config.town_root {
            let rigs_path = town_root.join("mayor").join("rigs.json");
            if let Ok(contents) = fs::read_to_string(&rigs_path) {
                if let Ok(value) = serde_json::from_str::<Value>(&contents) {
                    if let Some(rigs) = value.get("rigs").and_then(|v| v.as_object()) {
                        for (rig_name, rig_info) in rigs.iter() {
                            // Skip if already checked (current rig)
                            if self.rig_name().as_ref() == Some(rig_name) {
                                continue;
                            }

                            if let Some(git_url) = rig_info.get("git_url").and_then(|v| v.as_str()) {
                                let rig_path = PathBuf::from(git_url);
                                if rig_path.join(".beads").is_dir() {
                                    let rig_status = self.check_maintenance_for_path(rig_name, &rig_path);
                                    // Only add if it has issues
                                    if rig_status.needs_attention() {
                                        result.rig_statuses.push(rig_status);
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        Ok(result)
    }
}

/// Parse the operational status from `gt rig status <rig>` text output.
/// Looks for lines like "Status: OPERATIONAL" or "Status: PARKED (local)" or "Status: DOCKED".
fn parse_rig_operational_status(raw: &str) -> RigOperationalStatus {
    for line in raw.lines() {
        let trimmed = line.trim();
        if let Some(value) = trimmed.strip_prefix("Status:") {
            let status_str = value.trim().to_uppercase();
            if status_str.starts_with("PARKED") {
                return RigOperationalStatus::Parked;
            } else if status_str.starts_with("DOCKED") {
                return RigOperationalStatus::Docked;
            }
            // OPERATIONAL or anything else defaults to operational
            return RigOperationalStatus::Operational;
        }
    }
    // Default to operational if no status line found
    RigOperationalStatus::Operational
}

fn parse_boot_status(raw: &str) -> BootStatus {
    let mut status = BootStatus::default();

    for line in raw.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        if trimmed.to_lowercase().contains("no executions recorded") {
            status.last_completed = None;
            status.last_duration = None;
            status.last_action = None;
            status.last_error = None;
            continue;
        }
        if let Some(value) = trimmed.strip_prefix("State:") {
            status.state = value.trim().to_string();
            continue;
        }
        if let Some(value) = trimmed.strip_prefix("Session:") {
            status.session = value.trim().to_string();
            continue;
        }
        if let Some(value) = trimmed.strip_prefix("Mode:") {
            status.mode = value.trim().to_string();
            continue;
        }
        if let Some(value) = trimmed.strip_prefix("Time:") {
            status.last_completed = Some(value.trim().to_string());
            continue;
        }
        if let Some(value) = trimmed.strip_prefix("Completed:") {
            status.last_completed = Some(value.trim().to_string());
            continue;
        }
        if let Some(value) = trimmed.strip_prefix("Duration:") {
            status.last_duration = Some(value.trim().to_string());
            continue;
        }
        if let Some(value) = trimmed.strip_prefix("Action:") {
            status.last_action = Some(value.trim().to_string());
            continue;
        }
        if let Some(value) = trimmed.strip_prefix("Error:") {
            let value = value.trim();
            if !value.is_empty() {
                status.last_error = Some(value.to_string());
            }
            continue;
        }
        if let Some(value) = trimmed.strip_prefix("Dir:") {
            let value = value.trim();
            if !value.is_empty() {
                status.dir = Some(value.to_string());
            }
        }
    }

    status
}

fn parse_deacon_status(raw: &str) -> DeaconStatus {
    let mut status = DeaconStatus::default();

    for line in raw.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let lower = trimmed.to_lowercase();
        if lower.contains("not running") {
            status.running = false;
        } else if lower.contains("running") {
            status.running = true;
        }
        if let Some(value) = trimmed.strip_prefix("Status:") {
            status.status = value.trim().to_string();
            continue;
        }
        if let Some(value) = trimmed.strip_prefix("Created:") {
            let value = value.trim();
            if !value.is_empty() {
                status.created = Some(value.to_string());
            }
        }
    }

    if status.status.is_empty() {
        status.status = if status.running {
            "running".to_string()
        } else {
            "stopped".to_string()
        };
    }

    status
}

fn parse_witness_status(value: &Value) -> WitnessStatus {
    let mut status = WitnessStatus::default();
    status.status = value_string(value, "status")
        .or_else(|| value_string(value, "state"))
        .unwrap_or_else(|| "unknown".to_string());
    status.running = value
        .get("running")
        .and_then(|v| v.as_bool())
        .unwrap_or_else(|| status.status.to_lowercase().contains("running"));
    status.session = value_string(value, "session")
        .or_else(|| value_string(value, "tmux_session"))
        .or_else(|| value_string(value, "name"));
    status.last_seen = value_string(value, "last_seen")
        .or_else(|| value_string(value, "last_seen_at"))
        .or_else(|| value_string(value, "updated_at"))
        .or_else(|| value_string(value, "last_action"));
    status.error = value_string(value, "error").or_else(|| value_string(value, "last_error"));
    status
}

#[derive(Debug, Clone, Default)]
pub struct GastownStats {
    pub runners_online: usize,
    pub runners_total: usize,
    pub jobs_queued: usize,
    pub jobs_running: usize,
    pub jobs_completed: usize,
    pub jobs_failed: usize,
    pub operations_active: usize,
}

/// Detailed job info for synopsis view.
#[derive(Debug, Clone)]
pub struct JobDetails {
    pub id: String,
    pub title: String,
    pub status: String,
    pub assignee: Option<String>,
    pub labels: Vec<String>,
    pub synopsis: Option<String>,
    pub artifacts: Vec<String>,
    pub updated_at: Option<String>,
    pub closed_at: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
struct TownStatus {
    #[serde(default)]
    name: String,
    #[serde(default)]
    location: String,
    overseer: Option<OverseerInfo>,
    #[serde(default)]
    agents: Vec<AgentRuntime>,
    #[serde(default)]
    rigs: Vec<RigStatus>,
    #[serde(default)]
    summary: StatusSum,
}

#[derive(Debug, Clone, Deserialize)]
struct OverseerInfo {
    #[serde(default)]
    name: String,
    #[serde(default)]
    unread_mail: u32,
}

#[derive(Debug, Clone, Deserialize)]
struct RigStatus {
    #[serde(default)]
    name: String,
    #[serde(default)]
    polecat_count: u32,
    #[serde(default)]
    crew_count: u32,
    #[serde(default)]
    has_witness: bool,
    #[serde(default)]
    has_refinery: bool,
    #[serde(default)]
    agents: Vec<AgentRuntime>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct AgentRuntime {
    #[serde(default)]
    pub name: String,
    #[serde(default)]
    pub address: String,
    #[serde(default)]
    pub role: String,
    #[serde(default)]
    pub running: bool,
    #[serde(default)]
    pub has_work: bool,
    #[serde(default)]
    pub work_title: Option<String>,
    #[serde(default)]
    pub hook_bead: Option<String>,
    #[serde(default)]
    pub state: Option<String>,
    #[serde(default)]
    pub unread_mail: u32,
}

#[derive(Debug, Clone)]
pub struct HookEntry {
    pub agent: String,
    pub bead_id: String,
    pub title: String,
    pub status: String,
    pub updated_at: Option<String>,
    pub stale: bool,
}

#[derive(Debug, Clone)]
pub struct MailEntry {
    pub id: String,
    pub subject: String,
    pub from: Option<String>,
    pub to: Option<String>,
    pub unread: bool,
    pub created_at: Option<String>,
    pub preview: String,
}

#[derive(Debug, Clone)]
pub struct MailDetail {
    pub id: String,
    pub subject: String,
    pub from: Option<String>,
    pub to: Option<String>,
    pub created_at: Option<String>,
    pub body: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ActivityEvent {
    pub timestamp: String,
    #[serde(rename = "type")]
    pub kind: String,
    #[serde(default)]
    pub issue_id: String,
    #[serde(default)]
    pub symbol: String,
    #[serde(default)]
    pub message: String,
    #[serde(default)]
    pub actor: String,
}

#[derive(Debug, Clone)]
pub struct GateEntry {
    pub id: String,
    pub gate_type: String,
    pub status: String,
    pub created_at: Option<String>,
    pub target: Option<String>,
    pub description: Option<String>,
}

#[derive(Debug, Clone)]
pub struct MergeQueueItem {
    pub id: String,
    pub status: String,
    pub priority: Option<String>,
    pub branch: Option<String>,
    pub worker: Option<String>,
    pub age: Option<String>,
}

#[derive(Debug, Clone, Default)]
pub struct FlushSummary {
    pub closed: usize,
    pub aborted: usize,
    pub interrupt_mayor: bool,
}

#[derive(Debug, Clone)]
pub struct RefineryStatus {
    pub state: String,
    pub queue_len: Option<u32>,
    pub current: Option<String>,
    pub updated_at: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Clone)]
pub struct MoleculeEntry {
    pub id: String,
    pub formula: Option<String>,
    pub status: String,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
    pub step: Option<u32>,
    pub total_steps: Option<u32>,
    pub percent: Option<u32>,
}

#[derive(Debug, Clone)]
pub struct FormulaEntry {
    pub name: String,
    pub path: Option<String>,
    pub description: Option<String>,
}

#[derive(Debug, Clone)]
pub struct FormulaVar {
    pub name: String,
    pub description: Option<String>,
    pub required: bool,
    pub default: Option<String>,
}

#[derive(Debug, Clone)]
pub struct FormulaSpec {
    pub name: String,
    pub description: Option<String>,
    pub vars: Vec<FormulaVar>,
    pub steps: Vec<String>,
}

#[derive(Debug, Clone, Default)]
pub struct BootStatus {
    pub state: String,
    pub session: String,
    pub mode: String,
    pub last_completed: Option<String>,
    pub last_duration: Option<String>,
    pub last_action: Option<String>,
    pub last_error: Option<String>,
    pub dir: Option<String>,
}

#[derive(Debug, Clone, Default)]
pub struct DeaconStatus {
    pub running: bool,
    pub status: String,
    pub created: Option<String>,
}

#[derive(Debug, Clone, Default)]
pub struct WitnessStatus {
    pub running: bool,
    pub status: String,
    pub session: Option<String>,
    pub last_seen: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Default, Deserialize)]
struct StatusSum {
    #[serde(default)]
    rig_count: u32,
    #[serde(default)]
    polecat_count: u32,
    #[serde(default)]
    crew_count: u32,
    #[serde(default)]
    witness_count: u32,
    #[serde(default)]
    refinery_count: u32,
    #[serde(default)]
    active_hooks: u32,
}

#[derive(Debug, Clone)]
pub struct TownRoster {
    pub town_name: String,
    pub location: String,
    pub overseer_name: Option<String>,
    pub overseer_unread: u32,
    pub town_agents: Vec<AgentRuntime>,
    pub rig_agents: Vec<AgentRuntime>,
    pub rig_summaries: Vec<RigSummary>,
    pub summary: RosterSummary,
}

impl TownRoster {
    pub fn total_agents(&self) -> usize {
        self.town_agents.len() + self.rig_agents.len()
    }

    /// Update rig statuses from a map of rig name to operational status.
    pub fn update_rig_statuses(&mut self, statuses: &std::collections::HashMap<String, RigOperationalStatus>) {
        for rig in &mut self.rig_summaries {
            if let Some(status) = statuses.get(&rig.name) {
                rig.status = *status;
            }
        }
    }

    /// Get active (non-paused) rig summaries.
    pub fn active_rigs(&self) -> Vec<&RigSummary> {
        self.rig_summaries.iter().filter(|r| !r.status.is_paused()).collect()
    }

    /// Get paused (parked or docked) rig summaries.
    pub fn paused_rigs(&self) -> Vec<&RigSummary> {
        self.rig_summaries.iter().filter(|r| r.status.is_paused()).collect()
    }
}

/// Rig operational status
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum RigOperationalStatus {
    /// Rig is operational (running or ready to run)
    #[default]
    Operational,
    /// Rig is parked (local/ephemeral, daemon won't auto-restart)
    Parked,
    /// Rig is docked (global/persistent across clones)
    Docked,
}

impl RigOperationalStatus {
    /// Check if rig is paused (parked or docked)
    pub fn is_paused(&self) -> bool {
        matches!(self, RigOperationalStatus::Parked | RigOperationalStatus::Docked)
    }

    /// Get display label
    pub fn label(&self) -> &'static str {
        match self {
            RigOperationalStatus::Operational => "operational",
            RigOperationalStatus::Parked => "parked",
            RigOperationalStatus::Docked => "docked",
        }
    }
}

#[derive(Debug, Clone)]
pub struct RigSummary {
    pub name: String,
    pub polecat_count: u32,
    pub crew_count: u32,
    pub has_witness: bool,
    pub has_refinery: bool,
    pub status: RigOperationalStatus,
}

#[derive(Debug, Clone, Default)]
pub struct RosterSummary {
    pub rig_count: u32,
    pub polecat_count: u32,
    pub crew_count: u32,
    pub witness_count: u32,
    pub refinery_count: u32,
    pub active_hooks: u32,
}

/// Maintenance status for a single rig or town
#[derive(Debug, Clone, Default)]
pub struct RigMaintenanceStatus {
    pub name: String,
    pub path: PathBuf,
    pub stale_molecules: u32,
    pub tombstones: u32,
    pub duplicates: u32,
    pub orphaned_deps: u32,
    pub db_jsonl_mismatch: bool,
}

impl RigMaintenanceStatus {
    pub fn needs_attention(&self) -> bool {
        self.stale_molecules > 0
            || self.tombstones > 10
            || self.duplicates > 0
            || self.orphaned_deps > 0
            || self.db_jsonl_mismatch
    }

    pub fn warning_summary(&self) -> Option<String> {
        let mut warnings = Vec::new();
        if self.stale_molecules > 0 {
            warnings.push(format!("{} stale mol", self.stale_molecules));
        }
        if self.tombstones > 10 {
            warnings.push(format!("{} tombstones", self.tombstones));
        }
        if self.duplicates > 0 {
            warnings.push(format!("{} dupes", self.duplicates));
        }
        if self.orphaned_deps > 0 {
            warnings.push(format!("{} orphans", self.orphaned_deps));
        }
        if self.db_jsonl_mismatch {
            warnings.push("sync".to_string());
        }
        if warnings.is_empty() {
            None
        } else {
            Some(warnings.join(", "))
        }
    }
}

/// Overall maintenance status across town and rigs
#[derive(Debug, Clone, Default)]
pub struct MaintenanceStatus {
    pub town_status: Option<RigMaintenanceStatus>,
    pub rig_statuses: Vec<RigMaintenanceStatus>,
    pub last_checked: Option<Instant>,
}

impl MaintenanceStatus {
    pub fn needs_attention(&self) -> bool {
        self.town_status.as_ref().map(|s| s.needs_attention()).unwrap_or(false)
            || self.rig_statuses.iter().any(|s| s.needs_attention())
    }

    pub fn total_issues(&self) -> u32 {
        let town = self.town_status.as_ref().map(|s| {
            s.stale_molecules + s.duplicates + s.orphaned_deps + if s.db_jsonl_mismatch { 1 } else { 0 }
        }).unwrap_or(0);
        let rigs: u32 = self.rig_statuses.iter().map(|s| {
            s.stale_molecules + s.duplicates + s.orphaned_deps + if s.db_jsonl_mismatch { 1 } else { 0 }
        }).sum();
        town + rigs
    }

    pub fn rigs_needing_attention(&self) -> Vec<&RigMaintenanceStatus> {
        self.rig_statuses.iter().filter(|s| s.needs_attention()).collect()
    }
}

impl From<TownStatus> for TownRoster {
    fn from(status: TownStatus) -> Self {
        let overseer_name = status.overseer.as_ref().map(|o| o.name.clone());
        let overseer_unread = status.overseer.as_ref().map(|o| o.unread_mail).unwrap_or(0);

        let mut rig_agents = Vec::new();
        let mut rig_summaries = Vec::new();
        for rig in &status.rigs {
            rig_agents.extend(rig.agents.clone());
            rig_summaries.push(RigSummary {
                name: rig.name.clone(),
                polecat_count: rig.polecat_count,
                crew_count: rig.crew_count,
                has_witness: rig.has_witness,
                has_refinery: rig.has_refinery,
                status: RigOperationalStatus::Operational, // Default, will be updated later
            });
        }

        TownRoster {
            town_name: status.name,
            location: status.location,
            overseer_name,
            overseer_unread,
            town_agents: status.agents,
            rig_agents,
            rig_summaries,
            summary: RosterSummary {
                rig_count: status.summary.rig_count,
                polecat_count: status.summary.polecat_count,
                crew_count: status.summary.crew_count,
                witness_count: status.summary.witness_count,
                refinery_count: status.summary.refinery_count,
                active_hooks: status.summary.active_hooks,
            },
        }
    }
}

#[derive(Debug, Clone, Deserialize)]
#[allow(dead_code)]
struct ConvoyListItem {
    id: String,
    title: String,
    status: String,
    #[serde(default)]
    created_at: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ConvoyStatus {
    pub id: String,
    pub title: String,
    pub status: String,
    pub tracked: Vec<TrackedIssue>,
    pub completed: u32,
    pub in_progress: u32,
    pub total: u32,
}

#[derive(Debug, Clone, Deserialize)]
pub struct TrackedIssue {
    pub id: String,
    pub title: String,
    pub status: String,
    #[serde(default)]
    pub dependency_type: String,
    #[serde(default)]
    pub issue_type: String,
    #[serde(default)]
    pub assignee: Option<String>,
    #[serde(default)]
    pub worker: Option<String>,
    #[serde(default)]
    #[allow(dead_code)]
    worker_age: Option<String>,
    #[serde(default)]
    pub depends_on: Vec<String>,
    #[serde(default)]
    pub blocks: Vec<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[allow(dead_code)]
struct BdIssue {
    id: String,
    title: String,
    status: String,
    #[serde(default)]
    description: String,
    #[serde(default)]
    priority: i32,
    #[serde(default)]
    issue_type: String,
    #[serde(default)]
    ephemeral: bool,
    #[serde(default)]
    assignee: Option<String>,
    #[serde(default)]
    labels: Vec<String>,
}

fn issue_to_job_summary(issue: &BdIssue) -> JobSummary {
    let status = map_issue_status(issue);
    let issue_type = if issue.issue_type.trim().is_empty() {
        None
    } else {
        Some(issue.issue_type.clone())
    };
    JobSummary {
        id: super::types::JobId::from_str(&issue.id),
        task_text: issue.title.clone(),
        status,
        threat_level: map_priority(issue.priority),
        nuyen: 0,
        operation_id: None,
        issue_type,
        labels: issue.labels.clone(),
        ephemeral: issue.ephemeral,
    }
}

fn map_priority(priority: i32) -> ThreatLevel {
    match priority {
        0 => ThreatLevel::Suicide,
        1 => ThreatLevel::Hot,
        2 => ThreatLevel::Standard,
        3 => ThreatLevel::MilkRun,
        4 => ThreatLevel::MilkRun,
        _ => ThreatLevel::Standard,
    }
}

fn map_issue_status(issue: &BdIssue) -> JobStatus {
    let label_set = issue.labels.iter().map(|s| s.as_str()).collect::<Vec<_>>();
    if label_set.iter().any(|l| *l == "ch:aborted") {
        return JobStatus::Aborted {
            reason: "Cancelled in Gastown".to_string(),
        };
    }
    if label_set.iter().any(|l| *l == "ch:failed" || l.starts_with("gt:escalation")) {
        return JobStatus::Flatlined {
            runner_id: issue.assignee.as_ref().map(|a| runner_id_from_agent(a)),
            error: "Marked failed in Gastown".to_string(),
            recoverable: true,
        };
    }

    let waiting_for_input = label_set.iter().any(|label| {
        matches!(
            *label,
            "ch:input" | "ch:awaiting-input" | "needs-input" | "awaiting-input"
        )
    });

    match issue.status.as_str() {
        "closed" => JobStatus::Extracted {
            runner_id: runner_id_from_agent_opt(issue.assignee.as_deref()),
            summary: issue.title.clone(),
            artifacts: Vec::new(),
        },
        "in_progress" | "hooked" => JobStatus::Running {
            runner_id: runner_id_from_agent_opt(issue.assignee.as_deref()),
            progress: 0,
            message: Some(if waiting_for_input {
                "Awaiting input".to_string()
            } else {
                "Gastown active".to_string()
            }),
        },
        "blocked" => JobStatus::PendingRetry {
            attempt: 1,
            max_attempts: 1,
        },
        "open" => JobStatus::Queued,
        _ => JobStatus::Queued,
    }
}

fn runner_id_from_agent_opt(agent: Option<&str>) -> RunnerId {
    agent
        .map(runner_id_from_agent)
        .unwrap_or_else(|| RunnerId::from_str("runner-unknown"))
}

fn runner_id_from_agent(agent: &str) -> RunnerId {
    let short = agent.split('/').last().unwrap_or(agent);
    RunnerId::from_str(&format!("runner-{}", short))
}

fn convoy_status_to_operation(
    convoy: &ConvoyListItem,
    status: &ConvoyStatus,
) -> OperationSummary {
    let status_text = if status.status.trim().is_empty() {
        convoy.status.as_str()
    } else {
        status.status.as_str()
    };
    let gate_waiting = status.tracked.iter().any(|issue| {
        let dep = issue.dependency_type.to_lowercase();
        let st = issue.status.to_lowercase();
        dep.contains("gate")
            || st.contains("blocked")
            || st.contains("waiting")
            || st.contains("hold")
    });

    let mut op_status = match status_text {
        "closed" => OperationStatus::Completed,
        "blocked" => OperationStatus::OnHold,
        "open" | "in_progress" => OperationStatus::Active,
        _ => OperationStatus::Planning,
    };
    if matches!(op_status, OperationStatus::Active) && gate_waiting {
        op_status = OperationStatus::OnHold;
    }

    let progress_percent = if status.total == 0 {
        0.0
    } else {
        (status.completed as f32 / status.total as f32) * 100.0
    };

    OperationSummary {
        id: OperationId::from_str(&convoy.id),
        codename: convoy.title.to_uppercase(),
        status: op_status,
        threat_level: ThreatLevel::Standard,
        progress_percent,
        total_jobs: status.total,
        completed_jobs: status.completed,
        in_progress_jobs: status.in_progress,
        total_nuyen: 0,
    }
}

#[derive(Debug, Clone, Deserialize)]
struct HookStatus {
    #[serde(default)]
    bead_id: String,
}

#[derive(Debug, Clone, Deserialize)]
struct HookShow {
    #[serde(default)]
    agent: String,
    #[serde(default)]
    bead_id: String,
    #[serde(default)]
    title: String,
    #[serde(default)]
    status: String,
}

impl GastownBackend {
    pub fn list_hooks(&self, agents: &[AgentRuntime]) -> Result<Vec<HookEntry>> {
        let mut hooks = Vec::new();
        for agent in agents {
            let agent_name = if !agent.name.trim().is_empty() {
                agent.name.trim()
            } else {
                agent.address.trim_end_matches('/')
            };
            if agent_name.is_empty() {
                continue;
            }

            let raw = match self.run_gt_json(&["hook", "show", agent_name, "--json"]) {
                Ok(raw) => raw,
                Err(_) => continue,
            };
            let status: HookShow = serde_json::from_str(&raw).context("parse gt hook show")?;
            if status.status == "empty" || status.bead_id.trim().is_empty() {
                continue;
            }

            let title = if !status.title.trim().is_empty() {
                status.title.clone()
            } else {
                agent.work_title.clone().unwrap_or_else(|| "Unknown hook".to_string())
            };

            let (updated_at, stale) = self.hook_staleness(&status.bead_id);

            hooks.push(HookEntry {
                agent: if status.agent.is_empty() {
                    agent_name.to_string()
                } else {
                    status.agent
                },
                bead_id: status.bead_id,
                title,
                status: status.status,
                updated_at,
                stale,
            });
        }

        Ok(hooks)
    }

    fn hook_staleness(&self, bead_id: &str) -> (Option<String>, bool) {
        let details = match self.job_details(bead_id) {
            Ok(details) => details,
            Err(_) => return (None, false),
        };
        let updated_at = details.updated_at.clone();
        let Some(updated_at_str) = updated_at.clone() else {
            return (None, false);
        };
        let parsed = DateTime::parse_from_rfc3339(&updated_at_str)
            .map(|dt| dt.with_timezone(&Utc));
        let Some(timestamp) = parsed.ok() else {
            return (Some(updated_at_str), false);
        };
        let stale = Utc::now()
            .signed_duration_since(timestamp)
            .num_minutes()
            > 30;
        (Some(updated_at_str), stale)
    }

    fn mayor_hook_matches(&self, issue_id: &str) -> Result<bool> {
        let raw = self.run_gt_json(&["hook", "show", "mayor", "--json"])?;
        let status: HookStatus = serde_json::from_str(&raw).context("parse gt hook show")?;
        Ok(status.bead_id == issue_id)
    }
}

fn agent_to_runner_summary(agent: &AgentRuntime) -> RunnerSummary {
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
}

fn pick_summary(value: &serde_json::Value) -> Option<String> {
    for key in [
        "synopsis",
        "summary",
        "resolution",
        "result",
        "output",
        "final",
        "description",
        "body",
    ] {
        if let Some(text) = value_string(value, key) {
            return Some(text);
        }
    }
    None
}

fn value_string(value: &serde_json::Value, key: &str) -> Option<String> {
    value.get(key).and_then(|v| v.as_str()).map(|s| s.trim())
        .filter(|s| !s.is_empty())
        .map(|s| s.to_string())
}

fn value_string_array(value: &serde_json::Value, key: &str) -> Vec<String> {
    let mut out = Vec::new();
    if let Some(array) = value.get(key).and_then(|v| v.as_array()) {
        for item in array {
            if let Some(text) = value_string_from_item(item) {
                out.push(text);
            }
        }
    }
    out
}

fn value_string_from_item(item: &serde_json::Value) -> Option<String> {
    if let Some(text) = item.as_str() {
        let text = text.trim();
        if !text.is_empty() {
            return Some(text.to_string());
        }
    }

    for key in ["name", "path", "url", "title", "id"] {
        if let Some(text) = item.get(key).and_then(|v| v.as_str()) {
            let text = text.trim();
            if !text.is_empty() {
                return Some(text.to_string());
            }
        }
    }

    None
}

fn parse_formula_catalog(value: &serde_json::Value) -> Vec<FormulaEntry> {
    let mut entries = Vec::new();

    if let Some(array) = value.as_array() {
        for item in array {
            if let Some(entry) = formula_entry_from_value(item) {
                entries.push(entry);
            }
        }
    } else if let Some(obj) = value.as_object() {
        if let Some(array) = value.get("formulas").and_then(|v| v.as_array()) {
            for item in array {
                if let Some(entry) = formula_entry_from_value(item) {
                    entries.push(entry);
                }
            }
        } else {
            for (key, val) in obj {
                let name = key.trim();
                if name.is_empty() {
                    continue;
                }
                let path = val.as_str().map(|s| s.trim()).filter(|s| !s.is_empty());
                entries.push(FormulaEntry {
                    name: name.to_string(),
                    path: path.map(|s| s.to_string()),
                    description: None,
                });
            }
        }
    }

    entries.sort_by(|a, b| a.name.cmp(&b.name));
    entries
}

fn formula_entry_from_value(value: &serde_json::Value) -> Option<FormulaEntry> {
    if let Some(text) = value.as_str() {
        let name = text.trim();
        if !name.is_empty() {
            return Some(FormulaEntry {
                name: name.to_string(),
                path: None,
                description: None,
            });
        }
    }

    let name = value_string(value, "name")
        .or_else(|| value_string(value, "id"))
        .or_else(|| value_string(value, "formula"))
        .or_else(|| value_string(value, "title"))?;
    let path = value_string(value, "path")
        .or_else(|| value_string(value, "file"))
        .or_else(|| value_string(value, "location"));
    let description = value_string(value, "description")
        .or_else(|| value_string(value, "summary"));

    Some(FormulaEntry {
        name,
        path,
        description,
    })
}

fn parse_formula_spec(value: &serde_json::Value, fallback_name: &str) -> FormulaSpec {
    let name = value_string(value, "name")
        .or_else(|| value_string(value, "id"))
        .unwrap_or_else(|| fallback_name.to_string());
    let description = value_string(value, "description")
        .or_else(|| value_string(value, "summary"));

    let mut vars = Vec::new();
    if let Some(var_value) = value.get("vars") {
        if let Some(map) = var_value.as_object() {
            for (key, val) in map {
                if let Some(var) = formula_var_from_value(key, val) {
                    vars.push(var);
                }
            }
        } else if let Some(array) = var_value.as_array() {
            for item in array {
                if let Some(var) = formula_var_from_value("", item) {
                    vars.push(var);
                }
            }
        }
    }
    vars.sort_by(|a, b| a.name.cmp(&b.name));

    let mut steps = Vec::new();
    if let Some(array) = value.get("steps").and_then(|v| v.as_array()) {
        for item in array {
            let label = value_string(item, "title")
                .or_else(|| value_string(item, "id"))
                .or_else(|| value_string(item, "name"))
                .or_else(|| value_string(item, "description"))
                .unwrap_or_else(|| "step".to_string());
            steps.push(label);
        }
    }

    FormulaSpec {
        name,
        description,
        vars,
        steps,
    }
}

fn formula_var_from_value(key: &str, value: &serde_json::Value) -> Option<FormulaVar> {
    let name = if !key.trim().is_empty() {
        key.trim().to_string()
    } else {
        value_string(value, "name")
            .or_else(|| value_string(value, "id"))
            .or_else(|| value_string(value, "key"))?
    };
    let description = value_string(value, "description")
        .or_else(|| value_string(value, "summary"));
    let required = value
        .get("required")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);
    let default = value_string(value, "default")
        .or_else(|| value_string(value, "value"));

    Some(FormulaVar {
        name,
        description,
        required,
        default,
    })
}

fn parse_mail_inbox(raw: &str) -> Result<Vec<MailEntry>> {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed == "null" {
        return Ok(Vec::new());
    }
    let value: Value = serde_json::from_str(trimmed).context("parse gt mail inbox")?;
    let list = if let Some(array) = value.as_array() {
        array.clone()
    } else if let Some(array) = value.get("messages").and_then(|v| v.as_array()) {
        array.clone()
    } else if let Some(array) = value.get("items").and_then(|v| v.as_array()) {
        array.clone()
    } else {
        Vec::new()
    };

    let mut out = Vec::new();
    for item in list {
        let id = value_string(&item, "id")
            .or_else(|| value_string(&item, "message_id"))
            .unwrap_or_default();
        if id.is_empty() {
            continue;
        }
        let subject = value_string(&item, "subject")
            .or_else(|| value_string(&item, "title"))
            .unwrap_or_else(|| "(no subject)".to_string());
        let from = value_string(&item, "from").or_else(|| value_string(&item, "sender"));
        let to = value_string(&item, "to").or_else(|| value_string(&item, "recipient"));
        let created_at = value_string(&item, "created_at")
            .or_else(|| value_string(&item, "createdAt"))
            .or_else(|| value_string(&item, "timestamp"));
        let unread = item
            .get("unread")
            .and_then(|v| v.as_bool())
            .or_else(|| item.get("read").and_then(|v| v.as_bool()).map(|v| !v))
            .unwrap_or(false);
        let mut preview = value_string(&item, "preview")
            .or_else(|| value_string(&item, "body"))
            .or_else(|| value_string(&item, "message"))
            .unwrap_or_default();
        if preview.len() > 160 {
            preview = format!("{}...", &preview[..157]);
        }

        out.push(MailEntry {
            id,
            subject,
            from,
            to,
            unread,
            created_at,
            preview,
        });
    }
    Ok(out)
}

fn parse_mail_detail(raw: &str) -> Result<MailDetail> {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed == "null" {
        return Err(anyhow!("mail detail empty"));
    }
    let value: Value = serde_json::from_str(trimmed).context("parse gt mail read")?;
    let id = value_string(&value, "id")
        .or_else(|| value_string(&value, "message_id"))
        .unwrap_or_default();
    let subject = value_string(&value, "subject")
        .or_else(|| value_string(&value, "title"))
        .unwrap_or_else(|| "(no subject)".to_string());
    let from = value_string(&value, "from").or_else(|| value_string(&value, "sender"));
    let to = value_string(&value, "to").or_else(|| value_string(&value, "recipient"));
    let created_at = value_string(&value, "created_at")
        .or_else(|| value_string(&value, "createdAt"))
        .or_else(|| value_string(&value, "timestamp"));
    let body = value_string(&value, "body")
        .or_else(|| value_string(&value, "message"))
        .unwrap_or_default();

    Ok(MailDetail {
        id,
        subject,
        from,
        to,
        created_at,
        body,
    })
}

fn parse_gate_list(raw: &str) -> Result<Vec<GateEntry>> {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed == "null" {
        return Ok(Vec::new());
    }
    let value: Value = serde_json::from_str(trimmed).context("parse bd gate list")?;
    let list = if let Some(array) = value.as_array() {
        array.clone()
    } else if let Some(array) = value.get("gates").and_then(|v| v.as_array()) {
        array.clone()
    } else {
        Vec::new()
    };
    let mut out = Vec::new();
    for item in list {
        let id = value_string(&item, "id").unwrap_or_default();
        if id.is_empty() {
            continue;
        }
        let gate_type = value_string(&item, "gate_type")
            .or_else(|| value_string(&item, "type"))
            .or_else(|| value_string(&item, "kind"))
            .unwrap_or_else(|| "gate".to_string());
        let status = value_string(&item, "status")
            .or_else(|| value_string(&item, "state"))
            .unwrap_or_else(|| "open".to_string());
        let created_at = value_string(&item, "created_at")
            .or_else(|| value_string(&item, "createdAt"))
            .or_else(|| value_string(&item, "timestamp"));
        let target = value_string(&item, "target")
            .or_else(|| value_string(&item, "issue_id"))
            .or_else(|| value_string(&item, "bead_id"));
        let description = value_string(&item, "description")
            .or_else(|| value_string(&item, "message"));

        out.push(GateEntry {
            id,
            gate_type,
            status,
            created_at,
            target,
            description,
        });
    }
    Ok(out)
}

fn parse_merge_queue(raw: &str) -> Result<Vec<MergeQueueItem>> {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed == "null" {
        return Ok(Vec::new());
    }
    let value: Value = serde_json::from_str(trimmed).context("parse gt mq list")?;
    let list = if let Some(array) = value.as_array() {
        array.clone()
    } else if let Some(array) = value.get("queue").and_then(|v| v.as_array()) {
        array.clone()
    } else if let Some(array) = value.get("items").and_then(|v| v.as_array()) {
        array.clone()
    } else {
        Vec::new()
    };
    let mut out = Vec::new();
    for item in list {
        let id = value_string(&item, "id")
            .or_else(|| value_string(&item, "mr_id"))
            .unwrap_or_default();
        if id.is_empty() {
            continue;
        }
        let status = value_string(&item, "status").unwrap_or_else(|| "open".to_string());
        let priority = value_string(&item, "priority");
        let branch = value_string(&item, "branch")
            .or_else(|| value_string(&item, "ref"));
        let worker = value_string(&item, "worker")
            .or_else(|| value_string(&item, "assignee"));
        let age = value_string(&item, "age");

        out.push(MergeQueueItem {
            id,
            status,
            priority,
            branch,
            worker,
            age,
        });
    }
    Ok(out)
}

fn parse_molecule_list(raw: &str) -> Result<Vec<MoleculeEntry>> {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed == "null" {
        return Ok(Vec::new());
    }
    let value: Value = match serde_json::from_str(trimmed) {
        Ok(value) => value,
        Err(_) => {
            if let Some(segment) = extract_json_segment(trimmed) {
                match serde_json::from_str(segment) {
                    Ok(value) => value,
                    Err(_) => return Ok(Vec::new()),
                }
            } else {
                return Ok(Vec::new());
            }
        }
    };
    let list = if let Some(array) = value.as_array() {
        array.clone()
    } else if let Some(array) = value.get("molecules").and_then(|v| v.as_array()) {
        array.clone()
    } else if let Some(array) = value.get("items").and_then(|v| v.as_array()) {
        array.clone()
    } else {
        Vec::new()
    };

    let mut out = Vec::new();
    for item in list {
        if let Some(entry) = molecule_entry_from_value(&item) {
            out.push(entry);
        }
    }
    Ok(out)
}

fn extract_json_segment(raw: &str) -> Option<&str> {
    let start = raw.find(|c| c == '{' || c == '[')?;
    let end = raw.rfind(|c| c == '}' || c == ']')?;
    if end < start {
        return None;
    }
    Some(&raw[start..=end])
}

fn molecule_entry_from_value(value: &serde_json::Value) -> Option<MoleculeEntry> {
    let id = value_string(value, "id")
        .or_else(|| value_string(value, "mol_id"))
        .or_else(|| value_string(value, "molecule_id"))
        .unwrap_or_default();
    if id.is_empty() {
        return None;
    }
    let formula = value_string(value, "formula")
        .or_else(|| value_string(value, "name"))
        .or_else(|| value_string(value, "recipe"));
    let status = value_string(value, "status")
        .or_else(|| value_string(value, "state"))
        .or_else(|| value_string(value, "phase"))
        .unwrap_or_else(|| "unknown".to_string());
    let created_at = value_string(value, "created_at")
        .or_else(|| value_string(value, "createdAt"))
        .or_else(|| value_string(value, "timestamp"));
    let updated_at = value_string(value, "updated_at")
        .or_else(|| value_string(value, "updatedAt"));
    let step = value_u32(value, "step")
        .or_else(|| value_u32(value, "current_step"))
        .or_else(|| value_u32(value, "index"));
    let total_steps = value_u32(value, "total_steps")
        .or_else(|| value_u32(value, "total"))
        .or_else(|| value_u32(value, "steps"));
    let percent = value_u32(value, "percent")
        .or_else(|| value_u32(value, "progress"));
    let percent = if percent.is_some() {
        percent
    } else if let (Some(step), Some(total)) = (step, total_steps) {
        if total == 0 {
            Some(0)
        } else {
            Some(((step as f32 / total as f32) * 100.0).round() as u32)
        }
    } else {
        None
    };

    Some(MoleculeEntry {
        id,
        formula,
        status,
        created_at,
        updated_at,
        step,
        total_steps,
        percent,
    })
}

fn parse_convoy_status(value: &serde_json::Value) -> ConvoyStatus {
    let id = value_string(value, "id")
        .or_else(|| value_string(value, "convoy_id"))
        .or_else(|| value_string(value, "bead_id"))
        .unwrap_or_default();
    let title = value_string(value, "title")
        .or_else(|| value_string(value, "name"))
        .unwrap_or_else(|| id.clone());
    let status = value_string(value, "status")
        .or_else(|| value_string(value, "state"))
        .or_else(|| value_string(value, "phase"))
        .unwrap_or_else(|| "open".to_string());

    let mut tracked = Vec::new();
    if let Some(items) = convoy_issue_array(value) {
        for item in items {
            if let Some(issue) = parse_tracked_issue(&item) {
                tracked.push(issue);
            }
        }
    }

    let mut completed = value_u32(value, "completed")
        .or_else(|| value_u32(value, "done"))
        .or_else(|| value_u32(value, "closed"))
        .unwrap_or_else(|| {
            tracked
                .iter()
                .filter(|issue| issue_status_complete(&issue.status))
                .count() as u32
        });
    let in_progress = value_u32(value, "in_progress")
        .or_else(|| value_u32(value, "working"))
        .unwrap_or_else(|| {
            tracked
                .iter()
                .filter(|issue| issue_status_in_progress(&issue.status))
                .count() as u32
        });
    let total = value_u32(value, "total")
        .or_else(|| value_u32(value, "count"))
        .or_else(|| value_u32(value, "items"))
        .unwrap_or(tracked.len() as u32);
    if completed > total {
        completed = total;
    }

    ConvoyStatus {
        id,
        title,
        status,
        tracked,
        completed,
        in_progress,
        total,
    }
}

fn convoy_issue_array(value: &serde_json::Value) -> Option<Vec<serde_json::Value>> {
    for key in ["tracked", "issues", "jobs", "items", "beads"] {
        if let Some(array) = value.get(key).and_then(|v| v.as_array()) {
            return Some(array.clone());
        }
        if let Some(obj) = value.get(key) {
            for inner in ["issues", "jobs", "items", "beads"] {
                if let Some(array) = obj.get(inner).and_then(|v| v.as_array()) {
                    return Some(array.clone());
                }
            }
        }
    }
    None
}

fn parse_tracked_issue(value: &serde_json::Value) -> Option<TrackedIssue> {
    if let Some(text) = value.as_str() {
        let trimmed = text.trim();
        if !trimmed.is_empty() {
            return Some(TrackedIssue {
                id: trimmed.to_string(),
                title: trimmed.to_string(),
                status: "open".to_string(),
                dependency_type: String::new(),
                issue_type: String::new(),
                assignee: None,
                worker: None,
                worker_age: None,
                depends_on: Vec::new(),
                blocks: Vec::new(),
            });
        }
    }

    let id = value_string(value, "id")
        .or_else(|| value_string(value, "issue_id"))
        .or_else(|| value_string(value, "bead_id"))
        .unwrap_or_default();
    if id.is_empty() {
        return None;
    }
    let title = value_string(value, "title")
        .or_else(|| value_string(value, "summary"))
        .unwrap_or_else(|| id.clone());
    let status = value_string(value, "status")
        .or_else(|| value_string(value, "state"))
        .unwrap_or_else(|| "open".to_string());
    let dependency_type = value_string(value, "dependency_type")
        .or_else(|| value_string(value, "dependency"))
        .or_else(|| value_string(value, "gate_type"))
        .unwrap_or_default();
    let issue_type = value_string(value, "issue_type")
        .or_else(|| value_string(value, "kind"))
        .or_else(|| value_string(value, "type"))
        .unwrap_or_default();
    let assignee = value_string(value, "assignee");
    let worker = value_string(value, "worker")
        .or_else(|| value_string(value, "runner"))
        .or_else(|| value_string(value, "agent"));
    let worker_age = value_string(value, "worker_age")
        .or_else(|| value_string(value, "age"));

    let depends_on = value_string_array(value, "depends_on")
        .into_iter()
        .chain(value_string_array(value, "dependencies"))
        .chain(value_string_array(value, "blocked_by"))
        .collect::<Vec<_>>();
    let blocks = value_string_array(value, "blocks")
        .into_iter()
        .chain(value_string_array(value, "blocking"))
        .collect::<Vec<_>>();

    Some(TrackedIssue {
        id,
        title,
        status,
        dependency_type,
        issue_type,
        assignee,
        worker,
        worker_age,
        depends_on,
        blocks,
    })
}

fn value_u32(value: &serde_json::Value, key: &str) -> Option<u32> {
    value.get(key).and_then(|v| {
        v.as_u64()
            .map(|n| n as u32)
            .or_else(|| v.as_str().and_then(|s| s.parse::<u32>().ok()))
    })
}

fn issue_status_complete(status: &str) -> bool {
    let lower = status.to_lowercase();
    matches!(
        lower.as_str(),
        "closed" | "done" | "complete" | "completed" | "merged" | "extracted" | "resolved" | "mr_submitted"
    )
}

/// Check if an issue is "in progress" with work assigned
fn issue_status_in_progress(status: &str) -> bool {
    let lower = status.to_lowercase();
    matches!(
        lower.as_str(),
        "hooked" | "in_progress" | "working" | "assigned"
    )
}

fn parse_refinery_status(value: &Value) -> RefineryStatus {
    let state = value_string(value, "state")
        .or_else(|| value_string(value, "status"))
        .unwrap_or_else(|| "unknown".to_string());
    let queue_len = value
        .get("queue_len")
        .or_else(|| value.get("queue_length"))
        .and_then(|v| v.as_u64())
        .map(|v| v as u32);
    let current = value_string(value, "current")
        .or_else(|| value_string(value, "current_issue"))
        .or_else(|| value_string(value, "active"));
    let updated_at = value_string(value, "updated_at")
        .or_else(|| value_string(value, "last_run"))
        .or_else(|| value_string(value, "timestamp"));
    let error = value_string(value, "error")
        .or_else(|| value_string(value, "last_error"));

    RefineryStatus {
        state,
        queue_len,
        current,
        updated_at,
        error,
    }
}
