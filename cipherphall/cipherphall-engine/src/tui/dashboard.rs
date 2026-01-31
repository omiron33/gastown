//! Dashboard Views
//!
//! Renders formatted dashboard displays for concierge commands:
//! - /summary - Pipeline and rig status overview
//! - /focus - Current priorities and work focus
//! - /reminder - Context recovery and thread tracking
//! - /beastmode - Max parallelization guidance and status

use ratatui::{
    layout::{Constraint, Direction, Layout, Margin, Rect},
    style::{Modifier, Style},
    text::{Line, Span},
    widgets::{Block, Borders, Clear, Paragraph, Wrap},
    Frame,
};
use std::fs;
use std::path::Path;

use super::state::{AppState, DashboardType};
use crate::engine::types::OperationStatus;

/// Colors matching the cyberpunk theme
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
}

/// Status indicator with color coding
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum StatusLevel {
    Good,
    Warning,
    Blocked,
    Neutral,
}

impl StatusLevel {
    pub fn color(&self) -> ratatui::style::Color {
        match self {
            StatusLevel::Good => colors::NEON_GREEN,
            StatusLevel::Warning => colors::NEON_YELLOW,
            StatusLevel::Blocked => colors::NEON_RED,
            StatusLevel::Neutral => colors::DIM_TEXT,
        }
    }
}

/// Priority item for focus dashboard
#[derive(Debug, Clone)]
pub struct FocusPriority {
    pub rank: usize,
    pub description: String,
    pub rig: Option<String>,
    pub autonomy: String,
    pub status: StatusLevel,
    pub progress: Option<u8>,
}

/// Draw the summary dashboard
pub fn draw_summary_dashboard(f: &mut Frame, state: &AppState, area: Rect) {
    f.render_widget(Clear, area);

    let outer = Block::default()
        .borders(Borders::ALL)
        .title(Span::styled(
            " SUMMARY DASHBOARD ",
            Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD),
        ))
        .border_style(Style::default().fg(colors::NEON_MAGENTA))
        .style(Style::default().bg(colors::DARKER_BG));
    f.render_widget(outer.clone(), area);

    let inner = area.inner(Margin { vertical: 1, horizontal: 2 });

    // Three-column layout for widescreen
    let columns = Layout::default()
        .direction(Direction::Horizontal)
        .constraints([
            Constraint::Percentage(35),
            Constraint::Percentage(35),
            Constraint::Percentage(30),
        ])
        .split(inner);

    // Left column: Pipeline status
    draw_pipeline_status(f, state, columns[0]);

    // Middle column: Active convoys
    draw_active_convoys(f, state, columns[1]);

    // Right column: Blockers and recent completions
    draw_blockers_and_completions(f, state, columns[2]);
}

fn draw_pipeline_status(f: &mut Frame, state: &AppState, area: Rect) {
    let mut lines: Vec<Line> = Vec::new();

    lines.push(Line::from(Span::styled(
        "PIPELINE STATUS",
        Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
    )));
    lines.push(Line::from(""));

    // Job stats
    let jobs_running = state.job_board.iter()
        .filter(|j| matches!(j.status, crate::engine::types::JobStatus::Running { .. } | crate::engine::types::JobStatus::Assigned { .. }))
        .count();
    let jobs_queued = state.job_board.iter()
        .filter(|j| matches!(j.status, crate::engine::types::JobStatus::Queued | crate::engine::types::JobStatus::PendingRetry { .. }))
        .count();
    let jobs_completed = state.job_board.iter()
        .filter(|j| matches!(j.status, crate::engine::types::JobStatus::Extracted { .. }))
        .count();
    let jobs_failed = state.job_board.iter()
        .filter(|j| matches!(j.status, crate::engine::types::JobStatus::Flatlined { .. } | crate::engine::types::JobStatus::Aborted { .. }))
        .count();

    let running_color = if jobs_running > 0 { colors::NEON_GREEN } else { colors::DIM_TEXT };
    let queued_color = if jobs_queued > 0 { colors::NEON_YELLOW } else { colors::DIM_TEXT };
    let failed_color = if jobs_failed > 0 { colors::NEON_RED } else { colors::DIM_TEXT };

    lines.push(Line::from(vec![
        Span::styled("  Running: ", Style::default().fg(colors::DIM_TEXT)),
        Span::styled(format!("{}", jobs_running), Style::default().fg(running_color).add_modifier(Modifier::BOLD)),
    ]));
    lines.push(Line::from(vec![
        Span::styled("  Queued:  ", Style::default().fg(colors::DIM_TEXT)),
        Span::styled(format!("{}", jobs_queued), Style::default().fg(queued_color)),
    ]));
    lines.push(Line::from(vec![
        Span::styled("  Done:    ", Style::default().fg(colors::DIM_TEXT)),
        Span::styled(format!("{}", jobs_completed), Style::default().fg(colors::NEON_GREEN)),
    ]));
    lines.push(Line::from(vec![
        Span::styled("  Failed:  ", Style::default().fg(colors::DIM_TEXT)),
        Span::styled(format!("{}", jobs_failed), Style::default().fg(failed_color)),
    ]));

    lines.push(Line::from(""));
    lines.push(Line::from(Span::styled(
        "RIG STATUS",
        Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
    )));
    lines.push(Line::from(""));

    // Rig status from roster
    if let Some(roster) = &state.town_roster {
        let online_count = roster.town_agents.iter()
            .chain(roster.rig_agents.iter())
            .filter(|a| a.running)
            .count();
        let total_count = roster.total_agents();

        let status_color = if online_count == total_count && total_count > 0 {
            colors::NEON_GREEN
        } else if online_count > 0 {
            colors::NEON_YELLOW
        } else {
            colors::NEON_RED
        };

        lines.push(Line::from(vec![
            Span::styled("  Agents: ", Style::default().fg(colors::DIM_TEXT)),
            Span::styled(format!("{}/{} online", online_count, total_count), Style::default().fg(status_color)),
        ]));

        for rig in &roster.rig_summaries {
            let rig_status = if rig.polecat_count > 0 || rig.crew_count > 0 {
                StatusLevel::Good
            } else {
                StatusLevel::Warning
            };
            lines.push(Line::from(vec![
                Span::styled(format!("  [{}] ", rig.name), Style::default().fg(colors::NEON_MAGENTA)),
                Span::styled(
                    format!("P:{} C:{}", rig.polecat_count, rig.crew_count),
                    Style::default().fg(rig_status.color()),
                ),
            ]));
        }
    } else {
        lines.push(Line::from(Span::styled(
            "  No roster data",
            Style::default().fg(colors::DIM_TEXT),
        )));
    }

    // Boot status
    lines.push(Line::from(""));
    if let Some(boot) = &state.boot_status {
        let boot_color = match boot.state.as_str() {
            "running" => colors::NEON_GREEN,
            "idle" => colors::NEON_YELLOW,
            _ => colors::DIM_TEXT,
        };
        lines.push(Line::from(vec![
            Span::styled("  Boot: ", Style::default().fg(colors::DIM_TEXT)),
            Span::styled(&boot.state, Style::default().fg(boot_color)),
        ]));
    }

    let block = Block::default()
        .borders(Borders::ALL)
        .border_style(Style::default().fg(colors::NEON_CYAN))
        .style(Style::default().bg(colors::DARK_BG));

    let paragraph = Paragraph::new(lines)
        .block(block)
        .wrap(Wrap { trim: false });

    f.render_widget(paragraph, area);
}

