use crate::Result;
use crate::db::connection;
use serde::{Deserialize, Serialize};
use serde_json::Value;

/// Image run record matching the TypeScript ImageRunRecord type
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImageRunRecord {
    pub id: String,
    pub prompt: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub display_prompt: Option<String>,
    pub status: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub asset_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub asset_category: Option<String>,
    pub created_at: String,
    pub updated_at: String,
    pub image_model: String,
    #[serde(default)]
    pub image_approved: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image_request_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub revised_prompt: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image_base64: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image_path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub metadata_path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image_candidates: Option<Value>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub selected_candidate_index: Option<i32>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mesh_status: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mesh_backend: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mesh_path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mesh_metadata_path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mesh_job_path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub source_image_paths: Option<Value>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub source_image_dir: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mesh_error: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub tripo_task_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub multiview_base64: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub multiview_path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub multiview_metadata_path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub multiview_request_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub multiview_error: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub multiview_images: Option<Value>,
    #[serde(default)]
    pub mesh_approved: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mesh_history: Option<Value>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub active_mesh_index: Option<i32>,
    pub settings: Value,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub manifest_integration: Option<Value>,
    #[serde(default)]
    pub manifest_integrated: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image_cost: Option<Value>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mesh_cost: Option<Value>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub cost_summary: Option<Value>,
}

/// List all image runs, ordered by creation date descending
pub fn list_all(limit: i64) -> Result<Vec<ImageRunRecord>> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            r#"
            SELECT id, prompt, display_prompt, status, asset_id, asset_category,
                   created_at, updated_at, image_model, image_approved, image_request_id,
                   revised_prompt, image_base64, image_path, metadata_path, image_candidates,
                   selected_candidate_index, mesh_status, mesh_backend, mesh_path,
                   mesh_metadata_path, mesh_job_path, source_image_paths, source_image_dir,
                   mesh_error, tripo_task_id, multiview_base64, multiview_path, multiview_metadata_path,
                   multiview_request_id, multiview_error, multiview_images, mesh_approved,
                   mesh_history, active_mesh_index, settings, error, manifest_integration,
                   manifest_integrated, image_cost, mesh_cost, cost_summary
            FROM image_runs
            ORDER BY created_at DESC
            LIMIT $1
            "#,
            &[&limit],
        )
        .map_err(|err| err.to_string())?;

    rows.into_iter().map(row_to_record).collect()
}

/// Get a single image run by ID
pub fn get_by_id(id: &str) -> Result<Option<ImageRunRecord>> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            r#"
            SELECT id, prompt, display_prompt, status, asset_id, asset_category,
                   created_at, updated_at, image_model, image_approved, image_request_id,
                   revised_prompt, image_base64, image_path, metadata_path, image_candidates,
                   selected_candidate_index, mesh_status, mesh_backend, mesh_path,
                   mesh_metadata_path, mesh_job_path, source_image_paths, source_image_dir,
                   mesh_error, tripo_task_id, multiview_base64, multiview_path, multiview_metadata_path,
                   multiview_request_id, multiview_error, multiview_images, mesh_approved,
                   mesh_history, active_mesh_index, settings, error, manifest_integration,
                   manifest_integrated, image_cost, mesh_cost, cost_summary
            FROM image_runs
            WHERE id = $1
            "#,
            &[&id],
        )
        .map_err(|err| err.to_string())?;

    if rows.is_empty() {
        return Ok(None);
    }
    row_to_record(rows.into_iter().next().unwrap()).map(Some)
}

/// Get image runs for a specific asset
pub fn get_by_asset_id(asset_id: &str) -> Result<Vec<ImageRunRecord>> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            r#"
            SELECT id, prompt, display_prompt, status, asset_id, asset_category,
                   created_at, updated_at, image_model, image_approved, image_request_id,
                   revised_prompt, image_base64, image_path, metadata_path, image_candidates,
                   selected_candidate_index, mesh_status, mesh_backend, mesh_path,
                   mesh_metadata_path, mesh_job_path, source_image_paths, source_image_dir,
                   mesh_error, tripo_task_id, multiview_base64, multiview_path, multiview_metadata_path,
                   multiview_request_id, multiview_error, multiview_images, mesh_approved,
                   mesh_history, active_mesh_index, settings, error, manifest_integration,
                   manifest_integrated, image_cost, mesh_cost, cost_summary
            FROM image_runs
            WHERE asset_id = $1
            ORDER BY created_at DESC
            "#,
            &[&asset_id],
        )
        .map_err(|err| err.to_string())?;

    rows.into_iter().map(row_to_record).collect()
}

