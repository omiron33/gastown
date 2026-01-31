use serde::{Deserialize, Serialize};

use crate::Result;
use crate::orchestration::engine as engine_orchestrator;
use crate::world::{layout, scanner};
use crate::db;
use base64::Engine;
use std::fs;
use std::path::{Path, PathBuf};

/// Load art style config from assets/config/art-style.toml
/// Merges shared preamble + asset-type-specific rules.
/// Returns (standee_orchestration_rules, standee_art_direction, sticker_orchestration_rules, sticker_art_direction)
fn load_art_style_config(asset_type: &str) -> (String, String, String, String) {
    let config_path = std::env::current_dir()
        .unwrap_or_default()
        .join("assets/config/art-style.toml");

    if let Ok(content) = std::fs::read_to_string(&config_path) {
        if let Ok(config) = content.parse::<toml::Table>() {
            let get_str = |keys: &[&str]| -> String {
                let mut current: Option<&toml::Value> = None;
                for (i, key) in keys.iter().enumerate() {
                    if i == 0 {
                        current = config.get(*key);
                    } else {
                        current = current.and_then(|v| v.as_table()).and_then(|t| t.get(*key));
                    }
                }
                current.and_then(|v| v.as_str()).unwrap_or("").trim().to_string()
            };

            // Shared preamble (applies to all asset types)
            let shared_orch = get_str(&["shared", "orchestration_preamble"]);
            let shared_art = get_str(&["shared", "art_direction_preamble"]);

            // Asset-type-specific rules
            let type_standee_orch = get_str(&["asset_types", asset_type, "standee", "orchestration_rules"]);
            let type_standee_art = get_str(&["asset_types", asset_type, "standee", "art_direction"]);
            let type_sticker_orch = get_str(&["asset_types", asset_type, "sticker", "orchestration_rules"]);
            let type_sticker_art = get_str(&["asset_types", asset_type, "sticker", "art_direction"]);

            // Merge: shared preamble + type-specific
            let merged_standee_orch = if shared_orch.is_empty() {
                type_standee_orch
            } else if type_standee_orch.is_empty() {
                shared_orch.clone()
            } else {
                format!("{}\n{}", shared_orch, type_standee_orch)
            };

            let merged_standee_art = if shared_art.is_empty() {
                type_standee_art
            } else if type_standee_art.is_empty() {
                shared_art.clone()
            } else {
                format!("{}\n\n{}", shared_art, type_standee_art)
            };

            let merged_sticker_orch = if shared_orch.is_empty() {
                type_sticker_orch
            } else if type_sticker_orch.is_empty() {
                shared_orch
            } else {
                format!("{}\n{}", shared_orch, type_sticker_orch)
            };

            let merged_sticker_art = if shared_art.is_empty() {
                type_sticker_art
            } else if type_sticker_art.is_empty() {
                shared_art
            } else {
                format!("{}\n\n{}", shared_art, type_sticker_art)
            };

            return (merged_standee_orch, merged_standee_art, merged_sticker_orch, merged_sticker_art);
        }
    }
    eprintln!("[art-style] Failed to load art-style.toml from {:?}, using empty defaults", config_path);
    (String::new(), String::new(), String::new(), String::new())
}

/// Feature flag: set to true to enable NSFW functionality.
/// When false (default), all NSFW generation is forced to SFW regardless of input.
const ENABLE_NSFW: bool = false;

#[derive(Debug, Serialize)]
pub struct CommandResult<T> {
    pub ok: bool,
    pub data: Option<T>,
    pub error: Option<CommandError>,
    pub meta: Option<CommandMeta>,
}

