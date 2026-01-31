//! Cipherphall Engine - Main TUI Application
//!
//! The primary interface for the Cipherphall Engine. Launches a full terminal UI
//! with views for operations, runners, and the command deck.
//!
//! Usage:
//!   cipherphall                      # Launch TUI in current directory
//!   cipherphall --grid-dir .grid     # Specify grid directory
//!   cipherphall --help               # Show help

use anyhow::Result;
use clap::Parser;
use std::path::{Path, PathBuf};
use std::sync::Arc;

use cipherphall_engine::{Ledger, CheckpointManager};
use cipherphall_engine::engine::git::GitConfig;
use cipherphall_engine::engine::gastown::{GastownConfig, resolve_rig_root};
use cipherphall_engine::tui::App;
use cipherphall_engine::ipc::{IpcServer, RequestHandler};

/// Cipherphall Engine - AI Agent Orchestration TUI
#[derive(Parser, Debug)]
#[command(name = "cipherphall")]
#[command(author = "Cipherphall")]
#[command(version = "0.1.0")]
#[command(about = "Terminal-native AI agent orchestration")]
#[command(long_about = r#"
╔══════════════════════════════════════════════════════════════╗
║  CIPHERPHALL ENGINE                                           ║
║  Terminal-native AI agent orchestration                       ║
╠══════════════════════════════════════════════════════════════╣
║  "The street finds its own uses for things."                  ║
╚══════════════════════════════════════════════════════════════╝

Launch the Cipherphall Engine TUI to orchestrate AI coding agents.

Runners (Claude Code, Codex) connect via Unix socket and claim
work from the Job Board. Track operations, monitor progress,
and issue commands from The Deck.

Example:
  cipherphall                    # Launch TUI
  ch run plans/my-plan.md       # Execute a plan
  ch status                      # Quick status check
"#)]
struct Args {
    /// Grid directory for state (default: .grid)
    #[arg(short, long, default_value = ".grid")]
    grid_dir: PathBuf,

    /// Config file path
    #[arg(short, long)]
    config: Option<PathBuf>,

    /// Run without TUI (headless mode - starts IPC server only)
    #[arg(long)]
    headless: bool,

    /// Socket path for IPC server
    #[arg(long)]
    socket: Option<PathBuf>,

    /// Auto-push git commits to remote (can cause UI lag)
    #[arg(long)]
    auto_push: bool,

    /// Disable git integration
    #[arg(long)]
    no_git: bool,

    /// Explicit Gastown town root (overrides GT_TOWN_ROOT)
    #[arg(long)]
    town_root: Option<PathBuf>,

    /// Default provider (claude or codex)
    #[arg(long)]
    provider: Option<String>,
}

fn is_town_root(path: &Path) -> bool {
    let beads = path.join(".beads");
    let mayor = path.join("mayor");
    let deacon = path.join("deacon");
    beads.exists() && (mayor.is_dir() || deacon.is_dir())
}

fn discover_town_root(working_dir: &Path) -> Option<PathBuf> {
    // Walk up from current working dir.
    let mut current = Some(working_dir);
    while let Some(dir) = current {
        if is_town_root(dir) {
            return Some(dir.to_path_buf());
        }
        current = dir.parent();
    }

    // Common default locations.
    if let Ok(home) = std::env::var("HOME") {
        for candidate in ["Code/gt", "code/gt", "gt", ".gt"] {
            let path = PathBuf::from(&home).join(candidate);
            if is_town_root(&path) {
                return Some(path);
            }
        }
    }

    None
}

#[tokio::main]
async fn main() -> Result<()> {
    // Load environment variables from .env files
    // Search current directory and all parents up to git/cargo root
    if let Ok(cwd) = std::env::current_dir() {
        let mut search_dir = Some(cwd.as_path());
        while let Some(dir) = search_dir {
            // Try .env.local first, then .env
            let env_local = dir.join(".env.local");
            let env_file = dir.join(".env");

            if env_local.exists() {
                let _ = dotenvy::from_path(&env_local);
            }
            if env_file.exists() {
                let _ = dotenvy::from_path(&env_file);
            }

            // Stop at git root (found our repo root)
            if dir.join(".git").exists() {
                break;
            }

            search_dir = dir.parent();
        }
    }

    let args = Args::parse();

    if let Some(provider) = args.provider.as_deref() {
        std::env::set_var("AGENT_PROVIDER", provider);
    }

    // Ensure grid directory exists
    std::fs::create_dir_all(&args.grid_dir)?;

    // Get absolute working directory
    let working_dir = std::env::current_dir()?;

    let town_root = args.town_root.or_else(|| {
        std::env::var("CIPHERPHALL_GASTOWN_TOWN_ROOT")
            .ok()
            .or_else(|| std::env::var("GT_TOWN_ROOT").ok())
            .map(PathBuf::from)
    }).or_else(|| discover_town_root(&working_dir))
      .or_else(|| Some(working_dir.clone()));
    let rig_root = resolve_rig_root(&working_dir, town_root.as_ref());
    let gastown_config = Some(GastownConfig::new(rig_root, town_root));

    // Initialize core components with appropriate git config
    // Default: local-only git (commits but no auto-push) to avoid UI lag
    let git_config = if args.no_git {
        GitConfig::disabled()
    } else if args.auto_push {
        GitConfig::default() // auto-push enabled
    } else {
        GitConfig::local_only() // commits only, no push (default for TUI)
    };
    let ledger = Arc::new(Ledger::with_git_config(&args.grid_dir, git_config)?);
    let checkpoint_manager = Arc::new(CheckpointManager::new(&args.grid_dir)?);

    // Socket path
    let socket_path = args.socket.unwrap_or_else(|| args.grid_dir.join("socket"));

    // Create request handler for IPC
    let handler = RequestHandler::new(
        ledger.clone(),
        checkpoint_manager.clone(),
        working_dir.clone(),
    );

    // Create IPC server
    let server = IpcServer::new(socket_path.clone(), handler);

    if args.headless {
        // Headless mode: just run the IPC server
        println!(
            r#"
╔══════════════════════════════════════════════════════════════╗
║  CIPHERPHALL ENGINE v0.1.0 - HEADLESS MODE                    ║
╠══════════════════════════════════════════════════════════════╣
║  IPC Server: {:?}
║                                                               ║
║  Waiting for runners to jack in...                            ║
║  Press Ctrl+C to shutdown.                                    ║
╚══════════════════════════════════════════════════════════════╝
"#,
            socket_path
        );

        server.run().await?;
    } else {
        // TUI mode: run server in background, show TUI
        let server_handle = tokio::spawn(async move {
            if let Err(e) = server.run().await {
                eprintln!("IPC server error: {}", e);
            }
        });

        // Create and run TUI app
        let mut app = App::new(ledger, checkpoint_manager, working_dir, gastown_config);
        app.run().await?;

        // Clean shutdown
        server_handle.abort();
    }

    Ok(())
}
