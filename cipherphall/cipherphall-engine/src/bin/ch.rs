//! ch - Quick CLI for Cipherphall Engine
//!
//! Fast commands for common operations without launching the full TUI.
//!
//! Usage:
//!   ch run <plan> [--phase N]  # Execute plan
//!   ch status                  # Show current state
//!   ch jobs                    # List job board
//!   ch ops                     # List operations
//!   ch abort <job-id>          # Abort job
//!   ch retry <job-id>          # Retry failed job

use anyhow::Result;
use clap::{Parser, Subcommand};
use std::path::PathBuf;

use cipherphall_engine::{
    Job, JobId, JobStatus, JobType, Ledger, Operation, OperationStatus,
};
use cipherphall_engine::plan::{parse_plan_file, PromptBuilder, PromptContext, TaskType};

/// ch - Cipherphall Engine CLI
#[derive(Parser, Debug)]
#[command(name = "ch")]
#[command(author = "Cipherphall")]
#[command(version = "0.1.0")]
#[command(about = "Quick CLI for Cipherphall Engine")]
struct Args {
    /// Grid directory for state
    #[arg(short, long, default_value = ".grid")]
    grid_dir: PathBuf,

    /// Default provider (claude or codex)
    #[arg(long)]
    provider: Option<String>,

    #[command(subcommand)]
    command: Option<Commands>,
}

#[derive(Subcommand, Debug)]
enum Commands {
    /// Execute a plan
    Run {
        /// Path to the plan file
        plan: PathBuf,
        /// Execute only a specific phase
        #[arg(short, long)]
        phase: Option<u32>,
    },
    /// Show current status
    Status,
    /// List the job board
    Jobs {
        /// Filter by status (queued, running, extracted, flatlined)
        #[arg(short, long)]
        status: Option<String>,
    },
    /// List operations
    Ops {
        /// Show only active operations
        #[arg(short, long)]
        active: bool,
    },
    /// List runners
    Runners {
        /// Show only available runners
        #[arg(short, long)]
        available: bool,
    },
    /// Abort a job
    Abort {
        /// Job ID to abort
        job_id: String,
    },
    /// Retry a failed job
    Retry {
        /// Job ID to retry
        job_id: String,
    },
    /// Initialize grid directory
    Init,
}

fn task_type_to_job_type(task_type: TaskType) -> JobType {
    match task_type {
        TaskType::Implementation => JobType::Implementation,
        TaskType::Review => JobType::Review,
        TaskType::Test => JobType::Test,
        TaskType::Research => JobType::Research,
        TaskType::BugFix => JobType::Custom("bug_fix".into()),
        TaskType::Refactor => JobType::Custom("refactor".into()),
        TaskType::Documentation => JobType::Custom("documentation".into()),
        TaskType::Generic => JobType::Implementation,
    }
}

fn codename_from_title(title: &str) -> String {
    let mut codename = String::new();
    let mut last_was_sep = false;
    for ch in title.chars() {
        if ch.is_ascii_alphanumeric() {
            codename.push(ch.to_ascii_uppercase());
            last_was_sep = false;
        } else if !last_was_sep {
            codename.push('_');
            last_was_sep = true;
        }
    }
    codename.trim_matches('_').to_string()
}

