//! Background standee cutout queue processor
//!
//! This module provides a background task that automatically processes
//! standee cutout jobs using Blender. Jobs with `status = 'pending'`
//! are picked up and processed sequentially.

use std::process::Command;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;
use tauri::Manager;

use crate::db::{connection, standee_cutout};

/// How often to check for pending cutout jobs (in seconds)
const POLL_INTERVAL_SECS: u64 = 5;

/// Maximum retry attempts for failed jobs
const MAX_RETRIES: i32 = 3;

/// Output from a successful Blender cutout operation
#[derive(Debug, Clone)]
pub struct CutoutOutput {
    pub blend_path: String,
}

/// State for the cutout queue processor
pub struct CutoutQueueState {
    pub running: Arc<AtomicBool>,
}

/// Start the background cutout queue processor
pub fn start_cutout_queue_processor(app: tauri::AppHandle) {
    // Avoid noisy retries if the database isn't reachable at startup.
    if let Err(err) = connection::connect() {
        eprintln!("[cutout_queue] Disabled (db unavailable): {}", err);
        return;
    }

    let running = Arc::new(AtomicBool::new(true));
    let running_clone = running.clone();

    // Store the running flag in app state so we can stop it later if needed
    app.manage(CutoutQueueState { running });

    std::thread::spawn(move || {
        println!("[cutout_queue] Background processor started");
        let mut last_error: Option<String> = None;

        loop {
            if !running_clone.load(Ordering::SeqCst) {
                println!("[cutout_queue] Processor stopping");
                break;
            }

            // Check for pending cutout jobs
            match process_next_pending_cutout(&app) {
                Ok(true) => {
                    // Processed one, immediately check for more
                    continue;
                }
                Ok(false) => {
                    // No pending jobs, wait before checking again
                }
                Err(e) => {
                    if last_error.as_deref() != Some(&e) {
                        eprintln!("[cutout_queue] Error processing cutout: {}", e);
                        last_error = Some(e);
                    }
                }
            }

            // Wait before checking again
            std::thread::sleep(Duration::from_secs(POLL_INTERVAL_SECS));
        }
    });
}

/// Process the next pending cutout job, if any
/// Returns Ok(true) if a job was processed, Ok(false) if no pending jobs
fn process_next_pending_cutout(app: &tauri::AppHandle) -> crate::Result<bool> {
    // Get the next pending cutout job
    let job = match standee_cutout::get_next_pending()? {
        Some(job) => job,
        None => return Ok(false),
    };

    let job_id = job.id.clone();
    println!("[cutout_queue] Processing cutout for job: {}", job_id);

    // Mark as processing
    standee_cutout::update_status(&job_id, "processing", None)?;

    // Emit progress event
    let _ = app.emit_all("cutout-queue-progress", serde_json::json!({
        "job_id": job_id,
        "character_id": job.character_id,
        "status": "processing",
    }));

    // Run Blender cutout
    let result = run_blender_cutout(&job);

    match result {
        Ok(output) => {
            // Update the job with output path
            standee_cutout::update_output_path(&job_id, &output.blend_path)?;

            // Emit completion event
            let _ = app.emit_all("cutout-queue-complete", serde_json::json!({
                "job_id": job_id,
                "character_id": job.character_id,
                "status": "complete",
                "output_blend_path": output.blend_path,
            }));

            println!("[cutout_queue] Cutout completed for job: {}", job_id);
        }
        Err(e) => {
            // Check retry count
            if job.retry_count < MAX_RETRIES {
                // Increment retry and mark as pending again
                standee_cutout::increment_retry(&job_id)?;
                eprintln!("[cutout_queue] Job {} failed (retry {}/{}): {}",
                    job_id, job.retry_count + 1, MAX_RETRIES, e);
            } else {
                // Max retries exceeded, mark as failed
                standee_cutout::update_status(&job_id, "failed", Some(&e))?;

                // Emit failure event
                let _ = app.emit_all("cutout-queue-complete", serde_json::json!({
                    "job_id": job_id,
                    "character_id": job.character_id,
                    "status": "failed",
                    "error": e,
                }));

                eprintln!("[cutout_queue] Job {} failed permanently: {}", job_id, e);
            }
        }
    }

    Ok(true)
}