fn draw_active_convoys(f: &mut Frame, state: &AppState, area: Rect) {
    let mut lines: Vec<Line> = Vec::new();

    lines.push(Line::from(Span::styled(
        "ACTIVE CONVOYS",
        Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD),
    )));
    lines.push(Line::from(""));

    let active_ops: Vec<_> = state.operations.iter()
        .filter(|op| matches!(op.status, OperationStatus::Active | OperationStatus::Planning))
        .take(8)
        .collect();

    if active_ops.is_empty() {
        lines.push(Line::from(Span::styled(
            "  No active convoys",
            Style::default().fg(colors::DIM_TEXT),
        )));
    } else {
        for op in active_ops {
            let status_color = match op.status {
                OperationStatus::Active => colors::NEON_GREEN,
                OperationStatus::Planning => colors::NEON_YELLOW,
                OperationStatus::OnHold => colors::NEON_ORANGE,
                _ => colors::DIM_TEXT,
            };

            // Use codename field (not name)
            let name = if op.codename.len() > 25 {
                format!("{}...", &op.codename[..22])
            } else {
                op.codename.clone()
            };

            // Use progress_percent field (not progress)
            let progress = op.progress_percent as u32;

            lines.push(Line::from(vec![
                Span::styled("  ", Style::default()),
                Span::styled(
                    format!("{:2}%", progress),
                    Style::default().fg(status_color),
                ),
                Span::styled(" ", Style::default()),
                Span::styled(name, Style::default().fg(colors::BRIGHT_TEXT)),
            ]));

            // Progress bar
            let bar_width = 20;
            let filled = (progress as usize * bar_width) / 100;
            let empty = bar_width - filled;
            let progress_bar = format!(
                "      [{}{}]",
                "=".repeat(filled),
                " ".repeat(empty)
            );
            lines.push(Line::from(Span::styled(
                progress_bar,
                Style::default().fg(status_color),
            )));
        }
    }

    // Convoy details if available
    if let Some(details) = &state.convoy_details {
        lines.push(Line::from(""));
        lines.push(Line::from(Span::styled(
            "SELECTED CONVOY",
            Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
        )));
        lines.push(Line::from(vec![
            Span::styled("  ", Style::default()),
            Span::styled(&details.id, Style::default().fg(colors::DIM_TEXT)),
        ]));
        lines.push(Line::from(vec![
            Span::styled("  Status: ", Style::default().fg(colors::DIM_TEXT)),
            Span::styled(&details.status, Style::default().fg(colors::NEON_CYAN)),
        ]));
    }

    let block = Block::default()
        .borders(Borders::ALL)
        .border_style(Style::default().fg(colors::NEON_MAGENTA))
        .style(Style::default().bg(colors::DARK_BG));

    let paragraph = Paragraph::new(lines)
        .block(block)
        .wrap(Wrap { trim: false });

    f.render_widget(paragraph, area);
}

