//! Input Handling
//!
//! Keyboard input processing for the TUI.

use crossterm::event::{KeyCode, KeyEvent, KeyModifiers};

use super::state::{ActiveView, AppState, DashboardType, FleetMode, Modal};

/// Result of processing an input event
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum InputResult {
    /// No action needed
    None,
    /// Continue processing
    Continue,
    /// Need to refresh data
    Refresh,
    /// Open job details modal
    OpenJobDetails(String),
    /// Open mayor prompt modal
    OpenMayorPrompt(String),
    OpenMayorPromptFromHook,
    OpenMayorConsole,
    /// Open convoy details modal
    OpenConvoyDetails(String),
    /// Open mail detail modal
    OpenMailDetail(String),
    /// Open formula detail modal
    OpenFormulaDetail(String),
    /// Start new operation
    NewOperation,
    /// Cancel current job
    CancelJob,
    /// Retry failed job
    RetryJob,
    /// Kick a stuck convoy
    KickConvoy,
    /// Request quit
    Quit,
    /// Submit a command/prompt
    SubmitCommand(String),
    /// Submit a mayor response
    SubmitMayorPrompt(String),
    SubmitMayorConsoleInput(String),
    /// Run a formula with vars
    RunFormula(String, Vec<(String, String)>),
    /// Send a mail message
    SendMail { recipient: String, subject: String, body: String },
    /// Mark mail as read (dismiss from inbox)
    MarkMailRead(String),
    /// Launch fleet scheduler with selected mode
    LaunchFleet(FleetMode),
    /// Open fleet select modal
    OpenFleetSelect,
    /// Reset telemetry counters
    ResetTelemetry,
    /// Open rig onboarding wizard
    OpenRigOnboarding,
    /// Execute rig onboarding with collected parameters
    ExecuteRigOnboarding {
        name: String,
        path: String,
        prefix: String,
        minimal: bool,
        with_claude: bool,
    },
    /// Open a dashboard view (summary, focus, reminder)
    OpenDashboard(DashboardType),
}

/// Process a paste event
pub fn handle_paste_event(state: &mut AppState, paste: &str) -> InputResult {
    let normalized = paste.replace("\r\n", "\n").replace('\r', "\n");
    match state.modal {
        Some(Modal::CommandInput) => {
            state.command_input.push_str(&normalized);
            state.reset_command_input_scroll();
            InputResult::Continue
        }
        Some(Modal::MayorPrompt) => {
            state.mayor_input.push_str(&normalized);
            state.reset_mayor_input_scroll();
            InputResult::Continue
        }
        Some(Modal::FormulaRun) => {
            state.formula_run_input.push_str(&normalized);
            InputResult::Continue
        }
        Some(Modal::MailCompose) => {
            state.mail_compose.current_field_mut().push_str(&normalized);
            InputResult::Continue
        }
        Some(Modal::RigOnboarding) => {
            if let Some(field) = state.rig_onboarding.current_field_mut() {
                field.push_str(&normalized);
                state.rig_onboarding.validation_error = None;
            }
            InputResult::Continue
        }
        _ => InputResult::None,
    }
}

