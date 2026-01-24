use crate::Result;
use crate::db::connection;
use serde::{Deserialize, Serialize};
use serde_json::Value;

/// Deck image record for generated cyberdeck frame artwork
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeckImageRecord {
    pub id: String,
    pub variant: String,
    pub image_base64: String,
    #[serde(default)]
    pub locked: bool,
    #[serde(default)]
    pub archived: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub prompt: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub settings: Option<Value>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub cost: Option<f64>,
    pub created_at: String,
    pub updated_at: String,
}

/// List all deck images, optionally filtering by variant and/or archived status
pub fn list_all(
    variant: Option<&str>,
    include_archived: bool,
    limit: i64,
) -> Result<Vec<DeckImageRecord>> {
    let mut client = connection::connect()?;

    let query = if let Some(_v) = variant {
        if include_archived {
            format!(
                r#"
                SELECT id, variant, image_base64, locked, archived, prompt, settings, cost,
                       created_at, updated_at
                FROM deck_images
                WHERE variant = $1
                ORDER BY created_at DESC
                LIMIT {}
                "#,
                limit
            )
        } else {
            format!(
                r#"
                SELECT id, variant, image_base64, locked, archived, prompt, settings, cost,
                       created_at, updated_at
                FROM deck_images
                WHERE variant = $1 AND archived = false
                ORDER BY created_at DESC
                LIMIT {}
                "#,
                limit
            )
        }
    } else if include_archived {
        format!(
            r#"
            SELECT id, variant, image_base64, locked, archived, prompt, settings, cost,
                   created_at, updated_at
            FROM deck_images
            ORDER BY created_at DESC
            LIMIT {}
            "#,
            limit
        )
    } else {
        format!(
            r#"
            SELECT id, variant, image_base64, locked, archived, prompt, settings, cost,
                   created_at, updated_at
            FROM deck_images
            WHERE archived = false
            ORDER BY created_at DESC
            LIMIT {}
            "#,
            limit
        )
    };

    let rows = if variant.is_some() {
        client.query(&query, &[&variant.unwrap()]).map_err(|e| e.to_string())?
    } else {
        client.query(&query, &[]).map_err(|e| e.to_string())?
    };

    let mut records = Vec::new();
    for row in rows {
        let created_at: chrono::DateTime<chrono::Utc> = row.get("created_at");
        let updated_at: chrono::DateTime<chrono::Utc> = row.get("updated_at");

        records.push(DeckImageRecord {
            id: row.get("id"),
            variant: row.get("variant"),
            image_base64: row.get("image_base64"),
            locked: row.get("locked"),
            archived: row.get("archived"),
            prompt: row.get("prompt"),
            settings: row.get("settings"),
            cost: row.get("cost"),
            created_at: created_at.to_rfc3339(),
            updated_at: updated_at.to_rfc3339(),
        });
    }

    Ok(records)
}

/// Get a single deck image by ID
pub fn get_by_id(id: &str) -> Result<Option<DeckImageRecord>> {
    let mut client = connection::connect()?;

    let rows = client
        .query(
            r#"
            SELECT id, variant, image_base64, locked, archived, prompt, settings, cost,
                   created_at, updated_at
            FROM deck_images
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
    let updated_at: chrono::DateTime<chrono::Utc> = row.get("updated_at");

    Ok(Some(DeckImageRecord {
        id: row.get("id"),
        variant: row.get("variant"),
        image_base64: row.get("image_base64"),
        locked: row.get("locked"),
        archived: row.get("archived"),
        prompt: row.get("prompt"),
        settings: row.get("settings"),
        cost: row.get("cost"),
        created_at: created_at.to_rfc3339(),
        updated_at: updated_at.to_rfc3339(),
    }))
}

/// Insert a new deck image
pub fn insert(record: &DeckImageRecord) -> Result<()> {
    let mut client = connection::connect()?;

    client
        .execute(
            r#"
            INSERT INTO deck_images (id, variant, image_base64, locked, archived, prompt, settings, cost, created_at, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now(), now())
            "#,
            &[
                &record.id,
                &record.variant,
                &record.image_base64,
                &record.locked,
                &record.archived,
                &record.prompt,
                &record.settings,
                &record.cost,
            ],
        )
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// Insert multiple deck images in a batch
pub fn insert_batch(records: &[DeckImageRecord]) -> Result<()> {
    let mut client = connection::connect()?;

    for record in records {
        client
            .execute(
                r#"
                INSERT INTO deck_images (id, variant, image_base64, locked, archived, prompt, settings, cost, created_at, updated_at)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now(), now())
                "#,
                &[
                    &record.id,
                    &record.variant,
                    &record.image_base64,
                    &record.locked,
                    &record.archived,
                    &record.prompt,
                    &record.settings,
                    &record.cost,
                ],
            )
            .map_err(|e| e.to_string())?;
    }

    Ok(())
}

/// Update the locked status of a deck image
pub fn set_locked(id: &str, locked: bool) -> Result<()> {
    let mut client = connection::connect()?;

    client
        .execute(
            r#"
            UPDATE deck_images
            SET locked = $2, updated_at = now()
            WHERE id = $1
            "#,
            &[&id, &locked],
        )
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// Archive a deck image (soft delete)
pub fn archive(id: &str) -> Result<()> {
    let mut client = connection::connect()?;

    // Don't archive locked images
    client
        .execute(
            r#"
            UPDATE deck_images
            SET archived = true, updated_at = now()
            WHERE id = $1 AND locked = false
            "#,
            &[&id],
        )
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// Unarchive (restore) a deck image
pub fn unarchive(id: &str) -> Result<()> {
    let mut client = connection::connect()?;

    client
        .execute(
            r#"
            UPDATE deck_images
            SET archived = false, updated_at = now()
            WHERE id = $1
            "#,
            &[&id],
        )
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// Archive multiple deck images (bulk soft delete)
pub fn archive_batch(ids: &[String]) -> Result<usize> {
    let mut client = connection::connect()?;
    let mut archived_count = 0;

    for id in ids {
        let result = client
            .execute(
                r#"
                UPDATE deck_images
                SET archived = true, updated_at = now()
                WHERE id = $1 AND locked = false AND archived = false
                "#,
                &[&id],
            )
            .map_err(|e| e.to_string())?;

        archived_count += result as usize;
    }

    Ok(archived_count)
}

/// Permanently delete a deck image (only if archived)
pub fn delete_permanently(id: &str) -> Result<bool> {
    let mut client = connection::connect()?;

    let result = client
        .execute(
            r#"
            DELETE FROM deck_images
            WHERE id = $1 AND archived = true
            "#,
            &[&id],
        )
        .map_err(|e| e.to_string())?;

    Ok(result > 0)
}

/// Get count of images by variant
pub fn count_by_variant(include_archived: bool) -> Result<Vec<(String, i64)>> {
    let mut client = connection::connect()?;

    let query = if include_archived {
        r#"
        SELECT variant, COUNT(*) as count
        FROM deck_images
        GROUP BY variant
        ORDER BY variant
        "#
    } else {
        r#"
        SELECT variant, COUNT(*) as count
        FROM deck_images
        WHERE archived = false
        GROUP BY variant
        ORDER BY variant
        "#
    };

    let rows = client.query(query, &[]).map_err(|e| e.to_string())?;

    let mut counts = Vec::new();
    for row in rows {
        counts.push((row.get::<_, String>("variant"), row.get::<_, i64>("count")));
    }

    Ok(counts)
}