fn queue_plan(ledger: &Ledger, plan_path: &PathBuf, phase_filter: Option<u32>) -> Result<usize> {
    let plan = parse_plan_file(plan_path)?;
    let working_dir = std::env::current_dir()?;
    let mut context = PromptContext::new(working_dir.to_string_lossy());
    context = context.load_instructions_from_dir(&working_dir);
    context = context.add_reference_file(plan_path.to_string_lossy());
    let prompt_builder = PromptBuilder::new(context);

    let phases: Vec<_> = plan
        .phases
        .iter()
        .filter(|phase| phase_filter.map(|p| phase.number == p).unwrap_or(true))
        .collect();

    if phases.is_empty() {
        anyhow::bail!("No matching phases found in plan.");
    }

    let codename = if let Some(phase_num) = phase_filter {
        format!("{}_PHASE_{}", codename_from_title(&plan.title), phase_num)
    } else {
        codename_from_title(&plan.title)
    };

    let mut jobs: Vec<Job> = Vec::new();

    for phase in phases {
        if !phase.depends_on.is_empty() {
            let unmet: Vec<u32> = phase
                .depends_on
                .iter()
                .copied()
                .filter(|dep| {
                    plan.phases
                        .iter()
                        .find(|p| p.number == *dep)
                        .map(|p| !p.complete)
                        .unwrap_or(false)
                })
                .collect();
            if !unmet.is_empty() {
                eprintln!(
                    "Warning: Phase {} depends on incomplete phases {:?}.",
                    phase.number, unmet
                );
            }
        }

        for task in &phase.tasks {
            if task.complete {
                continue;
            }

            let prompt = prompt_builder.build_task_prompt(&plan, phase, task);
            let task_type = TaskType::infer_from_text(&task.text);
            let mut job = Job::new(task.text.clone(), prompt, working_dir.clone());
            job.job_type = task_type_to_job_type(task_type);
            job.plan_file = Some(plan_path.clone());
            job.phase = Some(phase.number);
            job.priority = phase.number.saturating_mul(100) + task.index as u32;

            jobs.push(job);
        }
    }

    if jobs.is_empty() {
        println!("No incomplete tasks to queue.");
        return Ok(0);
    }

    let mut operation = Operation::new(codename, plan_path.clone(), plan.overview.clone());
    operation.status = OperationStatus::Active;

    for job in &jobs {
        operation.add_job(job.id.clone(), job.nuyen);
    }

    let operation_id = operation.id.clone();
    ledger.operation_started(operation)?;

    let queued = jobs.len();
    for mut job in jobs {
        job.operation_id = Some(operation_id.clone());
        ledger.queue_job(job)?;
    }

    Ok(queued)
}