fn draw_blockers_and_completions(f: &mut Frame, state: &AppState, area: Rect) {
    let rows = Layout::default()
        .direction(Direction::Vertical)
        .constraints([Constraint::Percentage(50), Constraint::Percentage(50)])
        .split(area);

    // Top: Blockers
    let mut blocker_lines: Vec<Line> = Vec::new();
    blocker_lines.push(Line::from(Span::styled(
        "TOP BLOCKERS",
        Style::default().fg(colors::NEON_RED).add_modifier(Modifier::BOLD),
    )));
    blocker_lines.push(Line::from(""));

    // Find blocked/failed jobs
    let blocked: Vec<_> = state.job_board.iter()
        .filter(|j| matches!(j.status, crate::engine::types::JobStatus::Flatlined { .. } | crate::engine::types::JobStatus::Aborted { .. }))
        .take(4)
        .collect();

    // Find jobs waiting for input
    let waiting: Vec<_> = state.job_board.iter()
        .filter(|j| state.job_waiting_for_input(j))
        .take(2)
        .collect();

    if blocked.is_empty() && waiting.is_empty() {
        blocker_lines.push(Line::from(Span::styled(
            "  No blockers",
            Style::default().fg(colors::NEON_GREEN),
        )));
    } else {
        for job in waiting {
            blocker_lines.push(Line::from(vec![
                Span::styled("  [INPUT] ", Style::default().fg(colors::NEON_ORANGE)),
                Span::styled(
                    truncate_text(&job.task_text, 20),
                    Style::default().fg(colors::BRIGHT_TEXT),
                ),
            ]));
        }
        for job in blocked {
            blocker_lines.push(Line::from(vec![
                Span::styled("  [FAIL]  ", Style::default().fg(colors::NEON_RED)),
                Span::styled(
                    truncate_text(&job.task_text, 20),
                    Style::default().fg(colors::DIM_TEXT),
                ),
            ]));
        }
    }

    let blocker_block = Block::default()
        .borders(Borders::ALL)
        .border_style(Style::default().fg(colors::NEON_RED))
        .style(Style::default().bg(colors::DARK_BG));

    let blocker_paragraph = Paragraph::new(blocker_lines)
        .block(blocker_block)
        .wrap(Wrap { trim: false });

    f.render_widget(blocker_paragraph, rows[0]);

    // Bottom: Recent completions
    let mut completion_lines: Vec<Line> = Vec::new();
    completion_lines.push(Line::from(Span::styled(
        "RECENT COMPLETIONS",
        Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
    )));
    completion_lines.push(Line::from(""));

    let completed: Vec<_> = state.job_board.iter()
        .filter(|j| matches!(j.status, crate::engine::types::JobStatus::Extracted { .. }))
        .take(5)
        .collect();

    if completed.is_empty() {
        completion_lines.push(Line::from(Span::styled(
            "  No recent completions",
            Style::default().fg(colors::DIM_TEXT),
        )));
    } else {
        for job in completed {
            completion_lines.push(Line::from(vec![
                Span::styled("  [DONE] ", Style::default().fg(colors::NEON_GREEN)),
                Span::styled(
                    truncate_text(&job.task_text, 20),
                    Style::default().fg(colors::BRIGHT_TEXT),
                ),
            ]));
        }
    }

    let completion_block = Block::default()
        .borders(Borders::ALL)
        .border_style(Style::default().fg(colors::NEON_GREEN))
        .style(Style::default().bg(colors::DARK_BG));

    let completion_paragraph = Paragraph::new(completion_lines)
        .block(completion_block)
        .wrap(Wrap { trim: false });

    f.render_widget(completion_paragraph, rows[1]);
}

/// Draw the focus dashboard
pub fn draw_focus_dashboard(f: &mut Frame, state: &AppState, area: Rect, town_root: Option<&Path>) {
    f.render_widget(Clear, area);

    let outer = Block::default()
        .borders(Borders::ALL)
        .title(Span::styled(
            " FOCUS DASHBOARD ",
            Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD),
        ))
        .border_style(Style::default().fg(colors::NEON_MAGENTA))
        .style(Style::default().bg(colors::DARKER_BG));
    f.render_widget(outer.clone(), area);

    let inner = area.inner(Margin { vertical: 1, horizontal: 2 });

    // Two-column layout
    let columns = Layout::default()
        .direction(Direction::Horizontal)
        .constraints([Constraint::Percentage(65), Constraint::Percentage(35)])
        .split(inner);

    // Left: Top priorities
    draw_top_priorities(f, state, columns[0], town_root);

    // Right: Deferred items and rabbithole warning
    draw_deferred_and_warning(f, state, columns[1], town_root);
}

fn draw_top_priorities(f: &mut Frame, state: &AppState, area: Rect, town_root: Option<&Path>) {
    let mut lines: Vec<Line> = Vec::new();

    lines.push(Line::from(Span::styled(
        "TOP 3 PRIORITIES",
        Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
    )));
    lines.push(Line::from(""));

    // Try to read focus file
    let focus_content = town_root
        .map(|root| root.join(".focus/current.md"))
        .and_then(|path| fs::read_to_string(path).ok());

    if let Some(content) = focus_content {
        let priorities = parse_focus_priorities(&content);

        if priorities.is_empty() {
            lines.push(Line::from(Span::styled(
                "  No priorities defined in .focus/current.md",
                Style::default().fg(colors::DIM_TEXT),
            )));
        } else {
            for (i, priority) in priorities.iter().take(3).enumerate() {
                let rank_style = match i {
                    0 => Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
                    1 => Style::default().fg(colors::NEON_YELLOW).add_modifier(Modifier::BOLD),
                    2 => Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
                    _ => Style::default().fg(colors::DIM_TEXT),
                };

                lines.push(Line::from(""));
                lines.push(Line::from(vec![
                    Span::styled(format!("  #{} ", i + 1), rank_style),
                    Span::styled(priority.description.clone(), Style::default().fg(colors::BRIGHT_TEXT).add_modifier(Modifier::BOLD)),
                ]));

                if let Some(rig) = &priority.rig {
                    lines.push(Line::from(vec![
                        Span::styled("      Rig: ", Style::default().fg(colors::DIM_TEXT)),
                        Span::styled(rig.clone(), Style::default().fg(colors::NEON_MAGENTA)),
                    ]));
                }

                lines.push(Line::from(vec![
                    Span::styled("      Autonomy: ", Style::default().fg(colors::DIM_TEXT)),
                    Span::styled(priority.autonomy.clone(), Style::default().fg(colors::NEON_CYAN)),
                ]));

                // Status indicator
                let status_symbol = match priority.status {
                    StatusLevel::Good => "[OK]",
                    StatusLevel::Warning => "[!!]",
                    StatusLevel::Blocked => "[XX]",
                    StatusLevel::Neutral => "[--]",
                };
                lines.push(Line::from(vec![
                    Span::styled("      Status: ", Style::default().fg(colors::DIM_TEXT)),
                    Span::styled(status_symbol, Style::default().fg(priority.status.color())),
                ]));

                // Progress if available
                if let Some(progress) = priority.progress {
                    let bar_width = 15;
                    let filled = (progress as usize * bar_width) / 100;
                    let empty = bar_width - filled;
                    lines.push(Line::from(vec![
                        Span::styled("      ", Style::default()),
                        Span::styled("[", Style::default().fg(colors::DIM_TEXT)),
                        Span::styled("=".repeat(filled), Style::default().fg(colors::NEON_GREEN)),
                        Span::styled(" ".repeat(empty), Style::default().fg(colors::DIM_TEXT)),
                        Span::styled("]", Style::default().fg(colors::DIM_TEXT)),
                        Span::styled(format!(" {}%", progress), Style::default().fg(colors::NEON_CYAN)),
                    ]));
                }
            }
        }
    } else {
        // Fallback to active hooks and convoys
        lines.push(Line::from(Span::styled(
            "  (No .focus/current.md found - showing active work)",
            Style::default().fg(colors::DIM_TEXT),
        )));
        lines.push(Line::from(""));

        // Show active hooks as priorities
        for (i, hook) in state.active_hooks.iter().take(3).enumerate() {
            let rank_style = match i {
                0 => Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
                1 => Style::default().fg(colors::NEON_YELLOW).add_modifier(Modifier::BOLD),
                _ => Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
            };

            lines.push(Line::from(vec![
                Span::styled(format!("  #{} ", i + 1), rank_style),
                Span::styled(&hook.bead_id, Style::default().fg(colors::BRIGHT_TEXT)),
            ]));
            lines.push(Line::from(vec![
                Span::styled("      Agent: ", Style::default().fg(colors::DIM_TEXT)),
                Span::styled(&hook.agent, Style::default().fg(colors::NEON_MAGENTA)),
            ]));
        }

        if state.active_hooks.is_empty() {
            // Show active convoys instead
            for (i, op) in state.operations.iter()
                .filter(|op| matches!(op.status, OperationStatus::Active))
                .take(3)
                .enumerate()
            {
                let rank_style = match i {
                    0 => Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
                    1 => Style::default().fg(colors::NEON_YELLOW).add_modifier(Modifier::BOLD),
                    _ => Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
                };

                lines.push(Line::from(vec![
                    Span::styled(format!("  #{} ", i + 1), rank_style),
                    Span::styled(&op.codename, Style::default().fg(colors::BRIGHT_TEXT)),
                ]));
                lines.push(Line::from(vec![
                    Span::styled("      Progress: ", Style::default().fg(colors::DIM_TEXT)),
                    Span::styled(
                        format!("{:.0}%", op.progress_percent),
                        Style::default().fg(colors::NEON_CYAN),
                    ),
                ]));
            }
        }
    }

    let block = Block::default()
        .borders(Borders::ALL)
        .border_style(Style::default().fg(colors::NEON_GREEN))
        .style(Style::default().bg(colors::DARK_BG));

    let paragraph = Paragraph::new(lines)
        .block(block)
        .wrap(Wrap { trim: false });

    f.render_widget(paragraph, area);
}