/// Process a key event
pub fn handle_key_event(state: &mut AppState, key: KeyEvent) -> InputResult {
    // Check for modal first
    if let Some(modal) = &state.modal {
        return handle_modal_input(state, key, modal.clone());
    }

    // Handle global keys
    match (key.code, key.modifiers) {
        // Quit with Ctrl+C or q
        (KeyCode::Char('c'), KeyModifiers::CONTROL) => {
            state.request_quit();
            return InputResult::Continue;
        }
        (KeyCode::Char('q'), KeyModifiers::NONE) => {
            state.request_quit();
            return InputResult::Continue;
        }

        // Help
        (KeyCode::Char('?'), _) | (KeyCode::F(1), _) => {
            state.open_modal(Modal::Help);
            return InputResult::Continue;
        }

        // View switching by number
        (KeyCode::Char('1'), _) => {
            state.switch_view(ActiveView::Grid);
            return InputResult::Continue;
        }
        (KeyCode::Char('2'), _) => {
            state.switch_view(ActiveView::Deck);
            return InputResult::Continue;
        }
        (KeyCode::Char('3'), _) => {
            state.switch_view(ActiveView::Ops);
            return InputResult::Continue;
        }
        (KeyCode::Char('4'), _) => {
            state.switch_view(ActiveView::Hooks);
            return InputResult::Continue;
        }
        (KeyCode::Char('5'), _) => {
            state.switch_view(ActiveView::Mail);
            return InputResult::Continue;
        }
        (KeyCode::Char('6'), _) => {
            state.switch_view(ActiveView::Formulas);
            return InputResult::Continue;
        }
        (KeyCode::Char('7'), _) => {
            state.switch_view(ActiveView::Runners);
            return InputResult::Continue;
        }
        (KeyCode::Char('8'), _) => {
            state.switch_view(ActiveView::Feed);
            return InputResult::Continue;
        }
        (KeyCode::Char('9'), _) => {
            state.switch_view(ActiveView::Transcripts);
            return InputResult::Continue;
        }

        // View switching by shortcut
        (KeyCode::Char('g'), KeyModifiers::NONE) => {
            state.switch_view(ActiveView::Grid);
            return InputResult::Continue;
        }
        (KeyCode::Char('d'), KeyModifiers::NONE) => {
            state.switch_view(ActiveView::Deck);
            return InputResult::Continue;
        }
        (KeyCode::Char('o'), KeyModifiers::NONE) => {
            state.switch_view(ActiveView::Ops);
            return InputResult::Continue;
        }
        (KeyCode::Char('h'), KeyModifiers::NONE) => {
            state.switch_view(ActiveView::Hooks);
            return InputResult::Continue;
        }
        (KeyCode::Char('m'), KeyModifiers::NONE) => {
            state.switch_view(ActiveView::Mail);
            return InputResult::Continue;
        }
        (KeyCode::Char('M'), KeyModifiers::NONE) => {
            return InputResult::OpenMayorPromptFromHook;
        }
        (KeyCode::Char('y'), KeyModifiers::NONE) => {
            return InputResult::OpenMayorConsole;
        }
        (KeyCode::Char('f'), KeyModifiers::NONE) => {
            if state.active_view == ActiveView::Feed {
                state.cycle_activity_filter();
                return InputResult::Continue;
            }
            state.switch_view(ActiveView::Formulas);
            return InputResult::Continue;
        }
        // Fleet select (Shift+F; allow terminals that report uppercase or shift modifier)
        (KeyCode::Char('F'), _) | (KeyCode::Char('f'), KeyModifiers::SHIFT) => {
            if state.active_view != ActiveView::Formulas {
                state.switch_view(ActiveView::Formulas);
            }
            return InputResult::OpenFleetSelect;
        }
        (KeyCode::Char('u'), KeyModifiers::NONE) => {
            state.switch_view(ActiveView::Runners);
            return InputResult::Continue;
        }
        (KeyCode::Char('a'), KeyModifiers::NONE) => {
            state.switch_view(ActiveView::Feed);
            return InputResult::Continue;
        }
        (KeyCode::Char('t'), KeyModifiers::NONE) => {
            state.switch_view(ActiveView::Transcripts);
            return InputResult::Continue;
        }
        // Telemetry reset (Shift+T on Deck view)
        (KeyCode::Char('T'), _) => {
            if state.active_view == ActiveView::Deck {
                state.open_modal(Modal::ConfirmTelemetryReset);
                return InputResult::Continue;
            }
        }

        // Tab navigation
        (KeyCode::Tab, KeyModifiers::NONE) => {
            state.switch_view(state.active_view.next());
            return InputResult::Continue;
        }
        (KeyCode::BackTab, _) => {
            state.switch_view(state.active_view.prev());
            return InputResult::Continue;
        }

        // Navigation - special handling for Transcripts view
        (KeyCode::Up, _) | (KeyCode::Char('k'), _) => {
            if state.active_view == ActiveView::Transcripts {
                state.select_prev_transcript();
            } else {
                state.select_up();
            }
            return InputResult::Continue;
        }
        (KeyCode::Down, _) | (KeyCode::Char('j'), _) => {
            if state.active_view == ActiveView::Transcripts {
                state.select_next_transcript();
            } else {
                state.select_down();
            }
            return InputResult::Continue;
        }
        (KeyCode::Left, _) => {
            if state.active_view == ActiveView::Transcripts {
                state.select_prev_transcript();
            }
            return InputResult::Continue;
        }
        (KeyCode::Right, _) | (KeyCode::Char('l'), KeyModifiers::NONE) => {
            if state.active_view == ActiveView::Transcripts {
                state.select_next_transcript();
            }
            return InputResult::Continue;
        }
        (KeyCode::Home, _) | (KeyCode::Char('g'), _) => {
            if state.active_view == ActiveView::Transcripts {
                state.transcript_scroll = 0;
            } else {
                state.select_first();
            }
            return InputResult::Continue;
        }
        (KeyCode::End, _) | (KeyCode::Char('G'), _) => {
            if state.active_view == ActiveView::Transcripts {
                if let Some(transcript) = state.selected_transcript() {
                    state.transcript_scroll = transcript.line_count().saturating_sub(1);
                }
            } else {
                state.select_last();
            }
            return InputResult::Continue;
        }
        // Page up/down for faster scrolling in transcripts
        (KeyCode::PageUp, _) => {
            if state.active_view == ActiveView::Transcripts {
                for _ in 0..10 {
                    state.scroll_transcript_up();
                }
            }
            return InputResult::Continue;
        }
        (KeyCode::PageDown, _) => {
            if state.active_view == ActiveView::Transcripts {
                for _ in 0..10 {
                    state.scroll_transcript_down();
                }
            }
            return InputResult::Continue;
        }

        // Actions
        (KeyCode::Enter, _) => {
            return handle_enter(state);
        }
        (KeyCode::Char('n'), KeyModifiers::NONE) => {
            if state.active_view == ActiveView::Ops {
                state.open_modal(Modal::NewOperation);
                return InputResult::Continue;
            }
            if state.active_view == ActiveView::Grid {
                // Open rig onboarding wizard
                return InputResult::OpenRigOnboarding;
            }
        }
        (KeyCode::Char('J'), _) => {
            if state.active_view == ActiveView::Deck {
                state.cycle_job_filter();
                return InputResult::Continue;
            }
        }
        (KeyCode::Char('O'), _) => {
            if state.active_view == ActiveView::Ops {
                state.cycle_convoy_filter();
                return InputResult::Continue;
            }
        }
        (KeyCode::Char('C'), _) => {
            if state.active_view == ActiveView::Ops {
                return InputResult::SubmitCommand("/convoy check".to_string());
            }
        }
        (KeyCode::Char('K'), _) => {
            if state.active_view == ActiveView::Ops {
                return InputResult::SubmitCommand("/gate check".to_string());
            }
        }
        (KeyCode::Char('x'), KeyModifiers::NONE) => {
            if state.active_view == ActiveView::Deck {
                return InputResult::CancelJob;
            }
        }
        (KeyCode::Char('b'), _) | (KeyCode::Char('B'), _) => {
            if state.active_view == ActiveView::Deck {
                return InputResult::RetryJob;
            }
            if state.active_view == ActiveView::Ops {
                return InputResult::KickConvoy;
            }
        }
        // Compose new mail (Mail view)
        (KeyCode::Char('c'), KeyModifiers::NONE) => {
            if state.active_view == ActiveView::Mail {
                state.mail_compose.clear();
                state.open_modal(Modal::MailCompose);
                return InputResult::Continue;
            }
        }
        // Refresh
        (KeyCode::F(5), _) | (KeyCode::Char('i'), KeyModifiers::NONE) => {
            return InputResult::Refresh;
        }

        // Escape
        (KeyCode::Esc, _) => {
            state.clear_error();
            return InputResult::Continue;
        }

        // Open command input with / or :
        (KeyCode::Char('/'), _) | (KeyCode::Char(':'), _) => {
            state.command_input.clear();
            state.history_index = None;
            state.command_input_scroll = 0;
            state.open_modal(Modal::CommandInput);
            return InputResult::Continue;
        }

        // Provider selection with p
        (KeyCode::Char('p'), KeyModifiers::NONE) => {
            state.open_modal(Modal::ProviderSelect);
            return InputResult::Continue;
        }
        // Focus activity scope (v) / clear scope (V)
        (KeyCode::Char('v'), KeyModifiers::NONE) => {
            let scope = match state.active_view {
                ActiveView::Deck => state.selected_job().map(|job| job.id.to_string()),
                ActiveView::Ops => state.selected_operation().map(|op| op.id.to_string()),
                ActiveView::Hooks => state.selected_hook().map(|hook| hook.bead_id.clone()),
                ActiveView::Runners => state.selected_runner().map(|runner| runner.id.clone()),
                ActiveView::Mail => state.selected_mail().map(|mail| mail.id.clone()),
                ActiveView::Feed => state.selected_activity().and_then(|event| {
                    if !event.issue_id.is_empty() {
                        Some(event.issue_id.clone())
                    } else if !event.actor.is_empty() {
                        Some(event.actor.clone())
                    } else {
                        None
                    }
                }),
                ActiveView::Formulas | ActiveView::Grid | ActiveView::Transcripts => None,
            };
            if let Some(scope) = scope {
                state.set_activity_scope(Some(scope));
                state.switch_view(ActiveView::Feed);
            }
            return InputResult::Continue;
        }
        (KeyCode::Char('V'), KeyModifiers::NONE) => {
            state.set_activity_scope(None);
            return InputResult::Continue;
        }

        _ => {}
    }

    InputResult::None
}