#[derive(Debug, Serialize)]
pub struct CommandError {
    pub code: String,
    pub message: String,
    pub detail: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct CommandMeta {
    pub request_id: String,
    pub timestamp: String,
}

#[derive(Debug, Serialize)]
pub struct HealthStatus {
    pub ok: bool,
    pub db_version: Option<String>,
    pub migrations_ok: bool,
    pub message: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct AgentRunStart {
    pub run_id: String,
    pub repo_path: String,
    pub started_at: String,
    pub auto_approved: bool,
}

#[derive(Debug, Serialize)]
pub struct AgentRunCancel {
    pub run_id: String,
    pub status: String,
}

#[derive(Debug, Serialize)]
pub struct RepoScanResult {
    pub root_path: String,
    pub scan_id: String,
    pub scanned_at: String,
    pub repos: Vec<scanner::RepoInfo>,
}

#[derive(Debug, Serialize)]
pub struct WorldLayoutResult {
    pub world_state_id: String,
    pub seed: String,
    pub generated_at: String,
    pub entities: Vec<layout::CityEntity>,
}

#[derive(Debug, Deserialize)]
pub struct BuildLayoutInput {
    pub repos: Vec<scanner::RepoInfo>,
}

#[derive(Debug, Deserialize)]
pub struct ProgressionPatchInput {
    pub xp_delta: Option<i32>,
    pub creds_delta: Option<i32>,
    pub class_archetype: Option<String>,
    pub quest_flags: Option<serde_json::Value>,
    pub stats: Option<serde_json::Value>,
    pub deck: Option<serde_json::Value>,
    pub inventory: Option<serde_json::Value>,
    pub skills: Option<serde_json::Value>,
    pub loadout: Option<serde_json::Value>,
}

#[derive(Debug, Deserialize)]
pub struct SaveWorldSnapshotInput {
    pub scan_id: String,
    pub entities: Vec<serde_json::Value>,
}

#[derive(Debug, Deserialize)]
pub struct ImageGenerationInput {
    pub prompt: String,
    pub size: String,
    pub quality: String,
    pub background: String,
    pub output_format: String,
    pub output_compression: Option<u8>,
    pub run_id: Option<String>,
    /// Number of images to generate (1-4, default 4)
    pub n: Option<u8>,
    pub backend: String,
    pub naughty_mode: Option<bool>,
    /// NSFW level: "sfw" (default), "nsfw" (artful nude), "xnsfw" (explicit)
    pub nsfw_level: Option<String>,
}

#[derive(Debug, Deserialize, Default, Clone)]
pub struct ImageGenerationInputWire {
    pub prompt: Option<String>,
    pub size: Option<String>,
    pub quality: Option<String>,
    pub background: Option<String>,
    pub output_format: Option<String>,
    pub output_compression: Option<u8>,
    pub run_id: Option<String>,
    pub n: Option<u8>,
    pub backend: Option<String>,
    pub naughty_mode: Option<bool>,
    pub nsfw_level: Option<String>,
}

#[derive(Debug, Deserialize, Default)]
pub struct ImageGenerationArgs {
    #[serde(default)]
    pub input: Option<ImageGenerationInputWire>,
    #[serde(flatten)]
    pub flat: ImageGenerationInputWire,
}

impl ImageGenerationArgs {
    pub fn resolve(self) -> Result<ImageGenerationInput> {
        let mut merged = self.input.unwrap_or_default();

        if merged.prompt.is_none() {
            merged.prompt = self.flat.prompt;
        }
        if merged.size.is_none() {
            merged.size = self.flat.size;
        }
        if merged.quality.is_none() {
            merged.quality = self.flat.quality;
        }
        if merged.background.is_none() {
            merged.background = self.flat.background;
        }
        if merged.output_format.is_none() {
            merged.output_format = self.flat.output_format;
        }
        if merged.output_compression.is_none() {
            merged.output_compression = self.flat.output_compression;
        }
        if merged.run_id.is_none() {
            merged.run_id = self.flat.run_id;
        }
        if merged.n.is_none() {
            merged.n = self.flat.n;
        }
        if merged.backend.is_none() {
            merged.backend = self.flat.backend;
        }
        if merged.naughty_mode.is_none() {
            merged.naughty_mode = self.flat.naughty_mode;
        }
        if merged.nsfw_level.is_none() {
            merged.nsfw_level = self.flat.nsfw_level;
        }

        let prompt = merged
            .prompt
            .ok_or_else(|| "Image prompt is required.".to_string())?;
        let size = merged
            .size
            .unwrap_or_else(|| "1024x1024".to_string());
        let quality = merged
            .quality
            .unwrap_or_else(|| "auto".to_string());
        let background = merged
            .background
            .unwrap_or_else(|| "opaque".to_string());
        let output_format = merged
            .output_format
            .unwrap_or_else(|| "png".to_string());
        let backend = merged
            .backend
            .unwrap_or_else(|| "openai".to_string());

        // When NSFW feature flag is off, force SFW regardless of input
        let nsfw_level = if ENABLE_NSFW { merged.nsfw_level } else { Some("sfw".to_string()) };
        let naughty_mode = if ENABLE_NSFW { merged.naughty_mode } else { Some(false) };

        Ok(ImageGenerationInput {
            prompt,
            size,
            quality,
            background,
            output_format,
            output_compression: merged.output_compression,
            run_id: merged.run_id,
            n: merged.n,
            backend,
            naughty_mode,
            nsfw_level,
        })
    }
}

/// Cost details for OpenAI image generation
#[derive(Debug, Serialize, Clone)]
pub struct ImageCostInfo {
    pub usd_cost: f64,
    pub size: String,
    pub quality: String,
    pub model: String,
    pub image_count: u32,
}

/// Single generated image from a batch
#[derive(Debug, Serialize, Clone)]
pub struct GeneratedImageInfo {
    pub index: u32,
    pub image_base64: String,
    pub image_path: String,
    pub metadata_path: String,
    pub request_id: Option<String>,
    pub revised_prompt: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct ImageGenerationResult {
    pub image_base64: String,
    pub revised_prompt: Option<String>,
    pub request_id: Option<String>,
    pub image_path: String,
    pub metadata_path: String,
    /// All generated images when n > 1
    pub images: Option<Vec<GeneratedImageInfo>>,
    pub multiview_images: Option<Vec<MultiviewImageResult>>,
    pub multiview_base64: Option<String>,
    pub multiview_revised_prompt: Option<String>,
    pub multiview_request_id: Option<String>,
    pub multiview_path: Option<String>,
    pub multiview_metadata_path: Option<String>,
    pub multiview_error: Option<String>,
    pub cost: Option<ImageCostInfo>,
}

#[derive(Debug, Serialize)]
pub struct MultiviewImageResult {
    pub view: String,
    pub image_base64: String,
    pub image_path: String,
    pub metadata_path: String,
    pub request_id: Option<String>,
    pub revised_prompt: Option<String>,
}

/// Cost details for Tripo mesh generation
#[derive(Debug, Serialize, Clone)]
pub struct MeshCostInfo {
    pub credits_used: u32,
    pub usd_cost: f64,
    pub credit_rate: f64,
    pub tripo_model: String,
    pub balance_before: Option<f64>,
    pub balance_after: Option<f64>,
}

#[derive(Debug, Deserialize)]
pub struct MeshGenerationInput {
    pub run_id: String,
    pub backend: String,
    pub image_path: String,
    pub tripo_model: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct MeshGenerationResult {
    pub backend: String,
    pub mesh_path: String,
    pub metadata_path: String,
    pub cost: Option<MeshCostInfo>,
    pub tripo_task_id: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct TripoTaskStatusInput {
    pub task_id: String,
}

#[derive(Debug, Serialize)]
pub struct TripoTaskStatusResult {
    pub task_id: String,
    pub status: String,
    pub progress: u8,
    pub model_url: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct TripoProgressEvent {
    pub run_id: String,
    pub status: String,
    pub progress: u8,
    pub task_id: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct ImageProgressEvent {
    pub run_id: String,
    pub status: String,
    pub progress: u8,
    pub partial_image_base64: Option<String>,
    pub partial_index: Option<u8>,
}

#[derive(Debug, Deserialize)]
pub struct MeshJobInput {
    pub run_id: String,
    pub backend: String,
    pub image_dir: Option<String>,
    pub image_paths: Option<Vec<String>>,
}

#[derive(Debug, Serialize)]
pub struct MeshJobResult {
    pub backend: String,
    pub job_path: String,
}

#[derive(Debug, Serialize)]
pub struct TripoBalanceResult {
    pub balance: Option<f64>,
    pub raw: serde_json::Value,
}

impl<T> CommandResult<T> {
    pub fn ok(data: T) -> Self {
        Self {
            ok: true,
            data: Some(data),
            error: None,
            meta: None,
        }
    }

    pub fn err(code: &str, message: &str, detail: Option<String>) -> Self {
        Self {
            ok: false,
            data: None,
            error: Some(CommandError {
                code: code.to_string(),
                message: message.to_string(),
                detail,
            }),
            meta: None,
        }
    }
}

fn map_engine_result<T>(result: engine_orchestrator::EngineResult<T>) -> CommandResult<T> {
    if result.success {
        if let Some(data) = result.data {
            CommandResult::ok(data)
        } else {
            CommandResult::err("engine_empty", "Engine returned no data.", None)
        }
    } else {
        CommandResult::err(
            "engine_error",
            "Engine request failed.",
            result.error,
        )
    }
}

const TRIPO_API_BASE: &str = "https://api.tripo3d.ai/v2/openapi";
const TRIPO_MODEL_DEFAULT: &str = "v2.5-20250123";

/// Tripo credit cost per image-to-3D generation (both Turbo and v2.5 use 30 credits)
const TRIPO_CREDITS_PER_MESH: u32 = 30;
/// Estimated USD per Tripo credit (varies by plan, using conservative estimate)
const TRIPO_USD_PER_CREDIT: f64 = 0.015;

/// Calculate OpenAI image generation cost based on model, size, and quality
/// Pricing as of 2024 for gpt-image-1 / gpt-image-1.5
fn calculate_openai_image_cost(size: &str, quality: &str, image_count: u32) -> f64 {
    let cost_per_image = match (quality, size) {
        // Low quality
        ("low", "1024x1024") => 0.011,
        ("low", "1536x1024") | ("low", "1024x1536") => 0.016,
        ("low", _) => 0.011,
        // Medium quality
        ("medium", "1024x1024") => 0.042,
        ("medium", "1536x1024") | ("medium", "1024x1536") => 0.063,
        ("medium", _) => 0.042,
        // High quality
        ("high", "1024x1024") => 0.167,
        ("high", "1536x1024") | ("high", "1024x1536") => 0.250,
        ("high", _) => 0.167,
        // Auto/default - assume medium
        (_, "1024x1024") => 0.042,
        (_, "1536x1024") | (_, "1024x1536") => 0.063,
        _ => 0.042,
    };
    cost_per_image * (image_count as f64)
}

/// Calculate Tripo mesh generation cost
fn calculate_tripo_cost(tripo_model: &str) -> MeshCostInfo {
    MeshCostInfo {
        credits_used: TRIPO_CREDITS_PER_MESH,
        usd_cost: TRIPO_CREDITS_PER_MESH as f64 * TRIPO_USD_PER_CREDIT,
        credit_rate: TRIPO_USD_PER_CREDIT,
        tripo_model: tripo_model.to_string(),
        balance_before: None,
        balance_after: None,
    }
}

fn resolve_tripo_model(model: Option<&str>) -> &str {
    match model.map(|s| s.trim()).filter(|s| !s.is_empty()) {
        Some("turbo") => "Turbo-v1.0-20250506",
        Some("v3") | Some("v3.0") => "v3.0-20250812",
        Some("v2.5") => "v2.5-20250123",
        Some("v2") | Some("v2.0") => "v2.0-20240919",
        Some(other) if other.contains("-") => other, // full version string passed
        _ => TRIPO_MODEL_DEFAULT,
    }
}

fn tripo_api_key() -> std::result::Result<String, CommandError> {
    let api_key = std::env::var("TRIPO_KEY")
        .or_else(|_| std::env::var("TRIPO_API_KEY"))
        .unwrap_or_default();
    if api_key.trim().is_empty() {
        return Err(CommandError {
            code: "tripo_api_key_missing".to_string(),
            message: "TRIPO_KEY/TRIPO_API_KEY not set in environment.".to_string(),
            detail: None,
        });
    }
    Ok(api_key)
}

fn tripo_authorize(request: ureq::Request, api_key: &str) -> ureq::Request {
    request.set("Authorization", &format!("Bearer {}", api_key))
}

fn validate_tripo_image_input(
    image_path: &std::path::Path,
    image_bytes: &[u8],
) -> std::result::Result<(), CommandError> {
    if !image_path.exists() {
        return Err(CommandError {
            code: "tripo_image_missing".to_string(),
            message: "Tripo image path does not exist.".to_string(),
            detail: Some(image_path.to_string_lossy().to_string()),
        });
    }
    if !image_path.is_file() {
        return Err(CommandError {
            code: "tripo_image_invalid".to_string(),
            message: "Tripo image path is not a file.".to_string(),
            detail: Some(image_path.to_string_lossy().to_string()),
        });
    }
    if image_bytes.is_empty() {
        return Err(CommandError {
            code: "tripo_image_empty".to_string(),
            message: "Tripo image file is empty.".to_string(),
            detail: Some(image_path.to_string_lossy().to_string()),
        });
    }
    Ok(())
}

fn value_to_f64(value: &serde_json::Value) -> Option<f64> {
    match value {
        serde_json::Value::Number(num) => num.as_f64().or_else(|| num.as_i64().map(|v| v as f64)),
        serde_json::Value::String(text) => text.parse::<f64>().ok(),
        _ => None,
    }
}

fn extract_tripo_balance(payload: &serde_json::Value) -> Option<f64> {
    let candidates = [
        "/data/balance",
        "/data/credit_balance",
        "/data/credits",
        "/balance",
        "/credit_balance",
        "/credits",
    ];
    for pointer in candidates {
        if let Some(value) = payload.pointer(pointer).and_then(value_to_f64) {
            return Some(value);
        }
    }
    None
}

fn extract_tripo_task_id(payload: &serde_json::Value) -> Option<String> {
    let candidates = [
        "/data/task_id",
        "/data/taskId",
        "/data/id",
        "/task_id",
        "/taskId",
        "/id",
    ];
    for pointer in candidates {
        if let Some(value) = payload.pointer(pointer).and_then(|v| v.as_str()) {
            if !value.trim().is_empty() {
                return Some(value.to_string());
            }
        }
    }
    None
}

fn extract_tripo_status(payload: &serde_json::Value) -> Option<String> {
    let candidates = ["/data/status", "/data/state", "/status", "/state"];
    for pointer in candidates {
        if let Some(value) = payload.pointer(pointer).and_then(|v| v.as_str()) {
            if !value.trim().is_empty() {
                return Some(value.to_string());
            }
        }
    }
    None
}

fn extract_tripo_progress(payload: &serde_json::Value) -> Option<u8> {
    let candidates = ["/data/progress", "/progress"];
    for pointer in candidates {
        if let Some(value) = payload.pointer(pointer) {
            if let Some(num) = value.as_i64() {
                return Some(num.clamp(0, 100) as u8);
            }
            if let Some(num) = value.as_f64() {
                return Some((num.clamp(0.0, 100.0)) as u8);
            }
        }
    }
    None
}

fn extract_tripo_model_url(payload: &serde_json::Value) -> Option<String> {
    let candidates = [
        "/data/model_url",
        "/data/modelUrl",
        "/data/output/model_url",
        "/data/output/modelUrl",
        "/data/output/model_mesh/url",
        "/data/output/pbr_model/url",
        "/data/output/glb_url",
        "/data/result/model_url",
        "/data/result/modelUrl",
        "/data/result/model_mesh/url",
        "/data/result/pbr_model/url",
        "/data/result/glb_url",
        "/model_url",
        "/modelUrl",
        "/model_mesh/url",
        "/pbr_model/url",
        "/glb_url",
    ];
    for pointer in candidates {
        if let Some(value) = payload.pointer(pointer).and_then(|v| v.as_str()) {
            if !value.trim().is_empty() {
                return Some(value.to_string());
            }
        }
    }

    fn search_value(value: &serde_json::Value, keys: &[&str]) -> Option<String> {
        match value {
            serde_json::Value::Object(map) => {
                for key in keys {
                    if let Some(entry) = map.get(*key) {
                        if let Some(text) = entry.as_str() {
                            if !text.trim().is_empty() {
                                return Some(text.to_string());
                            }
                        }
                        if let Some(url) = entry.get("url").and_then(|url| url.as_str()) {
                            if !url.trim().is_empty() {
                                return Some(url.to_string());
                            }
                        }
                    }
                }
                for entry in map.values() {
                    if let Some(found) = search_value(entry, keys) {
                        return Some(found);
                    }
                }
                None
            }
            serde_json::Value::Array(items) => {
                for entry in items {
                    if let Some(found) = search_value(entry, keys) {
                        return Some(found);
                    }
                }
                None
            }
            _ => None,
        }
    }

    let keys = [
        "model_url",
        "modelUrl",
        "mesh_url",
        "meshUrl",
        "glb_url",
        "glbUrl",
        "model_mesh",
        "pbr_model",
    ];
    search_value(payload, &keys)
}

#[derive(Debug, Deserialize)]
pub struct OpenMeshInput {
    pub mesh_path: String,
    pub app: Option<String>, // "blender", "default", or None (auto)
}

#[derive(Debug, Serialize)]
pub struct OpenMeshResult {
    pub opened: bool,
    pub app: String,
    pub path: String,
}

#[tauri::command]
pub fn open_mesh_file(input: OpenMeshInput) -> Result<CommandResult<OpenMeshResult>> {
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .map(|path| path.to_path_buf())
        .unwrap_or_else(|| PathBuf::from("."));

    let mesh_path = PathBuf::from(&input.mesh_path);
    let resolved_path = if mesh_path.is_absolute() {
        mesh_path
    } else {
        root.join(&input.mesh_path)
    };

    if !resolved_path.exists() {
        return Ok(CommandResult::err(
            "mesh_not_found",
            "Mesh file not found.",
            Some(resolved_path.to_string_lossy().to_string()),
        ));
    }

    let app = input.app.as_deref().unwrap_or("default");

    let result = match app {
        "blender" => {
            // Build Python import script for GLB/GLTF files
            let file_path_escaped = resolved_path.to_string_lossy().replace('\\', "\\\\").replace('"', "\\\"");
            let import_script = format!(
                "import bpy; bpy.ops.import_scene.gltf(filepath=\"{}\")",
                file_path_escaped
            );

            // Try common Blender paths on macOS
            let blender_exe = "/Applications/Blender.app/Contents/MacOS/Blender";
            let mut opened = false;

            if PathBuf::from(blender_exe).exists() {
                let status = std::process::Command::new(blender_exe)
                    .args(["--python-expr", &import_script])
                    .spawn();
                opened = status.is_ok();
            }

            if !opened {
                // Fallback: try just "blender" in PATH
                let status = std::process::Command::new("blender")
                    .args(["--python-expr", &import_script])
                    .spawn();
                opened = status.is_ok();
            }
            (opened, "blender".to_string())
        }
        _ => {
            // Use system default (open on macOS)
            let status = std::process::Command::new("open")
                .arg(&resolved_path)
                .spawn();
            (status.is_ok(), "default".to_string())
        }
    };

    Ok(CommandResult::ok(OpenMeshResult {
        opened: result.0,
        app: result.1,
        path: resolved_path.to_string_lossy().to_string(),
    }))
}

#[tauri::command]
pub fn db_health_check() -> Result<CommandResult<HealthStatus>> {
    match crate::db::health_check() {
        Ok(_) => Ok(CommandResult::ok(HealthStatus {
            ok: true,
            db_version: None,
            migrations_ok: true,
            message: None,
        })),
        Err(message) => Ok(CommandResult::err(
            "db_health_check_failed",
            "Database health check failed.",
            Some(message),
        )),
    }
}

#[tauri::command]
pub fn scan_repos(root_path: String) -> Result<CommandResult<RepoScanResult>> {
    let repos = scanner::scan_repos(&root_path)?;
    let now = chrono::Utc::now().to_rfc3339();
    let scan_id = format!("scan-{}", now.replace([':', '.'], "-"));
    Ok(CommandResult::ok(RepoScanResult {
        root_path,
        scan_id,
        scanned_at: now,
        repos,
    }))
}

#[tauri::command]
pub fn build_layout(input: BuildLayoutInput) -> Result<CommandResult<WorldLayoutResult>> {
    let layout = layout::build_layout(&input.repos)?;
    Ok(CommandResult::ok(WorldLayoutResult {
        world_state_id: layout.world_state_id,
        seed: layout.seed,
        generated_at: layout.generated_at,
        entities: layout.entities,
    }))
}

#[tauri::command]
pub fn start_agent_run(
    app: tauri::AppHandle,
    repo_path: String,
    auto_approve: Option<bool>,
) -> Result<CommandResult<AgentRunStart>> {
    let auto_approved = auto_approve.unwrap_or(false);
    let run_id = crate::agent::runner::start_run(app, &repo_path, auto_approved)?;
    Ok(CommandResult::ok(AgentRunStart {
        run_id,
        repo_path,
        started_at: chrono::Utc::now().to_rfc3339(),
        auto_approved,
    }))
}

#[tauri::command]
pub fn cancel_agent_run(run_id: String) -> Result<CommandResult<AgentRunCancel>> {
    let status = crate::agent::runner::cancel_run(&run_id)?;
    Ok(CommandResult::ok(AgentRunCancel { run_id, status }))
}

#[tauri::command]
pub fn get_player_progression(
    player_id: String,
) -> Result<CommandResult<db::player::PlayerProgression>> {
    let progression = db::player::get_progression(&player_id)?;
    Ok(CommandResult::ok(progression))
}

#[tauri::command]
pub fn update_player_progression(
    player_id: String,
    patch: ProgressionPatchInput,
) -> Result<CommandResult<db::player::PlayerProgression>> {
    let progression = db::player::update_progression(
        &player_id,
        db::player::ProgressionPatch {
            xp_delta: patch.xp_delta,
            creds_delta: patch.creds_delta,
            class_archetype: patch.class_archetype,
            quest_flags: patch.quest_flags,
            stats: patch.stats,
            deck: patch.deck,
            inventory: patch.inventory,
            skills: patch.skills,
            loadout: patch.loadout,
        },
    )?;
    Ok(CommandResult::ok(progression))
}

#[tauri::command]
pub fn list_active_quests(
    player_id: String,
) -> Result<CommandResult<Vec<db::quest::QuestInstance>>> {
    let quests = db::quest::list_active(&player_id)?;
    Ok(CommandResult::ok(quests))
}

#[tauri::command]
pub fn update_quest_status(
    instance_id: String,
    status: String,
) -> Result<CommandResult<db::quest::QuestInstance>> {
    let quest = db::quest::update_status(&instance_id, &status)?;
    Ok(CommandResult::ok(quest))
}

#[tauri::command]
pub fn save_world_snapshot(
    input: SaveWorldSnapshotInput,
) -> Result<CommandResult<String>> {
    let snapshot_id = db::repo::insert_snapshot(&input.scan_id)?;
    db::repo::insert_city_entities(&snapshot_id, &input.entities)?;
    Ok(CommandResult::ok(snapshot_id.to_string()))
}

#[tauri::command]
pub fn list_agent_events(limit: Option<i64>) -> Result<CommandResult<Vec<db::agent::AgentEventLog>>> {
    let events = db::agent::list_recent_events(limit.unwrap_or(25))?;
    Ok(CommandResult::ok(events))
}

#[tauri::command]
pub fn ping() -> Result<CommandResult<String>> {
    Ok(CommandResult::ok("ok".to_string()))
}

#[tauri::command]
pub async fn generate_image(
    app: tauri::AppHandle,
    input: ImageGenerationArgs,
) -> Result<CommandResult<ImageGenerationResult>> {
    let input = match input.resolve() {
        Ok(input) => input,
        Err(message) => {
            return Ok(CommandResult::err(
                "openai_image_args",
                "Image generation request missing required fields.",
                Some(message),
            ))
        }
    };

    let result = tauri::async_runtime::spawn_blocking(move || generate_image_blocking(input, Some(app)))
        .await
        .map_err(|err| err.to_string())?;

    Ok(result)
}

struct ComfyUIImageInfo {
    filename: String,
    subfolder: String,
    folder_type: String,
    prompt_id: String,
}

fn parse_size(size: &str) -> (u32, u32) {
    let parts: Vec<&str> = size.split('x').collect();
    if parts.len() == 2 {
        if let (Ok(w), Ok(h)) = (parts[0].parse::<u32>(), parts[1].parse::<u32>()) {
            return (w, h);
        }
    }
    (1024, 1024)
}

fn comfyui_host_port() -> (String, u16) {
    let host = std::env::var("COMFYUI_HOST").unwrap_or_else(|_| "100.116.109.96".to_string());
    let port = std::env::var("COMFYUI_PORT")
        .ok()
        .and_then(|value| value.parse::<u16>().ok())
        .unwrap_or(8188);
    (host, port)
}

fn comfyui_agent() -> ureq::Agent {
    use std::time::Duration;

    ureq::AgentBuilder::new()
        .timeout_connect(Duration::from_secs(5))
        .timeout_read(Duration::from_secs(30))
        .timeout_write(Duration::from_secs(30))
        .build()
}

fn run_shell_with_timeout(
    shell_cmd: &str,
    timeout_secs: u64,
) -> std::result::Result<std::process::Output, CommandError> {
    use std::io::Read;
    use std::process::{Command, Stdio};
    use std::time::{Duration, Instant};

    let mut child = Command::new("bash")
        .arg("-c")
        .arg(shell_cmd)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|err| CommandError {
            code: "codex_spawn_error".to_string(),
            message: "Failed to spawn Codex process".to_string(),
            detail: Some(err.to_string()),
        })?;

    let start = Instant::now();
    loop {
        if let Some(status) = child.try_wait().map_err(|err| CommandError {
            code: "codex_wait_error".to_string(),
            message: "Failed while waiting for Codex process.".to_string(),
            detail: Some(err.to_string()),
        })? {
            let mut stdout = Vec::new();
            let mut stderr = Vec::new();
            if let Some(mut out) = child.stdout.take() {
                let _ = out.read_to_end(&mut stdout);
            }
            if let Some(mut err) = child.stderr.take() {
                let _ = err.read_to_end(&mut stderr);
            }
            return Ok(std::process::Output {
                status,
                stdout,
                stderr,
            });
        }

        if start.elapsed() >= Duration::from_secs(timeout_secs) {
            let _ = child.kill();
            let _ = child.wait();
            return Err(CommandError {
                code: "codex_timeout".to_string(),
                message: "Codex execution timed out.".to_string(),
                detail: Some(format!("timeout_secs={}", timeout_secs)),
            });
        }

        std::thread::sleep(Duration::from_millis(200));
    }
}

/// SFW Flux LoRAs for chibi standee generation
const SFW_FLUX_LORAS: &[(&str, f32)] = &[
    ("chibi_v0.0.1.safetensors", 0.7),     // chibi style for Flux
];

/// NSFW Pony LoRAs for Pony Diffusion V6 XL - confirmed filenames from ComfyUI server
const NSFW_PONY_LORAS: &[(&str, f32)] = &[
    ("bride_morningPony.safetensors", 0.8),   // Bride Morning Pony
    ("chibipony32.safetensors", 0.3),          // Chibi Style | Style_mix
];

/// Custom persona LoRAs (reserved for future use)
#[allow(dead_code)]
const CUSTOM_PERSONA_LORAS: &[(&str, &str, f32)] = &[];

/// Build NSFW-enhanced prompt that integrates lewdness WITH the character, not replacing it.
/// Key insight: Pony/SDXL weight tags at the START, then character identity, then NSFW body mods,
/// then preserve the original style/pose/framing instructions.
fn build_nsfw_chibi_prompt(original_prompt: &str, level: &str) -> String {
    // Extract character name (usually first phrase before comma or "rendered as")
    let character_name = original_prompt
        .split(|c| c == ',' || c == '\n')
        .next()
        .unwrap_or("")
        .trim();

    // Check if this is a chibi-style prompt
    let is_chibi = original_prompt.to_lowercase().contains("chibi");
    let is_cyberpunk = original_prompt.to_lowercase().contains("cyberpunk");

    // Quality prefix - always first for Pony
    let quality = "score_9, score_8_up, score_7_up";

    // NSFW body modifications based on level - these REPLACE clothing, not override character
    let (body_tags, pose_tags, expression_tags) = match level {
        "xxnsfw" => (
            // Body: explicit with exaggerated anime proportions
            "nsfw, nude, huge breasts, large areolae, erect nipples, pussy, thick thighs",
            // Pose: sexual but still character-appropriate
            "spread legs, presenting, lewd pose, inviting",
            // Expression: ahegao/pleasure
            "ahegao, tongue out, heart eyes, drooling, blush, orgasm face"
        ),
        "xnsfw" => (
            // Body: explicit nude
            "nsfw, nude, breasts, nipples, pussy visible, curvy body",
            // Pose: suggestive/masturbation
            "spread legs, touching self, hand between legs, lewd pose",
            // Expression: aroused
            "blushing, parted lips, bedroom eyes, seductive expression"
        ),
        _ => (
            // nsfw: artful sensual nude
            "nsfw, nude, breasts, nipples, tasteful nude, soft curves",
            // Pose: sensual but not explicit
            "elegant pose, relaxed, sensual stance",
            // Expression: alluring
            "gentle smile, half-lidded eyes, seductive, alluring"
        ),
    };

    // Style tags to preserve chibi aesthetic even in NSFW
    let style_preserve = if is_chibi {
        "chibi proportions, large head, small body, cute style, stylized anime"
    } else {
        "stylized anime, clean linework"
    };

    // Build the integrated prompt:
    // 1. Quality tags (Pony requires these first)
    // 2. Character identity (name + core description)
    // 3. Style preservation (chibi, cyberpunk, etc)
    // 4. NSFW body modifications
    // 5. NSFW pose
    // 6. NSFW expression
    // 7. Technical requirements from original (silhouette, background, etc)

    // Extract technical requirements (everything after "Background:" or "Avoid:")
    let technical_section = if let Some(bg_idx) = original_prompt.to_lowercase().find("background:") {
        &original_prompt[bg_idx..]
    } else if let Some(avoid_idx) = original_prompt.to_lowercase().find("avoid:") {
        &original_prompt[avoid_idx..]
    } else {
        ""
    };

    // Build the new prompt
    let mut parts = vec![
        quality.to_string(),
        character_name.to_string(),
        style_preserve.to_string(),
    ];

    if is_cyberpunk {
        parts.push("cyberpunk aesthetic, neon accents".to_string());
    }

    parts.push(body_tags.to_string());
    parts.push(pose_tags.to_string());
    parts.push(expression_tags.to_string());

    // Add key visual requirements
    parts.push("clean silhouette, full body, solo character".to_string());

    // Add technical section if found
    if !technical_section.is_empty() {
        parts.push(technical_section.to_string());
    } else {
        // Default technical requirements for standee cutouts
        parts.push("Background: transparent, alpha channel. no background environment, no floor, no ground plane, pristine alpha edges".to_string());
    }

    let result = parts.join(", ");
    eprintln!("[build_nsfw_chibi_prompt] level={}, character={}", level, character_name);
    eprintln!("[build_nsfw_chibi_prompt] result length={}", result.len());

    result
}

/// NSFW chibi negative prompt - targeted anatomical placement fixes per community research
const NSFW_CHIBI_NEGATIVE: &str = "bad anatomy, deformed, mutated, extra limbs, extra fingers, fused fingers, poorly drawn hands, malformed hands, misplaced genitals, vagina on chest, penis on torso, floating dick, random pussy, fused genitals, extra penis, unnatural genital placement, male genitals on female, anatomy error, gross proportions, extra heads, cloned face, low quality, worst quality, blurry, watermark, text, logo, signature, border, background, environment, floor, ground plane, cast shadows, bloom spill, glow bleed outside silhouette, cropped limbs, partial body, extra characters, 3d render, plastic skin";

fn build_comfyui_workflow(
    prompt: &str,
    negative: &str,
    width: u32,
    height: u32,
    seed: u64,
    filename_prefix: &str,
    loras: &[(&str, f32)],
) -> serde_json::Value {
    let mut workflow = serde_json::Map::new();

    // Node 1: UNETLoader
    workflow.insert("1".to_string(), serde_json::json!({
        "class_type": "UNETLoader",
        "inputs": {
            "unet_name": "flux1-schnell.safetensors",
            "weight_dtype": "fp8_e4m3fn"
        }
    }));

    // Node 2: DualCLIPLoader
    workflow.insert("2".to_string(), serde_json::json!({
        "class_type": "DualCLIPLoader",
        "inputs": {
            "clip_name1": "t5xxl_fp16.safetensors",
            "clip_name2": "clip_l.safetensors",
            "type": "flux",
            "device": "default"
        }
    }));

    // Node 3: VAELoader
    workflow.insert("3".to_string(), serde_json::json!({
        "class_type": "VAELoader",
        "inputs": {
            "vae_name": "flux_ae.safetensors"
        }
    }));

    // Add LoRA chain if any (model-only for Flux UNET)
    // LoRAs chain: UNET -> LoRA1 -> LoRA2 -> ... -> final_model
    let mut current_model_node = "1".to_string();
    let mut next_node_id = 100;

    for (lora_name, strength) in loras {
        let node_id = next_node_id.to_string();
        workflow.insert(node_id.clone(), serde_json::json!({
            "class_type": "LoraLoaderModelOnly",
            "inputs": {
                "lora_name": lora_name,
                "strength_model": strength,
                "model": [current_model_node, 0]
            }
        }));
        current_model_node = node_id;
        next_node_id += 1;
    }

    // Node 4: CLIPTextEncode (positive)
    workflow.insert("4".to_string(), serde_json::json!({
        "class_type": "CLIPTextEncode",
        "inputs": {
            "text": prompt,
            "clip": ["2", 0]
        }
    }));

    // Node 9: CLIPTextEncode (negative)
    workflow.insert("9".to_string(), serde_json::json!({
        "class_type": "CLIPTextEncode",
        "inputs": {
            "text": negative,
            "clip": ["2", 0]
        }
    }));

    // Node 5: EmptyLatentImage
    workflow.insert("5".to_string(), serde_json::json!({
        "class_type": "EmptyLatentImage",
        "inputs": {
            "width": width,
            "height": height,
            "batch_size": 1
        }
    }));

    // Node 6: KSampler - use final model from LoRA chain
    workflow.insert("6".to_string(), serde_json::json!({
        "class_type": "KSampler",
        "inputs": {
            "seed": seed,
            "steps": 4,
            "cfg": 1.0,
            "sampler_name": "euler",
            "scheduler": "simple",
            "denoise": 1.0,
            "model": [current_model_node, 0],
            "positive": ["4", 0],
            "negative": ["9", 0],
            "latent_image": ["5", 0]
        }
    }));

    // Node 7: VAEDecode
    workflow.insert("7".to_string(), serde_json::json!({
        "class_type": "VAEDecode",
        "inputs": {
            "samples": ["6", 0],
            "vae": ["3", 0]
        }
    }));

    // Node 8: SaveImage
    workflow.insert("8".to_string(), serde_json::json!({
        "class_type": "SaveImage",
        "inputs": {
            "filename_prefix": filename_prefix,
            "images": ["7", 0]
        }
    }));

    serde_json::Value::Object(workflow)
}

/// Build Pony Diffusion V6 XL / Illustrious XL workflow with checkpoint-based model
/// hq_mode enables: 50 steps, dpmpp_2m_sde sampler, karras scheduler, Illustrious XL
fn build_pony_workflow(
    prompt: &str,
    negative: &str,
    width: u32,
    height: u32,
    seed: u64,
    filename_prefix: &str,
    loras: &[(&str, f32)],
    hq_mode: bool,
) -> serde_json::Value {
    let mut workflow = serde_json::Map::new();

    // Node 1: CheckpointLoaderSimple - HQ uses Illustrious XL, standard uses Pony
    let checkpoint = if hq_mode { "illustriousXL_v01.safetensors" } else { "ponyDiffusionV6XL.safetensors" };
    workflow.insert("1".to_string(), serde_json::json!({
        "class_type": "CheckpointLoaderSimple",
        "inputs": {
            "ckpt_name": checkpoint
        }
    }));

    // Node 2: Clip Skip (set to -2 for Pony)
    workflow.insert("2".to_string(), serde_json::json!({
        "class_type": "CLIPSetLastLayer",
        "inputs": {
            "stop_at_clip_layer": -2,
            "clip": ["1", 1]
        }
    }));

    // Build LoRA chain - each LoRA takes model/clip from previous
    let mut model_source = ("1", 0);  // CheckpointLoader model output
    let mut clip_source = ("2", 0);   // CLIPSetLastLayer output

    for (idx, (lora_name, strength)) in loras.iter().enumerate() {
        let node_id = (10 + idx).to_string();
        workflow.insert(node_id.clone(), serde_json::json!({
            "class_type": "LoraLoader",
            "inputs": {
                "lora_name": lora_name,
                "strength_model": strength,
                "strength_clip": strength,
                "model": [model_source.0, model_source.1],
                "clip": [clip_source.0, clip_source.1]
            }
        }));
        model_source = (Box::leak(node_id.clone().into_boxed_str()), 0);
        clip_source = (Box::leak(node_id.into_boxed_str()), 1);
    }

    // Calculate final node reference based on LoRA count
    // LoRAs use nodes 10, 11, 12, ... so last LoRA is at (10 + loras.len() - 1)
    let last_lora_node = if loras.is_empty() {
        "1".to_string()
    } else {
        (10 + loras.len() - 1).to_string()
    };
    let final_model_node: &str = if loras.is_empty() { "1" } else { Box::leak(last_lora_node.clone().into_boxed_str()) };
    let final_clip_node: &str = if loras.is_empty() { "2" } else { Box::leak(last_lora_node.into_boxed_str()) };

    // Node 3: Positive prompt encoding
    workflow.insert("3".to_string(), serde_json::json!({
        "class_type": "CLIPTextEncode",
        "inputs": {
            "text": prompt,
            "clip": [final_clip_node, 1]
        }
    }));

    // Node 4: Negative prompt encoding
    workflow.insert("4".to_string(), serde_json::json!({
        "class_type": "CLIPTextEncode",
        "inputs": {
            "text": negative,
            "clip": [final_clip_node, 1]
        }
    }));

    // Node 5: Empty latent (832x1216 for portrait)
    workflow.insert("5".to_string(), serde_json::json!({
        "class_type": "EmptyLatentImage",
        "inputs": {
            "width": width,
            "height": height,
            "batch_size": 1
        }
    }));

    // Node 6: KSampler - HQ uses 50 steps + dpmpp_2m_sde + karras for better quality
    let (steps, sampler, scheduler, cfg) = if hq_mode {
        (50, "dpmpp_2m_sde", "karras", 7.0)
    } else {
        (30, "euler_ancestral", "normal", 6.0)
    };
    workflow.insert("6".to_string(), serde_json::json!({
        "class_type": "KSampler",
        "inputs": {
            "seed": seed,
            "steps": steps,
            "cfg": cfg,
            "sampler_name": sampler,
            "scheduler": scheduler,
            "denoise": 1.0,
            "model": [final_model_node, 0],
            "positive": ["3", 0],
            "negative": ["4", 0],
            "latent_image": ["5", 0]
        }
    }));

    // Node 7: VAE Decode
    workflow.insert("7".to_string(), serde_json::json!({
        "class_type": "VAEDecode",
        "inputs": {
            "samples": ["6", 0],
            "vae": ["1", 2]
        }
    }));

    // Node 8: Save Image
    workflow.insert("8".to_string(), serde_json::json!({
        "class_type": "SaveImage",
        "inputs": {
            "filename_prefix": filename_prefix,
            "images": ["7", 0]
        }
    }));

    serde_json::Value::Object(workflow)
}

fn comfyui_queue_prompt(
    workflow: serde_json::Value,
    host: &str,
    port: u16,
) -> std::result::Result<String, CommandError> {
    let url = format!("http://{}:{}/prompt", host, port);
    let response = comfyui_agent()
        .post(&url)
        .set("Content-Type", "application/json")
        .send_json(serde_json::json!({ "prompt": workflow }));

    let response = match response {
        Ok(resp) => resp,
        Err(ureq::Error::Status(status, resp)) => {
            let message = resp.into_string().unwrap_or_default();
            return Err(CommandError {
                code: "comfyui_queue_failed".to_string(),
                message: format!("ComfyUI prompt queue failed ({status})."),
                detail: Some(message),
            });
        }
        Err(ureq::Error::Transport(err)) => {
            return Err(CommandError {
                code: "comfyui_queue_transport".to_string(),
                message: "ComfyUI prompt queue failed (transport error).".to_string(),
                detail: Some(err.to_string()),
            });
        }
    };

    let payload: serde_json::Value = response
        .into_json()
        .unwrap_or_else(|_| serde_json::json!({}));
    payload["prompt_id"]
        .as_str()
        .map(|s| s.to_string())
        .ok_or_else(|| CommandError {
            code: "comfyui_queue_missing".to_string(),
            message: "ComfyUI response missing prompt_id.".to_string(),
            detail: Some(payload.to_string()),
        })
}

fn comfyui_wait_for_output(
    prompt_id: &str,
    host: &str,
    port: u16,
    timeout_secs: u64,
) -> std::result::Result<ComfyUIImageInfo, CommandError> {
    let url = format!("http://{}:{}/history/{}", host, port, prompt_id);
    let start = std::time::Instant::now();
    let agent = comfyui_agent();

    while start.elapsed().as_secs() < timeout_secs {
        let response = agent.get(&url).call();
        let response = match response {
            Ok(resp) => resp,
            Err(ureq::Error::Status(status, resp)) => {
                let message = resp.into_string().unwrap_or_default();
                return Err(CommandError {
                    code: "comfyui_history_failed".to_string(),
                    message: format!("ComfyUI history failed ({status})."),
                    detail: Some(message),
                });
            }
            Err(ureq::Error::Transport(err)) => {
                return Err(CommandError {
                    code: "comfyui_history_transport".to_string(),
                    message: "ComfyUI history failed (transport error).".to_string(),
                    detail: Some(err.to_string()),
                });
            }
        };

        let payload: serde_json::Value = response
            .into_json()
            .unwrap_or_else(|_| serde_json::json!({}));
        if let Some(entry) = payload.get(prompt_id) {
            if let Some(outputs) = entry.get("outputs") {
                if let Some(outputs_obj) = outputs.as_object() {
                    for output in outputs_obj.values() {
                        if let Some(images) = output.get("images").and_then(|v| v.as_array()) {
                            if let Some(first) = images.first() {
                                let filename = first["filename"].as_str().unwrap_or_default();
                                if !filename.is_empty() {
                                    return Ok(ComfyUIImageInfo {
                                        filename: filename.to_string(),
                                        subfolder: first["subfolder"].as_str().unwrap_or("").to_string(),
                                        folder_type: first["type"].as_str().unwrap_or("output").to_string(),
                                        prompt_id: prompt_id.to_string(),
                                    });
                                }
                            }
                        }
                    }
                }
            }
        }

        std::thread::sleep(std::time::Duration::from_secs(1));
    }

    Err(CommandError {
        code: "comfyui_timeout".to_string(),
        message: "ComfyUI generation timed out.".to_string(),
        detail: Some(prompt_id.to_string()),
    })
}

fn comfyui_fetch_image(
    info: &ComfyUIImageInfo,
    host: &str,
    port: u16,
) -> std::result::Result<Vec<u8>, CommandError> {
    let params = format!(
        "filename={}&subfolder={}&type={}",
        urlencoding::encode(&info.filename),
        urlencoding::encode(&info.subfolder),
        urlencoding::encode(&info.folder_type),
    );
    let url = format!("http://{}:{}/view?{}", host, port, params);
    let response = comfyui_agent().get(&url).call();
    let response = match response {
        Ok(resp) => resp,
        Err(ureq::Error::Status(status, resp)) => {
            let message = resp.into_string().unwrap_or_default();
            return Err(CommandError {
                code: "comfyui_download_failed".to_string(),
                message: format!("ComfyUI image download failed ({status})."),
                detail: Some(message),
            });
        }
        Err(ureq::Error::Transport(err)) => {
            return Err(CommandError {
                code: "comfyui_download_transport".to_string(),
                message: "ComfyUI image download failed (transport error).".to_string(),
                detail: Some(err.to_string()),
            });
        }
    };

    let mut reader = response.into_reader();
    let mut buffer = Vec::new();
    if let Err(err) = std::io::Read::read_to_end(&mut reader, &mut buffer) {
        return Err(CommandError {
            code: "comfyui_download_read".to_string(),
            message: "Failed to read ComfyUI image bytes.".to_string(),
            detail: Some(err.to_string()),
        });
    }
    Ok(buffer)
}

fn generate_image_blocking(input: ImageGenerationInput, app: Option<tauri::AppHandle>) -> CommandResult<ImageGenerationResult> {
    use tauri::Manager;

    let run_id = input.run_id.clone().unwrap_or_else(|| format!("img-{}", chrono::Utc::now().timestamp_millis()));

    let emit_progress = |status: &str, progress: u8, partial_image: Option<&str>| {
        if let Some(ref app_handle) = app {
            let event = ImageProgressEvent {
                run_id: run_id.clone(),
                status: status.to_string(),
                progress,
                partial_image_base64: partial_image.map(|s| s.to_string()),
                partial_index: None,
            };
            let _ = app_handle.emit_all("image-progress", event);
        }
    };

    emit_progress("starting", 0, None);

    if input.backend == "comfyui" {
        emit_progress("generating", 10, None);

        let (host, port) = comfyui_host_port();
        let (width, height) = parse_size(&input.size);
        let repo_root = resolve_repo_root();
        let image_dir = repo_root.join("assets/generated/images");
        let metadata_dir = repo_root.join("assets/generated/metadata");
        if let Err(err) = fs::create_dir_all(&image_dir) {
            return CommandResult::err(
                "comfyui_image_write",
                "Failed to create output directory.",
                Some(err.to_string()),
            );
        }
        if let Err(err) = fs::create_dir_all(&metadata_dir) {
            return CommandResult::err(
                "comfyui_image_write",
                "Failed to create metadata directory.",
                Some(err.to_string()),
            );
        }

        let file_run_id = run_id.clone();
        let image_count = input.n.unwrap_or(4).min(4).max(1) as usize;
        let mut generated_images: Vec<GeneratedImageInfo> = Vec::new();
        let negative_prompt = "text, watermark";
        let timestamp = chrono::Utc::now().to_rfc3339();

        // Determine model and parameters based on naughty_mode
        let naughty_mode = input.naughty_mode.unwrap_or(false);
        let model_name = if naughty_mode {
            "ponyDiffusionV6XL"
        } else {
            "flux1-schnell"
        };

        // Override dimensions for NSFW Pony workflow (portrait chibi optimal)
        let (workflow_width, workflow_height) = if naughty_mode {
            (832, 1216)
        } else {
            (width, height)
        };

        // Inject NSFW tags for Pony model if needed - use smart integration
        let enhanced_prompt = if naughty_mode {
            build_nsfw_chibi_prompt(&input.prompt, "nsfw")
        } else {
            input.prompt.clone()
        };

        for idx in 0..image_count {
            // Use truly random seed for each image in batch
            let seed = {
                let uuid_bytes = uuid::Uuid::new_v4().as_u128();
                (uuid_bytes as u64) ^ ((uuid_bytes >> 64) as u64)
            };
            eprintln!("[generate_image] Batch idx={}/{} using seed={}", idx, image_count, seed);
            let filename_prefix = format!("cipherphall_{}_{}", file_run_id, idx);

            let workflow = if naughty_mode {
                // Use Pony workflow for NSFW
                build_pony_workflow(
                    &enhanced_prompt,
                    NSFW_CHIBI_NEGATIVE,
                    workflow_width,
                    workflow_height,
                    seed,
                    &filename_prefix,
                    NSFW_PONY_LORAS,
                    false, // No HQ mode in batch generate
                )
            } else {
                // Use Flux workflow for SFW with chibi LoRA
                build_comfyui_workflow(
                    &input.prompt,
                    negative_prompt,
                    workflow_width,
                    workflow_height,
                    seed,
                    &filename_prefix,
                    SFW_FLUX_LORAS,
                )
            };
            let prompt_id = match comfyui_queue_prompt(workflow, &host, port) {
                Ok(id) => id,
                Err(err) => return CommandResult::err(&err.code, &err.message, err.detail),
            };
            let info = match comfyui_wait_for_output(&prompt_id, &host, port, 900) {
                Ok(result) => result,
                Err(err) => return CommandResult::err(&err.code, &err.message, err.detail),
            };
            let bytes = match comfyui_fetch_image(&info, &host, port) {
                Ok(data) => data,
                Err(err) => return CommandResult::err(&err.code, &err.message, err.detail),
            };

            let image_filename = if image_count > 1 {
                format!("{file_run_id}_{idx}.png")
            } else {
                format!("{file_run_id}.png")
            };
            let image_path = image_dir.join(&image_filename);
            if let Err(err) = fs::write(&image_path, &bytes) {
                return CommandResult::err(
                    "comfyui_image_write",
                    &format!("Failed to write image file for image {idx}."),
                    Some(err.to_string()),
                );
            }
            if let Err(err) = remove_solid_background(&repo_root, &image_path) {
                return CommandResult::err(&err.code, &err.message, err.detail);
            }

            let bytes = match fs::read(&image_path) {
                Ok(updated) => updated,
                Err(err) => {
                    return CommandResult::err(
                        "comfyui_image_read",
                        "Failed to read processed image file.",
                        Some(err.to_string()),
                    )
                }
            };

            let metadata_filename = if image_count > 1 {
                format!("{file_run_id}_{idx}.json")
            } else {
                format!("{file_run_id}.json")
            };
            let metadata_path = metadata_dir.join(&metadata_filename);

            // Determine sampler settings based on naughty_mode
            let (steps, sampler_name, scheduler, cfg) = if naughty_mode {
                (30, "euler_ancestral", "normal", 6.0)
            } else {
                (4, "euler", "simple", 1.0)
            };

            let mut metadata = serde_json::json!({
                "id": file_run_id,
                "index": idx,
                "prompt": if naughty_mode { enhanced_prompt.clone() } else { input.prompt.clone() },
                "negative_prompt": if naughty_mode { NSFW_CHIBI_NEGATIVE } else { negative_prompt },
                "model": model_name,
                "backend": "comfyui",
                "size": input.size,
                "quality": input.quality,
                "background": input.background,
                "output_format": "png",
                "request_id": info.prompt_id,
                "created_at": timestamp,
                "image_count": image_count,
                "seed": seed,
                "sampler": {
                    "steps": steps,
                    "cfg": cfg,
                    "sampler_name": sampler_name,
                    "scheduler": scheduler,
                    "denoise": 1.0
                },
                "resolution": {
                    "width": workflow_width,
                    "height": workflow_height
                }
            });

            // Add LoRA information to metadata if naughty_mode was used
            if naughty_mode {
                let lora_info: Vec<serde_json::Value> = NSFW_PONY_LORAS.iter().map(|(name, strength)| {
                    serde_json::json!({
                        "name": name,
                        "strength_model": strength,
                        "strength_clip": strength
                    })
                }).collect();
                metadata["loras"] = serde_json::json!(lora_info);
                metadata["naughty_mode"] = serde_json::json!(true);
                metadata["checkpoint"] = serde_json::json!("ponyDiffusionV6XL.safetensors");
            } else {
                metadata["unet"] = serde_json::json!("flux1-schnell.safetensors");
                metadata["clip"] = serde_json::json!({
                    "clip_name1": "t5xxl_fp16.safetensors",
                    "clip_name2": "clip_l.safetensors",
                    "type": "flux"
                });
                metadata["vae"] = serde_json::json!("flux_ae.safetensors");
            }
            if let Ok(serialized) = serde_json::to_string_pretty(&metadata) {
                let _ = fs::write(&metadata_path, serialized);
            }

            let relative_image_path = format!("assets/generated/images/{image_filename}");
            let relative_metadata_path = format!("assets/generated/metadata/{metadata_filename}");
            let image_base64 = base64::engine::general_purpose::STANDARD.encode(&bytes);

            generated_images.push(GeneratedImageInfo {
                index: idx as u32,
                image_base64,
                image_path: relative_image_path,
                metadata_path: relative_metadata_path,
                request_id: Some(info.prompt_id.clone()),
                revised_prompt: None,
            });
        }

        emit_progress("completed", 100, None);

        let primary = match generated_images.first() {
            Some(entry) => entry.clone(),
            None => {
                return CommandResult::err(
                    "comfyui_no_images",
                    "ComfyUI returned no images.",
                    None,
                )
            }
        };
        let images = Some(generated_images);

        return CommandResult::ok(ImageGenerationResult {
            image_base64: primary.image_base64,
            revised_prompt: None,
            request_id: primary.request_id,
            image_path: primary.image_path,
            metadata_path: primary.metadata_path,
            images,
            multiview_images: None,
            multiview_base64: None,
            multiview_revised_prompt: None,
            multiview_request_id: None,
            multiview_path: None,
            multiview_metadata_path: None,
            multiview_error: None,
            cost: None,
        });
    }

    // =========================================================================
    // Gemini backend
    // =========================================================================
    if input.backend == "gemini" {
        emit_progress("generating", 10, None);

        let gemini_api_key = match std::env::var("GEMINI_API_KEY") {
            Ok(value) => value,
            Err(_) => {
                return CommandResult::err(
                    "gemini_api_key_missing",
                    "GEMINI_API_KEY not set in environment.",
                    None,
                )
            }
        };

        let repo_root = resolve_repo_root();
        let image_dir = repo_root.join("assets/generated/images");
        let metadata_dir = repo_root.join("assets/generated/metadata");
        if let Err(err) = fs::create_dir_all(&image_dir) {
            return CommandResult::err(
                "gemini_image_write",
                "Failed to create output directory.",
                Some(err.to_string()),
            );
        }
        if let Err(err) = fs::create_dir_all(&metadata_dir) {
            return CommandResult::err(
                "gemini_image_write",
                "Failed to create metadata directory.",
                Some(err.to_string()),
            );
        }

        // Build Gemini API request
        // API endpoint: https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent
        let model = "gemini-2.0-flash-exp";
        let api_url = format!(
            "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent?key={}",
            model, gemini_api_key
        );

        let n_value = input.n.unwrap_or(4).min(4).max(1);
        println!("[generate_image] Requesting {} images from Gemini", n_value);

        // Gemini uses a different request format for image generation
        let request_body = serde_json::json!({
            "contents": [{
                "parts": [{
                    "text": format!("Generate an image: {}", input.prompt)
                }]
            }],
            "generationConfig": {
                "responseModalities": ["TEXT", "IMAGE"]
            }
        });

        let timestamp = chrono::Utc::now().to_rfc3339();
        let file_run_id = input.run_id.clone().unwrap_or_else(|| format!("img-{}", chrono::Utc::now().timestamp_millis()));
        let output_format = input.output_format.clone();

        let mut generated_images: Vec<GeneratedImageInfo> = Vec::new();

        // Make n requests to Gemini (it generates 1 image per request)
        for idx in 0..n_value {
            emit_progress("generating", (10 + (idx as u8 * 60 / n_value as u8)).min(70), None);

            let response = ureq::post(&api_url)
                .set("Content-Type", "application/json")
                .send_json(&request_body);

            let response = match response {
                Ok(resp) => resp,
                Err(ureq::Error::Status(status, resp)) => {
                    let message = resp.into_string().unwrap_or_else(|_| "Gemini image generation failed.".to_string());
                    // If first image fails, return error. Otherwise continue with what we have.
                    if idx == 0 {
                        return CommandResult::err(
                            "gemini_image_failed",
                            &format!("Gemini image generation failed ({status})."),
                            Some(message),
                        );
                    }
                    println!("[generate_image] Gemini image {} failed: {}", idx, message);
                    continue;
                }
                Err(ureq::Error::Transport(err)) => {
                    if idx == 0 {
                        return CommandResult::err(
                            "gemini_image_transport",
                            "Gemini image generation failed (transport error).",
                            Some(err.to_string()),
                        );
                    }
                    println!("[generate_image] Gemini transport error for image {}: {}", idx, err);
                    continue;
                }
            };

            let payload: serde_json::Value = response
                .into_json()
                .unwrap_or_else(|_| serde_json::json!({}));

            // Extract image from Gemini response
            // Response format: { "candidates": [{ "content": { "parts": [{ "inlineData": { "mimeType": "image/png", "data": "base64..." } }] } }] }
            let image_base64 = payload["candidates"]
                .get(0)
                .and_then(|c| c["content"]["parts"].as_array())
                .and_then(|parts| {
                    parts.iter().find_map(|part| {
                        part["inlineData"]["data"].as_str().map(|s| s.to_string())
                    })
                });

            let image_base64 = match image_base64 {
                Some(data) if !data.is_empty() => data,
                _ => {
                    if idx == 0 {
                        return CommandResult::err(
                            "gemini_image_missing",
                            "Gemini image generation returned no image payload.",
                            Some(payload.to_string()),
                        );
                    }
                    println!("[generate_image] Gemini returned no image for index {}", idx);
                    continue;
                }
            };

            // Save image file
            let image_filename = if n_value > 1 {
                format!("{file_run_id}_{idx}.{output_format}")
            } else {
                format!("{file_run_id}.{output_format}")
            };
            let image_path = image_dir.join(&image_filename);

            let bytes = match base64::engine::general_purpose::STANDARD.decode(&image_base64) {
                Ok(bytes) => bytes,
                Err(err) => {
                    println!("[generate_image] Failed to decode Gemini image {}: {}", idx, err);
                    continue;
                }
            };
            if let Err(err) = fs::write(&image_path, &bytes) {
                println!("[generate_image] Failed to write Gemini image {}: {}", idx, err);
                continue;
            }

            // Save metadata
            let metadata_filename = if n_value > 1 {
                format!("{file_run_id}_{idx}.json")
            } else {
                format!("{file_run_id}.json")
            };
            let metadata_path = metadata_dir.join(&metadata_filename);
            let metadata = serde_json::json!({
                "id": file_run_id,
                "index": idx,
                "prompt": input.prompt,
                "model": model,
                "backend": "gemini",
                "size": input.size,
                "quality": input.quality,
                "background": input.background,
                "output_format": input.output_format,
                "created_at": timestamp,
                "generation_config": {
                    "responseModalities": ["TEXT", "IMAGE"]
                },
                "image_count": n_value,
            });
            let _ = fs::write(&metadata_path, serde_json::to_string_pretty(&metadata).unwrap_or_default());

            let relative_image_path = format!("assets/generated/images/{image_filename}");
            let relative_metadata_path = format!("assets/generated/metadata/{metadata_filename}");

            generated_images.push(GeneratedImageInfo {
                index: idx as u32,
                image_base64: image_base64.clone(),
                image_path: relative_image_path,
                metadata_path: relative_metadata_path,
                request_id: None,
                revised_prompt: None,
            });
        }

        if generated_images.is_empty() {
            return CommandResult::err(
                "gemini_image_none",
                "No images were successfully generated by Gemini.",
                None,
            );
        }

        emit_progress("complete", 100, None);

        let primary = &generated_images[0];
        let images = if generated_images.len() > 1 {
            Some(generated_images.clone())
        } else {
            None
        };

        return CommandResult::ok(ImageGenerationResult {
            image_base64: primary.image_base64.clone(),
            revised_prompt: None,
            request_id: None,
            image_path: primary.image_path.clone(),
            metadata_path: primary.metadata_path.clone(),
            images,
            multiview_images: None,
            multiview_base64: None,
            multiview_revised_prompt: None,
            multiview_request_id: None,
            multiview_path: None,
            multiview_metadata_path: None,
            multiview_error: None,
            cost: None,
        });
    }

    // =========================================================================
    // OpenAI backend (default)
    // =========================================================================
    let api_key = match std::env::var("OPENAI_API_KEY") {
        Ok(value) => value,
        Err(_) => {
            return CommandResult::err(
                "openai_api_key_missing",
                "OPENAI_API_KEY not set in environment.",
                None,
            )
        }
    };

    let build_request_body = |prompt: &str| {
        let mut request_body = serde_json::Map::new();
        request_body.insert(
            "model".to_string(),
            serde_json::Value::String("gpt-image-1.5".to_string()),
        );
        request_body.insert(
            "prompt".to_string(),
            serde_json::Value::String(prompt.to_string()),
        );
        // Use n from input, default to 4 for candidate selection
        let n_value = input.n.unwrap_or(4).min(4).max(1);
        println!("[generate_image] Requesting {} images from OpenAI", n_value);
        request_body.insert(
            "n".to_string(),
            serde_json::Value::Number(serde_json::Number::from(n_value)),
        );
        request_body.insert(
            "size".to_string(),
            serde_json::Value::String(input.size.clone()),
        );
        request_body.insert(
            "quality".to_string(),
            serde_json::Value::String(input.quality.clone()),
        );
        request_body.insert(
            "background".to_string(),
            serde_json::Value::String(input.background.clone()),
        );
        request_body.insert(
            "output_format".to_string(),
            serde_json::Value::String(input.output_format.clone()),
        );
        if let Some(output_compression) = input.output_compression {
            request_body.insert(
                "output_compression".to_string(),
                serde_json::Value::Number(serde_json::Number::from(output_compression)),
            );
        }
        request_body
    };

    emit_progress("generating", 10, None);

    // Struct to hold all images from a single request
    struct OpenAIImageResponse {
        images: Vec<(String, Option<String>)>, // (base64, revised_prompt) pairs
        request_id: Option<String>,
    }

    let request_openai_images =
        |prompt: &str| -> std::result::Result<OpenAIImageResponse, CommandError> {
            let response = ureq::post("https://api.openai.com/v1/images/generations")
                .set("Authorization", &format!("Bearer {}", api_key))
                .set("Content-Type", "application/json")
                .send_json(build_request_body(prompt));

            let response = match response {
                Ok(resp) => resp,
                Err(ureq::Error::Status(status, resp)) => {
                    let message = resp
                        .into_string()
                        .unwrap_or_else(|_| "OpenAI image generation failed.".to_string());
                    return Err(CommandError {
                        code: "openai_image_failed".to_string(),
                        message: format!("OpenAI image generation failed ({status})."),
                        detail: Some(message),
                    });
                }
                Err(ureq::Error::Transport(err)) => {
                    return Err(CommandError {
                        code: "openai_image_transport".to_string(),
                        message: "OpenAI image generation failed (transport error).".to_string(),
                        detail: Some(err.to_string()),
                    });
                }
            };

            let request_id = response.header("x-request-id").map(|value| value.to_string());
            let payload: serde_json::Value = response
                .into_json()
                .unwrap_or_else(|_| serde_json::json!({}));

            // Extract all images from the data array
            let data_array = payload["data"].as_array();
            let images: Vec<(String, Option<String>)> = match data_array {
                Some(arr) => arr
                    .iter()
                    .map(|item| {
                        let base64 = item["b64_json"].as_str().unwrap_or_default().to_string();
                        let revised = item["revised_prompt"].as_str().map(|s| s.to_string());
                        (base64, revised)
                    })
                    .filter(|(b64, _)| !b64.is_empty())
                    .collect(),
                None => vec![],
            };

            if images.is_empty() {
                return Err(CommandError {
                    code: "openai_image_missing".to_string(),
                    message: "OpenAI image generation returned no image payload.".to_string(),
                    detail: Some(payload.to_string()),
                });
            }

            Ok(OpenAIImageResponse { images, request_id })
        };

    let openai_response = match request_openai_images(&input.prompt) {
        Ok(result) => result,
        Err(err) => {
            return CommandResult::err(&err.code, &err.message, err.detail);
        }
    };

    // For backwards compatibility, use first image as primary
    let (image_base64, revised_prompt) = openai_response.images[0].clone();
    let request_id = openai_response.request_id.clone();

    emit_progress("processing", 70, None);

    let timestamp = chrono::Utc::now().to_rfc3339();
    let file_run_id = input.run_id.clone().unwrap_or_else(|| format!("img-{}", chrono::Utc::now().timestamp_millis()));
    let output_format = input.output_format.clone();
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .map(|path| path.to_path_buf())
        .unwrap_or_else(|| PathBuf::from("."));
    let image_dir = root.join("assets").join("generated").join("images");
    let metadata_dir = root.join("assets").join("generated").join("metadata");
    if let Err(err) = fs::create_dir_all(&image_dir) {
        return CommandResult::err(
            "openai_image_write",
            "Failed to create output directory.",
            Some(err.to_string()),
        );
    }
    if let Err(err) = fs::create_dir_all(&metadata_dir) {
        return CommandResult::err(
            "openai_image_write",
            "Failed to create metadata directory.",
            Some(err.to_string()),
        );
    }

    emit_progress("saving", 85, None);

    // Save all generated images
    let mut generated_images: Vec<GeneratedImageInfo> = Vec::new();
    let image_count = openai_response.images.len() as u32;
    println!("[generate_image] OpenAI returned {} images", image_count);

    for (idx, (img_base64, img_revised_prompt)) in openai_response.images.iter().enumerate() {
        // Use index suffix for multiple images (e.g., run-id_0.png, run-id_1.png)
        let image_filename = if image_count > 1 {
            format!("{file_run_id}_{idx}.{output_format}")
        } else {
            format!("{file_run_id}.{output_format}")
        };
        let image_path = image_dir.join(&image_filename);

        let bytes = match base64::engine::general_purpose::STANDARD.decode(img_base64) {
            Ok(bytes) => bytes,
            Err(err) => {
                return CommandResult::err(
                    "openai_image_decode",
                    &format!("Failed to decode image payload for image {idx}."),
                    Some(err.to_string()),
                )
            }
        };
        if let Err(err) = fs::write(&image_path, &bytes) {
            return CommandResult::err(
                "openai_image_write",
                &format!("Failed to write image file for image {idx}."),
                Some(err.to_string()),
            );
        }

        // Save metadata for each image
        let metadata_filename = if image_count > 1 {
            format!("{file_run_id}_{idx}.json")
        } else {
            format!("{file_run_id}.json")
        };
        let metadata_path = metadata_dir.join(&metadata_filename);
        let metadata = serde_json::json!({
            "id": file_run_id,
            "index": idx,
            "prompt": input.prompt,
            "model": "gpt-image-1.5",
            "backend": "openai",
            "size": input.size,
            "quality": input.quality,
            "background": input.background,
            "output_format": input.output_format,
            "output_compression": input.output_compression,
            "request_id": openai_response.request_id,
            "revised_prompt": img_revised_prompt,
            "created_at": timestamp,
            "image_count": image_count,
        });
        let serialized = match serde_json::to_string_pretty(&metadata) {
            Ok(value) => value,
            Err(err) => {
                return CommandResult::err(
                    "openai_image_write",
                    &format!("Failed to serialize metadata for image {idx}."),
                    Some(err.to_string()),
                )
            }
        };
        if let Err(err) = fs::write(&metadata_path, serialized) {
            return CommandResult::err(
                "openai_image_write",
                &format!("Failed to write metadata file for image {idx}."),
                Some(err.to_string()),
            );
        }

        let relative_image_path = format!("assets/generated/images/{image_filename}");
        let relative_metadata_path = format!("assets/generated/metadata/{metadata_filename}");

        generated_images.push(GeneratedImageInfo {
            index: idx as u32,
            image_base64: img_base64.clone(),
            image_path: relative_image_path,
            metadata_path: relative_metadata_path,
            request_id: openai_response.request_id.clone(),
            revised_prompt: img_revised_prompt.clone(),
        });
    }

    emit_progress("completed", 100, None);

    // Use the first image as the primary for backwards compatibility
    let primary = &generated_images[0];
    let relative_image_path = primary.image_path.clone();
    let relative_metadata_path = primary.metadata_path.clone();

    // Calculate cost for all images generated
    let cost = ImageCostInfo {
        usd_cost: calculate_openai_image_cost(&input.size, &input.quality, image_count),
        size: input.size.clone(),
        quality: input.quality.clone(),
        model: "gpt-image-1.5".to_string(),
        image_count,
    };

    // Always include images array so frontend can show candidate navigation
    let images = Some(generated_images);

    CommandResult::ok(ImageGenerationResult {
        image_base64,
        revised_prompt,
        request_id,
        image_path: relative_image_path,
        metadata_path: relative_metadata_path,
        images,
        multiview_images: None,
        multiview_base64: None,
        multiview_revised_prompt: None,
        multiview_request_id: None,
        multiview_path: None,
        multiview_metadata_path: None,
        multiview_error: None,
        cost: Some(cost),
    })
}

#[tauri::command]
pub fn tripo_get_balance() -> Result<CommandResult<TripoBalanceResult>> {
    let api_key = match tripo_api_key() {
        Ok(key) => key,
        Err(err) => {
            return Ok(CommandResult::err(&err.code, &err.message, err.detail));
        }
    };

    let response = tripo_authorize(
        ureq::get(&format!("{TRIPO_API_BASE}/user/balance")),
        &api_key,
    )
    .call();

    let response = match response {
        Ok(resp) => resp,
        Err(ureq::Error::Status(status, resp)) => {
            let message = resp
                .into_string()
                .unwrap_or_else(|_| "Tripo balance request failed.".to_string());
            return Ok(CommandResult::err(
                "tripo_balance_failed",
                &format!("Tripo balance request failed ({status})."),
                Some(message),
            ));
        }
        Err(ureq::Error::Transport(err)) => {
            return Ok(CommandResult::err(
                "tripo_balance_transport",
                "Tripo balance request failed (transport error).",
                Some(err.to_string()),
            ));
        }
    };

    let payload: serde_json::Value =
        response.into_json().unwrap_or_else(|_| serde_json::json!({}));
    let balance = extract_tripo_balance(&payload);

    Ok(CommandResult::ok(TripoBalanceResult {
        balance,
        raw: payload,
    }))
}

/// Check the status of a Tripo task by ID
#[tauri::command]
pub fn tripo_check_task(task_id: String) -> Result<CommandResult<TripoTaskStatusResult>> {
    let api_key = match tripo_api_key() {
        Ok(key) => key,
        Err(err) => {
            return Ok(CommandResult::err(&err.code, &err.message, err.detail));
        }
    };

    let status_url = format!("{TRIPO_API_BASE}/task/{task_id}");
    let response = tripo_authorize(ureq::get(&status_url), &api_key).call();

    match response {
        Ok(resp) => {
            let payload: serde_json::Value =
                resp.into_json().unwrap_or_else(|_| serde_json::json!({}));

            let status = extract_tripo_status(&payload).unwrap_or_else(|| "unknown".to_string());
            let progress = extract_tripo_progress(&payload).unwrap_or(0);
            let model_url = extract_tripo_model_url(&payload);

            // Check for error in payload
            let error = payload.get("error")
                .or_else(|| payload.get("data").and_then(|d| d.get("error")))
                .and_then(|e| e.as_str())
                .map(|s| s.to_string());

            Ok(CommandResult::ok(TripoTaskStatusResult {
                task_id,
                status,
                progress,
                model_url,
                error,
            }))
        }
        Err(ureq::Error::Status(status, resp)) => {
            let message = resp
                .into_string()
                .unwrap_or_else(|_| "Tripo task status check failed.".to_string());
            Ok(CommandResult::err(
                "tripo_task_status_failed",
                &format!("Tripo task status check failed ({status})."),
                Some(message),
            ))
        }
        Err(ureq::Error::Transport(err)) => {
            Ok(CommandResult::err(
                "tripo_task_status_transport",
                "Tripo task status check failed (transport error).",
                Some(err.to_string()),
            ))
        }
    }
}

#[tauri::command]
pub async fn generate_mesh_stub(
    _app: tauri::AppHandle,
    input: MeshGenerationInput,
) -> Result<CommandResult<MeshGenerationResult>> {
    let backend = input.backend.clone();
    let (mesh_path, metadata_path) = generate_mesh_files(&input)
        .map_err(|err| err.to_string())?;

    Ok(CommandResult::ok(MeshGenerationResult {
        backend,
        mesh_path,
        metadata_path,
        cost: None, // Stub mesh has no cost
        tripo_task_id: None,
    }))
}

pub fn generate_mesh_stub_internal(
    input: MeshGenerationInput,
) -> std::result::Result<MeshGenerationResultInternal, String> {
    let (mesh_path, metadata_path) = generate_mesh_files(&input)?;
    Ok(MeshGenerationResultInternal {
        mesh_path,
        metadata_path,
        cost: None,
        tripo_task_id: None,
    })
}

fn generate_mesh_files(input: &MeshGenerationInput) -> std::result::Result<(String, String), String> {
    let root = repo_root();
    if should_use_standee_mesh(input, &root) {
        return generate_standee_mesh_files(input, &root);
    }
    generate_stub_mesh_files(input, &root)
}

fn repo_root() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .map(|path| path.to_path_buf())
        .unwrap_or_else(|| PathBuf::from("."))
}

fn resolve_image_path(image_path: &str, root: &PathBuf) -> PathBuf {
    let raw = PathBuf::from(image_path);
    if raw.is_absolute() {
        raw
    } else {
        root.join(raw)
    }
}

fn should_use_standee_mesh(input: &MeshGenerationInput, root: &PathBuf) -> bool {
    let backend = input.backend.as_str();
    let backend_is_standee = matches!(
        backend,
        "standee" | "standee_cutout" | "standee_mesh" | "standee_batch" | "cardboard"
    );
    if backend_is_standee {
        return true;
    }
    let image_path = resolve_image_path(&input.image_path, root);
    image_path.starts_with(root.join("assets").join("standees"))
}

fn generate_stub_mesh_files(
    input: &MeshGenerationInput,
    root: &PathBuf,
) -> std::result::Result<(String, String), String> {

    let mesh_dir = root
        .join("assets")
        .join("generated")
        .join("meshes")
        .join(&input.run_id)
        .join(&input.backend);
    let metadata_dir = root.join("assets").join("generated").join("metadata");
    fs::create_dir_all(&mesh_dir).map_err(|err| err.to_string())?;
    fs::create_dir_all(&metadata_dir).map_err(|err| err.to_string())?;

    let mesh_filename = "raw.obj";
    let mesh_path = mesh_dir.join(mesh_filename);
    let stub_obj = format!(
        "# Stub mesh for {}\n# backend={}\n# image_path={}\n\
v -0.5 0 0.5\n\
v 0.5 0 0.5\n\
v 0.5 1 0.5\n\
v -0.5 1 0.5\n\
v -0.5 0 -0.5\n\
v 0.5 0 -0.5\n\
v 0.5 1 -0.5\n\
v -0.5 1 -0.5\n\
f 1 2 3 4\n\
f 5 6 7 8\n\
f 1 5 8 4\n\
f 2 6 7 3\n\
f 4 3 7 8\n\
f 1 2 6 5\n",
        input.run_id, input.backend, input.image_path
    );
    fs::write(&mesh_path, stub_obj).map_err(|err| err.to_string())?;

    let metadata_path = metadata_dir.join(format!("{}-mesh.json", input.run_id));
    let metadata = serde_json::json!({
        "run_id": input.run_id,
        "backend": input.backend,
        "image_path": input.image_path,
        "mesh_path": mesh_path.to_string_lossy(),
        "status": "stub",
        "created_at": chrono::Utc::now().to_rfc3339(),
    });
    fs::write(&metadata_path, serde_json::to_string_pretty(&metadata).map_err(|err| err.to_string())?)
        .map_err(|err| err.to_string())?;

    let relative_mesh_path = format!(
        "assets/generated/meshes/{}/{}/{}",
        input.run_id, input.backend, mesh_filename
    );
    let relative_metadata_path = format!(
        "assets/generated/metadata/{}-mesh.json",
        input.run_id
    );

    Ok((relative_mesh_path, relative_metadata_path))
}

fn generate_standee_mesh_files(
    input: &MeshGenerationInput,
    root: &PathBuf,
) -> std::result::Result<(String, String), String> {
    use std::process::Command;

    let image_path = resolve_image_path(&input.image_path, root);
    if !image_path.exists() {
        return Err(format!("Standee image not found: {}", image_path.display()));
    }

    let standee_id = image_path
        .parent()
        .and_then(|p| p.file_name())
        .and_then(|p| p.to_str())
        .unwrap_or("standee")
        .to_string();
    let base = image_path
        .file_stem()
        .and_then(|p| p.to_str())
        .unwrap_or("standee")
        .to_string();

    let output_blend = root
        .join("assets")
        .join("standees")
        .join(&standee_id)
        .join(format!("slab_cutout_oak_{}.blend", base));
    let output_glb = root
        .join("assets")
        .join("exported")
        .join("glb")
        .join("standees")
        .join(&standee_id)
        .join(format!("{}.glb", base));

    if let Some(parent) = output_glb.parent() {
        std::fs::create_dir_all(parent).map_err(|err| err.to_string())?;
    }

    let sticker_path = select_sticker_for_image(&image_path);

    let script_path = root.join("scripts").join("run-standee-headless.sh");
    if !script_path.exists() {
        return Err(format!(
            "Standee headless runner missing: {}",
            script_path.display()
        ));
    }

    let mut cmd = Command::new(&script_path);
    cmd.arg("--image")
        .arg(&image_path)
        .arg("--character")
        .arg(&standee_id)
        .arg("--output-blend")
        .arg(&output_blend)
        .arg("--output-glb")
        .arg(&output_glb);

    if let Some(sticker) = sticker_path.as_ref() {
        cmd.arg("--sticker").arg(sticker);
    }

    let output = cmd.output().map_err(|err| err.to_string())?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr).to_string();
        let stdout = String::from_utf8_lossy(&output.stdout).to_string();
        return Err(format!(
            "Standee headless run failed: {}\n{}",
            stderr, stdout
        ));
    }

