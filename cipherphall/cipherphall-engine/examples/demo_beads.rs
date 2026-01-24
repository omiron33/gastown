//! Demo: Beads/Git Integration
//!
//! This example demonstrates the beads pattern with git-backed JSONL:
//! 1. Opens the ledger with git enabled
//! 2. Queues a test job
//! 3. Shows the git commit that was created
//! 4. Displays the ledger history
//!
//! Run with: cargo run --example demo_beads

use std::path::PathBuf;
use anyhow::Result;

use cipherphall_engine::{Ledger, Job, engine::git::GitConfig};

fn main() -> Result<()> {
    let grid_dir = PathBuf::from(".grid");

    println!(r#"
╔══════════════════════════════════════════════════════════════╗
║  BEADS/GIT INTEGRATION DEMO                                   ║
╠══════════════════════════════════════════════════════════════╣
║  Following the Beads pattern from Gastown                     ║
║  https://github.com/steveyegge/beads                          ║
╚══════════════════════════════════════════════════════════════╝
"#);

    // Open ledger with git (local only for demo - no auto-push)
    println!("Opening ledger with git integration...");
    let config = GitConfig::local_only();
    let ledger = Ledger::with_git_config(&grid_dir, config)?;

    println!("  Git enabled: {}", ledger.has_git());

    // Show current stats
    let stats = ledger.stats();
    println!("\nCurrent state:");
    println!("  Jobs: {} queued, {} running, {} extracted",
        stats.jobs_queued, stats.jobs_running, stats.jobs_completed);
    println!("  Events: {}", stats.event_count);

    // Queue a test job
    println!("\nQueueing test job...");
    let job = Job::new(
        "Beads demo test task".to_string(),
        "This is a test job to demonstrate the beads/git integration".to_string(),
        std::env::current_dir()?,
    );
    let job_id = job.id.clone();
    ledger.queue_job(job)?;
    println!("  Queued: {}", job_id);

    // Show git history
    println!("\nGit history for .grid/:");
    match ledger.git_history(10) {
        Ok(history) => {
            if history.is_empty() {
                println!("  No commits found for .grid/");
            } else {
                for commit in history {
                    println!("  {} | {} | {}",
                        &commit.hash[..8],
                        commit.date.split_whitespace().next().unwrap_or(""),
                        commit.message);
                }
            }
        }
        Err(e) => println!("  Error getting history: {}", e),
    }

    // Show new stats
    let stats = ledger.stats();
    println!("\nNew state:");
    println!("  Jobs: {} queued, {} running, {} extracted",
        stats.jobs_queued, stats.jobs_running, stats.jobs_completed);
    println!("  Events: {}", stats.event_count);

    println!(r#"
╔══════════════════════════════════════════════════════════════╗
║  DEMO COMPLETE                                                ║
║                                                               ║
║  The ledger.jsonl was updated with atomic writes:             ║
║    1. Write to .tmp file                                      ║
║    2. Rename to final path                                    ║
║    3. Git add + commit                                        ║
║                                                               ║
║  View the ledger: cat .grid/ledger.jsonl                      ║
║  View git log: git log --oneline -- .grid/                    ║
╚══════════════════════════════════════════════════════════════╝
"#);

    Ok(())
}