/// Handle Enter key
fn handle_enter(state: &mut AppState) -> InputResult {
    match state.active_view {
        ActiveView::Grid => InputResult::Continue,
        ActiveView::Deck => {
            if let Some(job) = state.selected_job() {
                if state.job_waiting_for_input(job) {
                    return InputResult::OpenMayorPrompt(job.id.to_string());
                }
                return InputResult::OpenJobDetails(job.id.to_string());
            }
            InputResult::Continue
        }
        ActiveView::Ops => {
            if let Some(op) = state.selected_operation() {
                return InputResult::OpenConvoyDetails(op.id.to_string());
            }
            InputResult::Continue
        }
        ActiveView::Hooks => {
            if let Some(hook) = state.selected_hook() {
                if !hook.bead_id.is_empty() {
                    return InputResult::OpenJobDetails(hook.bead_id.clone());
                }
            }
            InputResult::Continue
        }
        ActiveView::Formulas => {
            if let Some(formula) = state.selected_formula() {
                return InputResult::OpenFormulaDetail(formula.name.clone());
            }
            InputResult::Continue
        }
        ActiveView::Mail => {
            if let Some(mail) = state.selected_mail() {
                return InputResult::OpenMailDetail(mail.id.clone());
            }
            InputResult::Continue
        }
        ActiveView::Runners => {
            if let Some(runner) = state.selected_runner() {
                state.open_modal(Modal::RunnerDetails(runner.id.clone()));
            }
            InputResult::Continue
        }
        ActiveView::Feed => {
            InputResult::Continue
        }
        ActiveView::Transcripts => {
            // In transcripts view, Enter does nothing special yet
            // Could open a full-screen transcript viewer in the future
            InputResult::Continue
        }
    }
}