    let metadata_dir = root.join("assets").join("generated").join("metadata");
    std::fs::create_dir_all(&metadata_dir).map_err(|err| err.to_string())?;
    let metadata_path = metadata_dir.join(format!("{}-mesh.json", input.run_id));

    let relative_mesh_path = output_glb
        .strip_prefix(root)
        .map(|p| p.to_string_lossy().to_string())
        .unwrap_or_else(|_| output_glb.to_string_lossy().to_string());
    let relative_metadata_path = metadata_path
        .strip_prefix(root)
        .map(|p| p.to_string_lossy().to_string())
        .unwrap_or_else(|_| metadata_path.to_string_lossy().to_string());

    let metadata = serde_json::json!({
        "run_id": input.run_id,
        "backend": input.backend,
        "image_path": image_path.to_string_lossy(),
        "mesh_path": relative_mesh_path,
        "blend_path": output_blend.to_string_lossy(),
        "sticker_path": sticker_path.as_ref().map(|p| p.to_string_lossy().to_string()),
        "status": "standee",
        "created_at": chrono::Utc::now().to_rfc3339(),
    });
    std::fs::write(
        &metadata_path,
        serde_json::to_string_pretty(&metadata).map_err(|err| err.to_string())?,
    )
    .map_err(|err| err.to_string())?;

    Ok((relative_mesh_path, relative_metadata_path))
}

fn select_sticker_for_image(image_path: &PathBuf) -> Option<PathBuf> {
    use std::time::SystemTime;

    let stickers_root = image_path.parent()?.join("stickers");
    if !stickers_root.exists() {
        return None;
    }

    let image_path_str = image_path.to_string_lossy().to_string();
    let image_path_resolved = std::fs::canonicalize(image_path).ok();

    let mut matches: Vec<(SystemTime, PathBuf)> = Vec::new();

    let mut stack = vec![stickers_root.clone()];
    while let Some(dir) = stack.pop() {
        let entries = match std::fs::read_dir(&dir) {
            Ok(entries) => entries,
            Err(_) => continue,
        };
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_dir() {
                stack.push(path);
                continue;
            }
            let file_name = match path.file_name().and_then(|f| f.to_str()) {
                Some(name) => name,
                None => continue,
            };
            if !file_name.starts_with("sticker_meta_") || !file_name.ends_with(".json") {
                continue;
            }
            let raw = match std::fs::read_to_string(&path) {
                Ok(raw) => raw,
                Err(_) => continue,
            };
            let meta: serde_json::Value = match serde_json::from_str(&raw) {
                Ok(meta) => meta,
                Err(_) => continue,
            };
            let source = meta.get("sourceImagePath").and_then(|v| v.as_str());
            if source.is_none() {
                continue;
            }
            let source = source.unwrap();
            let source_match = if source == image_path_str {
                true
            } else if let Ok(source_path) = std::fs::canonicalize(source) {
                image_path_resolved
                    .as_ref()
                    .map(|p| p == &source_path)
                    .unwrap_or(false)
            } else {
                false
            };
            if !source_match {
                continue;
            }

            let stem = path
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or("")
                .replace("sticker_meta_", "");
            if stem.is_empty() {
                continue;
            }
            let sticker_hex = path.with_file_name(format!("sticker_hex_{}.png", stem));
            let sticker = path.with_file_name(format!("sticker_{}.png", stem));
            let chosen = if sticker_hex.exists() {
                Some(sticker_hex)
            } else if sticker.exists() {
                Some(sticker)
            } else {
                None
            };
            if let Some(chosen) = chosen {
                let mtime = path.metadata().and_then(|m| m.modified()).unwrap_or(SystemTime::UNIX_EPOCH);
                matches.push((mtime, chosen));
            }
        }
    }

    if !matches.is_empty() {
        matches.sort_by_key(|(time, _)| *time);
        return matches.last().map(|(_, path)| path.clone());
    }

    // Fallback: latest sticker in the character folder
    let mut sticker_candidates: Vec<(SystemTime, PathBuf)> = Vec::new();
    let mut stack = vec![stickers_root];
    while let Some(dir) = stack.pop() {
        let entries = match std::fs::read_dir(&dir) {
            Ok(entries) => entries,
            Err(_) => continue,
        };
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_dir() {
                stack.push(path);
                continue;
            }
            let file_name = match path.file_name().and_then(|f| f.to_str()) {
                Some(name) => name,
                None => continue,
            };
            if !file_name.starts_with("sticker_hex_") && !file_name.starts_with("sticker_") {
                continue;
            }
            if !file_name.ends_with(".png") {
                continue;
            }
            let mtime = path.metadata().and_then(|m| m.modified()).unwrap_or(SystemTime::UNIX_EPOCH);
            sticker_candidates.push((mtime, path));
        }
    }
    if sticker_candidates.is_empty() {
        return None;
    }
    sticker_candidates.sort_by_key(|(time, _)| *time);
    sticker_candidates.last().map(|(_, path)| path.clone())
}

fn generate_tripo_mesh(input: MeshGenerationInput, app: Option<tauri::AppHandle>) -> CommandResult<MeshGenerationResult> {
    use tauri::Manager;

    let emit_progress = |status: &str, progress: u8, task_id: Option<&str>| {
        if let Some(ref app_handle) = app {
            let event = TripoProgressEvent {
                run_id: input.run_id.clone(),
                status: status.to_string(),
                progress,
                task_id: task_id.map(|s| s.to_string()),
            };
            let _ = app_handle.emit_all("tripo-progress", event);
        }
    };

    emit_progress("uploading", 0, None);

    let api_key = match tripo_api_key() {
        Ok(key) => key,
        Err(err) => {
            return CommandResult::err(&err.code, &err.message, err.detail);
        }
    };
    if input.image_path.trim().is_empty() {
        return CommandResult::err(
            "tripo_image_missing",
            "Image path is required for Tripo.",
            None,
        );
    }

    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .map(|path| path.to_path_buf())
        .unwrap_or_else(|| PathBuf::from("."));
    let image_path = PathBuf::from(&input.image_path);
    let resolved_image_path = if image_path.is_absolute() {
        image_path
    } else {
        root.join(&input.image_path)
    };

    let image_bytes = match fs::read(&resolved_image_path) {
        Ok(bytes) => bytes,
        Err(err) => {
            return CommandResult::err(
                "tripo_image_read",
                "Failed to read image file for Tripo.",
                Some(err.to_string()),
            )
        }
    };
    if let Err(err) = validate_tripo_image_input(&resolved_image_path, &image_bytes) {
        return CommandResult::err(&err.code, &err.message, err.detail);
    }

    // Determine file type and mime from extension
    let (file_type, mime_type) = match resolved_image_path
        .extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| ext.to_lowercase())
        .as_deref()
    {
        Some("jpg") | Some("jpeg") => ("jpg", "image/jpeg"),
        Some("webp") => ("webp", "image/webp"),
        _ => ("png", "image/png"),
    };

    // Step 1: Upload the image to get a file_token
    let file_name = resolved_image_path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("image.png");

    // Build multipart boundary
    let boundary = format!("----TripoUpload{}", std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0));

    let mut body = Vec::new();
    // Add file part
    body.extend_from_slice(format!("--{}\r\n", boundary).as_bytes());
    body.extend_from_slice(format!(
        "Content-Disposition: form-data; name=\"file\"; filename=\"{}\"\r\n",
        file_name
    ).as_bytes());
    body.extend_from_slice(format!("Content-Type: {}\r\n\r\n", mime_type).as_bytes());
    body.extend_from_slice(&image_bytes);
    body.extend_from_slice(format!("\r\n--{}--\r\n", boundary).as_bytes());

    let upload_response = ureq::post(&format!("{TRIPO_API_BASE}/upload"))
        .set("Authorization", &format!("Bearer {}", api_key))
        .set("Content-Type", &format!("multipart/form-data; boundary={}", boundary))
        .send_bytes(&body);

    let upload_response = match upload_response {
        Ok(resp) => resp,
        Err(ureq::Error::Status(status, resp)) => {
            let message = resp
                .into_string()
                .unwrap_or_else(|_| "Tripo upload failed.".to_string());
            return CommandResult::err(
                "tripo_upload_failed",
                &format!("Tripo upload failed ({status})."),
                Some(message),
            );
        }
        Err(ureq::Error::Transport(err)) => {
            return CommandResult::err(
                "tripo_upload_transport",
                "Tripo upload failed (transport error).",
                Some(err.to_string()),
            );
        }
    };

    let upload_payload: serde_json::Value =
        upload_response.into_json().unwrap_or_else(|_| serde_json::json!({}));

    // Extract image_token from response
    let image_token = upload_payload
        .pointer("/data/image_token")
        .and_then(|v| v.as_str())
        .map(|s| s.to_string());

    let image_token = match image_token {
        Some(token) if !token.is_empty() => token,
        _ => {
            return CommandResult::err(
                "tripo_upload_invalid",
                "Tripo upload did not return an image_token.",
                Some(upload_payload.to_string()),
            );
        }
    };

    emit_progress("submitting", 5, None);

    // Step 2: Create the generation task with file_token
    #[derive(Serialize)]
    struct TripoFileContent {
        #[serde(rename = "type")]
        file_type: String,
        file_token: String,
    }
    #[derive(Serialize)]
    struct TripoTaskRequest {
        #[serde(rename = "type")]
        task_type: String,
        // Note: model_version is intentionally omitted - Tripo API rejects this parameter
        // as of 2026-01. The API uses its default model when not specified.
        file: TripoFileContent,
    }

    let task_request = TripoTaskRequest {
        task_type: "image_to_model".to_string(),
        file: TripoFileContent {
            file_type: file_type.to_string(),
            file_token: image_token,
        },
    };
    let request_body = match serde_json::to_value(task_request) {
        Ok(value) => value,
        Err(err) => {
            return CommandResult::err(
                "tripo_submit_invalid",
                "Failed to build Tripo request payload.",
                Some(err.to_string()),
            );
        }
    };

    let submit_response = tripo_authorize(
        ureq::post(&format!("{TRIPO_API_BASE}/task")),
        &api_key,
    )
        .set("Content-Type", "application/json")
        .send_json(request_body);

    let submit_response = match submit_response {
        Ok(resp) => resp,
        Err(ureq::Error::Status(status, resp)) => {
            let message = resp
                .into_string()
                .unwrap_or_else(|_| "Tripo request failed.".to_string());
            return CommandResult::err(
                "tripo_submit_failed",
                &format!("Tripo request failed ({status})."),
                Some(message),
            );
        }
        Err(ureq::Error::Transport(err)) => {
            return CommandResult::err(
                "tripo_submit_transport",
                "Tripo request failed (transport error).",
                Some(err.to_string()),
            );
        }
    };

    let submit_payload: serde_json::Value =
        submit_response.into_json().unwrap_or_else(|_| serde_json::json!({}));
    if let Some(code) = submit_payload["code"].as_i64() {
        if code != 0 {
            return CommandResult::err(
                "tripo_submit_failed",
                "Tripo request returned an error.",
                Some(submit_payload.to_string()),
            );
        }
    }
    let task_id = match extract_tripo_task_id(&submit_payload) {
        Some(value) => value,
        None => {
            return CommandResult::err(
                "tripo_submit_invalid",
                "Tripo request did not return a task id.",
                Some(submit_payload.to_string()),
            )
        }
    };
    let status_url = format!("{TRIPO_API_BASE}/task/{task_id}");

    emit_progress("processing", 10, Some(&task_id));

    let mut attempts = 0;
    let max_attempts = 80;
    let mut status_value = String::new();
    let mut latest_payload: serde_json::Value = serde_json::json!({});
    while attempts < max_attempts {
        attempts += 1;
        let status_response = tripo_authorize(ureq::get(&status_url), &api_key).call();
        match status_response {
            Ok(resp) => {
                latest_payload = resp.into_json().unwrap_or_else(|_| serde_json::json!({}));
                status_value = extract_tripo_status(&latest_payload)
                    .unwrap_or_else(|| "".to_string());

                // Extract and emit progress
                let progress = extract_tripo_progress(&latest_payload)
                    .unwrap_or_else(|| {
                        // Estimate progress based on attempts if not provided
                        let base_progress = 10u8;
                        let max_progress = 90u8;
                        let estimated = base_progress + ((attempts as u8).saturating_mul(80) / max_attempts as u8);
                        estimated.min(max_progress)
                    });
                emit_progress(&status_value.to_lowercase(), progress, Some(&task_id));

                let status_upper = status_value.to_uppercase();
                if matches!(
                    status_upper.as_str(),
                    "SUCCESS" | "SUCCEEDED" | "COMPLETED" | "DONE" | "FINISHED"
                ) {
                    break;
                }
                if matches!(
                    status_upper.as_str(),
                    "FAILED" | "FAIL" | "ERROR" | "CANCELLED" | "CANCELED"
                ) {
                    return CommandResult::err(
                        "tripo_failed",
                        "Tripo request failed.",
                        Some(latest_payload.to_string()),
                    );
                }
            }
            Err(ureq::Error::Status(status, resp)) => {
                let message = resp
                    .into_string()
                    .unwrap_or_else(|_| "Tripo status check failed.".to_string());
                return CommandResult::err(
                    "tripo_status_failed",
                    &format!("Tripo status check failed ({status})."),
                    Some(message),
                );
            }
            Err(ureq::Error::Transport(err)) => {
                return CommandResult::err(
                    "tripo_status_transport",
                    "Tripo status check failed (transport error).",
                    Some(err.to_string()),
                );
            }
        }
        std::thread::sleep(std::time::Duration::from_secs(3));
    }

    if !matches!(
        status_value.to_uppercase().as_str(),
        "SUCCESS" | "SUCCEEDED" | "COMPLETED" | "DONE" | "FINISHED"
    ) {
        return CommandResult::err(
            "tripo_timeout",
            "Tripo request timed out.",
            Some(format!("status={status_value} attempts={attempts}")),
        );
    }
    emit_progress("downloading", 95, Some(&task_id));

    let result_payload = latest_payload;
    let model_url = extract_tripo_model_url(&result_payload).unwrap_or_default();

    if model_url.is_empty() {
        return CommandResult::err(
            "tripo_result_missing",
            "Tripo result missing model URL.",
            Some(result_payload.to_string()),
        );
    }

    let mesh_dir = root
        .join("assets")
        .join("generated")
        .join("meshes")
        .join(&input.run_id)
        .join(&input.backend);
    let metadata_dir = root.join("assets").join("generated").join("metadata");
    if let Err(err) = fs::create_dir_all(&mesh_dir) {
        return CommandResult::err(
            "tripo_mesh_write",
            "Failed to create mesh output directory.",
            Some(err.to_string()),
        );
    }
    if let Err(err) = fs::create_dir_all(&metadata_dir) {
        return CommandResult::err(
            "tripo_mesh_write",
            "Failed to create metadata directory.",
            Some(err.to_string()),
        );
    }

    let mesh_filename = "model.glb";
    let mesh_path = mesh_dir.join(mesh_filename);
    let mut mesh_bytes: Vec<u8> = Vec::new();
    let mesh_response = ureq::get(&model_url).call();
    let mesh_response = match mesh_response {
        Ok(resp) => resp,
        Err(err) => {
            return CommandResult::err(
                "tripo_mesh_download",
                "Failed to download Tripo mesh.",
                Some(err.to_string()),
            );
        }
    };
    if let Err(err) = mesh_response.into_reader().read_to_end(&mut mesh_bytes) {
        return CommandResult::err(
            "tripo_mesh_download",
            "Failed to read Tripo mesh bytes.",
            Some(err.to_string()),
        );
    }
    if let Err(err) = fs::write(&mesh_path, mesh_bytes) {
        return CommandResult::err(
            "tripo_mesh_write",
            "Failed to write Tripo mesh file.",
            Some(err.to_string()),
        );
    }

    emit_progress("completed", 100, Some(&task_id));

    let metadata_path = metadata_dir.join(format!("{}-mesh.json", input.run_id));
    let metadata = serde_json::json!({
        "run_id": input.run_id,
        "backend": input.backend,
        "image_path": input.image_path,
        "mesh_path": mesh_path.to_string_lossy(),
        "task_id": task_id,
        "model_url": model_url,
        "status": "completed",
        "created_at": chrono::Utc::now().to_rfc3339(),
    });
    if let Ok(serialized) = serde_json::to_string_pretty(&metadata) {
        let _ = fs::write(&metadata_path, serialized);
    }

    let relative_mesh_path = format!(
        "assets/generated/meshes/{}/{}/{}",
        input.run_id, input.backend, mesh_filename
    );
    let relative_metadata_path = format!(
        "assets/generated/metadata/{}-mesh.json",
        input.run_id
    );

    // Calculate cost for Tripo generation
    let tripo_model = resolve_tripo_model(input.tripo_model.as_deref());
    let cost = calculate_tripo_cost(tripo_model);

    CommandResult::ok(MeshGenerationResult {
        backend: input.backend,
        mesh_path: relative_mesh_path,
        metadata_path: relative_metadata_path,
        cost: Some(cost),
        tripo_task_id: Some(task_id),
    })
}

/// Internal function for mesh queue processor - generates a Tripo mesh and returns result or error string
pub fn generate_tripo_mesh_internal(
    input: MeshGenerationInput,
    app: Option<tauri::AppHandle>,
) -> std::result::Result<MeshGenerationResultInternal, String> {
    let result = generate_tripo_mesh(input, app);
    if result.ok {
        if let Some(data) = result.data {
            return Ok(MeshGenerationResultInternal {
                mesh_path: data.mesh_path,
                metadata_path: data.metadata_path,
                tripo_task_id: data.tripo_task_id,
                cost: data.cost,
            });
        }
    }
    if let Some(err) = result.error {
        return Err(format!("{}: {}", err.code, err.message));
    }
    Err("Unknown error".to_string())
}

/// Internal mesh generation result for queue processor
#[derive(Debug)]
pub struct MeshGenerationResultInternal {
    pub mesh_path: String,
    pub metadata_path: String,
    pub tripo_task_id: Option<String>,
    pub cost: Option<MeshCostInfo>,
}

#[tauri::command]
pub fn queue_mesh_job(input: MeshJobInput) -> Result<CommandResult<MeshJobResult>> {
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .map(|path| path.to_path_buf())
        .unwrap_or_else(|| PathBuf::from("."));

    let jobs_dir = root.join("assets").join("generated").join("jobs");
    fs::create_dir_all(&jobs_dir).map_err(|err| err.to_string())?;

    let job_id = format!("{}-{}", input.run_id, input.backend);
    let job_path = jobs_dir.join(format!("{job_id}.json"));
    let created_at = chrono::Utc::now().to_rfc3339();

    let job = serde_json::json!({
        "run_id": input.run_id,
        "backend": input.backend,
        "image_dir": input.image_dir,
        "image_paths": input.image_paths,
        "status": "queued",
        "created_at": created_at,
        "steps": [
            "reconstruct_mesh",
            "texture_mesh",
            "normalize_glb"
        ]
    });

    fs::write(&job_path, serde_json::to_string_pretty(&job).map_err(|err| err.to_string())?)
        .map_err(|err| err.to_string())?;

    let relative_job_path = format!("assets/generated/jobs/{job_id}.json");
    Ok(CommandResult::ok(MeshJobResult {
        backend: input.backend,
        job_path: relative_job_path,
    }))
}

// =============================================================================
// Image Run Commands (Database-backed)
// =============================================================================

#[tauri::command]
pub fn list_image_runs(limit: Option<i64>) -> Result<CommandResult<Vec<db::image_run::ImageRunRecord>>> {
    let runs = db::image_run::list_all(limit.unwrap_or(100))?;
    Ok(CommandResult::ok(runs))
}

#[tauri::command]
pub fn get_image_run(id: String) -> Result<CommandResult<Option<db::image_run::ImageRunRecord>>> {
    let run = db::image_run::get_by_id(&id)?;
    Ok(CommandResult::ok(run))
}

#[tauri::command]
pub fn get_image_runs_for_asset(asset_id: String) -> Result<CommandResult<Vec<db::image_run::ImageRunRecord>>> {
    let runs = db::image_run::get_by_asset_id(&asset_id)?;
    Ok(CommandResult::ok(runs))
}

/// Test command to verify Tauri can deserialize the record
#[tauri::command]
pub fn test_image_run_deserialize(record: db::image_run::ImageRunRecord) -> Result<CommandResult<String>> {
    println!("[test_image_run_deserialize] SUCCESS! Received record: {}", record.id);
    Ok(CommandResult::ok(format!("Received record: {}", record.id)))
}