/// Run Blender to create a standee cutout from an image
///
/// This function invokes Blender in headless mode to:
/// 1. Load the input image
/// 2. Apply the standee cutout template/script
/// 3. Export the resulting .blend file
pub fn run_blender_cutout(job: &standee_cutout::StandeeCutoutJob) -> crate::Result<CutoutOutput> {
    // Determine Blender executable path
    let blender_path = std::env::var("BLENDER_PATH")
        .unwrap_or_else(|_| {
            // Default paths for common installations
            if cfg!(target_os = "macos") {
                "/Applications/Blender.app/Contents/MacOS/Blender".to_string()
            } else if cfg!(target_os = "windows") {
                "C:\\Program Files\\Blender Foundation\\Blender\\blender.exe".to_string()
            } else {
                "blender".to_string()
            }
        });

    // Check if Blender exists
    if !std::path::Path::new(&blender_path).exists() && !blender_path.eq("blender") {
        return Err(format!("Blender not found at: {}. Set BLENDER_PATH environment variable.", blender_path));
    }

    // Check if input image exists
    if !std::path::Path::new(&job.image_path).exists() {
        return Err(format!("Input image not found: {}", job.image_path));
    }

    // Generate output path
    let output_dir = std::path::Path::new(&job.image_path)
        .parent()
        .unwrap_or(std::path::Path::new("."));
    let output_blend = output_dir
        .join(format!("{}_standee.blend", job.character_id));

    // Build the Blender command
    // This uses a Python script to perform the cutout operation
    let script = format!(r#"
import bpy
import os

# Clear default scene
bpy.ops.wm.read_factory_settings(use_empty=True)

# Create a new scene
scene = bpy.context.scene

# Import image as plane (requires addon)
# For now, create a simple plane with image texture
bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, 0))
plane = bpy.context.active_object
plane.name = "StandeeCutout"

# Create material with image texture
mat = bpy.data.materials.new(name="StandeeMaterial")
mat.use_nodes = True
nodes = mat.node_tree.nodes
links = mat.node_tree.links

# Clear default nodes
nodes.clear()

# Create nodes
output = nodes.new('ShaderNodeOutputMaterial')
principled = nodes.new('ShaderNodeBsdfPrincipled')
tex_image = nodes.new('ShaderNodeTexImage')

# Load image
image_path = r"{image_path}"
if os.path.exists(image_path):
    tex_image.image = bpy.data.images.load(image_path)
    tex_image.image.alpha_mode = 'STRAIGHT'

# Connect nodes
links.new(tex_image.outputs['Color'], principled.inputs['Base Color'])
links.new(tex_image.outputs['Alpha'], principled.inputs['Alpha'])
links.new(principled.outputs['BSDF'], output.inputs['Surface'])

# Enable transparency
mat.blend_method = 'HASHED'
mat.shadow_method = 'HASHED'

# Assign material to plane
plane.data.materials.append(mat)

# Set up UV coordinates
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.uv.unwrap()
bpy.ops.object.mode_set(mode='OBJECT')

# Save the file
output_path = r"{output_path}"
bpy.ops.wm.save_as_mainfile(filepath=output_path)

print("CUTOUT_SUCCESS:" + output_path)
"#,
        image_path = job.image_path.replace('\\', "\\\\").replace('"', r#"\""#),
        output_path = output_blend.to_string_lossy().replace('\\', "\\\\").replace('"', r#"\""#)
    );

    // Run Blender with the script
    let output = Command::new(&blender_path)
        .args(&[
            "--background",
            "--python-expr",
            &script,
        ])
        .output()
        .map_err(|e| format!("Failed to execute Blender: {}", e))?;

    let stdout = String::from_utf8_lossy(&output.stdout);
    let stderr = String::from_utf8_lossy(&output.stderr);

    // Check for success marker in output
    if stdout.contains("CUTOUT_SUCCESS:") || output.status.success() {
        // Verify output file exists
        if output_blend.exists() {
            return Ok(CutoutOutput {
                blend_path: output_blend.to_string_lossy().to_string(),
            });
        }
    }

    // If we get here, something went wrong
    Err(format!(
        "Blender cutout failed. Exit code: {:?}\nStdout: {}\nStderr: {}",
        output.status.code(),
        stdout,
        stderr
    ))
}