/// Handle input when a modal is open
fn handle_modal_input(state: &mut AppState, key: KeyEvent, modal: Modal) -> InputResult {
    match modal {
        Modal::Help => {
            match key.code {
                KeyCode::Esc | KeyCode::Char('?') | KeyCode::Char('q') => {
                    state.close_modal();
                    InputResult::Continue
                }
                KeyCode::Tab => {
                    state.toggle_help_focus();
                    InputResult::Continue
                }
                KeyCode::Up | KeyCode::Char('k') => {
                    state.scroll_help(-1);
                    InputResult::Continue
                }
                KeyCode::Down | KeyCode::Char('j') => {
                    state.scroll_help(1);
                    InputResult::Continue
                }
                KeyCode::PageUp => {
                    state.scroll_help(-10);
                    InputResult::Continue
                }
                KeyCode::PageDown => {
                    state.scroll_help(10);
                    InputResult::Continue
                }
                _ => InputResult::None,
            }
        }
        Modal::ConfirmQuit => {
            match key.code {
                KeyCode::Char('y') | KeyCode::Char('Y') | KeyCode::Enter => {
                    state.confirm_quit();
                    InputResult::Quit
                }
                KeyCode::Char('n') | KeyCode::Char('N') | KeyCode::Esc => {
                    state.close_modal();
                    InputResult::Continue
                }
                _ => InputResult::None
            }
        }
        Modal::NewOperation => {
            match key.code {
                KeyCode::Esc => {
                    state.close_modal();
                    InputResult::Continue
                }
                KeyCode::Enter => {
                    state.close_modal();
                    InputResult::NewOperation
                }
                _ => InputResult::None
            }
        }
        Modal::JobDetails(_)
        | Modal::RunnerDetails(_)
        | Modal::ConvoyDetails(_)
        | Modal::MailDetail(_)
        | Modal::FormulaDetail(_)
        | Modal::FormulaRun => {
            match key.code {
                KeyCode::Char('r') if matches!(modal, Modal::MailDetail(_)) => {
                    if let Some(detail) = state.mail_detail.as_ref() {
                        state.command_input = format!("/mail reply {} ", detail.id);
                        state.open_modal(Modal::CommandInput);
                        return InputResult::Continue;
                    }
                    InputResult::Continue
                }
                // Mark as read and dismiss (d = done)
                KeyCode::Char('d') if matches!(modal, Modal::MailDetail(_)) => {
                    if let Some(detail) = state.mail_detail.as_ref() {
                        let id = detail.id.clone();
                        state.mail_detail = None;
                        state.close_modal();
                        return InputResult::MarkMailRead(id);
                    }
                    InputResult::Continue
                }
                // Mail detail scrolling
                KeyCode::Up | KeyCode::Char('k') if matches!(modal, Modal::MailDetail(_)) => {
                    state.mail_detail_scroll = state.mail_detail_scroll.saturating_sub(1);
                    InputResult::Continue
                }
                KeyCode::Down | KeyCode::Char('j') if matches!(modal, Modal::MailDetail(_)) => {
                    state.mail_detail_scroll = state.mail_detail_scroll.saturating_add(1);
                    InputResult::Continue
                }
                KeyCode::PageUp if matches!(modal, Modal::MailDetail(_)) => {
                    state.mail_detail_scroll = state.mail_detail_scroll.saturating_sub(10);
                    InputResult::Continue
                }
                KeyCode::PageDown if matches!(modal, Modal::MailDetail(_)) => {
                    state.mail_detail_scroll = state.mail_detail_scroll.saturating_add(10);
                    InputResult::Continue
                }
                KeyCode::Home if matches!(modal, Modal::MailDetail(_)) => {
                    state.mail_detail_scroll = 0;
                    InputResult::Continue
                }
                KeyCode::End if matches!(modal, Modal::MailDetail(_)) => {
                    // Set to large value, will be clamped in render
                    state.mail_detail_scroll = usize::MAX / 2;
                    InputResult::Continue
                }
                KeyCode::Char('r') if matches!(modal, Modal::FormulaDetail(_)) => {
                    if let Modal::FormulaDetail(name) = &modal {
                        if let Some(spec) = state.formula_spec.as_ref() {
                            if spec.name == *name {
                                if spec.vars.is_empty() {
                                    state.command_input = format!("/formula run {} ", spec.name);
                                    state.open_modal(Modal::CommandInput);
                                    return InputResult::Continue;
                                }
                                let values = spec
                                    .vars
                                    .iter()
                                    .map(|var| var.default.clone())
                                    .collect();
                                state.formula_run_prompt = Some(super::state::FormulaRunPrompt {
                                    name: spec.name.clone(),
                                    vars: spec.vars.clone(),
                                    values,
                                    index: 0,
                                });
                                let current = state
                                    .formula_run_prompt
                                    .as_ref()
                                    .and_then(|prompt| prompt.values.get(0).cloned().flatten())
                                    .unwrap_or_default();
                                state.formula_run_input = current;
                                state.open_modal(Modal::FormulaRun);
                                return InputResult::Continue;
                            }
                        }
                        state.command_input = format!("/formula run {} ", name);
                        state.open_modal(Modal::CommandInput);
                        return InputResult::Continue;
                    }
                    InputResult::Continue
                }
                KeyCode::Esc | KeyCode::Enter | KeyCode::Char('q')
                    if matches!(
                        modal,
                        Modal::JobDetails(_)
                            | Modal::RunnerDetails(_)
                            | Modal::ConvoyDetails(_)
                            | Modal::MailDetail(_)
                            | Modal::FormulaDetail(_)
                    ) =>
                {
                    if matches!(modal, Modal::MailDetail(_)) {
                        state.mail_detail = None;
                    }
                    if matches!(modal, Modal::FormulaDetail(_)) {
                        state.formula_detail = None;
                        state.formula_spec = None;
                    }
                    state.close_modal();
                    InputResult::Continue
                }
                _ if matches!(modal, Modal::FormulaRun) => {
                    return handle_formula_run_modal(state, key);
                }
                _ => InputResult::None,
            }
        }
        Modal::CommandInput => {
            match key.code {
                KeyCode::Esc => {
                    state.command_input.clear();
                    state.close_modal();
                    InputResult::Continue
                }
                KeyCode::Tab => {
                    state.toggle_command_target();
                    InputResult::Continue
                }
                KeyCode::BackTab => {
                    state.toggle_command_auto_sling();
                    InputResult::Continue
                }
                KeyCode::Enter if key.modifiers.contains(KeyModifiers::SHIFT) => {
                    state.command_input.push('\n');
                    state.reset_command_input_scroll();
                    InputResult::Continue
                }
                // Enter submits
                KeyCode::Enter => {
                    let command = state.command_input.trim().to_string();
                    if command.is_empty() {
                        state.close_modal();
                        return InputResult::Continue;
                    }
                    // Add to history (persists to file)
                    state.add_to_history(command.clone());
                    state.command_input.clear();
                    state.history_index = None;
                    state.command_input_scroll = 0;
                    state.close_modal();
                    InputResult::SubmitCommand(command)
                }
                KeyCode::Backspace => {
                    state.command_input.pop();
                    state.reset_command_input_scroll();
                    InputResult::Continue
                }
                KeyCode::PageUp => {
                    state.scroll_command_input(-5);
                    InputResult::Continue
                }
                KeyCode::PageDown => {
                    state.scroll_command_input(5);
                    InputResult::Continue
                }
                KeyCode::Home => {
                    state.command_input_scroll = 0;
                    InputResult::Continue
                }
                KeyCode::End => {
                    state.reset_command_input_scroll();
                    InputResult::Continue
                }
                KeyCode::Up if key.modifiers.contains(KeyModifiers::CONTROL) => {
                    state.cycle_command_rig(-1);
                    InputResult::Continue
                }
                KeyCode::Up => {
                    // Navigate history up
                    if !state.command_history.is_empty() {
                        let idx = match state.history_index {
                            Some(i) => i.saturating_sub(1),
                            None => state.command_history.len() - 1,
                        };
                        state.history_index = Some(idx);
                        state.command_input = state.command_history[idx].clone();
                        state.reset_command_input_scroll();
                    }
                    InputResult::Continue
                }
                KeyCode::Down if key.modifiers.contains(KeyModifiers::CONTROL) => {
                    state.cycle_command_rig(1);
                    InputResult::Continue
                }
                KeyCode::Down => {
                    // Navigate history down
                    if let Some(idx) = state.history_index {
                        if idx + 1 < state.command_history.len() {
                            state.history_index = Some(idx + 1);
                            state.command_input = state.command_history[idx + 1].clone();
                            state.reset_command_input_scroll();
                        } else {
                            state.history_index = None;
                            state.command_input.clear();
                            state.command_input_scroll = 0;
                        }
                    }
                    InputResult::Continue
                }
                KeyCode::Char(c) => {
                    state.command_input.push(c);
                    state.reset_command_input_scroll();
                    InputResult::Continue
                }
                _ => InputResult::None
            }
        }
        Modal::MayorPrompt => {
            match key.code {
                KeyCode::Esc => {
                    state.mayor_input.clear();
                    state.close_modal();
                    InputResult::Continue
                }
                KeyCode::Enter if key.modifiers.contains(KeyModifiers::SHIFT) => {
                    state.mayor_input.push('\n');
                    state.reset_mayor_input_scroll();
                    InputResult::Continue
                }
                KeyCode::Enter => {
                    let message = state.mayor_input.trim().to_string();
                    if message.is_empty() {
                        return InputResult::Continue;
                    }
                    state.mayor_input.clear();
                    state.mayor_input_scroll = 0;
                    state.close_modal();
                    InputResult::SubmitMayorPrompt(message)
                }
                KeyCode::Backspace => {
                    state.mayor_input.pop();
                    state.reset_mayor_input_scroll();
                    InputResult::Continue
                }
                KeyCode::PageUp => {
                    state.scroll_mayor_input(-5);
                    InputResult::Continue
                }
                KeyCode::PageDown => {
                    state.scroll_mayor_input(5);
                    InputResult::Continue
                }
                KeyCode::Home => {
                    state.mayor_input_scroll = 0;
                    InputResult::Continue
                }
                KeyCode::End => {
                    state.reset_mayor_input_scroll();
                    InputResult::Continue
                }
                KeyCode::Char(c) => {
                    state.mayor_input.push(c);
                    state.reset_mayor_input_scroll();
                    InputResult::Continue
                }
                _ => InputResult::None
            }
        }
        Modal::MayorConsole => {
            match key.code {
                KeyCode::Esc => {
                    state.mayor_console_input.clear();
                    state.close_modal();
                    InputResult::Continue
                }
                KeyCode::Up if key.modifiers.contains(KeyModifiers::CONTROL) => {
                    state.scroll_mayor_console_output(-1);
                    InputResult::Continue
                }
                KeyCode::Down if key.modifiers.contains(KeyModifiers::CONTROL) => {
                    state.scroll_mayor_console_output(1);
                    InputResult::Continue
                }
                KeyCode::PageUp if key.modifiers.contains(KeyModifiers::CONTROL) => {
                    state.scroll_mayor_console_output(-5);
                    InputResult::Continue
                }
                KeyCode::PageDown if key.modifiers.contains(KeyModifiers::CONTROL) => {
                    state.scroll_mayor_console_output(5);
                    InputResult::Continue
                }
                KeyCode::Enter if key.modifiers.contains(KeyModifiers::SHIFT) => {
                    state.mayor_console_input.push('\n');
                    state.reset_mayor_console_input_scroll();
                    InputResult::Continue
                }
                KeyCode::Enter => {
                    let message = state.mayor_console_input.trim().to_string();
                    if message.is_empty() {
                        return InputResult::Continue;
                    }
                    state.mayor_console_input.clear();
                    state.mayor_console_input_scroll = 0;
                    InputResult::SubmitMayorConsoleInput(message)
                }
                KeyCode::Backspace => {
                    state.mayor_console_input.pop();
                    state.reset_mayor_console_input_scroll();
                    InputResult::Continue
                }
                KeyCode::PageUp => {
                    state.scroll_mayor_console_input(-5);
                    InputResult::Continue
                }
                KeyCode::PageDown => {
                    state.scroll_mayor_console_input(5);
                    InputResult::Continue
                }
                KeyCode::Home => {
                    state.mayor_console_input_scroll = 0;
                    InputResult::Continue
                }
                KeyCode::End => {
                    state.reset_mayor_console_input_scroll();
                    InputResult::Continue
                }
                KeyCode::Char(c) => {
                    state.mayor_console_input.push(c);
                    state.reset_mayor_console_input_scroll();
                    InputResult::Continue
                }
                _ => InputResult::None
            }
        }
        Modal::ProviderSelect => {
            match key.code {
                KeyCode::Esc => {
                    state.close_modal();
                    InputResult::Continue
                }
                KeyCode::Char('1') | KeyCode::Char('c') => {
                    state.set_provider(crate::engine::types::Provider::Claude);
                    state.close_modal();
                    InputResult::Continue
                }
                KeyCode::Char('2') | KeyCode::Char('x') => {
                    state.set_provider(crate::engine::types::Provider::Codex);
                    state.close_modal();
                    InputResult::Continue
                }
                KeyCode::Tab | KeyCode::Enter => {
                    state.toggle_provider();
                    state.close_modal();
                    InputResult::Continue
                }
                _ => InputResult::None
            }
        }
        Modal::MailCompose => {
            return handle_mail_compose_modal(state, key);
        }
        Modal::FleetSelect => {
            return handle_fleet_select_modal(state, key);
        }
        Modal::ConfirmTelemetryReset => {
            match key.code {
                KeyCode::Char('y') | KeyCode::Char('Y') | KeyCode::Enter => {
                    state.close_modal();
                    InputResult::ResetTelemetry
                }
                KeyCode::Char('n') | KeyCode::Char('N') | KeyCode::Esc => {
                    state.close_modal();
                    InputResult::Continue
                }
                _ => InputResult::None
            }
        }
        Modal::RigOnboarding => {
            return handle_rig_onboarding_modal(state, key);
        }
        Modal::Dashboard(_) => {
            // Any key dismisses the dashboard, 'q' also quits
            match key.code {
                KeyCode::Char('q') | KeyCode::Char('Q') => {
                    state.close_modal();
                    state.request_quit();
                    InputResult::Continue
                }
                _ => {
                    state.close_modal();
                    InputResult::Continue
                }
            }
        }
    }
}