#[tauri::command]
pub fn upsert_image_run(record: db::image_run::ImageRunRecord) -> Result<CommandResult<bool>> {
    println!("[upsert_image_run] Received record id: {}, status: {}", record.id, record.status);
    println!("[upsert_image_run] asset_id: {:?}, asset_category: {:?}", record.asset_id, record.asset_category);
    println!("[upsert_image_run] created_at: {}, updated_at: {}", record.created_at, record.updated_at);

    match db::image_run::upsert(&record) {
        Ok(_) => {
            println!("[upsert_image_run] Successfully upserted record: {}", record.id);
            Ok(CommandResult::ok(true))
        }
        Err(e) => {
            println!("[upsert_image_run] Error upserting record: {}", e);
            Err(e)
        }
    }
}

#[tauri::command]
pub fn delete_image_run(id: String) -> Result<CommandResult<bool>> {
    let deleted = db::image_run::delete(&id)?;
    Ok(CommandResult::ok(deleted))
}

// =============================================================================
// Gear System Commands
// =============================================================================

/// Get all gear templates (shared item definitions)
#[tauri::command]
pub fn get_gear_catalog() -> Result<CommandResult<Vec<db::gear::GearTemplate>>> {
    match db::gear::get_gear_templates() {
        Ok(templates) => Ok(CommandResult::ok(templates)),
        Err(err) => Ok(CommandResult::err(
            "gear_catalog_failed",
            "Failed to fetch gear catalog.",
            Some(err),
        )),
    }
}

/// Get a player's complete gear state (inventory + equipped + base stats)
#[tauri::command]
pub fn get_player_gear(player_id: String) -> Result<CommandResult<db::gear::PlayerGearState>> {
    match db::gear::get_player_gear_state(&player_id) {
        Ok(state) => Ok(CommandResult::ok(state)),
        Err(err) => Ok(CommandResult::err(
            "gear_state_failed",
            "Failed to fetch player gear state.",
            Some(err),
        )),
    }
}

/// Equip an item to a slot
#[tauri::command]
pub fn equip_gear(
    player_id: String,
    slot: String,
    item_id: String,
) -> Result<CommandResult<db::gear::EquipResult>> {
    let gear_slot = match db::gear::GearSlot::from_str(&slot) {
        Some(s) => s,
        None => {
            return Ok(CommandResult::err(
                "invalid_slot",
                "Invalid gear slot specified.",
                Some(format!("Unknown slot: {}", slot)),
            ))
        }
    };

    match db::gear::equip_item(&player_id, &gear_slot, &item_id) {
        Ok(result) => Ok(CommandResult::ok(result)),
        Err(err) => Ok(CommandResult::err(
            "equip_failed",
            "Failed to equip item.",
            Some(err),
        )),
    }
}

/// Unequip an item from a slot
#[tauri::command]
pub fn unequip_gear(
    player_id: String,
    slot: String,
) -> Result<CommandResult<db::gear::UnequipResult>> {
    let gear_slot = match db::gear::GearSlot::from_str(&slot) {
        Some(s) => s,
        None => {
            return Ok(CommandResult::err(
                "invalid_slot",
                "Invalid gear slot specified.",
                Some(format!("Unknown slot: {}", slot)),
            ))
        }
    };

    match db::gear::unequip_item(&player_id, &gear_slot) {
        Ok(result) => Ok(CommandResult::ok(result)),
        Err(err) => Ok(CommandResult::err(
            "unequip_failed",
            "Failed to unequip item.",
            Some(err),
        )),
    }
}

/// Grant a gear item to a player from a template
#[tauri::command]
pub fn grant_gear(
    player_id: String,
    template_id: String,
) -> Result<CommandResult<db::gear::GearItem>> {
    match db::gear::add_item_to_inventory(&player_id, &template_id) {
        Ok(item) => Ok(CommandResult::ok(item)),
        Err(err) => Ok(CommandResult::err(
            "grant_failed",
            "Failed to grant gear to player.",
            Some(err),
        )),
    }
}

/// Remove an item from a player's inventory
#[tauri::command]
pub fn remove_gear(
    player_id: String,
    item_id: String,
) -> Result<CommandResult<bool>> {
    match db::gear::remove_item_from_inventory(&player_id, &item_id) {
        Ok(_) => Ok(CommandResult::ok(true)),
        Err(err) => Ok(CommandResult::err(
            "remove_failed",
            "Failed to remove item from inventory.",
            Some(err),
        )),
    }
}

// =============================================================================
// Asset Pipeline Commands (Database-backed)
// =============================================================================

/// Get the pipeline state (budget, theme, version)
#[tauri::command]
pub fn get_pipeline_state() -> Result<CommandResult<db::pipeline::PipelineState>> {
    match db::pipeline::get_pipeline_state() {
        Ok(state) => Ok(CommandResult::ok(state)),
        Err(err) => Ok(CommandResult::err(
            "pipeline_state_failed",
            "Failed to fetch pipeline state.",
            Some(err),
        )),
    }
}

/// Update the pipeline state
#[tauri::command]
pub fn update_pipeline_state(state: db::pipeline::PipelineState) -> Result<CommandResult<bool>> {
    match db::pipeline::update_pipeline_state(&state) {
        Ok(_) => Ok(CommandResult::ok(true)),
        Err(err) => Ok(CommandResult::err(
            "pipeline_update_failed",
            "Failed to update pipeline state.",
            Some(err),
        )),
    }
}

/// List all asset states
#[tauri::command]
pub fn list_asset_states() -> Result<CommandResult<Vec<db::pipeline::AssetStateEntry>>> {
    match db::pipeline::list_all_assets() {
        Ok(entries) => Ok(CommandResult::ok(entries)),
        Err(err) => Ok(CommandResult::err(
            "list_assets_failed",
            "Failed to list asset states.",
            Some(err),
        )),
    }
}

/// Get assets by status
#[tauri::command]
pub fn get_assets_by_status(status: String) -> Result<CommandResult<Vec<db::pipeline::AssetStateEntry>>> {
    match db::pipeline::get_assets_by_status(&status) {
        Ok(entries) => Ok(CommandResult::ok(entries)),
        Err(err) => Ok(CommandResult::err(
            "get_assets_by_status_failed",
            "Failed to fetch assets by status.",
            Some(err),
        )),
    }
}

/// Get a single asset state
#[tauri::command]
pub fn get_asset_state(asset_id: String) -> Result<CommandResult<Option<db::pipeline::AssetStateEntry>>> {
    match db::pipeline::get_asset_state(&asset_id) {
        Ok(entry) => Ok(CommandResult::ok(entry)),
        Err(err) => Ok(CommandResult::err(
            "get_asset_failed",
            "Failed to fetch asset state.",
            Some(err),
        )),
    }
}

/// Upsert an asset state
#[tauri::command]
pub fn upsert_asset_state(entry: db::pipeline::AssetStateEntry) -> Result<CommandResult<bool>> {
    match db::pipeline::upsert_asset(&entry) {
        Ok(_) => Ok(CommandResult::ok(true)),
        Err(err) => Ok(CommandResult::err(
            "upsert_asset_failed",
            "Failed to upsert asset state.",
            Some(err),
        )),
    }
}

/// Batch upsert multiple asset states
#[tauri::command]
pub fn batch_upsert_asset_states(entries: Vec<db::pipeline::AssetStateEntry>) -> Result<CommandResult<bool>> {
    match db::pipeline::batch_upsert_assets(&entries) {
        Ok(_) => Ok(CommandResult::ok(true)),
        Err(err) => Ok(CommandResult::err(
            "batch_upsert_failed",
            "Failed to batch upsert asset states.",
            Some(err),
        )),
    }
}

/// Delete an asset state
#[tauri::command]
pub fn delete_asset_state(asset_id: String) -> Result<CommandResult<bool>> {
    match db::pipeline::delete_asset(&asset_id) {
        Ok(deleted) => Ok(CommandResult::ok(deleted)),
        Err(err) => Ok(CommandResult::err(
            "delete_asset_failed",
            "Failed to delete asset state.",
            Some(err),
        )),
    }
}

/// Get pipeline statistics
#[tauri::command]
pub fn get_pipeline_stats() -> Result<CommandResult<serde_json::Value>> {
    match db::pipeline::get_pipeline_stats() {
        Ok(stats) => Ok(CommandResult::ok(stats)),
        Err(err) => Ok(CommandResult::err(
            "stats_failed",
            "Failed to fetch pipeline statistics.",
            Some(err),
        )),
    }
}

// =============================================================================
// Quest Forge Suggestion Commands (Database-backed)
// =============================================================================

/// List all forge suggestions
#[tauri::command]
pub fn list_forge_suggestions(limit: Option<i64>) -> Result<CommandResult<Vec<db::forge::ForgeSuggestionRecord>>> {
    match db::forge::list_all(limit.unwrap_or(100)) {
        Ok(suggestions) => Ok(CommandResult::ok(suggestions)),
        Err(err) => Ok(CommandResult::err(
            "list_suggestions_failed",
            "Failed to list forge suggestions.",
            Some(err),
        )),
    }
}

/// List suggestions by status (pending, approved, rejected)
#[tauri::command]
pub fn list_forge_suggestions_by_status(status: String, limit: Option<i64>) -> Result<CommandResult<Vec<db::forge::ForgeSuggestionRecord>>> {
    match db::forge::list_by_status(&status, limit.unwrap_or(100)) {
        Ok(suggestions) => Ok(CommandResult::ok(suggestions)),
        Err(err) => Ok(CommandResult::err(
            "list_suggestions_by_status_failed",
            "Failed to list forge suggestions by status.",
            Some(err),
        )),
    }
}

/// List suggestions for a specific source node
#[tauri::command]
pub fn list_forge_suggestions_by_node(source_node_id: String, limit: Option<i64>) -> Result<CommandResult<Vec<db::forge::ForgeSuggestionRecord>>> {
    match db::forge::list_by_source_node(&source_node_id, limit.unwrap_or(100)) {
        Ok(suggestions) => Ok(CommandResult::ok(suggestions)),
        Err(err) => Ok(CommandResult::err(
            "list_suggestions_by_node_failed",
            "Failed to list forge suggestions for node.",
            Some(err),
        )),
    }
}

/// Get a single forge suggestion by ID
#[tauri::command]
pub fn get_forge_suggestion(id: String) -> Result<CommandResult<Option<db::forge::ForgeSuggestionRecord>>> {
    match db::forge::get_by_id(&id) {
        Ok(suggestion) => Ok(CommandResult::ok(suggestion)),
        Err(err) => Ok(CommandResult::err(
            "get_suggestion_failed",
            "Failed to fetch forge suggestion.",
            Some(err),
        )),
    }
}

/// Upsert a forge suggestion
#[tauri::command]
pub fn upsert_forge_suggestion(record: db::forge::ForgeSuggestionRecord) -> Result<CommandResult<bool>> {
    match db::forge::upsert(&record) {
        Ok(_) => Ok(CommandResult::ok(true)),
        Err(err) => Ok(CommandResult::err(
            "upsert_suggestion_failed",
            "Failed to upsert forge suggestion.",
            Some(err),
        )),
    }
}

/// Batch upsert multiple forge suggestions
#[tauri::command]
pub fn batch_upsert_forge_suggestions(records: Vec<db::forge::ForgeSuggestionRecord>) -> Result<CommandResult<bool>> {
    match db::forge::batch_upsert(&records) {
        Ok(_) => Ok(CommandResult::ok(true)),
        Err(err) => Ok(CommandResult::err(
            "batch_upsert_suggestions_failed",
            "Failed to batch upsert forge suggestions.",
            Some(err),
        )),
    }
}

/// Update suggestion status (approve/reject)
#[tauri::command]
pub fn update_forge_suggestion_status(id: String, status: String) -> Result<CommandResult<bool>> {
    match db::forge::update_status(&id, &status) {
        Ok(updated) => Ok(CommandResult::ok(updated)),
        Err(err) => Ok(CommandResult::err(
            "update_suggestion_status_failed",
            "Failed to update forge suggestion status.",
            Some(err),
        )),
    }
}

/// Delete a forge suggestion
#[tauri::command]
pub fn delete_forge_suggestion(id: String) -> Result<CommandResult<bool>> {
    match db::forge::delete(&id) {
        Ok(deleted) => Ok(CommandResult::ok(deleted)),
        Err(err) => Ok(CommandResult::err(
            "delete_suggestion_failed",
            "Failed to delete forge suggestion.",
            Some(err),
        )),
    }
}

/// Delete all suggestions for a source node
#[tauri::command]
pub fn delete_forge_suggestions_by_node(source_node_id: String) -> Result<CommandResult<u64>> {
    match db::forge::delete_by_source_node(&source_node_id) {
        Ok(count) => Ok(CommandResult::ok(count)),
        Err(err) => Ok(CommandResult::err(
            "delete_suggestions_by_node_failed",
            "Failed to delete forge suggestions for node.",
            Some(err),
        )),
    }
}

// ============================================================================
// Agent Orchestration Commands (Gastown-inspired)
// ============================================================================

use crate::orchestration::ledger::Ledger;
use crate::orchestration::provider::{AgentProvider, ProviderConfig, ProviderInfo};
use crate::orchestration::recovery::{RecoveryConfig, RecoverySummary};
use crate::orchestration::swarm::{SwarmConfig, SwarmManager, SwarmStats};
use crate::orchestration::types::{QueueStats, WorkUnit};
use std::sync::Arc;

/// Input for queuing a vibe coding task
#[derive(Debug, Deserialize)]
pub struct QueueVibeInput {
    pub prompt: String,
    pub provider: Option<String>,
    pub repo_path: Option<String>,
}

/// Input for queuing an agent run task
#[derive(Debug, Deserialize)]
pub struct QueueAgentRunInput {
    pub repo_path: String,
    pub provider: Option<String>,
    pub quest_id: Option<String>,
}

/// Input for swarm vibe tasks
#[derive(Debug, Deserialize)]
pub struct SwarmVibeInput {
    pub prompt: String,
    pub count: usize,
    pub providers: Option<Vec<String>>,
    pub repo_path: Option<String>,
}

/// Work unit response for frontend
#[derive(Debug, Serialize)]
pub struct WorkUnitResponse {
    pub id: String,
    pub work_type: String,
    pub mode: String,
    pub status: String,
    pub provider: String,
    pub prompt: Option<String>,
    pub repo_path: Option<String>,
    pub quest_id: Option<String>,
    pub has_checkpoint: bool,
    pub checkpoint_step: Option<u32>,
    pub checkpoint_progress: Option<f32>,
    pub error: Option<String>,
    pub created_at: String,
    pub started_at: Option<String>,
    pub completed_at: Option<String>,
}

impl From<WorkUnit> for WorkUnitResponse {
    fn from(work: WorkUnit) -> Self {
        Self {
            id: work.id,
            work_type: format!("{:?}", work.work_type).to_lowercase(),
            mode: format!("{:?}", work.mode).to_lowercase(),
            status: format!("{:?}", work.status).to_lowercase(),
            provider: work.provider,
            prompt: work.prompt,
            repo_path: work.repo_path,
            quest_id: work.quest_id,
            has_checkpoint: work.checkpoint.is_some(),
            checkpoint_step: work.checkpoint.as_ref().map(|c| c.step),
            checkpoint_progress: work.checkpoint.as_ref().map(|c| c.progress),
            error: work.error,
            created_at: work.created_at.to_rfc3339(),
            started_at: work.started_at.map(|t| t.to_rfc3339()),
            completed_at: work.completed_at.map(|t| t.to_rfc3339()),
        }
    }
}

/// Recovery summary response
#[derive(Debug, Serialize)]
pub struct RecoverySummaryResponse {
    pub abandoned: usize,
    pub restarted: usize,
    pub to_resume: Vec<String>,
    pub unchanged: usize,
    pub total_actions: usize,
}

impl From<RecoverySummary> for RecoverySummaryResponse {
    fn from(summary: RecoverySummary) -> Self {
        let total_actions = summary.total_actions();
        Self {
            abandoned: summary.abandoned,
            restarted: summary.restarted,
            to_resume: summary.to_resume,
            unchanged: summary.unchanged,
            total_actions,
        }
    }
}

/// Get list of available providers
#[tauri::command]
pub fn list_providers() -> Result<CommandResult<Vec<ProviderInfo>>> {
    let providers = crate::orchestration::provider::list_provider_info();
    Ok(CommandResult::ok(providers))
}

/// Get current provider configuration
#[tauri::command]
pub fn get_provider_config() -> Result<CommandResult<ProviderInfo>> {
    let config = ProviderConfig::from_env();
    let info = crate::orchestration::provider::get_provider_info(&config.provider);
    Ok(CommandResult::ok(info))
}

/// Queue a vibe coding task
#[tauri::command]
pub fn queue_vibe(
    app: tauri::AppHandle,
    input: QueueVibeInput,
) -> Result<CommandResult<WorkUnitResponse>> {
    let ledger = match Ledger::default_location() {
        Ok(l) => Arc::new(l),
        Err(e) => {
            return Ok(CommandResult::err(
                "ledger_init_failed",
                "Failed to initialize work ledger.",
                Some(e),
            ))
        }
    };

    let provider_name = input.provider.as_deref().unwrap_or("claude");
    let work = WorkUnit::new_vibe(provider_name, &input.prompt, input.repo_path.as_deref());

    if let Err(e) = ledger.append(&work) {
        return Ok(CommandResult::err(
            "queue_vibe_failed",
            "Failed to queue vibe task.",
            Some(e),
        ));
    }

    // Dispatch immediately
    let config = crate::orchestration::dispatcher::DispatcherConfig::default();
    if let Err(e) = crate::orchestration::dispatcher::dispatch(app, ledger.clone(), work.clone(), config) {
        return Ok(CommandResult::err(
            "dispatch_vibe_failed",
            "Failed to dispatch vibe task.",
            Some(e),
        ));
    }

    Ok(CommandResult::ok(WorkUnitResponse::from(work)))
}

/// Queue an agent run task
#[tauri::command]
pub fn queue_agent_run(
    app: tauri::AppHandle,
    input: QueueAgentRunInput,
) -> Result<CommandResult<WorkUnitResponse>> {
    let ledger = match Ledger::default_location() {
        Ok(l) => Arc::new(l),
        Err(e) => {
            return Ok(CommandResult::err(
                "ledger_init_failed",
                "Failed to initialize work ledger.",
                Some(e),
            ))
        }
    };

    let provider_name = input.provider.as_deref().unwrap_or("claude");
    let work = WorkUnit::new_agent_run(provider_name, &input.repo_path, input.quest_id.as_deref());

    if let Err(e) = ledger.append(&work) {
        return Ok(CommandResult::err(
            "queue_agent_run_failed",
            "Failed to queue agent run.",
            Some(e),
        ));
    }

    // Dispatch immediately
    let config = crate::orchestration::dispatcher::DispatcherConfig::default();
    if let Err(e) = crate::orchestration::dispatcher::dispatch(app, ledger.clone(), work.clone(), config) {
        return Ok(CommandResult::err(
            "dispatch_agent_run_failed",
            "Failed to dispatch agent run.",
            Some(e),
        ));
    }

    Ok(CommandResult::ok(WorkUnitResponse::from(work)))
}

/// Get work queue status
#[tauri::command]
pub fn get_work_queue() -> Result<CommandResult<Vec<WorkUnitResponse>>> {
    let ledger = match Ledger::default_location() {
        Ok(l) => l,
        Err(e) => {
            return Ok(CommandResult::err(
                "ledger_init_failed",
                "Failed to initialize work ledger.",
                Some(e),
            ))
        }
    };

    match ledger.read_all() {
        Ok(units) => {
            let responses: Vec<WorkUnitResponse> = units.into_iter().map(|u| u.into()).collect();
            Ok(CommandResult::ok(responses))
        }
        Err(e) => Ok(CommandResult::err(
            "get_work_queue_failed",
            "Failed to read work queue.",
            Some(e),
        )),
    }
}

/// Get incomplete work units
#[tauri::command]
pub fn get_incomplete_work() -> Result<CommandResult<Vec<WorkUnitResponse>>> {
    let ledger = match Ledger::default_location() {
        Ok(l) => l,
        Err(e) => {
            return Ok(CommandResult::err(
                "ledger_init_failed",
                "Failed to initialize work ledger.",
                Some(e),
            ))
        }
    };

    match ledger.get_incomplete() {
        Ok(units) => {
            let responses: Vec<WorkUnitResponse> = units.into_iter().map(|u| u.into()).collect();
            Ok(CommandResult::ok(responses))
        }
        Err(e) => Ok(CommandResult::err(
            "get_incomplete_work_failed",
            "Failed to read incomplete work.",
            Some(e),
        )),
    }
}

/// Get a specific work unit by ID
#[tauri::command]
pub fn get_work_unit(id: String) -> Result<CommandResult<Option<WorkUnitResponse>>> {
    let ledger = match Ledger::default_location() {
        Ok(l) => l,
        Err(e) => {
            return Ok(CommandResult::err(
                "ledger_init_failed",
                "Failed to initialize work ledger.",
                Some(e),
            ))
        }
    };

    match ledger.get(&id) {
        Ok(Some(work)) => Ok(CommandResult::ok(Some(WorkUnitResponse::from(work)))),
        Ok(None) => Ok(CommandResult::ok(None)),
        Err(e) => Ok(CommandResult::err(
            "get_work_unit_failed",
            "Failed to get work unit.",
            Some(e),
        )),
    }
}

/// Cancel a work unit
#[tauri::command]
pub fn cancel_work(id: String) -> Result<CommandResult<bool>> {
    // First try to cancel if running
    let cancelled = crate::orchestration::dispatcher::cancel_work(&id)?;

    // Also update ledger status
    let ledger = match Ledger::default_location() {
        Ok(l) => l,
        Err(e) => {
            return Ok(CommandResult::err(
                "ledger_init_failed",
                "Failed to initialize work ledger.",
                Some(e),
            ))
        }
    };

    if let Ok(Some(mut work)) = ledger.get(&id) {
        if !work.status.is_terminal() {
            work.mark_cancelled();
            let _ = ledger.update(&work);
        }
    }

    Ok(CommandResult::ok(cancelled))
}

/// Retry a failed work unit
#[tauri::command]
pub fn retry_work(
    app: tauri::AppHandle,
    id: String,
) -> Result<CommandResult<WorkUnitResponse>> {
    let ledger = match Ledger::default_location() {
        Ok(l) => Arc::new(l),
        Err(e) => {
            return Ok(CommandResult::err(
                "ledger_init_failed",
                "Failed to initialize work ledger.",
                Some(e),
            ))
        }
    };

    let mut work = match ledger.get(&id)? {
        Some(w) => w,
        None => {
            return Ok(CommandResult::err(
                "work_not_found",
                "Work unit not found.",
                None,
            ))
        }
    };

    // Reset to queued state
    work.status = crate::orchestration::types::WorkStatus::Queued;
    work.checkpoint = None;
    work.error = None;
    work.started_at = None;
    work.completed_at = None;

    if let Err(e) = ledger.update(&work) {
        return Ok(CommandResult::err(
            "retry_work_failed",
            "Failed to update work unit for retry.",
            Some(e),
        ));
    }

    // Dispatch
    let config = crate::orchestration::dispatcher::DispatcherConfig::default();
    if let Err(e) = crate::orchestration::dispatcher::dispatch(app, ledger.clone(), work.clone(), config) {
        return Ok(CommandResult::err(
            "dispatch_retry_failed",
            "Failed to dispatch retry.",
            Some(e),
        ));
    }

    Ok(CommandResult::ok(WorkUnitResponse::from(work)))
}

/// Get queue statistics
#[tauri::command]
pub fn get_queue_stats() -> Result<CommandResult<QueueStats>> {
    let ledger = match Ledger::default_location() {
        Ok(l) => l,
        Err(e) => {
            return Ok(CommandResult::err(
                "ledger_init_failed",
                "Failed to initialize work ledger.",
                Some(e),
            ))
        }
    };

    match ledger.stats() {
        Ok(stats) => Ok(CommandResult::ok(stats)),
        Err(e) => Ok(CommandResult::err(
            "get_queue_stats_failed",
            "Failed to get queue statistics.",
            Some(e),
        )),
    }
}

/// Run recovery on startup
#[tauri::command]
pub fn run_recovery() -> Result<CommandResult<RecoverySummaryResponse>> {
    let ledger = match Ledger::default_location() {
        Ok(l) => l,
        Err(e) => {
            return Ok(CommandResult::err(
                "ledger_init_failed",
                "Failed to initialize work ledger.",
                Some(e),
            ))
        }
    };

    let config = RecoveryConfig::default();
    match crate::orchestration::recovery::recover_on_startup(&ledger, &config) {
        Ok(summary) => Ok(CommandResult::ok(RecoverySummaryResponse::from(summary))),
        Err(e) => Ok(CommandResult::err(
            "recovery_failed",
            "Recovery process failed.",
            Some(e),
        )),
    }
}

/// Queue multiple vibe tasks for swarm execution
#[tauri::command]
pub fn swarm_vibe(
    app: tauri::AppHandle,
    input: SwarmVibeInput,
) -> Result<CommandResult<Vec<String>>> {
    let ledger = match Ledger::default_location() {
        Ok(l) => Arc::new(l),
        Err(e) => {
            return Ok(CommandResult::err(
                "ledger_init_failed",
                "Failed to initialize work ledger.",
                Some(e),
            ))
        }
    };

    let config = SwarmConfig::default();
    let manager = SwarmManager::new(ledger.clone(), config);

    let providers = input.providers.map(|ps| {
        ps.into_iter()
            .filter_map(|p| AgentProvider::from_str(&p))
            .collect()
    });

    match manager.swarm_vibe(&input.prompt, input.count, providers, input.repo_path.as_deref()) {
        Ok(ids) => {
            // Start the swarm manager to process the queue
            let _ = manager.start(app);
            Ok(CommandResult::ok(ids))
        }
        Err(e) => Ok(CommandResult::err(
            "swarm_vibe_failed",
            "Failed to queue swarm vibe tasks.",
            Some(e),
        )),
    }
}

/// Get swarm statistics
#[tauri::command]
pub fn get_swarm_stats() -> Result<CommandResult<SwarmStats>> {
    let ledger = match Ledger::default_location() {
        Ok(l) => Arc::new(l),
        Err(e) => {
            return Ok(CommandResult::err(
                "ledger_init_failed",
                "Failed to initialize work ledger.",
                Some(e),
            ))
        }
    };

    let config = SwarmConfig::default();
    let manager = SwarmManager::new(ledger, config);

    match manager.stats() {
        Ok(stats) => Ok(CommandResult::ok(stats)),
        Err(e) => Ok(CommandResult::err(
            "get_swarm_stats_failed",
            "Failed to get swarm statistics.",
            Some(e),
        )),
    }
}

/// Compact the work ledger (cleanup old entries)
#[tauri::command]
pub fn compact_ledger() -> Result<CommandResult<bool>> {
    let ledger = match Ledger::default_location() {
        Ok(l) => l,
        Err(e) => {
            return Ok(CommandResult::err(
                "ledger_init_failed",
                "Failed to initialize work ledger.",
                Some(e),
            ))
        }
    };

    match ledger.compact() {
        Ok(()) => Ok(CommandResult::ok(true)),
        Err(e) => Ok(CommandResult::err(
            "compact_ledger_failed",
            "Failed to compact ledger.",
            Some(e),
        )),
    }
}

/// Archive old completed work
#[tauri::command]
pub fn archive_old_work(older_than_hours: Option<f64>) -> Result<CommandResult<usize>> {
    let ledger = match Ledger::default_location() {
        Ok(l) => l,
        Err(e) => {
            return Ok(CommandResult::err(
                "ledger_init_failed",
                "Failed to initialize work ledger.",
                Some(e),
            ))
        }
    };

    let hours = older_than_hours.unwrap_or(168.0); // Default 7 days

    match ledger.archive_old(hours) {
        Ok(count) => Ok(CommandResult::ok(count)),
        Err(e) => Ok(CommandResult::err(
            "archive_old_work_failed",
            "Failed to archive old work.",
            Some(e),
        )),
    }
}

// ============================================================================
// Cipherphall Engine (Standalone Orchestrator) Commands
// ============================================================================

#[tauri::command]
pub fn engine_init(grid_dir: Option<String>) -> Result<CommandResult<bool>> {
    Ok(map_engine_result(engine_orchestrator::init(grid_dir)))
}

#[tauri::command]
pub fn engine_get_status() -> Result<CommandResult<engine_orchestrator::EngineStatus>> {
    Ok(map_engine_result(engine_orchestrator::status()))
}

#[tauri::command]
pub fn engine_get_jobs(
    status_filter: Option<String>,
) -> Result<CommandResult<Vec<cipherphall_engine::engine::types::JobSummary>>> {
    Ok(map_engine_result(engine_orchestrator::jobs(status_filter)))
}

#[tauri::command]
pub fn engine_get_job_board(
) -> Result<CommandResult<Vec<cipherphall_engine::engine::types::JobSummary>>> {
    Ok(map_engine_result(engine_orchestrator::job_board()))
}

#[tauri::command]
pub fn engine_queue_job(
    request: engine_orchestrator::QueueJobRequest,
) -> Result<CommandResult<cipherphall_engine::engine::types::JobSummary>> {
    Ok(map_engine_result(engine_orchestrator::queue_job(request)))
}

#[tauri::command]
pub fn engine_get_operations(
    active_only: Option<bool>,
) -> Result<CommandResult<Vec<cipherphall_engine::engine::types::OperationSummary>>> {
    Ok(map_engine_result(engine_orchestrator::operations(active_only)))
}

#[tauri::command]
pub fn engine_get_runners(
    available_only: Option<bool>,
) -> Result<CommandResult<Vec<cipherphall_engine::engine::types::RunnerSummary>>> {
    Ok(map_engine_result(engine_orchestrator::runners(available_only)))
}

#[tauri::command]
pub fn engine_cancel_job(job_id: String, reason: Option<String>) -> Result<CommandResult<bool>> {
    Ok(map_engine_result(engine_orchestrator::cancel_job(job_id, reason)))
}

#[tauri::command]
pub fn engine_retry_job(
    job_id: String,
) -> Result<CommandResult<cipherphall_engine::engine::types::JobSummary>> {
    Ok(map_engine_result(engine_orchestrator::retry_job(job_id)))
}

#[tauri::command]
pub fn engine_compact_ledger() -> Result<CommandResult<bool>> {
    Ok(map_engine_result(engine_orchestrator::compact_ledger()))
}

// =============================================================================
// Deck Images Commands
// =============================================================================

#[tauri::command]
pub fn list_deck_images(
    variant: Option<String>,
    include_archived: Option<bool>,
    limit: Option<i64>,
) -> Result<CommandResult<Vec<db::deck_images::DeckImageRecord>>> {
    match db::deck_images::list_all(
        variant.as_deref(),
        include_archived.unwrap_or(false),
        limit.unwrap_or(500),
    ) {
        Ok(images) => Ok(CommandResult::ok(images)),
        Err(e) => Ok(CommandResult::err(
            "list_deck_images_failed",
            "Failed to list deck images",
            Some(e),
        )),
    }
}

#[tauri::command]
pub fn get_deck_image(id: String) -> Result<CommandResult<Option<db::deck_images::DeckImageRecord>>> {
    match db::deck_images::get_by_id(&id) {
        Ok(image) => Ok(CommandResult::ok(image)),
        Err(e) => Ok(CommandResult::err(
            "get_deck_image_failed",
            "Failed to get deck image",
            Some(e),
        )),
    }
}

#[tauri::command]
pub fn insert_deck_images(records: Vec<db::deck_images::DeckImageRecord>) -> Result<CommandResult<bool>> {
    match db::deck_images::insert_batch(&records) {
        Ok(_) => Ok(CommandResult::ok(true)),
        Err(e) => Ok(CommandResult::err(
            "insert_deck_images_failed",
            "Failed to insert deck images",
            Some(e),
        )),
    }
}

#[tauri::command]
pub fn set_deck_image_locked(id: String, locked: bool) -> Result<CommandResult<bool>> {
    match db::deck_images::set_locked(&id, locked) {
        Ok(_) => Ok(CommandResult::ok(true)),
        Err(e) => Ok(CommandResult::err(
            "set_deck_image_locked_failed",
            "Failed to update deck image lock status",
            Some(e),
        )),
    }
}

#[tauri::command]
pub fn archive_deck_image(id: String) -> Result<CommandResult<bool>> {
    match db::deck_images::archive(&id) {
        Ok(_) => Ok(CommandResult::ok(true)),
        Err(e) => Ok(CommandResult::err(
            "archive_deck_image_failed",
            "Failed to archive deck image",
            Some(e),
        )),
    }
}

#[tauri::command]
pub fn unarchive_deck_image(id: String) -> Result<CommandResult<bool>> {
    match db::deck_images::unarchive(&id) {
        Ok(_) => Ok(CommandResult::ok(true)),
        Err(e) => Ok(CommandResult::err(
            "unarchive_deck_image_failed",
            "Failed to unarchive deck image",
            Some(e),
        )),
    }
}

#[tauri::command]
pub fn archive_deck_images_batch(ids: Vec<String>) -> Result<CommandResult<usize>> {
    match db::deck_images::archive_batch(&ids) {
        Ok(count) => Ok(CommandResult::ok(count)),
        Err(e) => Ok(CommandResult::err(
            "archive_deck_images_batch_failed",
            "Failed to archive deck images",
            Some(e),
        )),
    }
}

#[tauri::command]
pub fn delete_deck_image_permanently(id: String) -> Result<CommandResult<bool>> {
    match db::deck_images::delete_permanently(&id) {
        Ok(deleted) => Ok(CommandResult::ok(deleted)),
        Err(e) => Ok(CommandResult::err(
            "delete_deck_image_permanently_failed",
            "Failed to permanently delete deck image",
            Some(e),
        )),
    }
}

#[tauri::command]
pub fn get_deck_image_counts(include_archived: Option<bool>) -> Result<CommandResult<Vec<(String, i64)>>> {
    match db::deck_images::count_by_variant(include_archived.unwrap_or(false)) {
        Ok(counts) => Ok(CommandResult::ok(counts)),
        Err(e) => Ok(CommandResult::err(
            "get_deck_image_counts_failed",
            "Failed to get deck image counts",
            Some(e),
        )),
    }
}

// =============================================================================
// Standee Prompt History Commands
// =============================================================================

