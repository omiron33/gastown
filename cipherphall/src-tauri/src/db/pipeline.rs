use crate::Result;
use crate::db::connection;
use serde::{Deserialize, Serialize};
use serde_json::Value;

/// Asset status in the pipeline
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum AssetStatus {
    Catalog,
    Draft,
    ImageQueued,
    ImageReady,
    ImageApproved,
    MeshQueued,
    MeshReady,
    MeshApproved,
    Integrated,
}

impl AssetStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            AssetStatus::Catalog => "catalog",
            AssetStatus::Draft => "draft",
            AssetStatus::ImageQueued => "image_queued",
            AssetStatus::ImageReady => "image_ready",
            AssetStatus::ImageApproved => "image_approved",
            AssetStatus::MeshQueued => "mesh_queued",
            AssetStatus::MeshReady => "mesh_ready",
            AssetStatus::MeshApproved => "mesh_approved",
            AssetStatus::Integrated => "integrated",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "catalog" => Some(AssetStatus::Catalog),
            "draft" => Some(AssetStatus::Draft),
            "image_queued" => Some(AssetStatus::ImageQueued),
            "image_ready" => Some(AssetStatus::ImageReady),
            "image_approved" => Some(AssetStatus::ImageApproved),
            "mesh_queued" => Some(AssetStatus::MeshQueued),
            "mesh_ready" => Some(AssetStatus::MeshReady),
            "mesh_approved" => Some(AssetStatus::MeshApproved),
            "integrated" => Some(AssetStatus::Integrated),
            _ => None,
        }
    }
}

/// Single asset state entry in the pipeline
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AssetStateEntry {
    pub asset_id: String,
    pub theme_id: String,
    pub status: String,

    // Image generation
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image_run_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image_status: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image_path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image_approved_at: Option<String>,

    // Mesh generation
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mesh_backend: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mesh_status: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mesh_path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mesh_approved_at: Option<String>,

    // Manifest integration
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub manifest_entry_id: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub integrated_at: Option<String>,

    // Audit
    pub created_at: String,
    pub updated_at: String,
    #[serde(default)]
    pub history: Value,
}

/// Budget state for mesh generation tracking
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BudgetState {
    pub total_budget: i32,
    pub credits_used: i32,
    pub credits_remaining: i32,
    pub meshes_generated: i32,
    pub meshes_failed: i32,
    pub alert_level: String,
    #[serde(default)]
    pub history: Value,
}

/// Complete pipeline state
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PipelineState {
    pub version: String,
    pub last_updated: String,
    pub active_theme_id: String,
    pub budget: BudgetState,
}

/// History entry for state transitions
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StateHistoryEntry {
    pub timestamp: String,
    pub action: String,
    pub from_status: String,
    pub to_status: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub metadata: Option<Value>,
}

// =============================================================================
// Pipeline State Operations
// =============================================================================

/// Get the pipeline state (budget, theme, etc.)
pub fn get_pipeline_state() -> Result<PipelineState> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            r#"SELECT version, last_updated, active_theme_id, budget FROM pipeline_state LIMIT 1"#,
            &[],
        )
        .map_err(|err| err.to_string())?;

    if rows.is_empty() {
        // Return default state if none exists
        return Ok(create_default_pipeline_state());
    }

    let row = &rows[0];
    Ok(PipelineState {
        version: row.get("version"),
        last_updated: row
            .get::<_, chrono::DateTime<chrono::Utc>>("last_updated")
            .to_rfc3339(),
        active_theme_id: row.get("active_theme_id"),
        budget: serde_json::from_value(row.get("budget")).unwrap_or_else(|_| create_default_budget()),
    })
}

/// Update the pipeline state
pub fn update_pipeline_state(state: &PipelineState) -> Result<()> {
    let mut client = connection::connect()?;
    let budget_json = serde_json::to_value(&state.budget).map_err(|e| e.to_string())?;

    client
        .execute(
            r#"
            INSERT INTO pipeline_state (id, version, last_updated, active_theme_id, budget)
            VALUES (1, $1, now(), $2, $3)
            ON CONFLICT (id) DO UPDATE SET
                version = EXCLUDED.version,
                last_updated = now(),
                active_theme_id = EXCLUDED.active_theme_id,
                budget = EXCLUDED.budget
            "#,
            &[&state.version, &state.active_theme_id, &budget_json],
        )
        .map_err(|err| err.to_string())?;

    Ok(())
}