fn handle_rig_onboarding_modal(state: &mut AppState, key: KeyEvent) -> InputResult {
    // Handle result display state - any key closes
    if state.rig_onboarding.result_message.is_some() {
        state.rig_onboarding.clear();
        state.close_modal();
        return InputResult::Refresh;
    }

    // Handle expanded help mode - '?' or Esc dismisses it
    if state.rig_onboarding.show_expanded_help {
        match key.code {
            KeyCode::Char('?') | KeyCode::Esc => {
                state.rig_onboarding.show_expanded_help = false;
                return InputResult::Continue;
            }
            _ => return InputResult::Continue,
        }
    }

    match key.code {
        // Toggle expanded help with '?'
        KeyCode::Char('?') => {
            state.rig_onboarding.toggle_expanded_help();
            InputResult::Continue
        }
        KeyCode::Esc => {
            state.rig_onboarding.clear();
            state.close_modal();
            InputResult::Continue
        }
        // Navigate steps with Tab / Shift+Tab
        KeyCode::Tab if !key.modifiers.contains(KeyModifiers::SHIFT) => {
            // Toggle options on step 3
            if state.rig_onboarding.step == 3 {
                state.rig_onboarding.minimal = !state.rig_onboarding.minimal;
            }
            InputResult::Continue
        }
        KeyCode::BackTab => {
            // Toggle with_claude on step 3
            if state.rig_onboarding.step == 3 {
                state.rig_onboarding.with_claude = !state.rig_onboarding.with_claude;
            }
            InputResult::Continue
        }
        // Enter advances to next step or executes
        KeyCode::Enter => {
            if state.rig_onboarding.step == 4 {
                // Execute rig onboarding
                if state.rig_onboarding.can_execute() {
                    let name = state.rig_onboarding.name.trim().to_string();
                    let path = state.rig_onboarding.path.trim().to_string();
                    let prefix = state.rig_onboarding.prefix.trim().to_lowercase();
                    let minimal = state.rig_onboarding.minimal;
                    let with_claude = state.rig_onboarding.with_claude;
                    state.rig_onboarding.executing = true;
                    return InputResult::ExecuteRigOnboarding {
                        name,
                        path,
                        prefix,
                        minimal,
                        with_claude,
                    };
                }
            } else {
                state.rig_onboarding.next_step();
            }
            InputResult::Continue
        }
        // Backspace in text input
        KeyCode::Backspace => {
            if let Some(field) = state.rig_onboarding.current_field_mut() {
                field.pop();
                state.rig_onboarding.validation_error = None;
            } else if state.rig_onboarding.step > 0 {
                // Go back if not in text input mode
                state.rig_onboarding.prev_step();
            }
            InputResult::Continue
        }
        // Left arrow to go back
        KeyCode::Left => {
            state.rig_onboarding.prev_step();
            InputResult::Continue
        }
        // Right arrow to advance (with validation)
        KeyCode::Right => {
            if state.rig_onboarding.step < 4 {
                state.rig_onboarding.next_step();
            }
            InputResult::Continue
        }
        // Toggle minimal with 'm' on options step
        KeyCode::Char('m') if state.rig_onboarding.step == 3 => {
            state.rig_onboarding.minimal = !state.rig_onboarding.minimal;
            InputResult::Continue
        }
        // Toggle with_claude with 'c' on options step
        KeyCode::Char('c') if state.rig_onboarding.step == 3 => {
            state.rig_onboarding.with_claude = !state.rig_onboarding.with_claude;
            InputResult::Continue
        }
        // Text input for steps 0-2
        KeyCode::Char(c) if state.rig_onboarding.step <= 2 => {
            if let Some(field) = state.rig_onboarding.current_field_mut() {
                field.push(c);
                state.rig_onboarding.validation_error = None;
            }
            InputResult::Continue
        }
        _ => InputResult::None,
    }
}