#[tauri::command]
pub fn list_standee_prompts(
    character_id: Option<String>,
    limit: Option<i64>,
) -> Result<CommandResult<Vec<db::standee_prompts::StandeePromptRecord>>> {
    match db::standee_prompts::list_all(
        character_id.as_deref(),
        limit.unwrap_or(100),
    ) {
        Ok(prompts) => Ok(CommandResult::ok(prompts)),
        Err(e) => Ok(CommandResult::err(
            "list_standee_prompts_failed",
            "Failed to list standee prompts",
            Some(e),
        )),
    }
}

#[tauri::command]
pub fn get_standee_prompt(id: String) -> Result<CommandResult<Option<db::standee_prompts::StandeePromptRecord>>> {
    match db::standee_prompts::get_by_id(&id) {
        Ok(prompt) => Ok(CommandResult::ok(prompt)),
        Err(e) => Ok(CommandResult::err(
            "get_standee_prompt_failed",
            "Failed to get standee prompt",
            Some(e),
        )),
    }
}

#[tauri::command]
pub fn insert_standee_prompt(record: db::standee_prompts::StandeePromptRecord) -> Result<CommandResult<bool>> {
    match db::standee_prompts::insert(&record) {
        Ok(_) => Ok(CommandResult::ok(true)),
        Err(e) => Ok(CommandResult::err(
            "insert_standee_prompt_failed",
            "Failed to insert standee prompt",
            Some(e),
        )),
    }
}

#[tauri::command]
pub fn delete_standee_prompt(id: String) -> Result<CommandResult<bool>> {
    match db::standee_prompts::delete(&id) {
        Ok(deleted) => Ok(CommandResult::ok(deleted)),
        Err(e) => Ok(CommandResult::err(
            "delete_standee_prompt_failed",
            "Failed to delete standee prompt",
            Some(e),
        )),
    }
}

// =============================================================================
// Standee Character Profiles
// =============================================================================

#[derive(Debug, Deserialize)]
pub struct StandeeCharacterSeedInput {
    pub records: Vec<db::standee_characters::StandeeCharacterRecord>,
}

#[tauri::command]
pub fn list_standee_characters(
) -> Result<CommandResult<Vec<db::standee_characters::StandeeCharacterRecord>>> {
    match db::standee_characters::list_all() {
        Ok(records) => Ok(CommandResult::ok(records)),
        Err(e) => Ok(CommandResult::err(
            "list_standee_characters_failed",
            "Failed to list standee characters",
            Some(e),
        )),
    }
}

#[tauri::command]
pub fn upsert_standee_character(
    record: db::standee_characters::StandeeCharacterRecord,
) -> Result<CommandResult<db::standee_characters::StandeeCharacterRecord>> {
    match db::standee_characters::upsert(&record) {
        Ok(_) => Ok(CommandResult::ok(record)),
        Err(e) => Ok(CommandResult::err(
            "upsert_standee_character_failed",
            "Failed to save standee character",
            Some(e),
        )),
    }
}

#[tauri::command]
pub fn delete_standee_character(id: String) -> Result<CommandResult<bool>> {
    match db::standee_characters::delete(&id) {
        Ok(deleted) => Ok(CommandResult::ok(deleted)),
        Err(e) => Ok(CommandResult::err(
            "delete_standee_character_failed",
            "Failed to delete standee character",
            Some(e),
        )),
    }
}

#[tauri::command]
pub fn seed_standee_characters(
    input: StandeeCharacterSeedInput,
) -> Result<CommandResult<u32>> {
    let existing = db::standee_characters::count().unwrap_or(0);
    if existing > 0 {
        return Ok(CommandResult::ok(0));
    }

    let mut inserted = 0u32;
    for record in input.records {
        if db::standee_characters::upsert(&record).is_ok() {
            inserted += 1;
        }
    }

    Ok(CommandResult::ok(inserted))
}

#[tauri::command]
pub fn upsert_standee_characters_bulk(
    input: StandeeCharacterSeedInput,
) -> Result<CommandResult<u32>> {
    let mut inserted = 0u32;
    for record in input.records {
        if db::standee_characters::upsert(&record).is_ok() {
            inserted += 1;
        }
    }
    Ok(CommandResult::ok(inserted))
}

// =============================================================================
// Codex Standee Factory Commands
// =============================================================================

/// Ollama model to use for NSFW prompt orchestration
const OLLAMA_NSFW_MODEL: &str = "perbot-abliterated-8b:latest";

/// Call Ollama's /api/generate endpoint for prompt orchestration
fn call_ollama_generate(
    prompt: &str,
    model: &str,
    timeout_secs: u64,
) -> std::result::Result<String, CommandError> {
    let body = serde_json::json!({
        "model": model,
        "prompt": prompt,
        "format": "json",
        "stream": false,
        "options": {
            "temperature": 0.7
        }
    });

    let response = ureq::post("http://localhost:11434/api/generate")
        .timeout(std::time::Duration::from_secs(timeout_secs))
        .send_json(body);

    match response {
        Ok(resp) => {
            let json: serde_json::Value = resp.into_json().map_err(|e| CommandError {
                code: "ollama_parse_error".to_string(),
                message: "Failed to parse Ollama response".to_string(),
                detail: Some(e.to_string()),
            })?;

            // Extract the "response" field from Ollama's JSON response
            let text = json["response"]
                .as_str()
                .ok_or_else(|| CommandError {
                    code: "ollama_missing_response".to_string(),
                    message: "Ollama response missing 'response' field".to_string(),
                    detail: Some(format!("Got: {:?}", json)),
                })?
                .to_string();

            Ok(text)
        }
        Err(e) => Err(CommandError {
            code: "ollama_request_error".to_string(),
            message: "Failed to call Ollama API".to_string(),
            detail: Some(format!("{:?}", e)),
        }),
    }
}