// =============================================================================
// Asset State Operations
// =============================================================================

/// List all asset states
pub fn list_all_assets() -> Result<Vec<AssetStateEntry>> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            r#"
            SELECT asset_id, theme_id, status, image_run_id, image_status, image_path,
                   image_approved_at, mesh_backend, mesh_status, mesh_path, mesh_approved_at,
                   manifest_entry_id, integrated_at, created_at, updated_at, history
            FROM asset_pipeline_state
            ORDER BY updated_at DESC
            "#,
            &[],
        )
        .map_err(|err| err.to_string())?;

    rows.into_iter().map(row_to_asset_entry).collect()
}

/// Get assets by status
pub fn get_assets_by_status(status: &str) -> Result<Vec<AssetStateEntry>> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            r#"
            SELECT asset_id, theme_id, status, image_run_id, image_status, image_path,
                   image_approved_at, mesh_backend, mesh_status, mesh_path, mesh_approved_at,
                   manifest_entry_id, integrated_at, created_at, updated_at, history
            FROM asset_pipeline_state
            WHERE status = $1
            ORDER BY updated_at DESC
            "#,
            &[&status],
        )
        .map_err(|err| err.to_string())?;

    rows.into_iter().map(row_to_asset_entry).collect()
}

/// Get a single asset state by ID
pub fn get_asset_state(asset_id: &str) -> Result<Option<AssetStateEntry>> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            r#"
            SELECT asset_id, theme_id, status, image_run_id, image_status, image_path,
                   image_approved_at, mesh_backend, mesh_status, mesh_path, mesh_approved_at,
                   manifest_entry_id, integrated_at, created_at, updated_at, history
            FROM asset_pipeline_state
            WHERE asset_id = $1
            "#,
            &[&asset_id],
        )
        .map_err(|err| err.to_string())?;

    if rows.is_empty() {
        return Ok(None);
    }
    row_to_asset_entry(rows.into_iter().next().unwrap()).map(Some)
}

/// Upsert (insert or update) an asset state
pub fn upsert_asset(entry: &AssetStateEntry) -> Result<()> {
    let mut client = connection::connect()?;

    // Parse timestamps
    let created_at = parse_timestamp(&entry.created_at)?;
    let updated_at = parse_timestamp(&entry.updated_at)?;
    let image_approved_at = entry.image_approved_at.as_ref().map(|s| parse_timestamp(s)).transpose()?;
    let mesh_approved_at = entry.mesh_approved_at.as_ref().map(|s| parse_timestamp(s)).transpose()?;
    let integrated_at = entry.integrated_at.as_ref().map(|s| parse_timestamp(s)).transpose()?;

    client
        .execute(
            r#"
            INSERT INTO asset_pipeline_state (
                asset_id, theme_id, status, image_run_id, image_status, image_path,
                image_approved_at, mesh_backend, mesh_status, mesh_path, mesh_approved_at,
                manifest_entry_id, integrated_at, created_at, updated_at, history
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16
            )
            ON CONFLICT (asset_id) DO UPDATE SET
                theme_id = EXCLUDED.theme_id,
                status = EXCLUDED.status,
                image_run_id = EXCLUDED.image_run_id,
                image_status = EXCLUDED.image_status,
                image_path = EXCLUDED.image_path,
                image_approved_at = EXCLUDED.image_approved_at,
                mesh_backend = EXCLUDED.mesh_backend,
                mesh_status = EXCLUDED.mesh_status,
                mesh_path = EXCLUDED.mesh_path,
                mesh_approved_at = EXCLUDED.mesh_approved_at,
                manifest_entry_id = EXCLUDED.manifest_entry_id,
                integrated_at = EXCLUDED.integrated_at,
                updated_at = now(),
                history = EXCLUDED.history
            "#,
            &[
                &entry.asset_id,
                &entry.theme_id,
                &entry.status,
                &entry.image_run_id,
                &entry.image_status,
                &entry.image_path,
                &image_approved_at,
                &entry.mesh_backend,
                &entry.mesh_status,
                &entry.mesh_path,
                &mesh_approved_at,
                &entry.manifest_entry_id,
                &integrated_at,
                &created_at,
                &updated_at,
                &entry.history,
            ],
        )
        .map_err(|err| err.to_string())?;

    Ok(())
}