/// Parse an ISO 8601 string to chrono::DateTime<chrono::Utc>
fn parse_timestamp(s: &str) -> std::result::Result<chrono::DateTime<chrono::Utc>, String> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .map_err(|e| format!("Failed to parse timestamp '{}': {}", s, e))
}

/// Upsert (insert or update) an image run
pub fn upsert(record: &ImageRunRecord) -> Result<()> {
    let mut client = connection::connect()?;

    // Parse timestamp strings to chrono::DateTime for postgres
    let created_at = parse_timestamp(&record.created_at)?;
    let updated_at = parse_timestamp(&record.updated_at)?;

    client
        .execute(
            r#"
            INSERT INTO image_runs (
                id, prompt, display_prompt, status, asset_id, asset_category,
                created_at, updated_at, image_model, image_approved, image_request_id,
                revised_prompt, image_base64, image_path, metadata_path, image_candidates,
                selected_candidate_index, mesh_status, mesh_backend, mesh_path,
                mesh_metadata_path, mesh_job_path, source_image_paths, source_image_dir,
                mesh_error, tripo_task_id, multiview_base64, multiview_path, multiview_metadata_path,
                multiview_request_id, multiview_error, multiview_images, mesh_approved,
                mesh_history, active_mesh_index, settings, error, manifest_integration,
                manifest_integrated, image_cost, mesh_cost, cost_summary
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11,
                $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26,
                $27, $28, $29, $30, $31, $32, $33, $34, $35, $36, $37, $38, $39, $40, $41, $42
            )
            ON CONFLICT (id) DO UPDATE SET
                prompt = EXCLUDED.prompt,
                display_prompt = EXCLUDED.display_prompt,
                status = EXCLUDED.status,
                asset_id = EXCLUDED.asset_id,
                asset_category = EXCLUDED.asset_category,
                updated_at = now(),
                image_model = EXCLUDED.image_model,
                image_approved = EXCLUDED.image_approved,
                image_request_id = EXCLUDED.image_request_id,
                revised_prompt = EXCLUDED.revised_prompt,
                image_base64 = EXCLUDED.image_base64,
                image_path = EXCLUDED.image_path,
                metadata_path = EXCLUDED.metadata_path,
                image_candidates = EXCLUDED.image_candidates,
                selected_candidate_index = EXCLUDED.selected_candidate_index,
                mesh_status = EXCLUDED.mesh_status,
                mesh_backend = EXCLUDED.mesh_backend,
                mesh_path = EXCLUDED.mesh_path,
                mesh_metadata_path = EXCLUDED.mesh_metadata_path,
                mesh_job_path = EXCLUDED.mesh_job_path,
                source_image_paths = EXCLUDED.source_image_paths,
                source_image_dir = EXCLUDED.source_image_dir,
                mesh_error = EXCLUDED.mesh_error,
                tripo_task_id = EXCLUDED.tripo_task_id,
                multiview_base64 = EXCLUDED.multiview_base64,
                multiview_path = EXCLUDED.multiview_path,
                multiview_metadata_path = EXCLUDED.multiview_metadata_path,
                multiview_request_id = EXCLUDED.multiview_request_id,
                multiview_error = EXCLUDED.multiview_error,
                multiview_images = EXCLUDED.multiview_images,
                mesh_approved = EXCLUDED.mesh_approved,
                mesh_history = EXCLUDED.mesh_history,
                active_mesh_index = EXCLUDED.active_mesh_index,
                settings = EXCLUDED.settings,
                error = EXCLUDED.error,
                manifest_integration = EXCLUDED.manifest_integration,
                manifest_integrated = EXCLUDED.manifest_integrated,
                image_cost = EXCLUDED.image_cost,
                mesh_cost = EXCLUDED.mesh_cost,
                cost_summary = EXCLUDED.cost_summary
            "#,
            &[
                &record.id,
                &record.prompt,
                &record.display_prompt,
                &record.status,
                &record.asset_id,
                &record.asset_category,
                &created_at,
                &updated_at,
                &record.image_model,
                &record.image_approved,
                &record.image_request_id,
                &record.revised_prompt,
                &record.image_base64,
                &record.image_path,
                &record.metadata_path,
                &record.image_candidates,
                &record.selected_candidate_index,
                &record.mesh_status,
                &record.mesh_backend,
                &record.mesh_path,
                &record.mesh_metadata_path,
                &record.mesh_job_path,
                &record.source_image_paths,
                &record.source_image_dir,
                &record.mesh_error,
                &record.tripo_task_id,
                &record.multiview_base64,
                &record.multiview_path,
                &record.multiview_metadata_path,
                &record.multiview_request_id,
                &record.multiview_error,
                &record.multiview_images,
                &record.mesh_approved,
                &record.mesh_history,
                &record.active_mesh_index,
                &record.settings,
                &record.error,
                &record.manifest_integration,
                &record.manifest_integrated,
                &record.image_cost,
                &record.mesh_cost,
                &record.cost_summary,
            ],
        )
        .map_err(|err| err.to_string())?;

    Ok(())
}