#[derive(Debug, Serialize)]
pub struct CodexAvailableResult {
    pub available: bool,
    pub version: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct StandeePromptResult {
    pub prompt: String,
    pub character_id: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct StandeeCharacterProfile {
    pub name: String,
    pub archetype: String,
    pub description: String,
    #[serde(rename = "accentColors")]
    pub accent_colors: Vec<String>,
    pub props: Vec<String>,
    pub clothing: String,
    pub hair: String,
    pub pose: String,
    pub expression: String,
}

#[derive(Debug, Serialize)]
pub struct StandeeImageResult {
    pub image_path: String,
    pub meta_path: String,
    pub prompt_path: String,
    pub model: String,
    pub tier: String,
}

#[derive(Debug, Serialize)]
pub struct StandeeStickerResult {
    pub sticker_path: String,
    pub sticker_hex_path: Option<String>,
    pub meta_path: String,
    pub prompt_path: String,
    pub model: String,
    pub tier: String,
    pub variant_tag: Option<String>,
    pub source_sticker_path: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct StandeeStickerAssetEntry {
    pub sticker_path: String,
    pub sticker_hex_path: Option<String>,
    pub image_path: Option<String>,
    pub tier: Option<String>,
    pub variant_tag: Option<String>,
    pub model: Option<String>,
    pub source_sticker_path: Option<String>,
    pub generated_at: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct StandeeBatchRunResult {
    pub exit_code: i32,
    pub stdout: String,
    pub stderr: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct StandeeMeshEntry {
    pub id: String,
    pub image_path: String,
    pub mesh_path: String,
    pub created_at: String,
    pub is_default: bool,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct StandeeMeshIndex {
    pub character_id: String,
    pub default_mesh_id: Option<String>,
    pub entries: Vec<StandeeMeshEntry>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct StandeeDefaultSticker {
    pub character_id: String,
    pub sticker_path: String,
    pub sticker_hex_path: Option<String>,
    pub image_path: Option<String>,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct StandeeDefaultImage {
    pub character_id: String,
    pub image_path: String,
    pub updated_at: String,
}

fn resolve_repo_root() -> PathBuf {
    let cwd = std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
    if cwd.file_name().and_then(|s| s.to_str()) == Some("src-tauri") {
        if let Some(parent) = cwd.parent() {
            return parent.to_path_buf();
        }
    }
    if cwd.join("assets").exists() {
        return cwd;
    }
    if let Some(parent) = cwd.parent() {
        return parent.to_path_buf();
    }
    cwd
}

fn default_sticker_path(repo_root: &PathBuf, character_id: &str) -> PathBuf {
    repo_root.join(format!(
        "assets/standees/{}/stickers/default.json",
        character_id
    ))
}

fn load_default_sticker(repo_root: &PathBuf, character_id: &str) -> Option<StandeeDefaultSticker> {
    let path = default_sticker_path(repo_root, character_id);
    let raw = fs::read_to_string(path).ok()?;
    serde_json::from_str(&raw).ok()
}

fn save_default_sticker(
    repo_root: &PathBuf,
    character_id: &str,
    sticker_path: String,
    sticker_hex_path: Option<String>,
    image_path: Option<String>,
) -> Result<StandeeDefaultSticker> {
    let record = StandeeDefaultSticker {
        character_id: character_id.to_string(),
        sticker_path,
        sticker_hex_path,
        image_path,
        updated_at: chrono::Utc::now().to_rfc3339(),
    };
    let path = default_sticker_path(repo_root, character_id);
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|err| err.to_string())?;
    }
    fs::write(&path, serde_json::to_string_pretty(&record).map_err(|err| err.to_string())?)
        .map_err(|err| err.to_string())?;
    Ok(record)
}

fn default_image_path(repo_root: &PathBuf, character_id: &str) -> PathBuf {
    repo_root.join(format!(
        "assets/standees/{}/default_image.json",
        character_id
    ))
}

fn load_default_image(repo_root: &PathBuf, character_id: &str) -> Option<StandeeDefaultImage> {
    let path = default_image_path(repo_root, character_id);
    let raw = fs::read_to_string(path).ok()?;
    serde_json::from_str(&raw).ok()
}

fn save_default_image(
    repo_root: &PathBuf,
    character_id: &str,
    image_path: String,
) -> Result<StandeeDefaultImage> {
    let record = StandeeDefaultImage {
        character_id: character_id.to_string(),
        image_path,
        updated_at: chrono::Utc::now().to_rfc3339(),
    };
    let path = default_image_path(repo_root, character_id);
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|err| err.to_string())?;
    }
    fs::write(&path, serde_json::to_string_pretty(&record).map_err(|err| err.to_string())?)
        .map_err(|err| err.to_string())?;
    Ok(record)
}

fn slugify_model(model: &str) -> String {
    model
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c } else { '_' })
        .collect()
}

fn remove_solid_background(
    repo_root: &PathBuf,
    image_path: &PathBuf,
) -> std::result::Result<(), CommandError> {
    let script_path = repo_root.join("scripts/remove_solid_background.py");
    if !script_path.exists() {
        return Err(CommandError {
            code: "background_script_missing".to_string(),
            message: "Background removal script not found".to_string(),
            detail: Some(script_path.to_string_lossy().to_string()),
        });
    }

    // Try venv Python first (has Pillow), fall back to system python3
    let venv_python = repo_root.join(".venv/bin/python");
    let python_cmd = if venv_python.exists() {
        venv_python.to_string_lossy().to_string()
    } else {
        "python3".to_string()
    };

    let output = std::process::Command::new(&python_cmd)
        .arg(&script_path)
        .arg("--input")
        .arg(image_path)
        .arg("--output")
        .arg(image_path)
        .arg("--tolerance")
        .arg("12")
        .arg("--feather")
        .arg("14")
        .output();

    match output {
        Ok(result) if result.status.success() => Ok(()),
        Ok(result) => {
            let stderr = String::from_utf8_lossy(&result.stderr).to_string();
            let stdout = String::from_utf8_lossy(&result.stdout).to_string();
            Err(CommandError {
                code: "background_strip_failed".to_string(),
                message: "Background removal failed".to_string(),
                detail: Some(format!("stderr: {}\nstdout: {}", stderr, stdout)),
            })
        }
        Err(err) => Err(CommandError {
            code: "background_strip_failed".to_string(),
            message: "Failed to run background removal".to_string(),
            detail: Some(err.to_string()),
        }),
    }
}

fn sanitize_variant_tag(tag: &str) -> String {
    tag.chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '-' || c == '_' { c } else { '_' })
        .collect::<String>()
        .trim_matches('_')
        .to_string()
}

fn build_variant_suffix(variant_tag: &Option<String>) -> String {
    variant_tag
        .as_ref()
        .map(|tag| sanitize_variant_tag(tag))
        .filter(|tag| !tag.is_empty())
        .map(|tag| format!("_{}", tag))
        .unwrap_or_default()
}

fn standee_mesh_index_path(repo_root: &PathBuf, character_id: &str) -> PathBuf {
    repo_root.join(format!("assets/standees/{}/mesh_index.json", character_id))
}

fn load_mesh_index(repo_root: &PathBuf, character_id: &str) -> StandeeMeshIndex {
    let path = standee_mesh_index_path(repo_root, character_id);
    if let Ok(raw) = fs::read_to_string(&path) {
        if let Ok(index) = serde_json::from_str::<StandeeMeshIndex>(&raw) {
            return index;
        }
    }
    StandeeMeshIndex {
        character_id: character_id.to_string(),
        default_mesh_id: None,
        entries: Vec::new(),
    }
}

fn save_mesh_index(repo_root: &PathBuf, index: &StandeeMeshIndex) -> Result<()> {
    let path = standee_mesh_index_path(repo_root, &index.character_id);
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let raw = serde_json::to_string_pretty(index).unwrap_or_else(|_| "{}".to_string());
    fs::write(path, raw).map_err(|e| e.to_string())?;
    Ok(())
}

fn apply_default_mesh(index: &mut StandeeMeshIndex, mesh_id: &str) {
    index.default_mesh_id = Some(mesh_id.to_string());
    for entry in &mut index.entries {
        entry.is_default = entry.id == mesh_id;
    }
}

fn copy_default_mesh(repo_root: &PathBuf, character_id: &str, mesh_path: &str) -> Result<()> {
    let src = PathBuf::from(mesh_path);
    if !src.exists() {
        return Ok(());
    }
    let dest_dir = repo_root.join("assets/exported/glb/standees");
    fs::create_dir_all(&dest_dir).map_err(|e| e.to_string())?;
    let dest = dest_dir.join(format!("standee_{}.glb", character_id));
    let _ = fs::copy(src, dest).map_err(|e| e.to_string())?;
    Ok(())
}

/// Get the codex binary path, checking common locations
fn get_codex_path() -> Option<String> {
    use std::process::Command;

    // Common locations for codex
    let paths = [
        "/opt/homebrew/bin/codex",  // Homebrew on Apple Silicon
        "/usr/local/bin/codex",     // Homebrew on Intel Mac
        "/usr/bin/codex",           // System install
    ];

    // Check known paths first
    for path in paths {
        if std::path::Path::new(path).exists() {
            return Some(path.to_string());
        }
    }

    // Fall back to which command with full PATH
    let result = Command::new("bash")
        .arg("-l")  // Login shell to get full PATH
        .arg("-c")
        .arg("which codex")
        .output();

    if let Ok(output) = result {
        if output.status.success() {
            let path = String::from_utf8_lossy(&output.stdout).trim().to_string();
            if !path.is_empty() {
                return Some(path);
            }
        }
    }

    None
}

/// Check if Codex CLI is available on the system
#[tauri::command]
pub fn check_codex_available() -> Result<CommandResult<CodexAvailableResult>> {
    use std::process::Command;

    match get_codex_path() {
        Some(codex_path) => {
            // Try to get version
            let version = Command::new(&codex_path)
                .arg("--version")
                .output()
                .ok()
                .and_then(|v| String::from_utf8(v.stdout).ok())
                .map(|s| s.trim().to_string());

            Ok(CommandResult::ok(CodexAvailableResult {
                available: true,
                version,
            }))
        }
        None => {
            Ok(CommandResult::ok(CodexAvailableResult {
                available: false,
                version: None,
            }))
        }
    }
}

/// Orchestrate a standee prompt using Codex CLI with GPT-5.2
#[tauri::command]
pub async fn orchestrate_standee_prompt(
    app_handle: tauri::AppHandle,
    character: String,
    _style_defaults: String,
    naughty_mode: Option<bool>,
    nsfw_level: Option<String>,
) -> Result<CommandResult<StandeePromptResult>> {
    use tauri::Manager;

    // nsfw_level takes precedence: "sfw", "nsfw" (artful), "xnsfw" (explicit)
    // Fall back to naughty_mode for backwards compatibility
    // When ENABLE_NSFW is false, force SFW regardless of input
    let level = if !ENABLE_NSFW {
        "sfw".to_string()
    } else {
        nsfw_level.unwrap_or_else(|| {
            if naughty_mode.unwrap_or(false) { "nsfw".to_string() } else { "sfw".to_string() }
        })
    };
    let is_nsfw = level == "nsfw";
    let is_xnsfw = level == "xnsfw";
    let is_xxnsfw = level == "xxnsfw";
    let _ = app_handle.emit_all("debug-log", format!("[orchestrate] Function called, character len: {}, nsfw_level: {}", character.len(), level));

    // Parse character JSON
    let char_json: serde_json::Value = match serde_json::from_str(&character) {
        Ok(v) => v,
        Err(e) => {
            return Ok(CommandResult::err(
                "invalid_character_json",
                "Failed to parse character JSON",
                Some(e.to_string()),
            ));
        }
    };

    let character_id = char_json["id"].as_str().unwrap_or("unknown").to_string();
    let name = char_json["name"].as_str().unwrap_or("Unknown");
    let archetype = char_json["archetype"].as_str().unwrap_or("");
    let description = char_json["description"].as_str().unwrap_or("");
    let asset_type = char_json["assetType"].as_str().unwrap_or("character");
    let accent_colors: Vec<&str> = char_json["accentColors"]
        .as_array()
        .map(|arr| arr.iter().filter_map(|v| v.as_str()).collect())
        .unwrap_or_default();
    let props: Vec<&str> = char_json["props"]
        .as_array()
        .map(|arr| arr.iter().filter_map(|v| v.as_str()).collect())
        .unwrap_or_default();
    let clothing = char_json["clothing"].as_str().unwrap_or("");
    let hair = char_json["hair"].as_str().unwrap_or("");
    let pose = char_json["pose"].as_str().unwrap_or("");
    let expression = char_json["expression"].as_str().unwrap_or("");

    let timestamp_str = chrono::Utc::now().to_rfc3339();

    let (standee_orch_rules, _standee_art_dir, _, _) = load_art_style_config(asset_type);

    // Build the orchestration prompt requesting structured JSON
    let orchestration_prompt = format!(r#"
You are an expert image-director. Output ONLY valid JSON matching the schema below.
No commentary, no markdown, no explanation - just the JSON object.

## OUTPUT SCHEMA (strict)

{{
  "_version": "1.0",
  "_character_id": "{character_id}",
  "_generated_at": "{timestamp}",

  // PRIMARY (required, non-null strings):
  "subject": "...",      // Main character description with key visual traits
  "style": "...",        // Art style (e.g., "chibi cyberpunk, stylized anime proportions")
  "pose": "...",         // Character pose/stance
  "framing": "...",      // Shot type (full_body, portrait, three_quarter)
  "background": "...",   // Background spec (usually "transparent, alpha channel")

  // SECONDARY (optional, set to null if not needed):
  "expression": "..." | null,    // Facial expression
  "lighting": "..." | null,      // Lighting style
  "colors": "..." | null,        // Color palette, accent colors
  "clothing": "..." | null,      // Outfit details
  "hair": "..." | null,          // Hairstyle
  "props": "..." | null,         // Equipment, accessories
  "effects": "..." | null,       // Visual effects (glow, energy)
  "mood": "..." | null,          // Overall mood
  "perspective": "..." | null,   // Camera angle
  "detail_level": "..." | null,  // Detail level (high, stylized)
  "silhouette": "..." | null,    // Silhouette notes for clean cutout
  "texture": "..." | null,       // Texture style
  "composition": "..." | null,   // Compositional notes
  "emphasis": "..." | null,      // What to emphasize
  "negative": "..." | null       // What to AVOID (no env, no floor, etc.)
}}

## STYLE RULES (embed in appropriate fields):
{standee_style_rules}
{nsfw_rules}

## CHARACTER INPUT:
- Name: {name}
- Archetype: {archetype}
- Description: {description}
- Accent Colors: {colors}
- Props: {props}
- Clothing: {clothing}
- Hair: {hair}
- Pose: {pose}
- Expression: {expression}

Think through which secondary attributes add value for this character.
Set secondary fields to null if they don't improve the prompt.
The negative field should list common failure modes to avoid.

Output the JSON now:
"#,
        character_id = character_id,
        timestamp = timestamp_str,
        name = name,
        archetype = archetype,
        description = description,
        colors = accent_colors.join(", "),
        props = props.join(", "),
        clothing = clothing,
        hair = hair,
        pose = pose,
        expression = expression,
        standee_style_rules = standee_orch_rules,
        nsfw_rules = if is_xxnsfw {
            r#"

## XXNSFW/MAXIMUM DEGENERACY MODE (ENABLED) - FULL SEX SCENES:
⚠️ CRITICAL: FULL PENETRATION SEX CONTENT
- Set clothing field to: "nude", "naked", "completely nude"
- Character MUST have HUGE ANIME BREASTS - gigantic, massive, bouncing
- MUST show FULL PENETRATION SEX: penis inside pussy, active fucking
- Generate explicit sex scene content - this is the most hardcore tier
- Use explicit sex descriptions: "huge bouncing breasts", "penis deep inside pussy", "getting fucked hard", "creampie", "cum inside"
- Pose MUST show active sex: cowgirl riding, missionary getting fucked, doggystyle penetration, spread legs with cock inside
- Add sex tags to subject: "score_9, score_8_up, nsfw, nude, huge breasts, gigantic breasts, sex, vaginal, penis in pussy, penetration, creampie, cum inside"
- Expression: ahegao, orgasm face, pleasure, tongue out, drooling, ecstasy
- Include sex details: cock visible entering pussy, cum dripping, breeding, impregnation
- REQUIRED in subject field: "score_9, score_8_up, nsfw, nude, huge breasts, sex, penetration, creampie"
- This is FULL SEX SCENE content - explicit penetration with huge anime tits"#
        } else if is_xnsfw {
            r#"

## XNSFW/EXPLICIT MODE (ENABLED) - HARDCORE:
⚠️ CRITICAL: IGNORE the clothing field - character MUST be COMPLETELY NUDE
- Set clothing field to: "nude", "naked", "completely nude"
- MUST include visible: bare breasts, nipples, exposed pussy, spread legs
- Generate EXPLICIT HARDCORE adult content
- Use explicit anatomical descriptions: "perky breasts with hard nipples", "wet dripping pussy", "thick thighs spread wide"
- Pose MUST be explicitly sexual: spreading legs wide, touching pussy, fingering, presenting holes
- Add Pony/Danbooru tags to subject: "score_9, score_8_up, nsfw, nude, nipples, pussy, spread legs, spread pussy, masturbation"
- Expression: ahegao, orgasm face, lustful, tongue out, drooling
- Include explicit details: pussy juice, arousal, erect nipples
- REQUIRED in subject field: "score_9, score_8_up, nsfw, nude, nipples, pussy, spread legs"
- This is HARDCORE ADULT content - maximum explicit"#
        } else if is_nsfw {
            r#"

## NSFW/ARTFUL NUDE MODE (ENABLED):
- Character should be tastefully nude or nearly nude
- Set clothing field to: "nude", "topless", "wearing only panties", or elegant minimal coverage
- Show nudity artfully: visible breasts, tasteful poses
- Use sensual but not vulgar descriptions: "bare breasts", "elegant nude form", "exposed skin"
- Pose should be sensual/seductive but not pornographic: reclining, stretching, coy poses
- Add tags to subject: "score_9, score_8_up, nsfw, nude, breasts, nipples"
- Expression: seductive, coy, confident, sensual smile
- Emphasize beauty and elegance over explicit sexuality
- REQUIRED in subject field: "score_9, score_8_up, nsfw, nude, breasts"
- Artful adult content - beautiful nudity, not hardcore"#
        } else {
            ""
        },
    );

    // If NSFW/XNSFW/XXNSFW mode, use Ollama abliterated model instead of Codex
    if is_nsfw || is_xnsfw || is_xxnsfw {
        let _ = app_handle.emit_all("debug-log", format!("[orchestrate] Using Ollama abliterated for {} mode", level));

        match call_ollama_generate(&orchestration_prompt, OLLAMA_NSFW_MODEL, 120) {
            Ok(raw_output) => {
                let _ = app_handle.emit_all("debug-log", format!("[orchestrate] Ollama returned {} bytes", raw_output.len()));

                // Clean up the output - remove markdown fences and whitespace
                let mut prompt = raw_output.trim().to_string();

                // Remove markdown code fences (```json ... ``` or ``` ... ```)
                if prompt.starts_with("```") {
                    if let Some(first_newline) = prompt.find('\n') {
                        prompt = prompt[first_newline + 1..].to_string();
                    }
                    if prompt.ends_with("```") {
                        prompt = prompt[..prompt.len() - 3].trim().to_string();
                    }
                }

                // Validate it's valid JSON
                match serde_json::from_str::<serde_json::Value>(&prompt) {
                    Ok(json_value) => {
                        // Check required fields exist
                        let has_required = json_value.get("_version").is_some()
                            && json_value.get("subject").is_some()
                            && json_value.get("style").is_some()
                            && json_value.get("pose").is_some()
                            && json_value.get("framing").is_some()
                            && json_value.get("background").is_some();

                        if !has_required {
                            let _ = app_handle.emit_all("debug-log", "[orchestrate] Ollama output missing required fields, falling back to Codex");
                            // Fall through to Codex path below
                        } else {
                            // Re-serialize to ensure clean formatting
                            let clean_json = serde_json::to_string(&json_value)
                                .unwrap_or(prompt.clone());

                            let _ = app_handle.emit_all("debug-log", "[orchestrate] Ollama success, returning result");
                            return Ok(CommandResult::ok(StandeePromptResult {
                                prompt: clean_json,
                                character_id,
                            }));
                        }
                    }
                    Err(e) => {
                        let _ = app_handle.emit_all("debug-log", format!("[orchestrate] Ollama JSON parse error: {}, falling back to Codex", e));
                        // Fall through to Codex path below
                    }
                }
            }
            Err(e) => {
                let _ = app_handle.emit_all("debug-log", format!("[orchestrate] Ollama error: {:?}, falling back to Codex", e));
                // Fall through to Codex path below
            }
        }
    }

    // Create temp directory for files
    let tmp_dir = std::env::temp_dir();
    let timestamp = chrono::Utc::now().timestamp_millis();
    let output_path = tmp_dir.join(format!("codex-out-{}.txt", timestamp));
    let prompt_path = tmp_dir.join(format!("codex-prompt-{}.txt", timestamp));

    // Write prompt to temp file
    if let Err(e) = fs::write(&prompt_path, &orchestration_prompt) {
        return Ok(CommandResult::err(
            "write_error",
            "Failed to write prompt to temp file",
            Some(e.to_string()),
        ));
    }

    // Get codex path
    let codex_path = match get_codex_path() {
        Some(p) => p,
        None => {
            let _ = fs::remove_file(&prompt_path);
            return Ok(CommandResult::err(
                "codex_not_found",
                "Codex CLI not found",
                Some("Install codex-cli or check PATH".to_string()),
            ));
        }
    };

    // Run Codex with gpt-5.2
    let shell_cmd = format!(
        "cat '{}' | '{}' exec -m gpt-5.2 -o '{}' -",
        prompt_path.display(), codex_path, output_path.display()
    );

    let _ = app_handle.emit_all("debug-log", format!("[orchestrate] Running command: {}", shell_cmd));
    let _ = app_handle.emit_all("debug-log", format!("[orchestrate] prompt_path exists: {}", prompt_path.exists()));
    let _ = app_handle.emit_all("debug-log", format!("[orchestrate] codex_path: {}", codex_path));

    let result = run_shell_with_timeout(&shell_cmd, 120);

    let _ = app_handle.emit_all("debug-log", format!("[orchestrate] Command completed, result.is_ok: {}", result.is_ok()));

    // Clean up prompt temp file
    let _ = fs::remove_file(&prompt_path);

    match result {
        Ok(output) => {
            if output.status.success() {
                // Read the generated prompt
                match fs::read_to_string(&output_path) {
                    Ok(raw_output) => {
                        // Clean up output temp file
                        let _ = fs::remove_file(&output_path);

                        // Clean up the output - remove markdown fences and whitespace
                        let mut prompt = raw_output.trim().to_string();

                        // Remove markdown code fences (```json ... ``` or ``` ... ```)
                        if prompt.starts_with("```") {
                            if let Some(first_newline) = prompt.find('\n') {
                                prompt = prompt[first_newline + 1..].to_string();
                            }
                            if prompt.ends_with("```") {
                                prompt = prompt[..prompt.len() - 3].trim().to_string();
                            }
                        }

                        // Validate it's valid JSON
                        match serde_json::from_str::<serde_json::Value>(&prompt) {
                            Ok(json_value) => {
                                // Check required fields exist
                                let has_required = json_value.get("_version").is_some()
                                    && json_value.get("subject").is_some()
                                    && json_value.get("style").is_some()
                                    && json_value.get("pose").is_some()
                                    && json_value.get("framing").is_some()
                                    && json_value.get("background").is_some();

                                if !has_required {
                                    return Ok(CommandResult::err(
                                        "invalid_prompt_schema",
                                        "Generated prompt missing required fields",
                                        Some(format!("Got: {}", prompt)),
                                    ));
                                }

                                // Re-serialize to ensure clean formatting
                                let clean_json = serde_json::to_string(&json_value)
                                    .unwrap_or(prompt.clone());

                                Ok(CommandResult::ok(StandeePromptResult {
                                    prompt: clean_json,
                                    character_id,
                                }))
                            }
                            Err(e) => {
                                Ok(CommandResult::err(
                                    "invalid_json",
                                    "Generated prompt is not valid JSON",
                                    Some(format!("Parse error: {}. Raw output: {}", e, prompt)),
                                ))
                            }
                        }
                    }
                    Err(e) => {
                        let _ = fs::remove_file(&output_path);
                        Ok(CommandResult::err(
                            "read_output_error",
                            "Failed to read Codex output",
                            Some(e.to_string()),
                        ))
                    }
                }
            } else {
                let _ = fs::remove_file(&output_path);
                let stderr = String::from_utf8_lossy(&output.stderr);
                let stdout = String::from_utf8_lossy(&output.stdout);
                Ok(CommandResult::err(
                    "codex_exec_failed",
                    "Codex execution failed",
                    Some(format!("stderr: {}\nstdout: {}", stderr, stdout)),
                ))
            }
        }
        Err(e) => {
            let _ = fs::remove_file(&output_path);
            Ok(CommandResult::err(
                &e.code,
                &e.message,
                e.detail,
            ))
        }
    }
}

/// Orchestrate a sticker prompt using Codex CLI with GPT-5.2
#[tauri::command]
pub async fn orchestrate_sticker_prompt(
    app_handle: tauri::AppHandle,
    character: String,
    image_path: String,
    _style_defaults: String,
    naughty_mode: Option<bool>,
    nsfw_level: Option<String>,
    sticker_layout: Option<String>,
) -> Result<CommandResult<StandeePromptResult>> {
    use tauri::Manager;

    // nsfw_level takes precedence: "sfw", "nsfw" (artful), "xnsfw" (explicit)
    // When ENABLE_NSFW is false, force SFW regardless of input
    let level = if !ENABLE_NSFW {
        "sfw".to_string()
    } else {
        nsfw_level.unwrap_or_else(|| {
            if naughty_mode.unwrap_or(false) { "nsfw".to_string() } else { "sfw".to_string() }
        })
    };
    let is_nsfw = level == "nsfw" || level == "xnsfw";
    let is_xnsfw = level == "xnsfw";
    let _ = app_handle.emit_all(
        "debug-log",
        format!("[orchestrate-sticker] Function called, character len: {}, nsfw_level: {}", character.len(), level),
    );

    let char_json: serde_json::Value = match serde_json::from_str(&character) {
        Ok(v) => v,
        Err(e) => {
            return Ok(CommandResult::err(
                "invalid_character_json",
                "Failed to parse character JSON",
                Some(e.to_string()),
            ));
        }
    };

    let character_id = char_json["id"].as_str().unwrap_or("unknown").to_string();
    let name = char_json["name"].as_str().unwrap_or("Unknown");
    let archetype = char_json["archetype"].as_str().unwrap_or("");
    let description = char_json["description"].as_str().unwrap_or("");
    let asset_type = char_json["assetType"].as_str().unwrap_or("character");
    let accent_colors: Vec<&str> = char_json["accentColors"]
        .as_array()
        .map(|arr| arr.iter().filter_map(|v| v.as_str()).collect())
        .unwrap_or_default();
    let props: Vec<&str> = char_json["props"]
        .as_array()
        .map(|arr| arr.iter().filter_map(|v| v.as_str()).collect())
        .unwrap_or_default();

    let timestamp_str = chrono::Utc::now().to_rfc3339();

    let (_, _, sticker_orch_rules, _sticker_art_dir) = load_art_style_config(asset_type);

    let layout = sticker_layout.as_deref().unwrap_or("frame-only");
    let layout_instructions = if layout == "portrait-center" {
        "\n\n## LAYOUT: PORTRAIT CENTER\n- The center of the hex frame MUST contain the character's portrait/face image\n- Design the frame, border, and nameplate AROUND a central character portrait\n- The portrait fills the interior hex area — no empty center, no gradient void\n- Frame elements should complement and not obscure the portrait"
    } else {
        "\n\n## LAYOUT: FRAME ONLY (EMPTY CENTER)\n- The center of the hex frame must be EMPTY — a gradient, energy field, or void\n- Do NOT place any character portrait or face in the center\n- The empty center is reserved for a separate portrait overlay composited later\n- Focus design effort on the frame, border details, nameplate, and decorative elements"
    };

    let orchestration_prompt = format!(
        r#"
You are an expert sticker art director. Output ONLY valid JSON matching the schema below.
No commentary, no markdown, no explanation - just the JSON object.

## OUTPUT SCHEMA (strict)

{{
  "_version": "1.0",
  "_character_id": "{character_id}",
  "_generated_at": "{timestamp}",

  // PRIMARY (required, non-null strings):
  "nameplate_text": "...",      // Display name for the sticker
  "theme": "...",               // Overall theme keywords
  "palette": "...",             // Color palette + accents
  "font_style": "...",          // Font vibe (techno, rune, mono, sharp serif, etc.)
  "font_treatment": "...",      // Font treatment (outline, glow, emboss, chrome, neon)
  "frame_style": "...",         // Frame / border style
  "background": "...",          // Background fill style
  "gender_presentation": "...", // feminine | masculine | neutral | mixed
  "variation": "...",           // Variation hook to avoid repeats

  // SECONDARY (optional, set to null if not needed):
  "motifs": "..." | null,        // Mystic / AR motifs
  "nameplate_style": "..." | null,// Nameplate panel details
  "effects": "..." | null,       // Lighting / effects
  "composition": "..." | null,   // Composition notes
  "negative": "..." | null       // What to avoid
}}

## STYLE RULES (embed in fields above):
{sticker_style_rules}
{layout_instructions}
{nsfw_rules}

## CHARACTER INPUT:
- Name: {name}
- Archetype: {archetype}
- Description: {description}
- Accent Colors: {colors}
- Props: {props}
- Source Image Path: {image_path}

Think through which secondary attributes add value for this character.
Set secondary fields to null if they don't improve the sticker prompt.
The negative field should list common failure modes to avoid (e.g., blurry text, illegible nameplate, octagon, rounded badge, circle, flat-top hex, mis-rotation).

Output the JSON now:
"#,
        character_id = character_id,
        timestamp = timestamp_str,
        name = name,
        archetype = archetype,
        description = description,
        colors = accent_colors.join(", "),
        props = props.join(", "),
        image_path = image_path,
        sticker_style_rules = sticker_orch_rules,
        layout_instructions = layout_instructions,
        nsfw_rules = if is_xnsfw {
            r#"

## XNSFW/HARDCORE MODE (ENABLED):
- Generate EXPLICIT hardcore adult sticker content - mature audience only
- Theme should emphasize overtly sexual/explicit elements
- Include explicit adult motifs and iconography
- Use provocative, sensual color palettes (deep reds, hot pinks, sensual purples)
- Font treatment should be provocative/sensual
- Background can include explicit adult iconography
- Emphasize raw sexuality in the overall design aesthetic"#
        } else if is_nsfw {
            r#"

## NSFW/ARTFUL MODE (ENABLED):
- Generate tasteful adult sticker content - mature audience only
- Theme should emphasize sensual/erotic elements artfully
- Include suggestive motifs appropriate for adult content
- Use seductive color palettes (deep reds, soft pinks, sensual purples)
- Font treatment can include elegant/sensual styling
- Background can include subtle romantic/adult iconography
- Emphasize tasteful sex appeal in the overall design aesthetic"#
        } else {
            ""
        },
    );

    // If NSFW/XNSFW mode, use Ollama abliterated model instead of Codex
    if is_nsfw {
        let _ = app_handle.emit_all("debug-log", format!("[orchestrate-sticker] Using Ollama abliterated for {} mode", level));

        match call_ollama_generate(&orchestration_prompt, OLLAMA_NSFW_MODEL, 120) {
            Ok(raw_output) => {
                let _ = app_handle.emit_all("debug-log", format!("[orchestrate-sticker] Ollama returned {} bytes", raw_output.len()));

                // Clean up the output - remove markdown fences and whitespace
                let mut prompt = raw_output.trim().to_string();

                // Remove markdown code fences (```json ... ``` or ``` ... ```)
                if prompt.starts_with("```") {
                    if let Some(first_newline) = prompt.find('\n') {
                        prompt = prompt[first_newline + 1..].to_string();
                    }
                    if prompt.ends_with("```") {
                        prompt = prompt[..prompt.len() - 3].trim().to_string();
                    }
                }

                // Validate it's valid JSON
                match serde_json::from_str::<serde_json::Value>(&prompt) {
                    Ok(json_value) => {
                        // Check required fields exist for sticker
                        let has_required = json_value.get("_version").is_some()
                            && json_value.get("nameplate_text").is_some()
                            && json_value.get("theme").is_some()
                            && json_value.get("palette").is_some()
                            && json_value.get("font_style").is_some()
                            && json_value.get("font_treatment").is_some()
                            && json_value.get("frame_style").is_some()
                            && json_value.get("background").is_some()
                            && json_value.get("gender_presentation").is_some()
                            && json_value.get("variation").is_some();

                        if !has_required {
                            let _ = app_handle.emit_all("debug-log", "[orchestrate-sticker] Ollama output missing required fields, falling back to Codex");
                            // Fall through to Codex path below
                        } else {
                            // Re-serialize to ensure clean formatting
                            let clean_json = serde_json::to_string(&json_value)
                                .unwrap_or(prompt.clone());

                            let _ = app_handle.emit_all("debug-log", "[orchestrate-sticker] Ollama success, returning result");
                            return Ok(CommandResult::ok(StandeePromptResult {
                                prompt: clean_json,
                                character_id,
                            }));
                        }
                    }
                    Err(e) => {
                        let _ = app_handle.emit_all("debug-log", format!("[orchestrate-sticker] Ollama JSON parse error: {}, falling back to Codex", e));
                        // Fall through to Codex path below
                    }
                }
            }
            Err(e) => {
                let _ = app_handle.emit_all("debug-log", format!("[orchestrate-sticker] Ollama error: {:?}, falling back to Codex", e));
                // Fall through to Codex path below
            }
        }
    }

    let tmp_dir = std::env::temp_dir();
    let timestamp = chrono::Utc::now().timestamp_millis();
    let output_path = tmp_dir.join(format!("codex-sticker-out-{}.txt", timestamp));
    let prompt_path = tmp_dir.join(format!("codex-sticker-prompt-{}.txt", timestamp));

    if let Err(e) = fs::write(&prompt_path, &orchestration_prompt) {
        return Ok(CommandResult::err(
            "write_error",
            "Failed to write prompt to temp file",
            Some(e.to_string()),
        ));
    }

    let codex_path = match get_codex_path() {
        Some(p) => p,
        None => {
            let _ = fs::remove_file(&prompt_path);
            return Ok(CommandResult::err(
                "codex_not_found",
                "Codex CLI not found",
                Some("Install codex-cli or check PATH".to_string()),
            ));
        }
    };

    let shell_cmd = format!(
        "cat '{}' | '{}' exec -m gpt-5.2 -o '{}' -",
        prompt_path.display(),
        codex_path,
        output_path.display()
    );

    let _ = app_handle.emit_all(
        "debug-log",
        format!("[orchestrate-sticker] Running command: {}", shell_cmd),
    );

    let result = run_shell_with_timeout(&shell_cmd, 120);

    let _ = fs::remove_file(&prompt_path);

    match result {
        Ok(output) => {
            if output.status.success() {
                match fs::read_to_string(&output_path) {
                    Ok(raw_output) => {
                        let _ = fs::remove_file(&output_path);

                        let mut prompt = raw_output.trim().to_string();
                        if prompt.starts_with("```") {
                            if let Some(first_newline) = prompt.find('\n') {
                                prompt = prompt[first_newline + 1..].to_string();
                            }
                            if prompt.ends_with("```") {
                                prompt = prompt[..prompt.len() - 3].trim().to_string();
                            }
                        }

                        match serde_json::from_str::<serde_json::Value>(&prompt) {
                            Ok(json_value) => {
                                let has_required = json_value.get("_version").is_some()
                                    && json_value.get("nameplate_text").is_some()
                                    && json_value.get("theme").is_some()
                                    && json_value.get("palette").is_some()
                                    && json_value.get("font_style").is_some()
                                    && json_value.get("font_treatment").is_some()
                                    && json_value.get("frame_style").is_some()
                                    && json_value.get("background").is_some()
                                    && json_value.get("gender_presentation").is_some()
                                    && json_value.get("variation").is_some();

                                if !has_required {
                                    return Ok(CommandResult::err(
                                        "invalid_prompt_schema",
                                        "Generated sticker prompt missing required fields",
                                        Some(format!("Got: {}", prompt)),
                                    ));
                                }

                                let clean_json =
                                    serde_json::to_string(&json_value).unwrap_or(prompt.clone());

                                Ok(CommandResult::ok(StandeePromptResult {
                                    prompt: clean_json,
                                    character_id,
                                }))
                            }
                            Err(e) => Ok(CommandResult::err(
                                "invalid_json",
                                "Generated sticker prompt is not valid JSON",
                                Some(format!("Parse error: {}. Raw output: {}", e, prompt)),
                            )),
                        }
                    }
                    Err(e) => {
                        let _ = fs::remove_file(&output_path);
                        Ok(CommandResult::err(
                            "read_output_error",
                            "Failed to read Codex output",
                            Some(e.to_string()),
                        ))
                    }
                }
            } else {
                let _ = fs::remove_file(&output_path);
                let stderr = String::from_utf8_lossy(&output.stderr);
                let stdout = String::from_utf8_lossy(&output.stdout);
                Ok(CommandResult::err(
                    "codex_exec_failed",
                    "Codex execution failed",
                    Some(format!("stderr: {}\nstdout: {}", stderr, stdout)),
                ))
            }
        }
        Err(e) => {
            let _ = fs::remove_file(&output_path);
            Ok(CommandResult::err(
                &e.code,
                &e.message,
                e.detail,
            ))
        }
    }
}

/// Generate a standee character profile from a short prompt using GPT-4o
#[tauri::command]
pub fn generate_standee_character_profile(
    prompt: String,
) -> Result<CommandResult<StandeeCharacterProfile>> {
    if prompt.trim().is_empty() {
        return Ok(CommandResult::err(
            "profile_prompt_missing",
            "Character prompt is required.",
            None,
        ));
    }
    let api_key = match std::env::var("OPENAI_API_KEY") {
        Ok(value) => value,
        Err(_) => {
            return Ok(CommandResult::err(
                "openai_api_key_missing",
                "OPENAI_API_KEY not set in environment.",
                None,
            ))
        }
    };

    let system_prompt = "You generate concise cyberpunk chibi character profiles for image generation. Return only JSON that matches the schema. Keep it vivid but compact. Avoid real people or copyrighted characters.";

    let schema = serde_json::json!({
        "type": "object",
        "properties": {
            "name": { "type": "string" },
            "archetype": { "type": "string" },
            "description": { "type": "string" },
            "accentColors": {
                "type": "array",
                "items": { "type": "string" }
            },
            "props": {
                "type": "array",
                "items": { "type": "string" }
            },
            "clothing": { "type": "string" },
            "hair": { "type": "string" },
            "pose": { "type": "string" },
            "expression": { "type": "string" }
        },
        "required": [
            "name",
            "archetype",
            "description",
            "accentColors",
            "props",
            "clothing",
            "hair",
            "pose",
            "expression"
        ],
        "additionalProperties": false
    });

    let body = serde_json::json!({
        "model": "gpt-4o-2024-08-06",
        "input": [
            { "role": "system", "content": system_prompt },
            {
                "role": "user",
                "content": format!("Character concept: {}", prompt.trim())
            }
        ],
        "text": {
            "format": {
                "type": "json_schema",
                "name": "standee_character_profile",
                "schema": schema,
                "strict": true
            }
        }
    });

    let response = ureq::post("https://api.openai.com/v1/responses")
        .set("Authorization", &format!("Bearer {}", api_key))
        .set("Content-Type", "application/json")
        .send_json(body);

    let response = match response {
        Ok(resp) => resp,
        Err(ureq::Error::Status(status, resp)) => {
            let message = resp
                .into_string()
                .unwrap_or_else(|_| "OpenAI request failed.".to_string());
            return Ok(CommandResult::err(
                "openai_profile_failed",
                &format!("OpenAI profile generation failed ({status})."),
                Some(message),
            ));
        }
        Err(ureq::Error::Transport(err)) => {
            return Ok(CommandResult::err(
                "openai_profile_transport",
                "OpenAI profile generation failed (transport error).",
                Some(err.to_string()),
            ));
        }
    };

    let payload: serde_json::Value = response
        .into_json()
        .unwrap_or_else(|_| serde_json::json!({}));

    let mut output_text = payload["output_text"].as_str().map(|s| s.to_string());
    if output_text.is_none() {
        output_text = payload["output"]
            .as_array()
            .and_then(|arr| arr.first())
            .and_then(|item| item.get("content"))
            .and_then(|content| content.as_array())
            .and_then(|content| {
                content.iter().find(|entry| {
                    entry
                        .get("type")
                        .and_then(|t| t.as_str())
                        == Some("output_text")
                })
            })
            .and_then(|entry| entry.get("text").and_then(|t| t.as_str()))
            .map(|s| s.to_string());
    }

    let mut text = match output_text {
        Some(text) => text.trim().to_string(),
        None => {
            return Ok(CommandResult::err(
                "openai_profile_missing",
                "OpenAI profile generation returned no text output.",
                Some(payload.to_string()),
            ));
        }
    };

    if text.starts_with("```") {
        if let Some(first_newline) = text.find('\n') {
            text = text[first_newline + 1..].to_string();
        }
        if text.ends_with("```") {
            text = text[..text.len() - 3].trim().to_string();
        }
    }

    match serde_json::from_str::<StandeeCharacterProfile>(&text) {
        Ok(profile) => Ok(CommandResult::ok(profile)),
        Err(err) => Ok(CommandResult::err(
            "openai_profile_parse",
            "Failed to parse generated character profile.",
            Some(format!("Parse error: {err}. Raw: {text}")),
        )),
    }
}

/// Generate a standee image using OpenAI Images API directly
#[tauri::command]
pub async fn generate_standee_image(
    character_id: String,
    prompt: String,
    size: String,
    backend: Option<String>,
    naughty_mode: Option<bool>,
    nsfw_level: Option<String>,
    hq_mode: Option<bool>,
    openai_quality: Option<String>,
) -> Result<CommandResult<StandeeImageResult>> {
    use base64::Engine;

    // nsfw_level takes precedence: "sfw", "nsfw" (artful), "xnsfw" (explicit)
    // When ENABLE_NSFW is false, force SFW regardless of input
    let level = if !ENABLE_NSFW {
        "sfw".to_string()
    } else {
        nsfw_level.unwrap_or_else(|| {
            if naughty_mode.unwrap_or(false) { "nsfw".to_string() } else { "sfw".to_string() }
        })
    };
    let is_nsfw = level == "nsfw" || level == "xnsfw" || level == "xxnsfw";

    // Simple logging to terminal
    eprintln!("[gen_image] Function called: character_id={}, prompt_len={}, size={}, nsfw_level={}", character_id, prompt.len(), size, level);

    let backend = backend.unwrap_or_else(|| "openai".to_string());
    let model = if backend == "comfyui" {
        if is_nsfw { "ponyDiffusionV6XL".to_string() } else { "flux1-schnell".to_string() }
    } else if backend == "gemini" {
        "gemini-2.0-flash-exp".to_string()
    } else {
        "gpt-image-1.5".to_string()
    };
    let tier = if backend == "comfyui" {
        if is_nsfw { format!("local_{}", level) } else { "local".to_string() }
    } else {
        "final".to_string()
    };

    // Create output directory with absolute path
    // IMPORTANT: Output to repo root, NOT src-tauri, to avoid triggering hot-reload
    eprintln!("[gen_image] Step 2: Creating output directory...");
    let cwd = std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
    let repo_root = cwd.parent().unwrap_or(&cwd).to_path_buf();
    eprintln!("[gen_image] CWD: {}, Repo root: {}", cwd.display(), repo_root.display());
    let output_dir = repo_root.join(format!("assets/standees/{}", character_id));
    eprintln!("[gen_image] Output dir: {}", output_dir.display());
    if let Err(e) = fs::create_dir_all(&output_dir) {
        eprintln!("[gen_image] ERROR creating dir: {}", e);
        return Ok(CommandResult::err(
            "mkdir_error",
            "Failed to create output directory",
            Some(e.to_string()),
        ));
    }
    eprintln!("[gen_image] Directory created OK");

    // Use timestamp to create unique filenames for each generation
    let timestamp = chrono::Utc::now().format("%Y%m%d_%H%M%S").to_string();
    let model_slug = slugify_model(&model);
    let image_filename = format!("albedo_{}_{}_{}.png", tier, model_slug, timestamp);
    let meta_filename = format!("meta_{}_{}_{}.json", tier, model_slug, timestamp);
    let prompt_filename = format!("prompt_{}_{}_{}.txt", tier, model_slug, timestamp);

    let image_path = output_dir.join(&image_filename);
    let meta_path = output_dir.join(&meta_filename);
    let prompt_path = output_dir.join(&prompt_filename);
    eprintln!("[gen_image] Image will be saved to: {}", image_path.display());

    // Save the prompt
    eprintln!("[gen_image] Step 3: Saving prompt file...");
    if let Err(e) = fs::write(&prompt_path, &prompt) {
        eprintln!("[gen_image] ERROR writing prompt: {}", e);
        return Ok(CommandResult::err(
            "write_prompt_error",
            "Failed to save prompt file",
            Some(e.to_string()),
        ));
    }
    eprintln!("[gen_image] Prompt file saved OK");

    if backend == "comfyui" {
        let (host, port) = comfyui_host_port();
        let (width, height) = if is_nsfw {
            // NSFW Pony uses 832x1216 portrait for chibi
            (832, 1216)
        } else {
            parse_size(&size)
        };
        // Use truly random seed to ensure different images when generating batches
        let seed = {
            let uuid_bytes = uuid::Uuid::new_v4().as_u128();
            (uuid_bytes as u64) ^ ((uuid_bytes >> 64) as u64)
        };
        eprintln!("[gen_standee] Using seed={} for character={}", seed, character_id);
        let filename_prefix = format!("standee_{}_{}", character_id, timestamp);

        // Build NSFW-enhanced prompt that integrates with character description
        let enhanced_prompt = if is_nsfw {
            build_nsfw_chibi_prompt(&prompt, &level)
        } else {
            prompt.clone()
        };

        let is_hq = hq_mode.unwrap_or(false);

        let workflow = if is_nsfw {
            let combined_loras: Vec<(&str, f32)> = NSFW_PONY_LORAS.to_vec();
            eprintln!("[gen_image] Using Pony {} workflow with {} LoRAs, seed={}, hq={}", level, combined_loras.len(), seed, is_hq);
            build_pony_workflow(
                &enhanced_prompt,
                NSFW_CHIBI_NEGATIVE,
                width,
                height,
                seed,
                &filename_prefix,
                &combined_loras,
                is_hq,
            )
        } else {
            // Use standard Flux workflow with chibi LoRA (no persona LoRAs in SFW)
            let combined_loras: Vec<(&str, f32)> = SFW_FLUX_LORAS.to_vec();
            eprintln!("[gen_image] Using Flux workflow with {} LoRAs, seed={}", combined_loras.len(), seed);
            build_comfyui_workflow(
                &prompt,
                "text, watermark",
                width,
                height,
                seed,
                &filename_prefix,
                &combined_loras,
            )
        };

        let prompt_id = match comfyui_queue_prompt(workflow, &host, port) {
            Ok(id) => id,
            Err(err) => {
                return Ok(CommandResult::err(&err.code, &err.message, err.detail));
            }
        };
        let info = match comfyui_wait_for_output(&prompt_id, &host, port, 900) {
            Ok(result) => result,
            Err(err) => {
                return Ok(CommandResult::err(&err.code, &err.message, err.detail));
            }
        };
        let image_bytes = match comfyui_fetch_image(&info, &host, port) {
            Ok(bytes) => bytes,
            Err(err) => {
                return Ok(CommandResult::err(&err.code, &err.message, err.detail));
            }
        };

        eprintln!("[gen_image] Writing ComfyUI image file...");
        if let Err(e) = fs::write(&image_path, &image_bytes) {
            eprintln!("[gen_image] ERROR: Write failed - {}", e);
            return Ok(CommandResult::err(
                "image_write_error",
                "Failed to save image file",
                Some(e.to_string()),
            ));
        }

        eprintln!("[gen_image] Stripping background for ComfyUI output...");
        if let Err(err) = remove_solid_background(&repo_root, &image_path) {
            eprintln!("[gen_image] ERROR: Background removal failed - {}", err.message);
            return Ok(CommandResult::err(&err.code, &err.message, err.detail));
        }

        // Determine sampler settings based on hq_mode and nsfw
        let (steps, sampler_name, scheduler, cfg) = if is_hq {
            (50, "dpmpp_2m_sde", "karras", 7.0)
        } else if is_nsfw {
            (30, "euler_ancestral", "normal", 6.0)
        } else {
            (4, "euler", "simple", 1.0)
        };

        let mut meta = serde_json::json!({
            "characterId": character_id,
            "generatedAt": chrono::Utc::now().to_rfc3339(),
            "prompt": if is_nsfw { enhanced_prompt.clone() } else { prompt.clone() },
            "negative_prompt": if is_nsfw { NSFW_CHIBI_NEGATIVE } else { "text, watermark" },
            "promptLength": prompt.len(),
            "method": "comfyui",
            "backend": "comfyui",
            "model": model.clone(),
            "tier": tier.clone(),
            "size": size.clone(),
            "requestId": info.prompt_id.clone(),
            "seed": seed,
            "sampler": {
                "steps": steps,
                "cfg": cfg,
                "sampler_name": sampler_name,
                "scheduler": scheduler,
                "denoise": 1.0
            },
            "resolution": {
                "width": width,
                "height": height
            },
            "nsfw_level": level,
            "hq_mode": is_hq
        });

        // Add model-specific details
        if is_nsfw {
            let lora_info: Vec<serde_json::Value> = NSFW_PONY_LORAS.iter().map(|(name, strength)| {
                serde_json::json!({
                    "name": name,
                    "strength_model": strength,
                    "strength_clip": strength
                })
            }).collect();
            meta["loras"] = serde_json::json!(lora_info);
            meta["checkpoint"] = serde_json::json!(if is_hq { "illustriousXL_v01.safetensors" } else { "ponyDiffusionV6XL.safetensors" });
        } else {
            meta["unet"] = serde_json::json!("flux1-schnell.safetensors");
            meta["clip"] = serde_json::json!({
                "clip_name1": "t5xxl_fp16.safetensors",
                "clip_name2": "clip_l.safetensors",
                "type": "flux"
            });
            meta["vae"] = serde_json::json!("flux_ae.safetensors");
        }
        if let Err(e) = fs::write(&meta_path, serde_json::to_string_pretty(&meta).unwrap_or_default()) {
            eprintln!("[gen_image] Warning: Failed to write meta file: {}", e);
        }

        eprintln!("[gen_image] === GENERATE_STANDEE_IMAGE COMPLETE (ComfyUI) ===");
        eprintln!("[gen_image] Image: {}", image_path.display());

        return Ok(CommandResult::ok(StandeeImageResult {
            image_path: image_path.to_string_lossy().to_string(),
            meta_path: meta_path.to_string_lossy().to_string(),
            prompt_path: prompt_path.to_string_lossy().to_string(),
            model,
            tier,
        }));
    }

    // =========================================================================
    // Gemini backend
    // =========================================================================
    if backend == "gemini" {
        eprintln!("[gen_image] Using Gemini backend");

        let gemini_api_key = match std::env::var("GEMINI_API_KEY") {
            Ok(value) => value,
            Err(_) => {
                eprintln!("[gen_image] ERROR: GEMINI_API_KEY not set!");
                return Ok(CommandResult::err(
                    "gemini_api_key_missing",
                    "GEMINI_API_KEY not set in environment",
                    None,
                ));
            }
        };

        // Build Gemini API request
        let api_url = format!(
            "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent?key={}",
            model, gemini_api_key
        );

        let request_body = serde_json::json!({
            "contents": [{
                "parts": [{
                    "text": format!("Generate an image: {}", prompt)
                }]
            }],
            "generationConfig": {
                "responseModalities": ["TEXT", "IMAGE"]
            }
        });

        eprintln!("[gen_image] Making Gemini API request...");
        let response = ureq::post(&api_url)
            .set("Content-Type", "application/json")
            .send_json(&request_body);

        let response = match response {
            Ok(resp) => resp,
            Err(ureq::Error::Status(status, resp)) => {
                let message = resp.into_string().unwrap_or_else(|_| "Gemini image generation failed.".to_string());
                eprintln!("[gen_image] ERROR: Gemini API status {} - {}", status, &message);
                return Ok(CommandResult::err(
                    "gemini_image_failed",
                    &format!("Gemini image generation failed ({})", status),
                    Some(message),
                ));
            }
            Err(ureq::Error::Transport(err)) => {
                eprintln!("[gen_image] ERROR: Gemini transport error - {}", err);
                return Ok(CommandResult::err(
                    "gemini_image_transport",
                    "Gemini image generation failed (transport error)",
                    Some(err.to_string()),
                ));
            }
        };

        let payload: serde_json::Value = response
            .into_json()
            .unwrap_or_else(|_| serde_json::json!({}));

        // Extract image from Gemini response
        // Response format: { "candidates": [{ "content": { "parts": [{ "inlineData": { "mimeType": "image/png", "data": "base64..." } }] } }] }
        let image_base64 = payload["candidates"]
            .get(0)
            .and_then(|c| c["content"]["parts"].as_array())
            .and_then(|parts| {
                parts.iter().find_map(|part| {
                    part["inlineData"]["data"].as_str().map(|s| s.to_string())
                })
            });

        let image_base64 = match image_base64 {
            Some(data) if !data.is_empty() => data,
            _ => {
                eprintln!("[gen_image] ERROR: Gemini returned no image data");
                return Ok(CommandResult::err(
                    "gemini_image_missing",
                    "Gemini image generation returned no image payload",
                    Some(payload.to_string()),
                ));
            }
        };

        // Decode and save image
        eprintln!("[gen_image] Decoding Gemini image...");
        let image_bytes = match base64::engine::general_purpose::STANDARD.decode(&image_base64) {
            Ok(bytes) => {
                eprintln!("[gen_image] Decoded {} bytes", bytes.len());
                bytes
            }
            Err(e) => {
                eprintln!("[gen_image] ERROR: Base64 decode failed - {}", e);
                return Ok(CommandResult::err(
                    "base64_decode_error",
                    "Failed to decode Gemini image data",
                    Some(e.to_string()),
                ));
            }
        };

        eprintln!("[gen_image] Writing Gemini image file...");
        if let Err(e) = fs::write(&image_path, &image_bytes) {
            eprintln!("[gen_image] ERROR writing image: {}", e);
            return Ok(CommandResult::err(
                "write_image_error",
                "Failed to write Gemini image file",
                Some(e.to_string()),
            ));
        }
        eprintln!("[gen_image] Image file saved OK");

        // Save metadata
        let meta = serde_json::json!({
            "characterId": character_id,
            "generatedAt": chrono::Utc::now().to_rfc3339(),
            "prompt": prompt,
            "promptLength": prompt.len(),
            "method": "gemini",
            "backend": "gemini",
            "model": model,
            "tier": tier,
            "size": size,
            "generation_config": {
                "responseModalities": ["TEXT", "IMAGE"]
            }
        });
        if let Err(e) = fs::write(&meta_path, serde_json::to_string_pretty(&meta).unwrap_or_default()) {
            eprintln!("[gen_image] Warning: Failed to write meta file: {}", e);
        }

        eprintln!("[gen_image] === GENERATE_STANDEE_IMAGE COMPLETE (Gemini) ===");
        eprintln!("[gen_image] Image: {}", image_path.display());

        return Ok(CommandResult::ok(StandeeImageResult {
            image_path: image_path.to_string_lossy().to_string(),
            meta_path: meta_path.to_string_lossy().to_string(),
            prompt_path: prompt_path.to_string_lossy().to_string(),
            model,
            tier,
        }));
    }

    // =========================================================================
    // OpenAI backend (default)
    // =========================================================================
    // Get API key
    eprintln!("[gen_image] Step 1: Getting OPENAI_API_KEY...");
    let api_key = match std::env::var("OPENAI_API_KEY") {
        Ok(key) => {
            eprintln!("[gen_image] API key found ({} chars)", key.len());
            key
        }
        Err(_) => {
            eprintln!("[gen_image] ERROR: OPENAI_API_KEY not set!");
            return Ok(CommandResult::err(
                "openai_api_key_missing",
                "OPENAI_API_KEY not set in environment",
                None,
            ));
        }
    };

    // Build request body for OpenAI Images API (gpt-image-1.5)
    eprintln!("[gen_image] Step 4: Building request body...");
    let resolved_openai_quality = openai_quality
        .as_deref()
        .unwrap_or("high");
    let request_body = serde_json::json!({
        "model": model,
        "prompt": prompt,
        "n": 1,
        "size": size,
        "output_format": "png",
        "background": "transparent",
        "quality": resolved_openai_quality
    });
    eprintln!("[gen_image] Request body built (quality: {})", resolved_openai_quality);

    // Make API request
    eprintln!("[gen_image] Step 5: Making OpenAI API request...");
    eprintln!("[gen_image] >>> CALLING OPENAI API NOW <<<");
    let response = ureq::post("https://api.openai.com/v1/images/generations")
        .set("Authorization", &format!("Bearer {}", api_key))
        .set("Content-Type", "application/json")
        .send_json(request_body);

    eprintln!("[gen_image] >>> OPENAI API CALL RETURNED <<<");

    let response = match response {
        Ok(resp) => {
            eprintln!("[gen_image] API response OK");
            resp
        }
        Err(ureq::Error::Status(status, resp)) => {
            let message = resp
                .into_string()
                .unwrap_or_else(|_| "OpenAI image generation failed.".to_string());
            eprintln!("[gen_image] ERROR: API status {} - {}", status, &message.chars().take(200).collect::<String>());
            return Ok(CommandResult::err(
                "openai_image_failed",
                &format!("OpenAI image generation failed ({})", status),
                Some(message),
            ));
        }
        Err(ureq::Error::Transport(err)) => {
            eprintln!("[gen_image] ERROR: Transport error - {}", err);
            return Ok(CommandResult::err(
                "openai_image_transport",
                "OpenAI image generation failed (transport error)",
                Some(err.to_string()),
            ));
        }
    };

    // Parse response
    eprintln!("[gen_image] Step 6: Parsing JSON response...");
    let payload: serde_json::Value = match response.into_json() {
        Ok(p) => {
            eprintln!("[gen_image] JSON parsed OK");
            p
        }
        Err(e) => {
            eprintln!("[gen_image] ERROR: JSON parse failed - {}", e);
            return Ok(CommandResult::err(
                "openai_parse_error",
                "Failed to parse OpenAI response",
                Some(e.to_string()),
            ));
        }
    };

    // Extract base64 image data
    eprintln!("[gen_image] Step 7: Extracting base64 image data...");
    let image_b64 = match payload["data"][0]["b64_json"].as_str() {
        Some(b64) => {
            eprintln!("[gen_image] Base64 data found ({} chars)", b64.len());
            b64
        }
        None => {
            eprintln!("[gen_image] ERROR: No b64_json in response");
            eprintln!("[gen_image] Response payload: {}", payload.to_string().chars().take(500).collect::<String>());
            return Ok(CommandResult::err(
                "openai_no_image",
                "OpenAI response missing image data",
                Some(payload.to_string()),
            ));
        }
    };

    // Decode and save image
    eprintln!("[gen_image] Step 8: Decoding base64...");
    let image_bytes = match base64::engine::general_purpose::STANDARD.decode(image_b64) {
        Ok(bytes) => {
            eprintln!("[gen_image] Decoded {} bytes", bytes.len());
            bytes
        }
        Err(e) => {
            eprintln!("[gen_image] ERROR: Base64 decode failed - {}", e);
            return Ok(CommandResult::err(
                "base64_decode_error",
                "Failed to decode image data",
                Some(e.to_string()),
            ));
        }
    };

    eprintln!("[gen_image] Step 9: Writing image file...");
    if let Err(e) = fs::write(&image_path, &image_bytes) {
        eprintln!("[gen_image] ERROR: Write failed - {}", e);
        return Ok(CommandResult::err(
            "image_write_error",
            "Failed to save image file",
            Some(e.to_string()),
        ));
    }
    eprintln!("[gen_image] Image saved to: {}", image_path.display());

    // Create metadata
    let revised_prompt = payload["data"][0]["revised_prompt"]
        .as_str()
        .map(|s| s.to_string());

    let meta = serde_json::json!({
        "characterId": character_id,
        "generatedAt": chrono::Utc::now().to_rfc3339(),
        "prompt": prompt,
        "promptLength": prompt.len(),
        "method": "openai-api",
        "backend": "openai",
        "model": model,
        "tier": tier,
        "size": size,
        "quality": resolved_openai_quality,
        "background": "transparent",
        "output_format": "png",
        "revisedPrompt": revised_prompt,
    });

    eprintln!("[gen_image] Step 10: Writing metadata file...");
    if let Err(e) = fs::write(&meta_path, serde_json::to_string_pretty(&meta).unwrap_or_default()) {
        eprintln!("[gen_image] Warning: Failed to write meta file: {}", e);
    }

    eprintln!("[gen_image] === GENERATE_STANDEE_IMAGE COMPLETE ===");
    eprintln!("[gen_image] Image: {}", image_path.display());

    Ok(CommandResult::ok(StandeeImageResult {
        image_path: image_path.to_string_lossy().to_string(),
        meta_path: meta_path.to_string_lossy().to_string(),
        prompt_path: prompt_path.to_string_lossy().to_string(),
        model,
        tier,
    }))
}

/// Generate a token sticker image (square) and optional hex mask.
#[tauri::command]
pub async fn generate_sticker_image(
    app_handle: tauri::AppHandle,
    character_id: String,
    image_path: String,
    prompt: String,
    size: String,
    backend: Option<String>,
    model: Option<String>,
    quality: Option<String>,
    variant_tag: Option<String>,
    nsfw_level: Option<String>,
) -> Result<CommandResult<StandeeStickerResult>> {
    use base64::Engine;
    use tauri::Manager;

    let log = |msg: &str| {
        let _ = app_handle.emit_all("debug-log", format!("[gen_sticker] {}", msg));
        eprintln!("[gen_sticker] {}", msg);
    };

    // When ENABLE_NSFW is false, force SFW regardless of input
    let level = if !ENABLE_NSFW { "sfw" } else { nsfw_level.as_deref().unwrap_or("sfw") };
    let is_nsfw = level == "nsfw" || level == "xnsfw" || level == "xxnsfw";

    log(&format!(
        "start character_id={}, image_path={}, prompt_len={}, size={}, nsfw_level={}",
        character_id,
        image_path,
        prompt.len(),
        size,
        level
    ));

    // Apply NSFW tag injection for ComfyUI Pony-based models - use smart integration
    let enhanced_prompt = if is_nsfw {
        build_nsfw_chibi_prompt(&prompt, level)
    } else {
        prompt.clone()
    };

    let backend = backend.unwrap_or_else(|| "openai".to_string());
    let repo_root = resolve_repo_root();
    let resolved_model = if backend == "comfyui" {
        "flux1-schnell".to_string()
    } else {
        model.unwrap_or_else(|| "gpt-image-1.5".to_string())
    };
    let resolved_quality = if backend == "comfyui" {
        "high".to_string()
    } else {
        quality.unwrap_or_else(|| "high".to_string())
    };
    let tier = if backend == "comfyui" {
        "local"
    } else if resolved_quality == "low" || resolved_model == "gpt-image-1-mini" {
        "mini"
    } else {
        "final"
    };
    let output_dir = repo_root.join(format!("assets/standees/{}/stickers/{}", character_id, tier));
    if let Err(e) = fs::create_dir_all(&output_dir) {
        log(&format!("Failed to create output dir: {}", e));
        return Ok(CommandResult::err(
            "mkdir_error",
            "Failed to create output directory",
            Some(e.to_string()),
        ));
    }

    let stem = Path::new(&image_path)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("sticker");
    let variant_suffix = build_variant_suffix(&variant_tag);
    let model_slug = slugify_model(&resolved_model);
    let sticker_filename = format!("sticker_{}_{}_{}{}.png", tier, model_slug, stem, variant_suffix);
    let meta_filename = format!("sticker_meta_{}_{}_{}{}.json", tier, model_slug, stem, variant_suffix);
    let prompt_filename = format!("sticker_prompt_{}_{}_{}{}.txt", tier, model_slug, stem, variant_suffix);
    let hex_filename = format!("sticker_hex_{}_{}_{}{}.png", tier, model_slug, stem, variant_suffix);

    let sticker_path = output_dir.join(&sticker_filename);
    let meta_path = output_dir.join(&meta_filename);
    let prompt_path = output_dir.join(&prompt_filename);
    let hex_path = output_dir.join(&hex_filename);

    // Save the enhanced prompt (with NSFW tags if applicable)
    if let Err(e) = fs::write(&prompt_path, &enhanced_prompt) {
        log(&format!("Failed to write prompt file: {}", e));
        return Ok(CommandResult::err(
            "write_prompt_error",
            "Failed to save sticker prompt file",
            Some(e.to_string()),
        ));
    }

    // Generate seed for ComfyUI (will be used in metadata)
    let seed = {
        let uuid_bytes = uuid::Uuid::new_v4().as_u128();
        (uuid_bytes as u64) ^ ((uuid_bytes >> 64) as u64)
    };
    log(&format!("Using seed={} for sticker", seed));

    let (image_bytes, revised_prompt) = if backend == "comfyui" {
        let (host, port) = comfyui_host_port();
        let (width, height) = parse_size(&size);
        let filename_prefix = format!("sticker_{}_{}{}", character_id, tier, variant_suffix);
        let workflow = build_comfyui_workflow(
            &enhanced_prompt,
            "text, watermark, logo",
            width,
            height,
            seed,
            &filename_prefix,
            SFW_FLUX_LORAS,
        );

        let prompt_id = match comfyui_queue_prompt(workflow, &host, port) {
            Ok(id) => id,
            Err(err) => {
                return Ok(CommandResult::err(&err.code, &err.message, err.detail));
            }
        };
        let info = match comfyui_wait_for_output(&prompt_id, &host, port, 900) {
            Ok(result) => result,
            Err(err) => {
                return Ok(CommandResult::err(&err.code, &err.message, err.detail));
            }
        };
        let bytes = match comfyui_fetch_image(&info, &host, port) {
            Ok(bytes) => bytes,
            Err(err) => {
                return Ok(CommandResult::err(&err.code, &err.message, err.detail));
            }
        };
        (bytes, None)
    } else {
        let api_key = match std::env::var("OPENAI_API_KEY") {
            Ok(key) => key,
            Err(_) => {
                log("OPENAI_API_KEY not set");
                return Ok(CommandResult::err(
                    "openai_api_key_missing",
                    "OPENAI_API_KEY not set in environment",
                    None,
                ));
            }
        };

        log("Sending request to OpenAI Images API...");
        let request_body = serde_json::json!({
            "model": resolved_model,
            "prompt": enhanced_prompt,
            "n": 1,
            "size": size,
            "output_format": "png",
            "background": "opaque",
            "quality": resolved_quality
        });

        let response = ureq::post("https://api.openai.com/v1/images/generations")
            .set("Authorization", &format!("Bearer {}", api_key))
            .set("Content-Type", "application/json")
            .send_json(request_body);

        let response = match response {
            Ok(resp) => resp,
            Err(ureq::Error::Status(status, resp)) => {
                let message = resp
                    .into_string()
                    .unwrap_or_else(|_| "OpenAI image generation failed.".to_string());
                log(&format!("OpenAI status error {}: {}", status, message));
                return Ok(CommandResult::err(
                    "openai_sticker_failed",
                    &format!("OpenAI sticker generation failed ({})", status),
                    Some(message),
                ));
            }
            Err(ureq::Error::Transport(err)) => {
                log(&format!("OpenAI transport error: {}", err));
                return Ok(CommandResult::err(
                    "openai_sticker_transport",
                    "OpenAI sticker generation failed (transport error)",
                    Some(err.to_string()),
                ));
            }
        };

        let payload: serde_json::Value = match response.into_json() {
            Ok(p) => p,
            Err(e) => {
                log(&format!("Failed to parse OpenAI response: {}", e));
                return Ok(CommandResult::err(
                    "openai_parse_error",
                    "Failed to parse OpenAI response",
                    Some(e.to_string()),
                ));
            }
        };

        let image_b64 = match payload["data"][0]["b64_json"].as_str() {
            Some(b64) => b64,
            None => {
                log("OpenAI response missing image data");
                return Ok(CommandResult::err(
                    "openai_no_image",
                    "OpenAI response missing image data",
                    Some(payload.to_string()),
                ));
            }
        };

        let bytes = match base64::engine::general_purpose::STANDARD.decode(image_b64) {
            Ok(bytes) => bytes,
            Err(e) => {
                log(&format!("Base64 decode failed: {}", e));
                return Ok(CommandResult::err(
                    "base64_decode_error",
                    "Failed to decode image data",
                    Some(e.to_string()),
                ));
            }
        };
        let revised_prompt = payload["data"][0]["revised_prompt"]
            .as_str()
            .map(|s| s.to_string());
        (bytes, revised_prompt)
    };

    if let Err(e) = fs::write(&sticker_path, &image_bytes) {
        log(&format!("Failed to write sticker image: {}", e));
        return Ok(CommandResult::err(
            "image_write_error",
            "Failed to save sticker image file",
            Some(e.to_string()),
        ));
    }
    log(&format!("Sticker image saved: {}", sticker_path.display()));

    let mut meta = serde_json::json!({
        "characterId": character_id,
        "generatedAt": chrono::Utc::now().to_rfc3339(),
        "prompt": enhanced_prompt,
        "promptLength": prompt.len(),
        "method": if backend == "comfyui" { "comfyui" } else { "openai-api" },
        "backend": backend,
        "model": resolved_model,
        "quality": resolved_quality,
        "size": size,
        "revisedPrompt": revised_prompt,
        "sourceImagePath": image_path,
        "variantTag": variant_tag,
        "tier": tier,
        "nsfw_level": level,
    });

    // Add backend-specific reproducibility details
    if backend == "comfyui" {
        let (width, height) = parse_size(&size);
        meta["negative_prompt"] = serde_json::json!("text, watermark, logo");
        meta["seed"] = serde_json::json!(seed);
        meta["sampler"] = serde_json::json!({
            "steps": 4,
            "cfg": 1.0,
            "sampler_name": "euler",
            "scheduler": "simple",
            "denoise": 1.0
        });
        meta["resolution"] = serde_json::json!({
            "width": width,
            "height": height
        });
        meta["unet"] = serde_json::json!("flux1-schnell.safetensors");
        meta["clip"] = serde_json::json!({
            "clip_name1": "t5xxl_fp16.safetensors",
            "clip_name2": "clip_l.safetensors",
            "type": "flux"
        });
        meta["vae"] = serde_json::json!("flux_ae.safetensors");
    } else {
        meta["background"] = serde_json::json!("opaque");
        meta["output_format"] = serde_json::json!("png");
    }
    let _ = fs::write(&meta_path, serde_json::to_string_pretty(&meta).unwrap_or_default());

    let script_path = repo_root.join("scripts/token_sticker_prep.py");
    if !script_path.exists() {
        log("token_sticker_prep.py not found");
        return Ok(CommandResult::err(
            "sticker_mask_missing",
            "token_sticker_prep.py not found",
            Some(script_path.to_string_lossy().to_string()),
        ));
    }

    let size_px = size
        .split('x')
        .next()
        .and_then(|s| s.parse::<u32>().ok())
        .unwrap_or(1024);

    let mask_output = std::process::Command::new("python3")
        .arg(script_path)
        .arg("--input")
        .arg(&sticker_path)
        .arg("--output")
        .arg(&sticker_path)
        .arg("--hex-output")
        .arg(&hex_path)
        .arg("--no-crop")
        .arg("--size")
        .arg(size_px.to_string())
        .arg("--hex-rotation")
        .arg("-30")
        .arg("--background")
        .arg("none")
        .output();

    match mask_output {
        Ok(out) if out.status.success() => {}
        Ok(out) => {
            let stderr = String::from_utf8_lossy(&out.stderr);
            let stdout = String::from_utf8_lossy(&out.stdout);
            log(&format!("Mask process failed. stderr: {} stdout: {}", stderr, stdout));
            return Ok(CommandResult::err(
                "sticker_mask_failed",
                "Failed to create hex sticker mask",
                Some(format!("stderr: {}\nstdout: {}", stderr, stdout)),
            ));
        }
        Err(e) => {
            log(&format!("Mask process spawn failed: {}", e));
            return Ok(CommandResult::err(
                "sticker_mask_failed",
                "Failed to spawn sticker mask process",
                Some(e.to_string()),
            ));
        }
    }
    log(&format!("Sticker hex saved: {}", hex_path.display()));

    Ok(CommandResult::ok(StandeeStickerResult {
        sticker_path: sticker_path.to_string_lossy().to_string(),
        sticker_hex_path: Some(hex_path.to_string_lossy().to_string()),
        meta_path: meta_path.to_string_lossy().to_string(),
        prompt_path: prompt_path.to_string_lossy().to_string(),
        model: resolved_model,
        tier: tier.to_string(),
        variant_tag,
        source_sticker_path: None,
    }))
}

/// Upgrade a sticker using a lower-tier version as input (image edits).
#[tauri::command]
pub async fn upgrade_sticker_image(
    app_handle: tauri::AppHandle,
    character_id: String,
    image_path: String,
    source_sticker_path: String,
    prompt: String,
    size: String,
    variant_tag: Option<String>,
) -> Result<CommandResult<StandeeStickerResult>> {
    use base64::Engine;
    use tauri::Manager;

    let log = |msg: &str| {
        let _ = app_handle.emit_all("debug-log", format!("[upgrade_sticker] {}", msg));
        eprintln!("[upgrade_sticker] {}", msg);
    };

    log(&format!(
        "start character_id={}, image_path={}, source_sticker_path={}, prompt_len={}, size={}",
        character_id,
        image_path,
        source_sticker_path,
        prompt.len(),
        size
    ));

    let api_key = match std::env::var("OPENAI_API_KEY") {
        Ok(key) => key,
        Err(_) => {
            log("OPENAI_API_KEY not set");
            return Ok(CommandResult::err(
                "openai_api_key_missing",
                "OPENAI_API_KEY not set in environment",
                None,
            ));
        }
    };

    let repo_root = resolve_repo_root();
    let tier = "final";
    let model_slug = slugify_model("gpt-image-1.5");
    let output_dir = repo_root.join(format!("assets/standees/{}/stickers/{}", character_id, tier));
    if let Err(e) = fs::create_dir_all(&output_dir) {
        log(&format!("Failed to create output dir: {}", e));
        return Ok(CommandResult::err(
            "mkdir_error",
            "Failed to create output directory",
            Some(e.to_string()),
        ));
    }

    let stem = Path::new(&image_path)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("sticker");
    let variant_suffix = build_variant_suffix(&variant_tag);
    let sticker_filename = format!(
        "sticker_{}_{}_{}{}.png",
        tier, model_slug, stem, variant_suffix
    );
    let meta_filename = format!(
        "sticker_meta_{}_{}_{}{}.json",
        tier, model_slug, stem, variant_suffix
    );
    let prompt_filename = format!(
        "sticker_prompt_{}_{}_{}{}.txt",
        tier, model_slug, stem, variant_suffix
    );
    let hex_filename = format!(
        "sticker_hex_{}_{}_{}{}.png",
        tier, model_slug, stem, variant_suffix
    );

    let sticker_path = output_dir.join(&sticker_filename);
    let meta_path = output_dir.join(&meta_filename);
    let prompt_path = output_dir.join(&prompt_filename);
    let hex_path = output_dir.join(&hex_filename);

    if let Err(e) = fs::write(&prompt_path, &prompt) {
        log(&format!("Failed to write prompt file: {}", e));
        return Ok(CommandResult::err(
            "write_prompt_error",
            "Failed to save sticker prompt file",
            Some(e.to_string()),
        ));
    }

    let source_path = Path::new(&source_sticker_path);
    let source_bytes = match fs::read(source_path) {
        Ok(bytes) => bytes,
        Err(e) => {
            log(&format!("Failed to read source sticker: {}", e));
            return Ok(CommandResult::err(
                "sticker_source_missing",
                "Failed to read source sticker file",
                Some(e.to_string()),
            ));
        }
    };

    let (file_name, mime_type) = match source_path
        .extension()
        .and_then(|ext| ext.to_str())
        .map(|ext| ext.to_lowercase())
        .as_deref()
    {
        Some("jpg") | Some("jpeg") => ("sticker.jpg", "image/jpeg"),
        Some("webp") => ("sticker.webp", "image/webp"),
        _ => ("sticker.png", "image/png"),
    };

    let boundary = format!(
        "----OpenAIStickerEdit{}",
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_millis())
            .unwrap_or(0)
    );