/// Delete an asset state
pub fn delete_asset(asset_id: &str) -> Result<bool> {
    let mut client = connection::connect()?;
    let rows_affected = client
        .execute("DELETE FROM asset_pipeline_state WHERE asset_id = $1", &[&asset_id])
        .map_err(|err| err.to_string())?;
    Ok(rows_affected > 0)
}

/// Batch upsert multiple assets
pub fn batch_upsert_assets(entries: &[AssetStateEntry]) -> Result<()> {
    for entry in entries {
        upsert_asset(entry)?;
    }
    Ok(())
}

/// Get pipeline statistics
pub fn get_pipeline_stats() -> Result<Value> {
    let mut client = connection::connect()?;

    // Get total count
    let total_row = client
        .query_one("SELECT COUNT(*) as count FROM asset_pipeline_state", &[])
        .map_err(|err| err.to_string())?;
    let total: i64 = total_row.get("count");

    // Get counts by status
    let status_rows = client
        .query(
            "SELECT status, COUNT(*) as count FROM asset_pipeline_state GROUP BY status",
            &[],
        )
        .map_err(|err| err.to_string())?;

    let mut by_status = serde_json::Map::new();
    for row in status_rows {
        let status: String = row.get("status");
        let count: i64 = row.get("count");
        by_status.insert(status, serde_json::Value::Number(count.into()));
    }

    Ok(serde_json::json!({
        "total": total,
        "byStatus": by_status
    }))
}

// =============================================================================
// Helper Functions
// =============================================================================

fn create_default_pipeline_state() -> PipelineState {
    PipelineState {
        version: "1.0.0".to_string(),
        last_updated: chrono::Utc::now().to_rfc3339(),
        active_theme_id: "cipherphall".to_string(),
        budget: create_default_budget(),
    }
}

fn create_default_budget() -> BudgetState {
    BudgetState {
        total_budget: 10000,
        credits_used: 0,
        credits_remaining: 10000,
        meshes_generated: 0,
        meshes_failed: 0,
        alert_level: "ok".to_string(),
        history: serde_json::json!([]),
    }
}

fn parse_timestamp(s: &str) -> std::result::Result<chrono::DateTime<chrono::Utc>, String> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .map_err(|e| format!("Failed to parse timestamp '{}': {}", s, e))
}

fn row_to_asset_entry(row: postgres::Row) -> Result<AssetStateEntry> {
    Ok(AssetStateEntry {
        asset_id: row.get("asset_id"),
        theme_id: row.get("theme_id"),
        status: row.get("status"),
        image_run_id: row.get("image_run_id"),
        image_status: row.get("image_status"),
        image_path: row.get("image_path"),
        image_approved_at: row
            .get::<_, Option<chrono::DateTime<chrono::Utc>>>("image_approved_at")
            .map(|dt| dt.to_rfc3339()),
        mesh_backend: row.get("mesh_backend"),
        mesh_status: row.get("mesh_status"),
        mesh_path: row.get("mesh_path"),
        mesh_approved_at: row
            .get::<_, Option<chrono::DateTime<chrono::Utc>>>("mesh_approved_at")
            .map(|dt| dt.to_rfc3339()),
        manifest_entry_id: row.get("manifest_entry_id"),
        integrated_at: row
            .get::<_, Option<chrono::DateTime<chrono::Utc>>>("integrated_at")
            .map(|dt| dt.to_rfc3339()),
        created_at: row
            .get::<_, chrono::DateTime<chrono::Utc>>("created_at")
            .to_rfc3339(),
        updated_at: row
            .get::<_, chrono::DateTime<chrono::Utc>>("updated_at")
            .to_rfc3339(),
        history: row.get("history"),
    })
}