fn draw_deferred_and_warning(f: &mut Frame, state: &AppState, area: Rect, town_root: Option<&Path>) {
    let rows = Layout::default()
        .direction(Direction::Vertical)
        .constraints([Constraint::Percentage(60), Constraint::Percentage(40)])
        .split(area);

    // Top: Deferred items
    let mut deferred_lines: Vec<Line> = Vec::new();
    deferred_lines.push(Line::from(Span::styled(
        "DEFERRED",
        Style::default().fg(colors::DIM_TEXT).add_modifier(Modifier::BOLD),
    )));
    deferred_lines.push(Line::from(""));

    // On-hold convoys
    let on_hold: Vec<_> = state.operations.iter()
        .filter(|op| matches!(op.status, OperationStatus::OnHold))
        .take(4)
        .collect();

    if on_hold.is_empty() {
        deferred_lines.push(Line::from(Span::styled(
            "  No deferred work",
            Style::default().fg(colors::DIM_TEXT),
        )));
    } else {
        for op in on_hold {
            deferred_lines.push(Line::from(vec![
                Span::styled("  [HOLD] ", Style::default().fg(colors::NEON_ORANGE)),
                Span::styled(
                    truncate_text(&op.codename, 18),
                    Style::default().fg(colors::DIM_TEXT),
                ),
            ]));
        }
    }

    let deferred_block = Block::default()
        .borders(Borders::ALL)
        .border_style(Style::default().fg(colors::DIM_TEXT))
        .style(Style::default().bg(colors::DARK_BG));

    let deferred_paragraph = Paragraph::new(deferred_lines)
        .block(deferred_block)
        .wrap(Wrap { trim: false });

    f.render_widget(deferred_paragraph, rows[0]);

    // Bottom: Rabbithole warning
    let mut warning_lines: Vec<Line> = Vec::new();

    // Check if current work matches focus
    let focus_content = town_root
        .map(|root| root.join(".focus/current.md"))
        .and_then(|path| fs::read_to_string(path).ok());

    let in_rabbithole = check_rabbithole(state, focus_content.as_deref());

    if in_rabbithole {
        warning_lines.push(Line::from(Span::styled(
            "RABBITHOLE WARNING",
            Style::default().fg(colors::NEON_RED).add_modifier(Modifier::BOLD),
        )));
        warning_lines.push(Line::from(""));
        warning_lines.push(Line::from(Span::styled(
            "  Current work may not",
            Style::default().fg(colors::NEON_YELLOW),
        )));
        warning_lines.push(Line::from(Span::styled(
            "  align with focus!",
            Style::default().fg(colors::NEON_YELLOW),
        )));
        warning_lines.push(Line::from(""));
        warning_lines.push(Line::from(Span::styled(
            "  Check /focus priorities",
            Style::default().fg(colors::DIM_TEXT),
        )));
    } else {
        warning_lines.push(Line::from(Span::styled(
            "FOCUS CHECK",
            Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
        )));
        warning_lines.push(Line::from(""));
        warning_lines.push(Line::from(Span::styled(
            "  On track",
            Style::default().fg(colors::NEON_GREEN),
        )));
    }

    let warning_color = if in_rabbithole { colors::NEON_RED } else { colors::NEON_GREEN };
    let warning_block = Block::default()
        .borders(Borders::ALL)
        .border_style(Style::default().fg(warning_color))
        .style(Style::default().bg(colors::DARK_BG));

    let warning_paragraph = Paragraph::new(warning_lines)
        .block(warning_block)
        .wrap(Wrap { trim: false });

    f.render_widget(warning_paragraph, rows[1]);
}