    let mut body = Vec::new();
    let mut push_field = |name: &str, value: &str| {
        body.extend_from_slice(format!("--{}\r\n", boundary).as_bytes());
        body.extend_from_slice(format!("Content-Disposition: form-data; name=\"{}\"\r\n\r\n", name).as_bytes());
        body.extend_from_slice(value.as_bytes());
        body.extend_from_slice(b"\r\n");
    };

    push_field("model", "gpt-image-1.5");
    push_field("prompt", &prompt);
    push_field("n", "1");
    push_field("size", &size);
    push_field("output_format", "png");
    push_field("background", "opaque");
    push_field("quality", "high");

    body.extend_from_slice(format!("--{}\r\n", boundary).as_bytes());
    body.extend_from_slice(
        format!(
            "Content-Disposition: form-data; name=\"image\"; filename=\"{}\"\r\n",
            file_name
        )
        .as_bytes(),
    );
    body.extend_from_slice(format!("Content-Type: {}\r\n\r\n", mime_type).as_bytes());
    body.extend_from_slice(&source_bytes);
    body.extend_from_slice(b"\r\n");
    body.extend_from_slice(format!("--{}--\r\n", boundary).as_bytes());

    log("Sending sticker upgrade request to OpenAI Images edits API...");
    let response = ureq::post("https://api.openai.com/v1/images/edits")
        .set("Authorization", &format!("Bearer {}", api_key))
        .set("Content-Type", &format!("multipart/form-data; boundary={}", boundary))
        .send_bytes(&body);

    let response = match response {
        Ok(resp) => resp,
        Err(ureq::Error::Status(status, resp)) => {
            let message = resp
                .into_string()
                .unwrap_or_else(|_| "OpenAI sticker upgrade failed.".to_string());
            log(&format!("OpenAI status error {}: {}", status, message));
            return Ok(CommandResult::err(
                "openai_sticker_failed",
                &format!("OpenAI sticker upgrade failed ({})", status),
                Some(message),
            ));
        }
        Err(ureq::Error::Transport(err)) => {
            log(&format!("OpenAI transport error: {}", err));
            return Ok(CommandResult::err(
                "openai_sticker_transport",
                "OpenAI sticker upgrade failed (transport error)",
                Some(err.to_string()),
            ));
        }
    };

    let payload: serde_json::Value = match response.into_json() {
        Ok(p) => p,
        Err(e) => {
            log(&format!("Failed to parse OpenAI response: {}", e));
            return Ok(CommandResult::err(
                "openai_parse_error",
                "Failed to parse OpenAI response",
                Some(e.to_string()),
            ));
        }
    };

    let image_b64 = match payload["data"][0]["b64_json"].as_str() {
        Some(b64) => b64,
        None => {
            log("OpenAI response missing image data");
            return Ok(CommandResult::err(
                "openai_no_image",
                "OpenAI response missing image data",
                Some(payload.to_string()),
            ));
        }
    };

    let image_bytes = match base64::engine::general_purpose::STANDARD.decode(image_b64) {
        Ok(bytes) => bytes,
        Err(e) => {
            log(&format!("Base64 decode failed: {}", e));
            return Ok(CommandResult::err(
                "base64_decode_error",
                "Failed to decode image data",
                Some(e.to_string()),
            ));
        }
    };

    if let Err(e) = fs::write(&sticker_path, &image_bytes) {
        log(&format!("Failed to write sticker image: {}", e));
        return Ok(CommandResult::err(
            "image_write_error",
            "Failed to save sticker image file",
            Some(e.to_string()),
        ));
    }
    log(&format!("Sticker upgrade saved: {}", sticker_path.display()));

    let revised_prompt = payload["data"][0]["revised_prompt"]
        .as_str()
        .map(|s| s.to_string());
    let meta = serde_json::json!({
        "characterId": character_id,
        "generatedAt": chrono::Utc::now().to_rfc3339(),
        "promptLength": prompt.len(),
        "method": "openai-edit",
        "model": "gpt-image-1.5",
        "size": size,
        "revisedPrompt": revised_prompt,
        "sourceImagePath": image_path,
        "sourceStickerPath": source_sticker_path,
        "variantTag": variant_tag,
        "tier": tier,
    });
    let _ = fs::write(&meta_path, serde_json::to_string_pretty(&meta).unwrap_or_default());

    let script_path = repo_root.join("scripts/token_sticker_prep.py");
    if !script_path.exists() {
        log("token_sticker_prep.py not found");
        return Ok(CommandResult::err(
            "sticker_mask_missing",
            "token_sticker_prep.py not found",
            Some(script_path.to_string_lossy().to_string()),
        ));
    }

    let size_px = size
        .split('x')
        .next()
        .and_then(|s| s.parse::<u32>().ok())
        .unwrap_or(1024);

    let mask_output = std::process::Command::new("python3")
        .arg(script_path)
        .arg("--input")
        .arg(&sticker_path)
        .arg("--output")
        .arg(&sticker_path)
        .arg("--hex-output")
        .arg(&hex_path)
        .arg("--no-crop")
        .arg("--size")
        .arg(size_px.to_string())
        .arg("--hex-rotation")
        .arg("-30")
        .arg("--background")
        .arg("none")
        .output();

    match mask_output {
        Ok(out) if out.status.success() => {}
        Ok(out) => {
            let stderr = String::from_utf8_lossy(&out.stderr);
            let stdout = String::from_utf8_lossy(&out.stdout);
            log(&format!("Mask process failed. stderr: {} stdout: {}", stderr, stdout));
            return Ok(CommandResult::err(
                "sticker_mask_failed",
                "Failed to create hex sticker mask",
                Some(format!("stderr: {}\nstdout: {}", stderr, stdout)),
            ));
        }
        Err(e) => {
            log(&format!("Mask process spawn failed: {}", e));
            return Ok(CommandResult::err(
                "sticker_mask_failed",
                "Failed to spawn sticker mask process",
                Some(e.to_string()),
            ));
        }
    }
    log(&format!("Sticker hex saved: {}", hex_path.display()));

    Ok(CommandResult::ok(StandeeStickerResult {
        sticker_path: sticker_path.to_string_lossy().to_string(),
        sticker_hex_path: Some(hex_path.to_string_lossy().to_string()),
        meta_path: meta_path.to_string_lossy().to_string(),
        prompt_path: prompt_path.to_string_lossy().to_string(),
        model: "gpt-image-1.5".to_string(),
        tier: tier.to_string(),
        variant_tag,
        source_sticker_path: Some(source_sticker_path),
    }))
}

/// Get the latest standee image for a character (by modified time).
#[tauri::command]
pub fn get_latest_standee_image(
    character_id: String,
) -> Result<CommandResult<Option<String>>> {
    use std::fs;
    use std::time::SystemTime;

    let cwd = std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
    let repo_root = cwd.parent().unwrap_or(&cwd).to_path_buf();
    let standee_dir = repo_root.join(format!("assets/standees/{}", character_id));

    let mut latest_path: Option<PathBuf> = None;
    let mut latest_time: Option<SystemTime> = None;

    if let Ok(entries) = fs::read_dir(&standee_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if !path.is_file() {
                continue;
            }
            if let Some(file_name) = path.file_name().and_then(|f| f.to_str()) {
                if file_name.starts_with("sticker_") || file_name.starts_with("sticker_hex_") {
                    continue;
                }
            }
            let ext = path
                .extension()
                .and_then(|e| e.to_str())
                .unwrap_or("")
                .to_lowercase();
            if ext != "png" && ext != "jpg" && ext != "jpeg" && ext != "webp" {
                continue;
            }
            if let Ok(meta) = entry.metadata() {
                if let Ok(modified) = meta.modified() {
                    if latest_time.map(|t| modified > t).unwrap_or(true) {
                        latest_time = Some(modified);
                        latest_path = Some(path);
                    }
                }
            }
        }
    }

    let result = latest_path.map(|p| p.to_string_lossy().to_string());
    Ok(CommandResult::ok(result))
}

/// Run standee mesh batch (local or remote) using the python batch runner.
#[tauri::command]
pub async fn run_standee_mesh_batch(
    standee_ids: Vec<String>,
    image_paths: Option<Vec<String>>,
    mode: Option<String>,
    parallel: Option<u32>,
) -> Result<CommandResult<StandeeBatchRunResult>> {
    use std::process::Command;

    let has_images = image_paths.as_ref().map(|p| !p.is_empty()).unwrap_or(false);
    if standee_ids.is_empty() && !has_images {
        return Ok(CommandResult::err(
            "standee_batch_empty",
            "No standee IDs or image paths provided",
            None,
        ));
    }

    let cwd = std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
    let mut repo_root = cwd.clone();
    let mut script_path = repo_root.join("scripts/standee_batch_runner.py");
    if !script_path.exists() {
        if let Some(parent) = cwd.parent() {
            repo_root = parent.to_path_buf();
            script_path = repo_root.join("scripts/standee_batch_runner.py");
        }
    }
    if !script_path.exists() {
        if let Some(parent) = repo_root.parent() {
            repo_root = parent.to_path_buf();
            script_path = repo_root.join("scripts/standee_batch_runner.py");
        }
    }
    if !script_path.exists() {
        return Ok(CommandResult::err(
            "standee_batch_script_missing",
            "Batch runner script not found",
            Some(script_path.to_string_lossy().to_string()),
        ));
    }

    let mut cmd = Command::new("python3");
    cmd.current_dir(&repo_root);
    cmd.arg(script_path);
    if has_images {
        cmd.arg("--images");
        if let Some(paths) = image_paths {
            cmd.args(&paths);
        }
    } else {
        cmd.arg("--standees");
        cmd.args(&standee_ids);
    }

    let mode = mode.unwrap_or_else(|| "remote".to_string());
    cmd.arg("--mode");
    cmd.arg(&mode);

    if let Some(parallel) = parallel {
        cmd.arg("--parallel");
        cmd.arg(parallel.to_string());
    }

    if mode == "remote" {
        cmd.arg("--sync-scripts");
    }

    let output = cmd.output();
    match output {
        Ok(result) => {
            let stdout = String::from_utf8_lossy(&result.stdout).to_string();
            let stderr = String::from_utf8_lossy(&result.stderr).to_string();
            let code = result.status.code().unwrap_or(-1);
            Ok(CommandResult::ok(StandeeBatchRunResult {
                exit_code: code,
                stdout,
                stderr,
            }))
        }
        Err(e) => Ok(CommandResult::err(
            "standee_batch_failed",
            "Failed to run standee batch",
            Some(e.to_string()),
        )),
    }
}

// =============================================================================
// Standee Mesh Index (per-image mesh tracking)
// =============================================================================

#[tauri::command]
pub fn get_standee_mesh_index(
    character_id: String,
) -> Result<CommandResult<StandeeMeshIndex>> {
    let repo_root = resolve_repo_root();
    let index = load_mesh_index(&repo_root, &character_id);
    Ok(CommandResult::ok(index))
}

#[tauri::command]
pub fn upsert_standee_mesh_entry(
    character_id: String,
    image_path: String,
    mesh_path: String,
    set_default: Option<bool>,
) -> Result<CommandResult<StandeeMeshIndex>> {
    let repo_root = resolve_repo_root();
    let mut index = load_mesh_index(&repo_root, &character_id);
    let now = chrono::Utc::now().to_rfc3339();
    let mut entry_id = None;

    for entry in &mut index.entries {
        if entry.image_path == image_path {
            entry.mesh_path = mesh_path.clone();
            entry.created_at = now.clone();
            entry_id = Some(entry.id.clone());
            break;
        }
    }

    if entry_id.is_none() {
        let new_id = format!("mesh-{}", chrono::Utc::now().timestamp_millis());
        index.entries.push(StandeeMeshEntry {
            id: new_id.clone(),
            image_path: image_path.clone(),
            mesh_path: mesh_path.clone(),
            created_at: now.clone(),
            is_default: false,
        });
        entry_id = Some(new_id);
    }

    if set_default.unwrap_or(false) {
        if let Some(id) = entry_id.clone() {
            apply_default_mesh(&mut index, &id);
            let _ = copy_default_mesh(&repo_root, &character_id, &mesh_path);
        }
    }

    save_mesh_index(&repo_root, &index)?;
    Ok(CommandResult::ok(index))
}

#[tauri::command]
pub fn set_default_standee_mesh(
    character_id: String,
    image_path: String,
) -> Result<CommandResult<StandeeMeshIndex>> {
    let repo_root = resolve_repo_root();
    let mut index = load_mesh_index(&repo_root, &character_id);

    let mut target: Option<StandeeMeshEntry> = None;
    for entry in &index.entries {
        if entry.image_path == image_path {
            target = Some(entry.clone());
            break;
        }
    }

    if let Some(entry) = target {
        apply_default_mesh(&mut index, &entry.id);
        let _ = copy_default_mesh(&repo_root, &character_id, &entry.mesh_path);
        save_mesh_index(&repo_root, &index)?;
        Ok(CommandResult::ok(index))
    } else {
        Ok(CommandResult::err(
            "standee_mesh_missing",
            "Mesh entry not found for image",
            Some(image_path),
        ))
    }
}

#[tauri::command]
pub fn delete_standee_image_asset(
    character_id: String,
    image_path: String,
) -> Result<CommandResult<StandeeMeshIndex>> {
    let repo_root = resolve_repo_root();
    let mut index = load_mesh_index(&repo_root, &character_id);

    // Remove image file
    let _ = fs::remove_file(&image_path);

    // Remove mesh entry + mesh file
    let mut removed_default = false;
    let mut remaining: Vec<StandeeMeshEntry> = Vec::new();
    for entry in index.entries.into_iter() {
        if entry.image_path == image_path {
            if entry.is_default {
                removed_default = true;
            }
            let _ = fs::remove_file(&entry.mesh_path);
            continue;
        }
        remaining.push(entry);
    }
    index.entries = remaining;

    // If default was removed, choose most recent as new default
    if removed_default {
        index.default_mesh_id = None;
        index.entries.sort_by(|a, b| b.created_at.cmp(&a.created_at));
        if let Some(entry) = index.entries.first().cloned() {
            apply_default_mesh(&mut index, &entry.id);
            let _ = copy_default_mesh(&repo_root, &character_id, &entry.mesh_path);
        } else {
            // No entries left; remove canonical default
            let canonical = repo_root.join(format!("assets/exported/glb/standees/standee_{}.glb", character_id));
            let _ = fs::remove_file(canonical);
        }
    }

    save_mesh_index(&repo_root, &index)?;
    Ok(CommandResult::ok(index))
}

/// Delete the mesh asset for a given image (keeps standee image intact).
#[tauri::command]
pub fn delete_standee_mesh_asset(
    character_id: String,
    image_path: String,
) -> Result<CommandResult<StandeeMeshIndex>> {
    let repo_root = resolve_repo_root();
    let mut index = load_mesh_index(&repo_root, &character_id);

    let mut removed_default = false;
    let mut remaining: Vec<StandeeMeshEntry> = Vec::new();
    for entry in index.entries.into_iter() {
        if entry.image_path == image_path {
            if entry.is_default {
                removed_default = true;
            }
            let _ = fs::remove_file(&entry.mesh_path);
            continue;
        }
        remaining.push(entry);
    }
    index.entries = remaining;

    if removed_default {
        index.default_mesh_id = None;
        index.entries.sort_by(|a, b| b.created_at.cmp(&a.created_at));
        if let Some(entry) = index.entries.first().cloned() {
            apply_default_mesh(&mut index, &entry.id);
            let _ = copy_default_mesh(&repo_root, &character_id, &entry.mesh_path);
        } else {
            let canonical = repo_root.join(format!(
                "assets/exported/glb/standees/standee_{}.glb",
                character_id
            ));
            let _ = fs::remove_file(canonical);
        }
    }

    save_mesh_index(&repo_root, &index)?;
    Ok(CommandResult::ok(index))
}

/// Delete the sticker assets for a given image and variant (if provided), keeping the standee image intact.
#[tauri::command]
pub fn delete_standee_sticker_asset(
    character_id: String,
    image_path: String,
    tier: Option<String>,
    variant_tag: Option<String>,
) -> Result<CommandResult<bool>> {
    let repo_root = resolve_repo_root();
    let tier_name = tier.unwrap_or_else(|| "final".to_string());
    let output_dir = repo_root.join(format!(
        "assets/standees/{}/stickers/{}",
        character_id, tier_name
    ));

    let stem = Path::new(&image_path)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("sticker");
    let variant_suffix = build_variant_suffix(&variant_tag);

    let suffix = format!("{}{}", stem, variant_suffix);
    let try_delete = |path: &Path| {
        let _ = fs::remove_file(path);
    };

    if let Ok(entries) = fs::read_dir(&output_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            let file_name = match path.file_name().and_then(|f| f.to_str()) {
                Some(name) => name,
                None => continue,
            };
            if !file_name.contains(&suffix) {
                continue;
            }
            if file_name.starts_with(&format!("sticker_{}_", tier_name))
                || file_name.starts_with(&format!("sticker_hex_{}_", tier_name))
                || file_name.starts_with(&format!("sticker_meta_{}_", tier_name))
                || file_name.starts_with(&format!("sticker_prompt_{}_", tier_name))
            {
                try_delete(&path);
            }
        }
    }

    Ok(CommandResult::ok(true))
}

/// List sticker assets on disk for a standee character.
#[tauri::command]
pub fn list_standee_sticker_assets(
    character_id: String,
) -> Result<CommandResult<Vec<StandeeStickerAssetEntry>>> {
    use serde_json::Value;

    let repo_root = resolve_repo_root();
    let stickers_root = repo_root.join(format!("assets/standees/{}/stickers", character_id));
    let mut entries: Vec<StandeeStickerAssetEntry> = Vec::new();

    if !stickers_root.exists() {
        return Ok(CommandResult::ok(entries));
    }

    let tier_dirs = match fs::read_dir(&stickers_root) {
        Ok(iter) => iter,
        Err(_) => return Ok(CommandResult::ok(entries)),
    };

    for tier_dir in tier_dirs.flatten() {
        let tier_path = tier_dir.path();
        if !tier_path.is_dir() {
            continue;
        }
        let files = match fs::read_dir(&tier_path) {
            Ok(iter) => iter,
            Err(_) => continue,
        };
        for file in files.flatten() {
            let path = file.path();
            if path.extension().and_then(|e| e.to_str()) != Some("json") {
                continue;
            }
            let file_name = match path.file_name().and_then(|f| f.to_str()) {
                Some(name) => name,
                None => continue,
            };
            if !file_name.starts_with("sticker_meta_") {
                continue;
            }
            let meta_contents = match fs::read_to_string(&path) {
                Ok(contents) => contents,
                Err(_) => continue,
            };
            let meta: Value = match serde_json::from_str(&meta_contents) {
                Ok(value) => value,
                Err(_) => continue,
            };

            let base = file_name
                .strip_prefix("sticker_meta_")
                .unwrap_or(file_name)
                .trim_end_matches(".json");
            let sticker_path = tier_path.join(format!("sticker_{}.png", base));
            let sticker_hex_path = tier_path.join(format!("sticker_hex_{}.png", base));
            let sticker_hex_path = if sticker_hex_path.exists() {
                Some(sticker_hex_path.to_string_lossy().to_string())
            } else {
                None
            };

            let image_path = meta
                .get("sourceImagePath")
                .and_then(|v| v.as_str())
                .map(|s| s.to_string());

            entries.push(StandeeStickerAssetEntry {
                sticker_path: sticker_path.to_string_lossy().to_string(),
                sticker_hex_path,
                image_path,
                tier: meta.get("tier").and_then(|v| v.as_str()).map(|s| s.to_string()),
                variant_tag: meta
                    .get("variantTag")
                    .and_then(|v| v.as_str())
                    .map(|s| s.to_string()),
                model: meta.get("model").and_then(|v| v.as_str()).map(|s| s.to_string()),
                source_sticker_path: meta
                    .get("sourceStickerPath")
                    .and_then(|v| v.as_str())
                    .map(|s| s.to_string()),
                generated_at: meta
                    .get("generatedAt")
                    .and_then(|v| v.as_str())
                    .map(|s| s.to_string()),
            });
        }
    }

    Ok(CommandResult::ok(entries))
}

