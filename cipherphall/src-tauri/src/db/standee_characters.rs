use crate::Result;
use crate::db::connection;
use serde::{Deserialize, Serialize};

/// Standee character profile stored in DB
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StandeeCharacterRecord {
    pub id: String,
    pub name: String,
    pub archetype: String,
    pub description: String,
    pub accent_colors: Vec<String>,
    pub props: Vec<String>,
    pub clothing: String,
    pub hair: String,
    pub pose: String,
    pub expression: String,
    #[serde(default = "default_asset_type")]
    pub asset_type: String,
    #[serde(default)]
    pub is_mock: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub created_at: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub updated_at: Option<String>,
}

fn default_asset_type() -> String {
    "character".to_string()
}

fn parse_json_array(value: serde_json::Value) -> Vec<String> {
    match value {
        serde_json::Value::Array(items) => items
            .into_iter()
            .filter_map(|item| item.as_str().map(|s| s.to_string()))
            .collect(),
        _ => Vec::new(),
    }
}

pub fn list_all() -> Result<Vec<StandeeCharacterRecord>> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            r#"
            SELECT id, name, archetype, description, accent_colors, props,
                   clothing, hair, pose, expression, asset_type, is_mock, created_at, updated_at
            FROM standee_characters
            ORDER BY created_at ASC
            "#,
            &[],
        )
        .map_err(|e| e.to_string())?;

    let mut records = Vec::new();
    for row in rows {
        let created_at: chrono::DateTime<chrono::Utc> = row.get("created_at");
        let updated_at: chrono::DateTime<chrono::Utc> = row.get("updated_at");
        let accent_colors: serde_json::Value = row.get("accent_colors");
        let props: serde_json::Value = row.get("props");

        records.push(StandeeCharacterRecord {
            id: row.get("id"),
            name: row.get("name"),
            archetype: row.get("archetype"),
            description: row.get("description"),
            accent_colors: parse_json_array(accent_colors),
            props: parse_json_array(props),
            clothing: row.get("clothing"),
            hair: row.get("hair"),
            pose: row.get("pose"),
            expression: row.get("expression"),
            asset_type: row.get("asset_type"),
            is_mock: row.get("is_mock"),
            created_at: Some(created_at.to_rfc3339()),
            updated_at: Some(updated_at.to_rfc3339()),
        });
    }

    Ok(records)
}

pub fn count() -> Result<i64> {
    let mut client = connection::connect()?;
    let row = client
        .query_one("SELECT COUNT(*) AS count FROM standee_characters", &[])
        .map_err(|e| e.to_string())?;
    let count: i64 = row.get("count");
    Ok(count)
}

pub fn upsert(record: &StandeeCharacterRecord) -> Result<()> {
    let mut client = connection::connect()?;

    let accent_colors = serde_json::json!(record.accent_colors);
    let props = serde_json::json!(record.props);

    client
        .execute(
            r#"
            INSERT INTO standee_characters (
              id, name, archetype, description, accent_colors, props,
              clothing, hair, pose, expression, asset_type, is_mock, created_at, updated_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, now(), now())
            ON CONFLICT (id) DO UPDATE SET
              name = EXCLUDED.name,
              archetype = EXCLUDED.archetype,
              description = EXCLUDED.description,
              accent_colors = EXCLUDED.accent_colors,
              props = EXCLUDED.props,
              clothing = EXCLUDED.clothing,
              hair = EXCLUDED.hair,
              pose = EXCLUDED.pose,
              expression = EXCLUDED.expression,
              asset_type = EXCLUDED.asset_type,
              is_mock = EXCLUDED.is_mock,
              updated_at = now()
            "#,
            &[
                &record.id,
                &record.name,
                &record.archetype,
                &record.description,
                &accent_colors,
                &props,
                &record.clothing,
                &record.hair,
                &record.pose,
                &record.expression,
                &record.asset_type,
                &record.is_mock,
            ],
        )
        .map_err(|e| e.to_string())?;

    Ok(())
}

pub fn delete(id: &str) -> Result<bool> {
    let mut client = connection::connect()?;
    let result = client
        .execute(
            r#"
            DELETE FROM standee_characters
            WHERE id = $1
            "#,
            &[&id],
        )
        .map_err(|e| e.to_string())?;
    Ok(result > 0)
}