fn handle_fleet_select_modal(state: &mut AppState, key: KeyEvent) -> InputResult {
    match key.code {
        KeyCode::Esc | KeyCode::Char('q') => {
            state.close_modal();
            InputResult::Continue
        }
        // Navigate modes with j/k or arrows
        KeyCode::Up | KeyCode::Char('k') => {
            state.fleet_select.mode = state.fleet_select.mode.prev();
            InputResult::Continue
        }
        KeyCode::Down | KeyCode::Char('j') => {
            state.fleet_select.mode = state.fleet_select.mode.next();
            InputResult::Continue
        }
        // Quick select modes with 1/2/3
        KeyCode::Char('1') | KeyCode::Char('s') => {
            state.fleet_select.mode = FleetMode::Sloth;
            InputResult::Continue
        }
        KeyCode::Char('2') | KeyCode::Char('n') => {
            state.fleet_select.mode = FleetMode::Normal;
            InputResult::Continue
        }
        KeyCode::Char('3') | KeyCode::Char('b') => {
            state.fleet_select.mode = FleetMode::Beast;
            InputResult::Continue
        }
        // Launch with Enter
        KeyCode::Enter => {
            let mode = state.fleet_select.mode;
            state.close_modal();
            InputResult::LaunchFleet(mode)
        }
        _ => InputResult::None,
    }
}