/// Draw the reminder dashboard
pub fn draw_reminder_dashboard(f: &mut Frame, state: &AppState, area: Rect) {
    f.render_widget(Clear, area);

    let outer = Block::default()
        .borders(Borders::ALL)
        .title(Span::styled(
            " REMINDER DASHBOARD ",
            Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD),
        ))
        .border_style(Style::default().fg(colors::NEON_MAGENTA))
        .style(Style::default().bg(colors::DARKER_BG));
    f.render_widget(outer.clone(), area);

    let inner = area.inner(Margin { vertical: 1, horizontal: 2 });

    // Three-row layout
    let rows = Layout::default()
        .direction(Direction::Vertical)
        .constraints([
            Constraint::Percentage(35),
            Constraint::Percentage(35),
            Constraint::Percentage(30),
        ])
        .split(inner);

    // Row 1: What we were doing
    draw_what_we_were_doing(f, state, rows[0]);

    // Row 2: Where we got sidetracked
    draw_sidetrack_section(f, state, rows[1]);

    // Row 3: Main thread to resume
    draw_main_thread(f, state, rows[2]);
}

fn draw_what_we_were_doing(f: &mut Frame, state: &AppState, area: Rect) {
    let mut lines: Vec<Line> = Vec::new();

    lines.push(Line::from(Span::styled(
        "WHAT WE WERE DOING",
        Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
    )));
    lines.push(Line::from(""));

    // Recent activity breadcrumbs
    let recent_activity: Vec<_> = state.activity_events.iter().take(5).collect();

    if recent_activity.is_empty() {
        lines.push(Line::from(Span::styled(
            "  No recent activity recorded",
            Style::default().fg(colors::DIM_TEXT),
        )));
    } else {
        for event in recent_activity {
            let kind_color = match event.kind.as_str() {
                "status" => colors::NEON_GREEN,
                "create" => colors::NEON_CYAN,
                "update" => colors::NEON_YELLOW,
                "comment" => colors::NEON_MAGENTA,
                _ => colors::DIM_TEXT,
            };

            lines.push(Line::from(vec![
                Span::styled(
                    format!("  [{}] ", event.kind.to_uppercase()),
                    Style::default().fg(kind_color),
                ),
                Span::styled(
                    truncate_text(&event.message, 40),
                    Style::default().fg(colors::BRIGHT_TEXT),
                ),
            ]));
        }
    }

    // Also show active hooks
    if !state.active_hooks.is_empty() {
        lines.push(Line::from(""));
        lines.push(Line::from(Span::styled(
            "Active Hooks:",
            Style::default().fg(colors::NEON_MAGENTA),
        )));
        for hook in state.active_hooks.iter().take(3) {
            lines.push(Line::from(vec![
                Span::styled("  ", Style::default()),
                Span::styled(&hook.bead_id, Style::default().fg(colors::NEON_CYAN)),
                Span::styled(" @ ", Style::default().fg(colors::DIM_TEXT)),
                Span::styled(
                    truncate_text(&hook.agent, 20),
                    Style::default().fg(colors::NEON_MAGENTA),
                ),
            ]));
        }
    }

    let block = Block::default()
        .borders(Borders::ALL)
        .border_style(Style::default().fg(colors::NEON_GREEN))
        .style(Style::default().bg(colors::DARK_BG));

    let paragraph = Paragraph::new(lines)
        .block(block)
        .wrap(Wrap { trim: false });

    f.render_widget(paragraph, area);
}

fn draw_sidetrack_section(f: &mut Frame, state: &AppState, area: Rect) {
    let mut lines: Vec<Line> = Vec::new();

    lines.push(Line::from(Span::styled(
        "WHERE WE GOT SIDETRACKED",
        Style::default().fg(colors::NEON_YELLOW).add_modifier(Modifier::BOLD),
    )));
    lines.push(Line::from(""));

    // Jobs that failed or need input
    let problematic: Vec<_> = state.job_board.iter()
        .filter(|j| {
            matches!(j.status, crate::engine::types::JobStatus::Flatlined { .. }) ||
            state.job_waiting_for_input(j)
        })
        .take(4)
        .collect();

    if problematic.is_empty() {
        lines.push(Line::from(Span::styled(
            "  No sidetracks detected",
            Style::default().fg(colors::NEON_GREEN),
        )));
    } else {
        for job in problematic {
            let (tag, color) = if state.job_waiting_for_input(job) {
                ("INPUT", colors::NEON_ORANGE)
            } else {
                ("FAIL", colors::NEON_RED)
            };

            lines.push(Line::from(vec![
                Span::styled(format!("  [{}] ", tag), Style::default().fg(color)),
                Span::styled(
                    truncate_text(&job.task_text, 35),
                    Style::default().fg(colors::BRIGHT_TEXT),
                ),
            ]));
        }
    }

    // On-hold operations
    let on_hold: Vec<_> = state.operations.iter()
        .filter(|op| matches!(op.status, OperationStatus::OnHold))
        .take(3)
        .collect();

    if !on_hold.is_empty() {
        lines.push(Line::from(""));
        lines.push(Line::from(Span::styled(
            "Paused Convoys:",
            Style::default().fg(colors::NEON_ORANGE),
        )));
        for op in on_hold {
            lines.push(Line::from(vec![
                Span::styled("  [HOLD] ", Style::default().fg(colors::NEON_ORANGE)),
                Span::styled(
                    truncate_text(&op.codename, 30),
                    Style::default().fg(colors::DIM_TEXT),
                ),
            ]));
        }
    }

    let block = Block::default()
        .borders(Borders::ALL)
        .border_style(Style::default().fg(colors::NEON_YELLOW))
        .style(Style::default().bg(colors::DARK_BG));

    let paragraph = Paragraph::new(lines)
        .block(block)
        .wrap(Wrap { trim: false });

    f.render_widget(paragraph, area);
}

