//! Background mesh queue processor
//!
//! This module provides a background task that automatically processes
//! mesh generation jobs one at a time. Runs with `mesh_status = 'mesh_pending'`
//! are picked up and processed sequentially.

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;
use tauri::Manager;

use crate::commands::{generate_mesh_stub_internal, MeshGenerationInput};
use crate::db::{connection, image_run};

/// How often to check for pending mesh jobs (in seconds)
const POLL_INTERVAL_SECS: u64 = 5;

/// Start the background mesh queue processor
pub fn start_mesh_queue_processor(app: tauri::AppHandle) {
    // Avoid noisy retries if the database isn't reachable at startup.
    if let Err(err) = connection::connect() {
        eprintln!("[mesh_queue] Disabled (db unavailable): {}", err);
        return;
    }

    let running = Arc::new(AtomicBool::new(true));
    let running_clone = running.clone();

    // Store the running flag in app state so we can stop it later if needed
    app.manage(MeshQueueState { running });

    std::thread::spawn(move || {
        println!("[mesh_queue] Background processor started");
        let mut last_error: Option<String> = None;

        loop {
            if !running_clone.load(Ordering::SeqCst) {
                println!("[mesh_queue] Processor stopping");
                break;
            }

            // Check for pending mesh jobs
            match process_next_pending_mesh(&app) {
                Ok(true) => {
                    // Processed one, immediately check for more
                    continue;
                }
                Ok(false) => {
                    // No pending jobs, wait before checking again
                }
                Err(e) => {
                    if last_error.as_deref() != Some(&e) {
                        eprintln!("[mesh_queue] Error processing mesh: {}", e);
                        last_error = Some(e);
                    }
                }
            }

            // Wait before checking again
            std::thread::sleep(Duration::from_secs(POLL_INTERVAL_SECS));
        }
    });
}

/// State for the mesh queue processor
pub struct MeshQueueState {
    pub running: Arc<AtomicBool>,
}

/// Process the next pending mesh job, if any
/// Returns Ok(true) if a job was processed, Ok(false) if no pending jobs
fn process_next_pending_mesh(app: &tauri::AppHandle) -> crate::Result<bool> {
    // Get the next pending mesh run
    let run = match image_run::get_next_pending_mesh()? {
        Some(run) => run,
        None => return Ok(false),
    };

    let run_id = run.id.clone();
    let image_path = match run.image_path {
        Some(ref path) => path.clone(),
        None => {
            // No image path, mark as failed
            image_run::update_mesh_status(&run_id, "mesh_failed", Some("No image path available"))?;
            return Ok(true);
        }
    };

    println!("[mesh_queue] Processing mesh for run: {}", run_id);

    // Mark as generating
    image_run::update_mesh_status(&run_id, "mesh_generating", None)?;

    // Emit progress event
    let _ = app.emit_all("mesh-queue-progress", serde_json::json!({
        "run_id": run_id,
        "status": "mesh_generating",
    }));

    // Default to local stub backend when mesh backend is not provided.
    let backend = run
        .mesh_backend
        .as_deref()
        .unwrap_or("mesh_stub")
        .to_string();

    let input = MeshGenerationInput {
        run_id: run_id.clone(),
        backend: backend.clone(),
        image_path,
        tripo_model: None,
    };

    // Generate the mesh (stub-only, no external mesh backend)
    let result = generate_mesh_stub_internal(input);

    match result {
        Ok(mesh_result) => {
            // Update the run with mesh result
            if let Some(mut updated_run) = image_run::get_by_id(&run_id)? {
                // Create mesh version entry
                let mesh_version = serde_json::json!({
                    "id": format!("mesh-{}", chrono::Utc::now().timestamp_millis()),
                    "createdAt": chrono::Utc::now().to_rfc3339(),
                    "backend": backend,
                    "tripoModel": "v2.5",
                    "meshPath": mesh_result.mesh_path,
                    "metadataPath": mesh_result.metadata_path,
                    "approved": false,
                });

                // Add to mesh history
                let mut mesh_history: Vec<serde_json::Value> = updated_run
                    .mesh_history
                    .as_ref()
                    .and_then(|h| serde_json::from_value(h.clone()).ok())
                    .unwrap_or_default();
                mesh_history.push(mesh_version);

                updated_run.mesh_status = Some("mesh_ready".to_string());
                updated_run.mesh_path = Some(mesh_result.mesh_path.clone());
                updated_run.mesh_metadata_path = Some(mesh_result.metadata_path);
                updated_run.mesh_history = Some(serde_json::to_value(&mesh_history).unwrap_or_default());
                updated_run.active_mesh_index = Some((mesh_history.len() - 1) as i32);
                updated_run.mesh_error = None;
                updated_run.tripo_task_id = mesh_result.tripo_task_id;

                if let Some(cost) = mesh_result.cost {
                    updated_run.mesh_cost = Some(serde_json::json!({
                        "creditsUsed": cost.credits_used,
                        "usdCost": cost.usd_cost,
                        "creditRate": cost.credit_rate,
                        "tripoModel": cost.tripo_model,
                        "balanceBefore": cost.balance_before,
                        "balanceAfter": cost.balance_after,
                    }));
                }

                image_run::upsert(&updated_run)?;

                // Emit completion event
                let _ = app.emit_all("mesh-queue-complete", serde_json::json!({
                    "run_id": run_id,
                    "status": "mesh_ready",
                    "mesh_path": mesh_result.mesh_path,
                }));

                println!("[mesh_queue] Mesh completed for run: {}", run_id);
            }
        }
        Err(e) => {
            // Mark as failed
            image_run::update_mesh_status(&run_id, "mesh_failed", Some(&e))?;

            // Emit failure event
            let _ = app.emit_all("mesh-queue-complete", serde_json::json!({
                "run_id": run_id,
                "status": "mesh_failed",
                "error": e,
            }));

            eprintln!("[mesh_queue] Mesh failed for run {}: {}", run_id, e);
        }
    }

    Ok(true)
}