fn handle_mail_compose_modal(state: &mut AppState, key: KeyEvent) -> InputResult {
    match key.code {
        KeyCode::Esc => {
            state.mail_compose.clear();
            state.close_modal();
            InputResult::Continue
        }
        KeyCode::Tab => {
            state.mail_compose.next_field();
            InputResult::Continue
        }
        KeyCode::BackTab => {
            state.mail_compose.prev_field();
            InputResult::Continue
        }
        KeyCode::Enter if key.modifiers.contains(KeyModifiers::SHIFT) => {
            // Shift+Enter inserts newline in body field
            if state.mail_compose.field_index == 2 {
                state.mail_compose.body.push('\n');
            }
            InputResult::Continue
        }
        KeyCode::Enter if key.modifiers.contains(KeyModifiers::CONTROL) => {
            // Ctrl+Enter sends the mail
            if state.mail_compose.can_send() {
                let recipient = state.mail_compose.recipient.trim().to_string();
                let subject = state.mail_compose.subject.trim().to_string();
                let body = state.mail_compose.body.trim().to_string();
                state.mail_compose.clear();
                state.close_modal();
                return InputResult::SendMail { recipient, subject, body };
            }
            InputResult::Continue
        }
        KeyCode::Enter => {
            // Enter moves to next field, or sends if on last field and valid
            if state.mail_compose.field_index < 2 {
                state.mail_compose.next_field();
            } else if state.mail_compose.can_send() {
                let recipient = state.mail_compose.recipient.trim().to_string();
                let subject = state.mail_compose.subject.trim().to_string();
                let body = state.mail_compose.body.trim().to_string();
                state.mail_compose.clear();
                state.close_modal();
                return InputResult::SendMail { recipient, subject, body };
            }
            InputResult::Continue
        }
        KeyCode::Backspace => {
            state.mail_compose.current_field_mut().pop();
            InputResult::Continue
        }
        KeyCode::Char(c) => {
            state.mail_compose.current_field_mut().push(c);
            InputResult::Continue
        }
        _ => InputResult::None,
    }
}

fn handle_formula_run_modal(state: &mut AppState, key: KeyEvent) -> InputResult {
    match key.code {
        KeyCode::Esc => {
            state.formula_run_prompt = None;
            state.formula_run_input.clear();
            state.close_modal();
            InputResult::Continue
        }
        KeyCode::Backspace => {
            state.formula_run_input.pop();
            InputResult::Continue
        }
        KeyCode::Enter => {
            let Some(prompt) = state.formula_run_prompt.as_mut() else {
                state.close_modal();
                return InputResult::Continue;
            };

            if prompt.index >= prompt.vars.len() {
                state.close_modal();
                return InputResult::Continue;
            }

            let raw = state.formula_run_input.trim().to_string();
            let default_value = prompt.vars[prompt.index]
                .default
                .clone()
                .unwrap_or_default();
            let value = if raw.is_empty() {
                default_value
            } else {
                raw
            };
            if !value.is_empty() {
                if let Some(slot) = prompt.values.get_mut(prompt.index) {
                    *slot = Some(value);
                }
            }

            if prompt.vars[prompt.index].required
                && prompt
                    .values
                    .get(prompt.index)
                    .and_then(|v| v.as_ref())
                    .map(|v| v.trim().is_empty())
                    .unwrap_or(true)
            {
                return InputResult::Continue;
            }

            prompt.index += 1;
            while prompt.index < prompt.vars.len() {
                let has_value = prompt
                    .values
                    .get(prompt.index)
                    .and_then(|v| v.as_ref())
                    .map(|v| !v.trim().is_empty())
                    .unwrap_or(false);
                if prompt.vars[prompt.index].required || !has_value {
                    break;
                }
                prompt.index += 1;
            }

            if prompt.index >= prompt.vars.len() {
                let vars = prompt
                    .vars
                    .iter()
                    .enumerate()
                    .filter_map(|(idx, var)| {
                        prompt
                            .values
                            .get(idx)
                            .and_then(|value| value.clone())
                            .filter(|value| !value.trim().is_empty())
                            .map(|value| (var.name.clone(), value))
                    })
                    .collect::<Vec<_>>();
                let name = prompt.name.clone();
                state.formula_run_prompt = None;
                state.formula_run_input.clear();
                state.close_modal();
                return InputResult::RunFormula(name, vars);
            }

            let next_value = prompt
                .values
                .get(prompt.index)
                .and_then(|v| v.clone())
                .unwrap_or_default();
            state.formula_run_input = next_value;
            InputResult::Continue
        }
        KeyCode::Char(c) => {
            state.formula_run_input.push(c);
            InputResult::Continue
        }
        _ => InputResult::None,
    }
}

/// Get help text for display
pub struct HelpContent {
    pub left_title: String,
    pub left_lines: Vec<String>,
    pub right_title: String,
    pub right_lines: Vec<String>,
}

