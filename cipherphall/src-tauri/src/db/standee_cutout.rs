//! Standee cutout queue database operations
//!
//! CRUD operations for the standee_cutout_queue table, which tracks
//! background Blender cutout jobs.

use crate::db::connection;
use crate::Result;
use serde::{Deserialize, Serialize};

/// Standee cutout job record
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StandeeCutoutJob {
    pub id: String,
    pub character_id: String,
    pub status: String,
    pub image_path: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub output_blend_path: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub error_message: Option<String>,
    #[serde(default)]
    pub retry_count: i32,
    pub created_at: String,
    pub updated_at: String,
}

/// Insert a new cutout job into the queue
pub fn insert(job: &StandeeCutoutJob) -> Result<()> {
    let mut client = connection::connect()?;

    client
        .execute(
            r#"
            INSERT INTO standee_cutout_queue (id, character_id, status, image_path, output_blend_path, error_message, retry_count, created_at, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, now(), now())
            "#,
            &[
                &job.id,
                &job.character_id,
                &job.status,
                &job.image_path,
                &job.output_blend_path,
                &job.error_message,
                &job.retry_count,
            ],
        )
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// Get the next pending job for processing (FIFO order)
pub fn get_next_pending() -> Result<Option<StandeeCutoutJob>> {
    let mut client = connection::connect()?;

    let rows = client
        .query(
            r#"
            SELECT id, character_id, status, image_path, output_blend_path, error_message, retry_count, created_at, updated_at
            FROM standee_cutout_queue
            WHERE status = 'pending'
            ORDER BY created_at ASC
            LIMIT 1
            "#,
            &[],
        )
        .map_err(|e| e.to_string())?;

    if rows.is_empty() {
        return Ok(None);
    }

    let row = &rows[0];
    Ok(Some(row_to_job(row)))
}

/// Update job status and optionally set error message
pub fn update_status(id: &str, status: &str, error: Option<&str>) -> Result<()> {
    let mut client = connection::connect()?;

    client
        .execute(
            r#"
            UPDATE standee_cutout_queue
            SET status = $2, error_message = $3, updated_at = now()
            WHERE id = $1
            "#,
            &[&id, &status, &error],
        )
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// Update the output blend path for a completed job
pub fn update_output_path(id: &str, path: &str) -> Result<()> {
    let mut client = connection::connect()?;

    client
        .execute(
            r#"
            UPDATE standee_cutout_queue
            SET output_blend_path = $2, status = 'complete', updated_at = now()
            WHERE id = $1
            "#,
            &[&id, &path],
        )
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// List all jobs for a specific character
pub fn list_by_character(character_id: &str) -> Result<Vec<StandeeCutoutJob>> {
    let mut client = connection::connect()?;

    let rows = client
        .query(
            r#"
            SELECT id, character_id, status, image_path, output_blend_path, error_message, retry_count, created_at, updated_at
            FROM standee_cutout_queue
            WHERE character_id = $1
            ORDER BY created_at DESC
            "#,
            &[&character_id],
        )
        .map_err(|e| e.to_string())?;

    Ok(rows.iter().map(row_to_job).collect())
}

/// List all jobs, optionally filtering by status
pub fn list_all(status: Option<&str>, limit: i64) -> Result<Vec<StandeeCutoutJob>> {
    let mut client = connection::connect()?;

    let rows = if let Some(s) = status {
        let query = format!(
            r#"
            SELECT id, character_id, status, image_path, output_blend_path, error_message, retry_count, created_at, updated_at
            FROM standee_cutout_queue
            WHERE status = $1
            ORDER BY created_at DESC
            LIMIT {}
            "#,
            limit
        );
        client.query(&query, &[&s]).map_err(|e| e.to_string())?
    } else {
        let query = format!(
            r#"
            SELECT id, character_id, status, image_path, output_blend_path, error_message, retry_count, created_at, updated_at
            FROM standee_cutout_queue
            ORDER BY created_at DESC
            LIMIT {}
            "#,
            limit
        );
        client.query(&query, &[]).map_err(|e| e.to_string())?
    };

    Ok(rows.iter().map(row_to_job).collect())
}

/// Get a single job by ID
pub fn get_by_id(id: &str) -> Result<Option<StandeeCutoutJob>> {
    let mut client = connection::connect()?;

    let rows = client
        .query(
            r#"
            SELECT id, character_id, status, image_path, output_blend_path, error_message, retry_count, created_at, updated_at
            FROM standee_cutout_queue
            WHERE id = $1
            "#,
            &[&id],
        )
        .map_err(|e| e.to_string())?;

    if rows.is_empty() {
        return Ok(None);
    }

    Ok(Some(row_to_job(&rows[0])))
}

/// Increment retry count for a failed job
pub fn increment_retry(id: &str) -> Result<()> {
    let mut client = connection::connect()?;

    client
        .execute(
            r#"
            UPDATE standee_cutout_queue
            SET retry_count = retry_count + 1, status = 'pending', error_message = NULL, updated_at = now()
            WHERE id = $1
            "#,
            &[&id],
        )
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// Helper to convert a row to StandeeCutoutJob
fn row_to_job(row: &postgres::Row) -> StandeeCutoutJob {
    let created_at: chrono::DateTime<chrono::Utc> = row.get("created_at");
    let updated_at: chrono::DateTime<chrono::Utc> = row.get("updated_at");

    StandeeCutoutJob {
        id: row.get("id"),
        character_id: row.get("character_id"),
        status: row.get("status"),
        image_path: row.get("image_path"),
        output_blend_path: row.get("output_blend_path"),
        error_message: row.get("error_message"),
        retry_count: row.get("retry_count"),
        created_at: created_at.to_rfc3339(),
        updated_at: updated_at.to_rfc3339(),
    }
}