fn draw_main_thread(f: &mut Frame, state: &AppState, area: Rect) {
    let columns = Layout::default()
        .direction(Direction::Horizontal)
        .constraints([Constraint::Percentage(60), Constraint::Percentage(40)])
        .split(area);

    // Left: Main thread to resume
    let mut thread_lines: Vec<Line> = Vec::new();
    thread_lines.push(Line::from(Span::styled(
        "MAIN THREAD TO RESUME",
        Style::default().fg(colors::NEON_CYAN).add_modifier(Modifier::BOLD),
    )));
    thread_lines.push(Line::from(""));

    // Find the most important active work
    let main_thread = state.operations.iter()
        .filter(|op| matches!(op.status, OperationStatus::Active))
        .next();

    if let Some(op) = main_thread {
        thread_lines.push(Line::from(vec![
            Span::styled("  >>> ", Style::default().fg(colors::NEON_GREEN)),
            Span::styled(&op.codename, Style::default().fg(colors::BRIGHT_TEXT).add_modifier(Modifier::BOLD)),
        ]));
        thread_lines.push(Line::from(vec![
            Span::styled("      Progress: ", Style::default().fg(colors::DIM_TEXT)),
            Span::styled(
                format!("{:.0}%", op.progress_percent),
                Style::default().fg(colors::NEON_CYAN),
            ),
        ]));
    } else if let Some(hook) = state.active_hooks.first() {
        thread_lines.push(Line::from(vec![
            Span::styled("  >>> ", Style::default().fg(colors::NEON_GREEN)),
            Span::styled(&hook.bead_id, Style::default().fg(colors::BRIGHT_TEXT).add_modifier(Modifier::BOLD)),
        ]));
    } else {
        thread_lines.push(Line::from(Span::styled(
            "  No active thread - start new work",
            Style::default().fg(colors::NEON_YELLOW),
        )));
    }

    let thread_block = Block::default()
        .borders(Borders::ALL)
        .border_style(Style::default().fg(colors::NEON_CYAN))
        .style(Style::default().bg(colors::DARK_BG));

    let thread_paragraph = Paragraph::new(thread_lines)
        .block(thread_block)
        .wrap(Wrap { trim: false });

    f.render_widget(thread_paragraph, columns[0]);

    // Right: Quick actions
    let mut action_lines: Vec<Line> = Vec::new();
    action_lines.push(Line::from(Span::styled(
        "QUICK ACTIONS",
        Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD),
    )));
    action_lines.push(Line::from(""));
    action_lines.push(Line::from(Span::styled(
        "  /summary   - Full status",
        Style::default().fg(colors::DIM_TEXT),
    )));
    action_lines.push(Line::from(Span::styled(
        "  /focus     - Check priorities",
        Style::default().fg(colors::DIM_TEXT),
    )));
    action_lines.push(Line::from(Span::styled(
        "  /beastmode - Max parallel",
        Style::default().fg(colors::DIM_TEXT),
    )));
    action_lines.push(Line::from(Span::styled(
        "  b          - Retry failed",
        Style::default().fg(colors::DIM_TEXT),
    )));
    action_lines.push(Line::from(Span::styled(
        "  Enter      - Input response",
        Style::default().fg(colors::DIM_TEXT),
    )));

    let action_block = Block::default()
        .borders(Borders::ALL)
        .border_style(Style::default().fg(colors::NEON_MAGENTA))
        .style(Style::default().bg(colors::DARK_BG));

    let action_paragraph = Paragraph::new(action_lines)
        .block(action_block)
        .wrap(Wrap { trim: false });

    f.render_widget(action_paragraph, columns[1]);
}

/// Draw the beast mode dashboard - max parallelization guidance
pub fn draw_beast_mode_dashboard(f: &mut Frame, state: &AppState, area: Rect) {
    f.render_widget(Clear, area);

    let outer = Block::default()
        .borders(Borders::ALL)
        .title(Span::styled(
            " BEAST MODE ",
            Style::default().fg(colors::NEON_RED).add_modifier(Modifier::BOLD),
        ))
        .border_style(Style::default().fg(colors::NEON_ORANGE))
        .style(Style::default().bg(colors::DARKER_BG));
    f.render_widget(outer.clone(), area);

    let inner = area.inner(Margin { vertical: 1, horizontal: 2 });

    // Two-column layout
    let columns = Layout::default()
        .direction(Direction::Horizontal)
        .constraints([Constraint::Percentage(55), Constraint::Percentage(45)])
        .split(inner);

    // Left: Beast mode definition
    draw_beast_mode_definition(f, columns[0]);

    // Right: Current status and quick actions
    draw_beast_mode_status(f, state, columns[1]);
}

fn draw_beast_mode_definition(f: &mut Frame, area: Rect) {
    let mut lines: Vec<Line> = Vec::new();

    lines.push(Line::from(Span::styled(
        "WHAT IS BEAST MODE?",
        Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
    )));
    lines.push(Line::from(""));
    lines.push(Line::from(Span::styled(
        "  Max parallelization. 4x throughput.",
        Style::default().fg(colors::BRIGHT_TEXT),
    )));
    lines.push(Line::from(""));

    lines.push(Line::from(Span::styled(
        "THE PATTERN",
        Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
    )));
    lines.push(Line::from(""));
    lines.push(Line::from(vec![
        Span::styled("  1. ", Style::default().fg(colors::NEON_CYAN)),
        Span::styled("Audit all active plans", Style::default().fg(colors::BRIGHT_TEXT)),
    ]));
    lines.push(Line::from(vec![
        Span::styled("  2. ", Style::default().fg(colors::NEON_CYAN)),
        Span::styled("Identify independent work", Style::default().fg(colors::BRIGHT_TEXT)),
    ]));
    lines.push(Line::from(vec![
        Span::styled("  3. ", Style::default().fg(colors::NEON_CYAN)),
        Span::styled("Spawn 4+ background agents", Style::default().fg(colors::BRIGHT_TEXT)),
    ]));
    lines.push(Line::from(Span::styled(
        "     in ONE message",
        Style::default().fg(colors::DIM_TEXT),
    )));
    lines.push(Line::from(vec![
        Span::styled("  4. ", Style::default().fg(colors::NEON_CYAN)),
        Span::styled("Keep working while they run", Style::default().fg(colors::BRIGHT_TEXT)),
    ]));
    lines.push(Line::from(vec![
        Span::styled("  5. ", Style::default().fg(colors::NEON_CYAN)),
        Span::styled("Poll results, spawn next wave", Style::default().fg(colors::BRIGHT_TEXT)),
    ]));
    lines.push(Line::from(""));

    lines.push(Line::from(Span::styled(
        "KEY PRINCIPLES",
        Style::default().fg(colors::NEON_MAGENTA).add_modifier(Modifier::BOLD),
    )));
    lines.push(Line::from(""));
    lines.push(Line::from(vec![
        Span::styled("  • ", Style::default().fg(colors::NEON_GREEN)),
        Span::styled("Single message, multiple Task calls", Style::default().fg(colors::BRIGHT_TEXT)),
    ]));
    lines.push(Line::from(vec![
        Span::styled("  • ", Style::default().fg(colors::NEON_GREEN)),
        Span::styled("Background agents (run_in_background)", Style::default().fg(colors::BRIGHT_TEXT)),
    ]));
    lines.push(Line::from(vec![
        Span::styled("  • ", Style::default().fg(colors::NEON_GREEN)),
        Span::styled("Don't wait - keep working", Style::default().fg(colors::BRIGHT_TEXT)),
    ]));
    lines.push(Line::from(vec![
        Span::styled("  • ", Style::default().fg(colors::NEON_GREEN)),
        Span::styled("Poll don't block (block: false)", Style::default().fg(colors::BRIGHT_TEXT)),
    ]));
    lines.push(Line::from(vec![
        Span::styled("  • ", Style::default().fg(colors::NEON_GREEN)),
        Span::styled("Wave-based execution", Style::default().fg(colors::BRIGHT_TEXT)),
    ]));

    let block = Block::default()
        .borders(Borders::ALL)
        .border_style(Style::default().fg(colors::NEON_ORANGE))
        .style(Style::default().bg(colors::DARK_BG));

    let paragraph = Paragraph::new(lines)
        .block(block)
        .wrap(Wrap { trim: false });

    f.render_widget(paragraph, area);
}

