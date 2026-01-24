use crate::Result;
use crate::db::connection;
use serde::{Deserialize, Serialize};
use serde_json::Value;

/// Forge suggestion record matching the TypeScript ForgeSuggestion type
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ForgeSuggestionRecord {
    pub id: String,
    #[serde(rename = "type")]
    pub suggestion_type: String,
    pub status: String,
    pub confidence: f64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reasoning: Option<String>,
    pub payload: Value,
    pub ai_model: String,
    pub prompt: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub source_node_id: Option<String>,
    pub created_at: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reviewed_at: Option<String>,
}

/// List all forge suggestions, ordered by creation date descending
pub fn list_all(limit: i64) -> Result<Vec<ForgeSuggestionRecord>> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            r#"
            SELECT id, suggestion_type, status, confidence, reasoning, payload,
                   ai_model, prompt, source_node_id, created_at, reviewed_at
            FROM forge_suggestions
            ORDER BY created_at DESC
            LIMIT $1
            "#,
            &[&limit],
        )
        .map_err(|err| err.to_string())?;

    rows.into_iter().map(row_to_record).collect()
}

/// List suggestions by status (pending, approved, rejected)
pub fn list_by_status(status: &str, limit: i64) -> Result<Vec<ForgeSuggestionRecord>> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            r#"
            SELECT id, suggestion_type, status, confidence, reasoning, payload,
                   ai_model, prompt, source_node_id, created_at, reviewed_at
            FROM forge_suggestions
            WHERE status = $1
            ORDER BY created_at DESC
            LIMIT $2
            "#,
            &[&status, &limit],
        )
        .map_err(|err| err.to_string())?;

    rows.into_iter().map(row_to_record).collect()
}

/// List suggestions for a specific source node
pub fn list_by_source_node(source_node_id: &str, limit: i64) -> Result<Vec<ForgeSuggestionRecord>> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            r#"
            SELECT id, suggestion_type, status, confidence, reasoning, payload,
                   ai_model, prompt, source_node_id, created_at, reviewed_at
            FROM forge_suggestions
            WHERE source_node_id = $1
            ORDER BY created_at DESC
            LIMIT $2
            "#,
            &[&source_node_id, &limit],
        )
        .map_err(|err| err.to_string())?;

    rows.into_iter().map(row_to_record).collect()
}

/// Get a single suggestion by ID
pub fn get_by_id(id: &str) -> Result<Option<ForgeSuggestionRecord>> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            r#"
            SELECT id, suggestion_type, status, confidence, reasoning, payload,
                   ai_model, prompt, source_node_id, created_at, reviewed_at
            FROM forge_suggestions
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

/// Parse an ISO 8601 string to chrono::DateTime<chrono::Utc>
fn parse_timestamp(s: &str) -> std::result::Result<chrono::DateTime<chrono::Utc>, String> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .map_err(|e| format!("Failed to parse timestamp '{}': {}", s, e))
}

/// Upsert (insert or update) a suggestion
pub fn upsert(record: &ForgeSuggestionRecord) -> Result<()> {
    let mut client = connection::connect()?;

    // Parse timestamp strings to chrono::DateTime for postgres
    let created_at = parse_timestamp(&record.created_at)?;
    let reviewed_at = record
        .reviewed_at
        .as_ref()
        .map(|s| parse_timestamp(s))
        .transpose()?;

    client
        .execute(
            r#"
            INSERT INTO forge_suggestions (
                id, suggestion_type, status, confidence, reasoning, payload,
                ai_model, prompt, source_node_id, created_at, reviewed_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            ON CONFLICT (id) DO UPDATE SET
                suggestion_type = EXCLUDED.suggestion_type,
                status = EXCLUDED.status,
                confidence = EXCLUDED.confidence,
                reasoning = EXCLUDED.reasoning,
                payload = EXCLUDED.payload,
                ai_model = EXCLUDED.ai_model,
                prompt = EXCLUDED.prompt,
                source_node_id = EXCLUDED.source_node_id,
                reviewed_at = EXCLUDED.reviewed_at
            "#,
            &[
                &record.id,
                &record.suggestion_type,
                &record.status,
                &record.confidence,
                &record.reasoning,
                &record.payload,
                &record.ai_model,
                &record.prompt,
                &record.source_node_id,
                &created_at,
                &reviewed_at,
            ],
        )
        .map_err(|err| err.to_string())?;

    Ok(())
}

/// Batch upsert multiple suggestions
pub fn batch_upsert(records: &[ForgeSuggestionRecord]) -> Result<()> {
    for record in records {
        upsert(record)?;
    }
    Ok(())
}

/// Update suggestion status (approve/reject)
pub fn update_status(id: &str, status: &str) -> Result<bool> {
    let mut client = connection::connect()?;
    let rows_affected = client
        .execute(
            r#"
            UPDATE forge_suggestions
            SET status = $2,
                reviewed_at = now()
            WHERE id = $1
            "#,
            &[&id, &status],
        )
        .map_err(|err| err.to_string())?;
    Ok(rows_affected > 0)
}

/// Delete a suggestion by ID
pub fn delete(id: &str) -> Result<bool> {
    let mut client = connection::connect()?;
    let rows_affected = client
        .execute("DELETE FROM forge_suggestions WHERE id = $1", &[&id])
        .map_err(|err| err.to_string())?;
    Ok(rows_affected > 0)
}

/// Delete all suggestions for a source node
pub fn delete_by_source_node(source_node_id: &str) -> Result<u64> {
    let mut client = connection::connect()?;
    let rows_affected = client
        .execute(
            "DELETE FROM forge_suggestions WHERE source_node_id = $1",
            &[&source_node_id],
        )
        .map_err(|err| err.to_string())?;
    Ok(rows_affected)
}

/// Convert a database row to a ForgeSuggestionRecord
fn row_to_record(row: postgres::Row) -> Result<ForgeSuggestionRecord> {
    let reviewed_at: Option<chrono::DateTime<chrono::Utc>> = row.get("reviewed_at");
    Ok(ForgeSuggestionRecord {
        id: row.get("id"),
        suggestion_type: row.get("suggestion_type"),
        status: row.get("status"),
        confidence: row.get("confidence"),
        reasoning: row.get("reasoning"),
        payload: row.get("payload"),
        ai_model: row.get("ai_model"),
        prompt: row.get("prompt"),
        source_node_id: row.get("source_node_id"),
        created_at: row
            .get::<_, chrono::DateTime<chrono::Utc>>("created_at")
            .to_rfc3339(),
        reviewed_at: reviewed_at.map(|dt| dt.to_rfc3339()),
    })
}