#[tauri::command]
pub fn get_default_standee_sticker(
    character_id: String,
) -> Result<CommandResult<Option<StandeeDefaultSticker>>> {
    let repo_root = resolve_repo_root();
    let record = load_default_sticker(&repo_root, &character_id);
    Ok(CommandResult::ok(record))
}

#[tauri::command]
pub fn set_default_standee_sticker(
    character_id: String,
    sticker_path: String,
    sticker_hex_path: Option<String>,
    image_path: Option<String>,
) -> Result<CommandResult<StandeeDefaultSticker>> {
    let repo_root = resolve_repo_root();
    let record = save_default_sticker(
        &repo_root,
        &character_id,
        sticker_path,
        sticker_hex_path,
        image_path,
    )?;
    Ok(CommandResult::ok(record))
}

#[tauri::command]
pub fn get_default_standee_image(
    character_id: String,
) -> Result<CommandResult<Option<StandeeDefaultImage>>> {
    let repo_root = resolve_repo_root();
    let record = load_default_image(&repo_root, &character_id);
    Ok(CommandResult::ok(record))
}

#[tauri::command]
pub fn set_default_standee_image(
    character_id: String,
    image_path: String,
) -> Result<CommandResult<StandeeDefaultImage>> {
    let repo_root = resolve_repo_root();
    let record = save_default_image(&repo_root, &character_id, image_path)?;
    Ok(CommandResult::ok(record))
}

// =============================================================================
// Gas Town Mail Commands
// =============================================================================

#[derive(Debug, Deserialize)]
pub struct GtMailSendInput {
    pub address: String,
    pub subject: String,
    pub message: String,
    pub priority: Option<i32>,
    pub message_type: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct GtMailSendResult {
    pub success: bool,
    pub message_id: Option<String>,
    pub output: String,
}

/// Send a mail message via Gas Town (gt mail send)
#[tauri::command]
pub fn gt_mail_send(input: GtMailSendInput) -> Result<CommandResult<GtMailSendResult>> {
    use std::process::Command;

    let mut cmd = Command::new("gt");
    cmd.arg("mail").arg("send").arg(&input.address);
    cmd.arg("-s").arg(&input.subject);
    cmd.arg("-m").arg(&input.message);

    if let Some(priority) = input.priority {
        cmd.arg("--priority").arg(priority.to_string());
    }

    if let Some(msg_type) = &input.message_type {
        cmd.arg("--type").arg(msg_type);
    }

    match cmd.output() {
        Ok(output) => {
            let stdout = String::from_utf8_lossy(&output.stdout).to_string();
            let stderr = String::from_utf8_lossy(&output.stderr).to_string();
            let combined = if stderr.is_empty() {
                stdout.clone()
            } else {
                format!("{}\n{}", stdout, stderr)
            };

            if output.status.success() {
                Ok(CommandResult::ok(GtMailSendResult {
                    success: true,
                    message_id: None, // Could parse from output if gt provides it
                    output: combined,
                }))
            } else {
                Ok(CommandResult::err(
                    "gt_mail_send_failed",
                    &format!("gt mail send failed: {}", combined),
                    Some(stderr),
                ))
            }
        }
        Err(e) => Ok(CommandResult::err(
            "gt_mail_send_error",
            &format!("Failed to execute gt mail send: {}", e),
            None,
        )),
    }
}

// =============================================================================
// Standee Cutout Queue Commands
// =============================================================================

#[derive(Debug, Deserialize)]
pub struct QueueCutoutInput {
    pub character_id: String,
    pub image_path: String,
}

#[derive(Debug, Serialize)]
pub struct QueueCutoutResult {
    pub job_id: String,
    pub character_id: String,
    pub status: String,
}

/// Queue a standee cutout job for Blender processing
#[tauri::command]
pub fn queue_standee_cutout(input: QueueCutoutInput) -> Result<CommandResult<QueueCutoutResult>> {
    let job_id = format!("cutout-{}-{}", input.character_id, chrono::Utc::now().timestamp_millis());

    let job = db::standee_cutout::StandeeCutoutJob {
        id: job_id.clone(),
        character_id: input.character_id.clone(),
        status: "pending".to_string(),
        image_path: input.image_path,
        output_blend_path: None,
        error_message: None,
        retry_count: 0,
        created_at: chrono::Utc::now().to_rfc3339(),
        updated_at: chrono::Utc::now().to_rfc3339(),
    };

    match db::standee_cutout::insert(&job) {
        Ok(()) => Ok(CommandResult::ok(QueueCutoutResult {
            job_id,
            character_id: input.character_id,
            status: "pending".to_string(),
        })),
        Err(e) => Ok(CommandResult::err(
            "queue_standee_cutout_failed",
            "Failed to queue standee cutout job",
            Some(e),
        )),
    }
}

/// List cutout jobs, optionally filtered by character_id
#[tauri::command]
pub fn list_cutout_jobs(
    character_id: Option<String>,
    status: Option<String>,
    limit: Option<i64>,
) -> Result<CommandResult<Vec<db::standee_cutout::StandeeCutoutJob>>> {
    let result = if let Some(cid) = character_id {
        db::standee_cutout::list_by_character(&cid)
    } else {
        db::standee_cutout::list_all(status.as_deref(), limit.unwrap_or(100))
    };

    match result {
        Ok(jobs) => Ok(CommandResult::ok(jobs)),
        Err(e) => Ok(CommandResult::err(
            "list_cutout_jobs_failed",
            "Failed to list cutout jobs",
            Some(e),
        )),
    }
}

/// Get a single cutout job by ID
#[tauri::command]
pub fn get_cutout_job(job_id: String) -> Result<CommandResult<Option<db::standee_cutout::StandeeCutoutJob>>> {
    match db::standee_cutout::get_by_id(&job_id) {
        Ok(job) => Ok(CommandResult::ok(job)),
        Err(e) => Ok(CommandResult::err(
            "get_cutout_job_failed",
            "Failed to get cutout job",
            Some(e),
        )),
    }
}

// =============================================================================
// Persona Memory System Commands
// =============================================================================

/// Save a memory to the database
#[tauri::command]
pub fn save_persona_memory(
    persona_id: String,
    memory_type: String,
    content: String,
    weight: Option<f64>,
    session_id: Option<String>,
    metadata: Option<serde_json::Value>,
) -> Result<CommandResult<db::persona::PersonaMemory>> {
    let memory_type_enum = match db::persona::MemoryType::from_str(&memory_type) {
        Some(mt) => mt,
        None => {
            return Ok(CommandResult::err(
                "invalid_memory_type",
                &format!("Invalid memory type: {}", memory_type),
                None,
            ));
        }
    };

    let input = db::persona::CreateMemoryInput {
        persona_id,
        memory_type: memory_type_enum,
        content,
        weight: weight.unwrap_or(1.0),
        session_id,
        metadata: metadata.unwrap_or_else(|| serde_json::json!({})),
    };

    match db::persona::save_memory(input) {
        Ok(memory) => Ok(CommandResult::ok(memory)),
        Err(e) => Ok(CommandResult::err(
            "save_memory_failed",
            "Failed to save memory",
            Some(e),
        )),
    }
}

/// Get memories for a persona
#[tauri::command]
pub fn get_persona_memories(
    persona_id: String,
    memory_type: Option<String>,
    limit: Option<i32>,
) -> Result<CommandResult<Vec<db::persona::PersonaMemory>>> {
    let memory_type_enum = if let Some(mt) = memory_type {
        match db::persona::MemoryType::from_str(&mt) {
            Some(mte) => Some(mte),
            None => {
                return Ok(CommandResult::err(
                    "invalid_memory_type",
                    &format!("Invalid memory type: {}", mt),
                    None,
                ));
            }
        }
    } else {
        None
    };

    match db::persona::get_memories(&persona_id, memory_type_enum, limit) {
        Ok(memories) => Ok(CommandResult::ok(memories)),
        Err(e) => Ok(CommandResult::err(
            "get_memories_failed",
            "Failed to fetch memories",
            Some(e),
        )),
    }
}

/// Get memories by session ID
#[tauri::command]
pub fn get_session_memories(
    session_id: String,
) -> Result<CommandResult<Vec<db::persona::PersonaMemory>>> {
    match db::persona::get_session_memories(&session_id) {
        Ok(memories) => Ok(CommandResult::ok(memories)),
        Err(e) => Ok(CommandResult::err(
            "get_session_memories_failed",
            "Failed to fetch session memories",
            Some(e),
        )),
    }
}

/// Get the most relevant memories (highest weighted)
#[tauri::command]
pub fn get_relevant_memories(
    persona_id: String,
    limit: Option<i32>,
) -> Result<CommandResult<Vec<db::persona::PersonaMemory>>> {
    let lim = limit.unwrap_or(10);
    match db::persona::get_relevant_memories(&persona_id, lim) {
        Ok(memories) => Ok(CommandResult::ok(memories)),
        Err(e) => Ok(CommandResult::err(
            "get_relevant_memories_failed",
            "Failed to fetch relevant memories",
            Some(e),
        )),
    }
}

/// Delete a memory
#[tauri::command]
pub fn delete_persona_memory(memory_id: String) -> Result<CommandResult<bool>> {
    match db::persona::delete_memory(&memory_id) {
        Ok(()) => Ok(CommandResult::ok(true)),
        Err(e) => Ok(CommandResult::err(
            "delete_memory_failed",
            "Failed to delete memory",
            Some(e),
        )),
    }
}

/// Clear all memories for a persona
#[tauri::command]
pub fn clear_persona_memories(persona_id: String) -> Result<CommandResult<usize>> {
    match db::persona::clear_persona_memories(&persona_id) {
        Ok(count) => Ok(CommandResult::ok(count)),
        Err(e) => Ok(CommandResult::err(
            "clear_memories_failed",
            "Failed to clear memories",
            Some(e),
        )),
    }
}

/// Save or update a preference
#[tauri::command]
pub fn save_persona_preference(
    persona_id: String,
    preference_key: String,
    preference_value: String,
    confidence: Option<f64>,
) -> Result<CommandResult<db::persona::PersonaPreference>> {
    let input = db::persona::SavePreferenceInput {
        persona_id,
        preference_key,
        preference_value,
        confidence: confidence.unwrap_or(0.5),
    };

    match db::persona::save_preference(input) {
        Ok(pref) => Ok(CommandResult::ok(pref)),
        Err(e) => Ok(CommandResult::err(
            "save_preference_failed",
            "Failed to save preference",
            Some(e),
        )),
    }
}

/// Get a single preference
#[tauri::command]
pub fn get_persona_preference(
    persona_id: String,
    preference_key: String,
) -> Result<CommandResult<db::persona::PersonaPreference>> {
    match db::persona::get_preference(&persona_id, &preference_key) {
        Ok(pref) => Ok(CommandResult::ok(pref)),
        Err(e) => Ok(CommandResult::err(
            "get_preference_failed",
            "Failed to fetch preference",
            Some(e),
        )),
    }
}

/// Get all preferences for a persona
#[tauri::command]
pub fn get_persona_preferences(
    persona_id: String,
) -> Result<CommandResult<Vec<db::persona::PersonaPreference>>> {
    match db::persona::get_preferences(&persona_id) {
        Ok(prefs) => Ok(CommandResult::ok(prefs)),
        Err(e) => Ok(CommandResult::err(
            "get_preferences_failed",
            "Failed to fetch preferences",
            Some(e),
        )),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    // ========================================================================
    // CommandResult Tests
    // ========================================================================

    #[test]
    fn test_command_result_ok() {
        let result: CommandResult<String> = CommandResult::ok("test data".to_string());
        assert!(result.ok);
        assert_eq!(result.data, Some("test data".to_string()));
        assert!(result.error.is_none());
        assert!(result.meta.is_none());
    }

    #[test]
    fn test_command_result_err() {
        let result: CommandResult<String> = CommandResult::err(
            "test_error",
            "Test error message",
            Some("detail info".to_string()),
        );
        assert!(!result.ok);
        assert!(result.data.is_none());
        assert!(result.error.is_some());
        let error = result.error.unwrap();
        assert_eq!(error.code, "test_error");
        assert_eq!(error.message, "Test error message");
        assert_eq!(error.detail, Some("detail info".to_string()));
    }

    #[test]
    fn test_command_result_err_without_detail() {
        let result: CommandResult<i32> = CommandResult::err(
            "simple_error",
            "Simple message",
            None,
        );
        assert!(!result.ok);
        let error = result.error.unwrap();
        assert!(error.detail.is_none());
    }

    // ========================================================================
    // CommandError Tests
    // ========================================================================

    #[test]
    fn test_command_error_serialization() {
        let error = CommandError {
            code: "test_code".to_string(),
            message: "Test message".to_string(),
            detail: Some("Detail".to_string()),
        };
        let json = serde_json::to_string(&error).unwrap();
        assert!(json.contains("\"code\":\"test_code\""));
        assert!(json.contains("\"message\":\"Test message\""));
        assert!(json.contains("\"detail\":\"Detail\""));
    }

    #[test]
    fn test_command_error_debug() {
        let error = CommandError {
            code: "err".to_string(),
            message: "msg".to_string(),
            detail: None,
        };
        let debug = format!("{:?}", error);
        assert!(debug.contains("CommandError"));
        assert!(debug.contains("err"));
    }

    // ========================================================================
    // CommandMeta Tests
    // ========================================================================

    #[test]
    fn test_command_meta_serialization() {
        let meta = CommandMeta {
            request_id: "req-123".to_string(),
            timestamp: "2024-01-01T00:00:00Z".to_string(),
        };
        let json = serde_json::to_string(&meta).unwrap();
        assert!(json.contains("\"request_id\":\"req-123\""));
        assert!(json.contains("\"timestamp\":\"2024-01-01T00:00:00Z\""));
    }

    // ========================================================================
    // HealthStatus Tests
    // ========================================================================

    #[test]
    fn test_health_status_serialization() {
        let status = HealthStatus {
            ok: true,
            db_version: Some("1.0".to_string()),
            migrations_ok: true,
            message: None,
        };
        let json = serde_json::to_string(&status).unwrap();
        assert!(json.contains("\"ok\":true"));
        assert!(json.contains("\"migrations_ok\":true"));
    }

    // ========================================================================
    // ImageGenerationArgs Tests
    // ========================================================================

    #[test]
    fn test_image_generation_args_resolve_with_prompt() {
        let args = ImageGenerationArgs {
            input: Some(ImageGenerationInputWire {
                prompt: Some("test prompt".to_string()),
                ..Default::default()
            }),
            flat: ImageGenerationInputWire::default(),
        };
        let result = args.resolve().unwrap();
        assert_eq!(result.prompt, "test prompt");
        assert_eq!(result.size, "1024x1024");
        assert_eq!(result.quality, "auto");
        assert_eq!(result.background, "opaque");
        assert_eq!(result.output_format, "png");
        assert_eq!(result.backend, "openai");
    }

    #[test]
    fn test_image_generation_args_resolve_flat() {
        let args = ImageGenerationArgs {
            input: None,
            flat: ImageGenerationInputWire {
                prompt: Some("flat prompt".to_string()),
                size: Some("1536x1024".to_string()),
                quality: Some("high".to_string()),
                ..Default::default()
            },
        };
        let result = args.resolve().unwrap();
        assert_eq!(result.prompt, "flat prompt");
        assert_eq!(result.size, "1536x1024");
        assert_eq!(result.quality, "high");
        assert_eq!(result.backend, "openai");
    }

    #[test]
    fn test_image_generation_args_resolve_missing_prompt() {
        let args = ImageGenerationArgs {
            input: None,
            flat: ImageGenerationInputWire::default(),
        };
        let result = args.resolve();
        assert!(result.is_err());
        assert!(result.unwrap_err().contains("prompt"));
    }

    #[test]
    fn test_image_generation_args_merge_input_over_flat() {
        let args = ImageGenerationArgs {
            input: Some(ImageGenerationInputWire {
                prompt: Some("input prompt".to_string()),
                size: Some("512x512".to_string()),
                ..Default::default()
            }),
            flat: ImageGenerationInputWire {
                prompt: Some("flat prompt".to_string()),
                size: Some("1024x1024".to_string()),
                quality: Some("low".to_string()),
                ..Default::default()
            },
        };
        let result = args.resolve().unwrap();
        // input takes priority when present
        assert_eq!(result.prompt, "input prompt");
        assert_eq!(result.size, "512x512");
        // flat fills in when input is None
        assert_eq!(result.quality, "low");
    }

    // ========================================================================
    // OpenAI Cost Calculation Tests
    // ========================================================================

    #[test]
    fn test_calculate_openai_image_cost_low_1024() {
        let cost = calculate_openai_image_cost("1024x1024", "low", 1);
        assert!((cost - 0.011).abs() < 0.001);
    }

    #[test]
    fn test_calculate_openai_image_cost_medium_1024() {
        let cost = calculate_openai_image_cost("1024x1024", "medium", 1);
        assert!((cost - 0.042).abs() < 0.001);
    }

    #[test]
    fn test_calculate_openai_image_cost_high_1024() {
        let cost = calculate_openai_image_cost("1024x1024", "high", 1);
        assert!((cost - 0.167).abs() < 0.001);
    }

    #[test]
    fn test_calculate_openai_image_cost_low_1536x1024() {
        let cost = calculate_openai_image_cost("1536x1024", "low", 1);
        assert!((cost - 0.016).abs() < 0.001);
    }

    #[test]
    fn test_calculate_openai_image_cost_multiple_images() {
        let cost = calculate_openai_image_cost("1024x1024", "medium", 4);
        assert!((cost - 0.168).abs() < 0.001); // 0.042 * 4
    }

    #[test]
    fn test_calculate_openai_image_cost_auto_defaults_medium() {
        let cost = calculate_openai_image_cost("1024x1024", "auto", 1);
        assert!((cost - 0.042).abs() < 0.001);
    }

    // ========================================================================
    // Tripo Cost Calculation Tests
    // ========================================================================

    #[test]
    fn test_calculate_tripo_cost() {
        let cost = calculate_tripo_cost("v2.5-20250123");
        assert_eq!(cost.credits_used, 30);
        assert!((cost.usd_cost - 0.45).abs() < 0.01); // 30 * 0.015
        assert_eq!(cost.tripo_model, "v2.5-20250123");
    }

    // ========================================================================
    // Tripo Model Resolution Tests
    // ========================================================================

    #[test]
    fn test_resolve_tripo_model_default() {
        assert_eq!(resolve_tripo_model(None), TRIPO_MODEL_DEFAULT);
    }

    #[test]
    fn test_resolve_tripo_model_turbo() {
        assert_eq!(resolve_tripo_model(Some("turbo")), "Turbo-v1.0-20250506");
    }

    #[test]
    fn test_resolve_tripo_model_v3() {
        assert_eq!(resolve_tripo_model(Some("v3")), "v3.0-20250812");
        assert_eq!(resolve_tripo_model(Some("v3.0")), "v3.0-20250812");
    }

    #[test]
    fn test_resolve_tripo_model_v2_5() {
        assert_eq!(resolve_tripo_model(Some("v2.5")), "v2.5-20250123");
    }

    #[test]
    fn test_resolve_tripo_model_v2() {
        assert_eq!(resolve_tripo_model(Some("v2")), "v2.0-20240919");
        assert_eq!(resolve_tripo_model(Some("v2.0")), "v2.0-20240919");
    }

    #[test]
    fn test_resolve_tripo_model_full_version() {
        assert_eq!(resolve_tripo_model(Some("custom-v1.0-20250101")), "custom-v1.0-20250101");
    }

    #[test]
    fn test_resolve_tripo_model_empty_string() {
        assert_eq!(resolve_tripo_model(Some("")), TRIPO_MODEL_DEFAULT);
        assert_eq!(resolve_tripo_model(Some("   ")), TRIPO_MODEL_DEFAULT);
    }

    // ========================================================================
    // value_to_f64 Tests
    // ========================================================================

    #[test]
    fn test_value_to_f64_number() {
        let val = serde_json::json!(42.5);
        assert_eq!(value_to_f64(&val), Some(42.5));
    }

    #[test]
    fn test_value_to_f64_integer() {
        let val = serde_json::json!(100);
        assert_eq!(value_to_f64(&val), Some(100.0));
    }

    #[test]
    fn test_value_to_f64_string() {
        let val = serde_json::json!("123.45");
        assert_eq!(value_to_f64(&val), Some(123.45));
    }

    #[test]
    fn test_value_to_f64_invalid_string() {
        let val = serde_json::json!("not a number");
        assert_eq!(value_to_f64(&val), None);
    }

    #[test]
    fn test_value_to_f64_null() {
        let val = serde_json::json!(null);
        assert_eq!(value_to_f64(&val), None);
    }

    #[test]
    fn test_value_to_f64_array() {
        let val = serde_json::json!([1, 2, 3]);
        assert_eq!(value_to_f64(&val), None);
    }

    // ========================================================================
    // extract_tripo_balance Tests
    // ========================================================================

    #[test]
    fn test_extract_tripo_balance_data_balance() {
        let payload = serde_json::json!({"data": {"balance": 150.5}});
        assert_eq!(extract_tripo_balance(&payload), Some(150.5));
    }

    #[test]
    fn test_extract_tripo_balance_data_credit_balance() {
        let payload = serde_json::json!({"data": {"credit_balance": 200}});
        assert_eq!(extract_tripo_balance(&payload), Some(200.0));
    }

    #[test]
    fn test_extract_tripo_balance_top_level() {
        let payload = serde_json::json!({"balance": 75.25});
        assert_eq!(extract_tripo_balance(&payload), Some(75.25));
    }

    #[test]
    fn test_extract_tripo_balance_missing() {
        let payload = serde_json::json!({"data": {"other": "stuff"}});
        assert_eq!(extract_tripo_balance(&payload), None);
    }

    // ========================================================================
    // extract_tripo_task_id Tests
    // ========================================================================

    #[test]
    fn test_extract_tripo_task_id_data_task_id() {
        let payload = serde_json::json!({"data": {"task_id": "task-123"}});
        assert_eq!(extract_tripo_task_id(&payload), Some("task-123".to_string()));
    }

    #[test]
    fn test_extract_tripo_task_id_data_id() {
        let payload = serde_json::json!({"data": {"id": "id-456"}});
        assert_eq!(extract_tripo_task_id(&payload), Some("id-456".to_string()));
    }

    #[test]
    fn test_extract_tripo_task_id_top_level() {
        let payload = serde_json::json!({"task_id": "top-789"});
        assert_eq!(extract_tripo_task_id(&payload), Some("top-789".to_string()));
    }

    #[test]
    fn test_extract_tripo_task_id_empty() {
        let payload = serde_json::json!({"data": {"task_id": ""}});
        assert_eq!(extract_tripo_task_id(&payload), None);
    }

    #[test]
    fn test_extract_tripo_task_id_whitespace() {
        let payload = serde_json::json!({"data": {"task_id": "   "}});
        assert_eq!(extract_tripo_task_id(&payload), None);
    }

    // ========================================================================
    // extract_tripo_status Tests
    // ========================================================================

    #[test]
    fn test_extract_tripo_status_data_status() {
        let payload = serde_json::json!({"data": {"status": "running"}});
        assert_eq!(extract_tripo_status(&payload), Some("running".to_string()));
    }

    #[test]
    fn test_extract_tripo_status_data_state() {
        let payload = serde_json::json!({"data": {"state": "completed"}});
        assert_eq!(extract_tripo_status(&payload), Some("completed".to_string()));
    }

    #[test]
    fn test_extract_tripo_status_top_level() {
        let payload = serde_json::json!({"status": "pending"});
        assert_eq!(extract_tripo_status(&payload), Some("pending".to_string()));
    }

    #[test]
    fn test_extract_tripo_status_missing() {
        let payload = serde_json::json!({"other": "data"});
        assert_eq!(extract_tripo_status(&payload), None);
    }

    // ========================================================================
    // extract_tripo_progress Tests
    // ========================================================================

    #[test]
    fn test_extract_tripo_progress_integer() {
        let payload = serde_json::json!({"data": {"progress": 50}});
        assert_eq!(extract_tripo_progress(&payload), Some(50));
    }

    #[test]
    fn test_extract_tripo_progress_float() {
        let payload = serde_json::json!({"data": {"progress": 75.5}});
        assert_eq!(extract_tripo_progress(&payload), Some(75));
    }

    #[test]
    fn test_extract_tripo_progress_top_level() {
        let payload = serde_json::json!({"progress": 25});
        assert_eq!(extract_tripo_progress(&payload), Some(25));
    }

    #[test]
    fn test_extract_tripo_progress_clamped_high() {
        let payload = serde_json::json!({"data": {"progress": 150}});
        assert_eq!(extract_tripo_progress(&payload), Some(100));
    }

    #[test]
    fn test_extract_tripo_progress_clamped_low() {
        let payload = serde_json::json!({"data": {"progress": -10}});
        assert_eq!(extract_tripo_progress(&payload), Some(0));
    }

    // ========================================================================
    // extract_tripo_model_url Tests
    // ========================================================================

    #[test]
    fn test_extract_tripo_model_url_direct() {
        let payload = serde_json::json!({"data": {"model_url": "https://example.com/model.glb"}});
        assert_eq!(extract_tripo_model_url(&payload), Some("https://example.com/model.glb".to_string()));
    }

    #[test]
    fn test_extract_tripo_model_url_output() {
        let payload = serde_json::json!({"data": {"output": {"model_url": "https://example.com/out.glb"}}});
        assert_eq!(extract_tripo_model_url(&payload), Some("https://example.com/out.glb".to_string()));
    }

    #[test]
    fn test_extract_tripo_model_url_result() {
        let payload = serde_json::json!({"data": {"result": {"model_mesh": {"url": "https://example.com/mesh.glb"}}}});
        assert_eq!(extract_tripo_model_url(&payload), Some("https://example.com/mesh.glb".to_string()));
    }

    #[test]
    fn test_extract_tripo_model_url_missing() {
        let payload = serde_json::json!({"data": {"other": "stuff"}});
        assert_eq!(extract_tripo_model_url(&payload), None);
    }

    // ========================================================================
    // ImageCostInfo Tests
    // ========================================================================

    #[test]
    fn test_image_cost_info_serialization() {
        let cost = ImageCostInfo {
            usd_cost: 0.042,
            size: "1024x1024".to_string(),
            quality: "medium".to_string(),
            model: "gpt-image-1.5".to_string(),
            image_count: 4,
        };
        let json = serde_json::to_string(&cost).unwrap();
        assert!(json.contains("\"usd_cost\":0.042"));
        assert!(json.contains("\"image_count\":4"));
    }

    #[test]
    fn test_image_cost_info_clone() {
        let cost = ImageCostInfo {
            usd_cost: 0.1,
            size: "1024x1024".to_string(),
            quality: "high".to_string(),
            model: "test".to_string(),
            image_count: 1,
        };
        let cloned = cost.clone();
        assert_eq!(cost.usd_cost, cloned.usd_cost);
    }

    // ========================================================================
    // MeshCostInfo Tests
    // ========================================================================

    #[test]
    fn test_mesh_cost_info_serialization() {
        let cost = MeshCostInfo {
            credits_used: 30,
            usd_cost: 0.45,
            credit_rate: 0.015,
            tripo_model: "v2.5".to_string(),
            balance_before: Some(100.0),
            balance_after: Some(70.0),
        };
        let json = serde_json::to_string(&cost).unwrap();
        assert!(json.contains("\"credits_used\":30"));
        assert!(json.contains("\"balance_before\":100"));
    }

    // ========================================================================
    // GeneratedImageInfo Tests
    // ========================================================================

    #[test]
    fn test_generated_image_info_serialization() {
        let info = GeneratedImageInfo {
            index: 0,
            image_base64: "base64data".to_string(),
            image_path: "path/to/image.png".to_string(),
            metadata_path: "path/to/meta.json".to_string(),
            request_id: Some("req-123".to_string()),
            revised_prompt: None,
        };
        let json = serde_json::to_string(&info).unwrap();
        assert!(json.contains("\"index\":0"));
        assert!(json.contains("\"image_path\":\"path/to/image.png\""));
    }

    // ========================================================================
    // TripoProgressEvent Tests
    // ========================================================================

    #[test]
    fn test_tripo_progress_event_serialization() {
        let event = TripoProgressEvent {
            run_id: "run-123".to_string(),
            status: "processing".to_string(),
            progress: 50,
            task_id: Some("task-456".to_string()),
        };
        let json = serde_json::to_string(&event).unwrap();
        assert!(json.contains("\"progress\":50"));
        assert!(json.contains("\"status\":\"processing\""));
    }

    #[test]
    fn test_tripo_progress_event_clone() {
        let event = TripoProgressEvent {
            run_id: "run".to_string(),
            status: "done".to_string(),
            progress: 100,
            task_id: None,
        };
        let cloned = event.clone();
        assert_eq!(event.run_id, cloned.run_id);
        assert_eq!(event.progress, cloned.progress);
    }

    // ========================================================================
    // ImageProgressEvent Tests
    // ========================================================================

    #[test]
    fn test_image_progress_event_serialization() {
        let event = ImageProgressEvent {
            run_id: "img-run".to_string(),
            status: "generating".to_string(),
            progress: 25,
            partial_image_base64: None,
            partial_index: None,
        };
        let json = serde_json::to_string(&event).unwrap();
        assert!(json.contains("\"run_id\":\"img-run\""));
        assert!(json.contains("\"progress\":25"));
    }

    // ========================================================================
    // Input Deserialization Tests
    // ========================================================================

    #[test]
    fn test_build_layout_input_deserialization() {
        let json = r#"{"repos": []}"#;
        let input: BuildLayoutInput = serde_json::from_str(json).unwrap();
        assert!(input.repos.is_empty());
    }

    #[test]
    fn test_progression_patch_input_deserialization() {
        let json = r#"{"xp_delta": 100, "creds_delta": 50}"#;
        let input: ProgressionPatchInput = serde_json::from_str(json).unwrap();
        assert_eq!(input.xp_delta, Some(100));
        assert_eq!(input.creds_delta, Some(50));
    }

    #[test]
    fn test_save_world_snapshot_input_deserialization() {
        let json = r#"{"scan_id": "scan-123", "entities": []}"#;
        let input: SaveWorldSnapshotInput = serde_json::from_str(json).unwrap();
        assert_eq!(input.scan_id, "scan-123");
    }

    #[test]
    fn test_mesh_generation_input_deserialization() {
        let json = r#"{"run_id": "run-1", "backend": "tripo", "image_path": "/path/image.png"}"#;
        let input: MeshGenerationInput = serde_json::from_str(json).unwrap();
        assert_eq!(input.run_id, "run-1");
        assert_eq!(input.backend, "tripo");
    }

    #[test]
    fn test_mesh_job_input_deserialization() {
        let json = r#"{"run_id": "job-1", "backend": "stub", "image_dir": "/images"}"#;
        let input: MeshJobInput = serde_json::from_str(json).unwrap();
        assert_eq!(input.run_id, "job-1");
        assert_eq!(input.image_dir, Some("/images".to_string()));
    }

    #[test]
    fn test_open_mesh_input_deserialization() {
        let json = r#"{"mesh_path": "/path/to/mesh.glb", "app": "blender"}"#;
        let input: OpenMeshInput = serde_json::from_str(json).unwrap();
        assert_eq!(input.mesh_path, "/path/to/mesh.glb");
        assert_eq!(input.app, Some("blender".to_string()));
    }

    // ========================================================================
    // Result Struct Tests
    // ========================================================================

    #[test]
    fn test_agent_run_start_serialization() {
        let result = AgentRunStart {
            run_id: "run-123".to_string(),
            repo_path: "/repo".to_string(),
            started_at: "2024-01-01T00:00:00Z".to_string(),
            auto_approved: true,
        };
        let json = serde_json::to_string(&result).unwrap();
        assert!(json.contains("\"auto_approved\":true"));
    }

    #[test]
    fn test_agent_run_cancel_serialization() {
        let result = AgentRunCancel {
            run_id: "run-456".to_string(),
            status: "cancelled".to_string(),
        };
        let json = serde_json::to_string(&result).unwrap();
        assert!(json.contains("\"status\":\"cancelled\""));
    }

    #[test]
    fn test_tripo_balance_result_serialization() {
        let result = TripoBalanceResult {
            balance: Some(100.5),
            raw: serde_json::json!({"data": {"balance": 100.5}}),
        };
        let json = serde_json::to_string(&result).unwrap();
        assert!(json.contains("\"balance\":100.5"));
    }

    #[test]
    fn test_mesh_job_result_serialization() {
        let result = MeshJobResult {
            backend: "tripo".to_string(),
            job_path: "jobs/job.json".to_string(),
        };
        let json = serde_json::to_string(&result).unwrap();
        assert!(json.contains("\"backend\":\"tripo\""));
    }

    #[test]
    fn test_open_mesh_result_serialization() {
        let result = OpenMeshResult {
            opened: true,
            app: "blender".to_string(),
            path: "/path/mesh.glb".to_string(),
        };
        let json = serde_json::to_string(&result).unwrap();
        assert!(json.contains("\"opened\":true"));
    }

    // ========================================================================
    // DB Health Check (requires DB - ignored)
    // ========================================================================

    #[test]
    #[ignore]
    fn db_health_check_returns_ok() {
        let result = db_health_check().expect("command should return a result");
        assert!(result.ok);
        let data = result.data.expect("command should return data");
        assert!(data.ok);
        assert!(data.migrations_ok);
        assert!(data.db_version.is_none());
        assert!(data.message.is_none());
    }
}