fn draw_beast_mode_status(f: &mut Frame, state: &AppState, area: Rect) {
    let rows = Layout::default()
        .direction(Direction::Vertical)
        .constraints([Constraint::Percentage(50), Constraint::Percentage(50)])
        .split(area);

    // Top: Current parallelization status
    let mut status_lines: Vec<Line> = Vec::new();
    status_lines.push(Line::from(Span::styled(
        "CURRENT STATUS",
        Style::default().fg(colors::NEON_GREEN).add_modifier(Modifier::BOLD),
    )));
    status_lines.push(Line::from(""));

    // Count active operations/jobs
    let active_convoys = state.operations.iter()
        .filter(|op| matches!(op.status, OperationStatus::Active))
        .count();
    let running_jobs = state.job_board.iter()
        .filter(|j| matches!(j.status, crate::engine::types::JobStatus::Running { .. }))
        .count();

    let convoy_color = if active_convoys >= 4 {
        colors::NEON_GREEN
    } else if active_convoys >= 2 {
        colors::NEON_YELLOW
    } else {
        colors::DIM_TEXT
    };

    status_lines.push(Line::from(vec![
        Span::styled("  Active Convoys: ", Style::default().fg(colors::DIM_TEXT)),
        Span::styled(format!("{}", active_convoys), Style::default().fg(convoy_color).add_modifier(Modifier::BOLD)),
    ]));
    status_lines.push(Line::from(vec![
        Span::styled("  Running Jobs:   ", Style::default().fg(colors::DIM_TEXT)),
        Span::styled(format!("{}", running_jobs), Style::default().fg(colors::NEON_CYAN)),
    ]));

    // Beast mode readiness
    status_lines.push(Line::from(""));
    let ready = active_convoys >= 4;
    let ready_text = if ready { "ACTIVE" } else { "READY" };
    let ready_color = if ready { colors::NEON_GREEN } else { colors::NEON_YELLOW };
    status_lines.push(Line::from(vec![
        Span::styled("  Beast Mode: ", Style::default().fg(colors::DIM_TEXT)),
        Span::styled(ready_text, Style::default().fg(ready_color).add_modifier(Modifier::BOLD)),
    ]));

    // Roster agents
    if let Some(roster) = &state.town_roster {
        let total_agents = roster.total_agents();
        let running_agents = roster.town_agents.iter()
            .chain(roster.rig_agents.iter())
            .filter(|a| a.running)
            .count();
        status_lines.push(Line::from(vec![
            Span::styled("  Agents:     ", Style::default().fg(colors::DIM_TEXT)),
            Span::styled(format!("{}/{} online", running_agents, total_agents), Style::default().fg(colors::NEON_MAGENTA)),
        ]));
    }

    let status_block = Block::default()
        .borders(Borders::ALL)
        .border_style(Style::default().fg(colors::NEON_GREEN))
        .style(Style::default().bg(colors::DARK_BG));

    let status_paragraph = Paragraph::new(status_lines)
        .block(status_block)
        .wrap(Wrap { trim: false });

    f.render_widget(status_paragraph, rows[0]);

    // Bottom: Activation commands
    let mut action_lines: Vec<Line> = Vec::new();
    action_lines.push(Line::from(Span::styled(
        "ACTIVATE BEAST MODE",
        Style::default().fg(colors::NEON_RED).add_modifier(Modifier::BOLD),
    )));
    action_lines.push(Line::from(""));
    action_lines.push(Line::from(Span::styled(
        "  In concierge, say:",
        Style::default().fg(colors::DIM_TEXT),
    )));
    action_lines.push(Line::from(Span::styled(
        "  \"beast mode\"",
        Style::default().fg(colors::NEON_ORANGE).add_modifier(Modifier::BOLD),
    )));
    action_lines.push(Line::from(""));
    action_lines.push(Line::from(Span::styled(
        "  Or trigger phrases:",
        Style::default().fg(colors::DIM_TEXT),
    )));
    action_lines.push(Line::from(Span::styled(
        "  • \"finish what you can\"",
        Style::default().fg(colors::BRIGHT_TEXT),
    )));
    action_lines.push(Line::from(Span::styled(
        "  • \"max parallelization\"",
        Style::default().fg(colors::BRIGHT_TEXT),
    )));
    action_lines.push(Line::from(""));
    action_lines.push(Line::from(Span::styled(
        "  Fleet (Shift+F) for convoys",
        Style::default().fg(colors::DIM_TEXT),
    )));

    let action_block = Block::default()
        .borders(Borders::ALL)
        .border_style(Style::default().fg(colors::NEON_RED))
        .style(Style::default().bg(colors::DARK_BG));

    let action_paragraph = Paragraph::new(action_lines)
        .block(action_block)
        .wrap(Wrap { trim: false });

    f.render_widget(action_paragraph, rows[1]);
}