/// Delete an image run by ID
pub fn delete(id: &str) -> Result<bool> {
    let mut client = connection::connect()?;
    let rows_affected = client
        .execute("DELETE FROM image_runs WHERE id = $1", &[&id])
        .map_err(|err| err.to_string())?;
    Ok(rows_affected > 0)
}

/// Get the next pending mesh run (oldest first)
pub fn get_next_pending_mesh() -> Result<Option<ImageRunRecord>> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            r#"
            SELECT id, prompt, display_prompt, status, asset_id, asset_category,
                   created_at, updated_at, image_model, image_approved, image_request_id,
                   revised_prompt, image_base64, image_path, metadata_path, image_candidates,
                   selected_candidate_index, mesh_status, mesh_backend, mesh_path,
                   mesh_metadata_path, mesh_job_path, source_image_paths, source_image_dir,
                   mesh_error, tripo_task_id, multiview_base64, multiview_path, multiview_metadata_path,
                   multiview_request_id, multiview_error, multiview_images, mesh_approved,
                   mesh_history, active_mesh_index, settings, error, manifest_integration,
                   manifest_integrated, image_cost, mesh_cost, cost_summary
            FROM image_runs
            WHERE mesh_status = 'mesh_pending'
              AND image_path IS NOT NULL
            ORDER BY created_at ASC
            LIMIT 1
            "#,
            &[],
        )
        .map_err(|err| err.to_string())?;

    if rows.is_empty() {
        return Ok(None);
    }
    row_to_record(rows.into_iter().next().unwrap()).map(Some)
}

/// Update mesh status for a run
pub fn update_mesh_status(id: &str, status: &str, error: Option<&str>) -> Result<()> {
    let mut client = connection::connect()?;
    client
        .execute(
            r#"
            UPDATE image_runs
            SET mesh_status = $2,
                mesh_error = $3,
                updated_at = now()
            WHERE id = $1
            "#,
            &[&id, &status, &error],
        )
        .map_err(|err| err.to_string())?;
    Ok(())
}

/// Convert a database row to an ImageRunRecord
fn row_to_record(row: postgres::Row) -> Result<ImageRunRecord> {
    Ok(ImageRunRecord {
        id: row.get("id"),
        prompt: row.get("prompt"),
        display_prompt: row.get("display_prompt"),
        status: row.get("status"),
        asset_id: row.get("asset_id"),
        asset_category: row.get("asset_category"),
        created_at: row
            .get::<_, chrono::DateTime<chrono::Utc>>("created_at")
            .to_rfc3339(),
        updated_at: row
            .get::<_, chrono::DateTime<chrono::Utc>>("updated_at")
            .to_rfc3339(),
        image_model: row.get("image_model"),
        image_approved: row.get("image_approved"),
        image_request_id: row.get("image_request_id"),
        revised_prompt: row.get("revised_prompt"),
        image_base64: row.get("image_base64"),
        image_path: row.get("image_path"),
        metadata_path: row.get("metadata_path"),
        image_candidates: row.get("image_candidates"),
        selected_candidate_index: row.get("selected_candidate_index"),
        mesh_status: row.get("mesh_status"),
        mesh_backend: row.get("mesh_backend"),
        mesh_path: row.get("mesh_path"),
        mesh_metadata_path: row.get("mesh_metadata_path"),
        mesh_job_path: row.get("mesh_job_path"),
        source_image_paths: row.get("source_image_paths"),
        source_image_dir: row.get("source_image_dir"),
        mesh_error: row.get("mesh_error"),
        tripo_task_id: row.get("tripo_task_id"),
        multiview_base64: row.get("multiview_base64"),
        multiview_path: row.get("multiview_path"),
        multiview_metadata_path: row.get("multiview_metadata_path"),
        multiview_request_id: row.get("multiview_request_id"),
        multiview_error: row.get("multiview_error"),
        multiview_images: row.get("multiview_images"),
        mesh_approved: row.get("mesh_approved"),
        mesh_history: row.get("mesh_history"),
        active_mesh_index: row.get("active_mesh_index"),
        settings: row.get("settings"),
        error: row.get("error"),
        manifest_integration: row.get("manifest_integration"),
        manifest_integrated: row.get("manifest_integrated"),
        image_cost: row.get("image_cost"),
        mesh_cost: row.get("mesh_cost"),
        cost_summary: row.get("cost_summary"),
    })
}