fn main() -> Result<()> {
    // Load environment variables from .env files
    let _ = dotenvy::from_filename(".env.local");
    let _ = dotenvy::dotenv();

    let args = Args::parse();
    if let Some(provider) = args.provider.as_deref() {
        std::env::set_var("AGENT_PROVIDER", provider);
    }

    match args.command {
        Some(Commands::Init) => {
            println!("Initializing grid at {:?}...", args.grid_dir);
            let ledger = Ledger::new(&args.grid_dir)?;
            println!("Grid initialized. Ledger ready.");
            let _ = ledger; // Silence unused warning
            Ok(())
        }
        Some(Commands::Status) => {
            let ledger = Ledger::new(&args.grid_dir)?;
            let stats = ledger.stats();

            println!(
                r#"
┌─────────────────────────────────────────────────────────────┐
│  CIPHERPHALL ENGINE STATUS                                   │
├─────────────────────────────────────────────────────────────┤
│  Runners: {} online / {} total
│  Jobs:    {} queued │ {} running │ {} done │ {} failed
│  Ops:     {} active
│  Nuyen:   ¥{}
│  Events:  {}
└─────────────────────────────────────────────────────────────┘"#,
                stats.runners_online,
                stats.runners_total,
                stats.jobs_queued,
                stats.jobs_running,
                stats.jobs_completed,
                stats.jobs_failed,
                stats.operations_active,
                stats.total_nuyen,
                stats.event_count,
            );
            Ok(())
        }
        Some(Commands::Jobs { status }) => {
            let ledger = Ledger::new(&args.grid_dir)?;

            let jobs = if let Some(filter) = status {
                match filter.to_lowercase().as_str() {
                    "queued" => ledger.get_jobs_by_status(|s| matches!(s, JobStatus::Queued)),
                    "running" => ledger.get_jobs_by_status(|s| s.is_active()),
                    "extracted" | "done" => {
                        ledger.get_jobs_by_status(|s| matches!(s, JobStatus::Extracted { .. }))
                    }
                    "flatlined" | "failed" => {
                        ledger.get_jobs_by_status(|s| matches!(s, JobStatus::Flatlined { .. }))
                    }
                    _ => ledger.get_jobs(),
                }
            } else {
                ledger.get_jobs()
            };

            println!("┌─────────────────────────────────────────────────────────────┐");
            println!("│  JOB BOARD                                                   │");
            println!("├─────────────────────────────────────────────────────────────┤");

            if jobs.is_empty() {
                println!("│  No jobs found.                                              │");
            } else {
                for job in &jobs {
                    let status_icon = job.status.icon();
                    let task = if job.task_text.len() > 40 {
                        format!("{}...", &job.task_text[..37])
                    } else {
                        job.task_text.clone()
                    };
                    println!("│  {} {} - {} ¥{}", status_icon, job.id, task, job.nuyen);
                }
            }

            println!("└─────────────────────────────────────────────────────────────┘");
            println!("Total: {} jobs", jobs.len());
            Ok(())
        }
        Some(Commands::Ops { active }) => {
            let ledger = Ledger::new(&args.grid_dir)?;

            let ops = if active {
                ledger.get_active_operations()
            } else {
                ledger.get_operations()
            };

            println!("┌─────────────────────────────────────────────────────────────┐");
            println!("│  OPERATIONS                                                  │");
            println!("├─────────────────────────────────────────────────────────────┤");

            if ops.is_empty() {
                println!("│  No operations found.                                        │");
            } else {
                for op in &ops {
                    let status_icon = op.status.icon();
                    let progress = op.progress_percent();
                    println!(
                        "│  {} {} - {:.0}% ({}/{} jobs)",
                        status_icon, op.codename, progress, op.completed_jobs, op.total_jobs
                    );
                }
            }

            println!("└─────────────────────────────────────────────────────────────┘");
            Ok(())
        }
        Some(Commands::Runners { available }) => {
            let ledger = Ledger::new(&args.grid_dir)?;

            let runners = if available {
                ledger.get_available_runners()
            } else {
                ledger.get_runners()
            };

            println!("┌─────────────────────────────────────────────────────────────┐");
            println!("│  RUNNER POOL                                                 │");
            println!("├─────────────────────────────────────────────────────────────┤");

            if runners.is_empty() {
                println!("│  No runners jacked in.                                       │");
            } else {
                for runner in &runners {
                    let status_icon = runner.status.icon();
                    let metatype_icon = runner.metatype.icon();
                    println!(
                        "│  {} [{}] {} ({}) - {} extractions, {} flatlines",
                        status_icon,
                        metatype_icon,
                        runner.callsign,
                        runner.provider.fixer_name(),
                        runner.extractions,
                        runner.flatlines
                    );
                }
            }

            println!("└─────────────────────────────────────────────────────────────┘");
            Ok(())
        }
        Some(Commands::Run { plan, phase }) => {
            let ledger = Ledger::new(&args.grid_dir)?;
            let queued = queue_plan(&ledger, &plan, phase)?;
            println!("Queued {} job(s) from {:?}.", queued, plan);
            Ok(())
        }
        Some(Commands::Abort { job_id }) => {
            let ledger = Ledger::new(&args.grid_dir)?;
            let jid = JobId::from_str(&job_id);
            ledger.abort_job(jid.clone(), "Aborted via ch".into())?;
            println!("Aborted job {}", jid);
            Ok(())
        }
        Some(Commands::Retry { job_id }) => {
            let ledger = Ledger::new(&args.grid_dir)?;
            let jid = JobId::from_str(&job_id);
            let job = ledger.retry_job(jid.clone())?;
            println!("Requeued job {} (attempt {})", job.id, job.attempt);
            Ok(())
        }
        None => {
            // Default to status
            let ledger = Ledger::new(&args.grid_dir)?;
            let stats = ledger.stats();
            println!(
                "Cipherphall Engine: {} runners, {} jobs queued, {} running. Use --help for commands.",
                stats.runners_online, stats.jobs_queued, stats.jobs_running
            );
            Ok(())
        }
    }
}
