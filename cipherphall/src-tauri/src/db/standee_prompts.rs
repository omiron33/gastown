use crate::Result;
use crate::db::connection;
use serde::{Deserialize, Serialize};

/// Standee prompt history record for AI-generated image prompts
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StandeePromptRecord {
    pub id: String,
    pub character_id: String,
    pub character_name: String,
    pub prompt: String,
    #[serde(default)]
    pub was_edited: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub image_path: Option<String>,
    pub created_at: String,
}

/// List all standee prompts, optionally filtering by character_id
pub fn list_all(
    character_id: Option<&str>,
    limit: i64,
) -> Result<Vec<StandeePromptRecord>> {
    let mut client = connection::connect()?;

    let rows = if let Some(cid) = character_id {
        let query = format!(
            r#"
            SELECT id, character_id, character_name, prompt, was_edited, image_path, created_at
            FROM standee_prompts
            WHERE character_id = $1
            ORDER BY created_at DESC
            LIMIT {}
            "#,
            limit
        );
        client.query(&query, &[&cid]).map_err(|e| e.to_string())?
    } else {
        let query = format!(
            r#"
            SELECT id, character_id, character_name, prompt, was_edited, image_path, created_at
            FROM standee_prompts
            ORDER BY created_at DESC
            LIMIT {}
            "#,
            limit
        );
        client.query(&query, &[]).map_err(|e| e.to_string())?
    };

    let mut records = Vec::new();
    for row in rows {
        let created_at: chrono::DateTime<chrono::Utc> = row.get("created_at");

        records.push(StandeePromptRecord {
            id: row.get("id"),
            character_id: row.get("character_id"),
            character_name: row.get("character_name"),
            prompt: row.get("prompt"),
            was_edited: row.get("was_edited"),
            image_path: row.get("image_path"),
            created_at: created_at.to_rfc3339(),
        });
    }

    Ok(records)
}

/// Get a single standee prompt by ID
pub fn get_by_id(id: &str) -> Result<Option<StandeePromptRecord>> {
    let mut client = connection::connect()?;

    let rows = client
        .query(
            r#"
            SELECT id, character_id, character_name, prompt, was_edited, image_path, created_at
            FROM standee_prompts
            WHERE id = $1
            "#,
            &[&id],
        )
        .map_err(|e| e.to_string())?;

    if rows.is_empty() {
        return Ok(None);
    }

    let row = &rows[0];
    let created_at: chrono::DateTime<chrono::Utc> = row.get("created_at");

    Ok(Some(StandeePromptRecord {
        id: row.get("id"),
        character_id: row.get("character_id"),
        character_name: row.get("character_name"),
        prompt: row.get("prompt"),
        was_edited: row.get("was_edited"),
        image_path: row.get("image_path"),
        created_at: created_at.to_rfc3339(),
    }))
}

/// Insert a new standee prompt
pub fn insert(record: &StandeePromptRecord) -> Result<()> {
    let mut client = connection::connect()?;

    client
        .execute(
            r#"
            INSERT INTO standee_prompts (id, character_id, character_name, prompt, was_edited, image_path, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, now())
            "#,
            &[
                &record.id,
                &record.character_id,
                &record.character_name,
                &record.prompt,
                &record.was_edited,
                &record.image_path,
            ],
        )
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// Delete a standee prompt by ID
pub fn delete(id: &str) -> Result<bool> {
    let mut client = connection::connect()?;

    let result = client
        .execute(
            r#"
            DELETE FROM standee_prompts
            WHERE id = $1
            "#,
            &[&id],
        )
        .map_err(|e| e.to_string())?;

    Ok(result > 0)
}

/// Delete all prompts for a character
pub fn delete_by_character(character_id: &str) -> Result<usize> {
    let mut client = connection::connect()?;

    let result = client
        .execute(
            r#"
            DELETE FROM standee_prompts
            WHERE character_id = $1
            "#,
            &[&character_id],
        )
        .map_err(|e| e.to_string())?;

    Ok(result as usize)
}