pub fn get_help_content(active_view: ActiveView) -> HelpContent {
    let mut left_lines = Vec::new();
    left_lines.push("LIST NAVIGATION".to_string());
    left_lines.push("  j/↓   Move down".to_string());
    left_lines.push("  k/↑   Move up".to_string());
    left_lines.push("  g/Home Jump to top".to_string());
    left_lines.push("  G/End Jump to bottom".to_string());
    left_lines.push("".to_string());

    match active_view {
        ActiveView::Grid => {
            left_lines.push("GRID".to_string());
            left_lines.push("  (No view-specific actions yet)".to_string());
        }
        ActiveView::Deck => {
            left_lines.push("DECK".to_string());
            left_lines.push("  Enter View job details / prompt".to_string());
            left_lines.push("  x     Cancel job".to_string());
            left_lines.push("  b/B   Retry job".to_string());
            left_lines.push("  J     Cycle job filter".to_string());
            left_lines.push("  T     Reset telemetry".to_string());
        }
        ActiveView::Ops => {
            left_lines.push("CONVOYS".to_string());
            left_lines.push("  Enter View convoy details".to_string());
            left_lines.push("  b/B   Kick stuck convoy".to_string());
            left_lines.push("  n     New operation".to_string());
            left_lines.push("  O     Cycle convoy filter".to_string());
            left_lines.push("  C     Convoy check".to_string());
            left_lines.push("  K     Gate check".to_string());
        }
        ActiveView::Hooks => {
            left_lines.push("HOOKS".to_string());
            left_lines.push("  Enter View hook details".to_string());
        }
        ActiveView::Mail => {
            left_lines.push("MAIL".to_string());
            left_lines.push("  Enter Read mail".to_string());
            left_lines.push("  c     Compose new mail".to_string());
            left_lines.push("  (in detail view:)".to_string());
            left_lines.push("  d     Mark read & dismiss".to_string());
            left_lines.push("  r     Reply".to_string());
        }
        ActiveView::Formulas => {
            left_lines.push("FORMULAS".to_string());
            left_lines.push("  Enter View formula details".to_string());
            left_lines.push("  r     Run formula (in detail)".to_string());
            left_lines.push("  F     Fleet scheduler".to_string());
        }
        ActiveView::Runners => {
            left_lines.push("RUNNERS".to_string());
            left_lines.push("  Enter View runner details".to_string());
        }
        ActiveView::Feed => {
            left_lines.push("ACTIVITY".to_string());
            left_lines.push("  v     Focus selection".to_string());
            left_lines.push("  V     Clear focus".to_string());
        }
        ActiveView::Transcripts => {
            left_lines.clear();
            left_lines.push("TRANSCRIPTS".to_string());
            left_lines.push("  j/↓   Scroll down".to_string());
            left_lines.push("  k/↑   Scroll up".to_string());
            left_lines.push("  PgUp/Dn Scroll 10 lines".to_string());
            left_lines.push("  ←/→   Prev/Next transcript".to_string());
            left_lines.push("  g/Home Jump to top".to_string());
            left_lines.push("  G/End Jump to bottom".to_string());
        }
    }

    let mut right_lines = Vec::new();
    right_lines.push("UNIVERSAL".to_string());
    right_lines.push("  1-9   Jump to view".to_string());
    right_lines.push("  g/d/o/h/m/f/u/a/t Jump to view".to_string());
    right_lines.push("  Tab / Shift+Tab Next/Prev view".to_string());
    right_lines.push("  /     Command prompt".to_string());
    right_lines.push("  p     Switch Fixer".to_string());
    right_lines.push("  i/F5  Refresh data".to_string());
    right_lines.push("  M     Mayor prompt (hooked bead)".to_string());
    right_lines.push("  y     Mayor console".to_string());
    right_lines.push("  v/V   Focus / clear activity scope".to_string());
    right_lines.push("  ?     Help".to_string());
    right_lines.push("  Esc   Close modal / Clear error".to_string());
    right_lines.push("  q/Ctrl+C Quit".to_string());
    right_lines.push("".to_string());
    right_lines.push("COMMAND PROMPT".to_string());
    right_lines.push("  Tab       Target (rig/mayor)".to_string());
    right_lines.push("  Shift+Tab Mode (sling/queue)".to_string());
    right_lines.push("  Ctrl+↑/↓  Cycle rig".to_string());
    right_lines.push("  Shift+Enter New line".to_string());
    right_lines.push("  PgUp/Dn   Scroll prompt".to_string());
    right_lines.push("".to_string());
    right_lines.push("HELP MODAL".to_string());
    right_lines.push("  Tab       Switch pane".to_string());
    right_lines.push("  j/k/↑/↓   Scroll pane".to_string());
    right_lines.push("  PgUp/Dn   Page scroll".to_string());
    right_lines.push("  Esc/?     Close".to_string());

    HelpContent {
        left_title: format!("{} COMMANDS", active_view.name()),
        left_lines,
        right_title: "GLOBAL COMMANDS".to_string(),
        right_lines,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn make_key(code: KeyCode) -> KeyEvent {
        KeyEvent::new(code, KeyModifiers::NONE)
    }

    fn make_key_ctrl(code: KeyCode) -> KeyEvent {
        KeyEvent::new(code, KeyModifiers::CONTROL)
    }

    #[test]
    fn test_view_switching() {
        let mut state = AppState::new();

        handle_key_event(&mut state, make_key(KeyCode::Char('1')));
        assert_eq!(state.active_view, ActiveView::Grid);

        handle_key_event(&mut state, make_key(KeyCode::Char('u')));
        assert_eq!(state.active_view, ActiveView::Runners);

        handle_key_event(&mut state, make_key(KeyCode::Tab));
        assert_eq!(state.active_view, ActiveView::Feed);
    }

    #[test]
    fn test_navigation() {
        let mut state = AppState::new();
        state.job_board = vec![];

        handle_key_event(&mut state, make_key(KeyCode::Down));
        assert_eq!(state.selected_index, 0);

        handle_key_event(&mut state, make_key(KeyCode::Char('j')));
        assert_eq!(state.selected_index, 0);
    }

    #[test]
    fn test_quit_flow() {
        let mut state = AppState::new();
        assert!(state.running);

        // Press q
        let result = handle_key_event(&mut state, make_key(KeyCode::Char('q')));
        assert_eq!(result, InputResult::Continue);
        assert!(matches!(state.modal, Some(Modal::ConfirmQuit)));

        // Confirm with y
        let result = handle_key_event(&mut state, make_key(KeyCode::Char('y')));
        assert_eq!(result, InputResult::Quit);
        assert!(!state.running);
    }

    #[test]
    fn test_help_modal() {
        let mut state = AppState::new();

        handle_key_event(&mut state, make_key(KeyCode::Char('?')));
        assert!(matches!(state.modal, Some(Modal::Help)));

        // Esc closes help
        handle_key_event(&mut state, make_key(KeyCode::Esc));
        assert!(state.modal.is_none());
    }

    #[test]
    fn test_ctrl_c_quit() {
        let mut state = AppState::new();

        let result = handle_key_event(&mut state, make_key_ctrl(KeyCode::Char('c')));
        assert_eq!(result, InputResult::Continue);
        assert!(matches!(state.modal, Some(Modal::ConfirmQuit)));
    }
}