// Helper functions

fn truncate_text(text: &str, max_len: usize) -> String {
    if text.len() <= max_len {
        text.to_string()
    } else {
        format!("{}...", &text[..max_len.saturating_sub(3)])
    }
}

fn parse_focus_priorities(content: &str) -> Vec<FocusPriority> {
    let mut priorities = Vec::new();
    let mut current_priority: Option<FocusPriority> = None;
    let mut rank = 0;

    for line in content.lines() {
        let trimmed = line.trim();

        // Look for priority headers (##, ###, or numbered items)
        if trimmed.starts_with("## ") || trimmed.starts_with("### ") ||
           trimmed.starts_with("1.") || trimmed.starts_with("2.") || trimmed.starts_with("3.") {
            // Save previous priority
            if let Some(p) = current_priority.take() {
                priorities.push(p);
            }

            rank += 1;
            let description = trimmed
                .trim_start_matches('#')
                .trim_start_matches(char::is_numeric)
                .trim_start_matches('.')
                .trim()
                .to_string();

            current_priority = Some(FocusPriority {
                rank,
                description,
                rig: None,
                autonomy: "medium".to_string(),
                status: StatusLevel::Neutral,
                progress: None,
            });
        } else if let Some(ref mut p) = current_priority {
            // Parse metadata lines
            let lower = trimmed.to_lowercase();
            if lower.starts_with("rig:") || lower.starts_with("- rig:") {
                p.rig = Some(trimmed.split(':').nth(1).unwrap_or("").trim().to_string());
            } else if lower.starts_with("autonomy:") || lower.starts_with("- autonomy:") {
                p.autonomy = trimmed.split(':').nth(1).unwrap_or("medium").trim().to_string();
            } else if lower.starts_with("status:") || lower.starts_with("- status:") {
                let status_str = trimmed.split(':').nth(1).unwrap_or("").trim().to_lowercase();
                p.status = match status_str.as_str() {
                    "done" | "complete" | "ok" => StatusLevel::Good,
                    "blocked" | "failed" | "error" => StatusLevel::Blocked,
                    "warning" | "attention" | "needs input" => StatusLevel::Warning,
                    _ => StatusLevel::Neutral,
                };
            } else if lower.starts_with("progress:") || lower.starts_with("- progress:") {
                if let Some(pct_str) = trimmed.split(':').nth(1) {
                    let cleaned = pct_str.trim().trim_end_matches('%');
                    if let Ok(pct) = cleaned.parse::<u8>() {
                        p.progress = Some(pct.min(100));
                    }
                }
            }
        }
    }

    // Don't forget the last one
    if let Some(p) = current_priority {
        priorities.push(p);
    }

    priorities
}

fn check_rabbithole(state: &AppState, focus_content: Option<&str>) -> bool {
    // Simple heuristic: if we have failed jobs or jobs waiting input,
    // and they don't seem related to our focus priorities, warn

    let has_issues = state.job_board.iter().any(|j| {
        matches!(j.status, crate::engine::types::JobStatus::Flatlined { .. }) ||
        state.job_waiting_for_input(j)
    });

    if !has_issues {
        return false;
    }

    // If no focus content, can't compare
    if focus_content.is_none() {
        return false;
    }

    // Check if any active work matches focus keywords
    let focus = focus_content.unwrap().to_lowercase();
    let active_work_matches = state.operations.iter()
        .filter(|op| matches!(op.status, OperationStatus::Active))
        .any(|op| {
            let name_lower = op.codename.to_lowercase();
            // Simple keyword matching
            focus.contains(&name_lower) ||
            name_lower.split_whitespace().any(|word| focus.contains(word))
        });

    // If we have active work but none matches focus, we might be in a rabbithole
    !active_work_matches && state.operations.iter()
        .any(|op| matches!(op.status, OperationStatus::Active))
}

/// Get the dashboard area (widescreen optimized)
pub fn dashboard_area(terminal_area: Rect) -> Rect {
    // Use 90% width, 85% height for widescreen
    let percent_x = 90u16.min(98);
    let percent_y = 85u16.min(95);

    let popup_layout = Layout::default()
        .direction(Direction::Vertical)
        .constraints([
            Constraint::Percentage((100 - percent_y) / 2),
            Constraint::Percentage(percent_y),
            Constraint::Percentage((100 - percent_y) / 2),
        ])
        .split(terminal_area);

    Layout::default()
        .direction(Direction::Horizontal)
        .constraints([
            Constraint::Percentage((100 - percent_x) / 2),
            Constraint::Percentage(percent_x),
            Constraint::Percentage((100 - percent_x) / 2),
        ])
        .split(popup_layout[1])[1]
}

/// Draw the appropriate dashboard based on type
pub fn draw_dashboard(f: &mut Frame, state: &AppState, dashboard_type: &DashboardType, town_root: Option<&Path>) {
    let area = dashboard_area(f.area());

    match dashboard_type {
        DashboardType::Summary => draw_summary_dashboard(f, state, area),
        DashboardType::Focus => draw_focus_dashboard(f, state, area, town_root),
        DashboardType::Reminder => draw_reminder_dashboard(f, state, area),
        DashboardType::BeastMode => draw_beast_mode_dashboard(f, state, area),
    }

    // Footer hint
    let hint_area = Rect {
        x: area.x,
        y: area.y + area.height.saturating_sub(1),
        width: area.width,
        height: 1,
    };

    let hint = Paragraph::new(Span::styled(
        " Press any key to dismiss  |  q to quit ",
        Style::default().fg(colors::DIM_TEXT),
    ));
    f.render_widget(hint, hint_area);
}
