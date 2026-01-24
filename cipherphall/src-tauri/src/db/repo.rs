use crate::Result;
use crate::db::connection;
use serde_json::Value;
use std::path::Path;
use uuid::Uuid;

pub fn upsert_repo(path: &str) -> Result<Uuid> {
    let mut client = connection::connect()?;
    if let Some(row) = client
        .query_opt("SELECT id FROM repos WHERE path = $1", &[&path])
        .map_err(|err| err.to_string())?
    {
        let id: Uuid = row.get("id");
        return Ok(id);
    }

    let repo_id = Uuid::new_v4();
    let name = Path::new(path)
        .file_name()
        .and_then(|value| value.to_str())
        .unwrap_or("unknown");
    client
        .execute(
            "INSERT INTO repos (id, path, name, last_scanned_at) VALUES ($1, $2, $3, now())",
            &[&repo_id, &path, &name],
        )
        .map_err(|err| err.to_string())?;
    Ok(repo_id)
}

pub fn insert_snapshot(scan_id: &str) -> Result<Uuid> {
    let mut client = connection::connect()?;
    let snapshot_id = Uuid::new_v4();
    client
        .execute(
            "INSERT INTO world_snapshots (id, scan_id) VALUES ($1, $2)",
            &[&snapshot_id, &scan_id],
        )
        .map_err(|err| err.to_string())?;
    Ok(snapshot_id)
}

pub fn insert_city_entities(
    snapshot_id: &Uuid,
    entities: &[Value],
) -> Result<()> {
    let mut client = connection::connect()?;
    for entity in entities {
        client
            .execute(
                "INSERT INTO city_entities (id, snapshot_id, repo_id, entity_type, transform, district, state) VALUES ($1, $2, $3, $4, $5, $6, $7)",
                &[
                    &Uuid::new_v4(),
                    snapshot_id,
                    &None::<Uuid>,
                    &entity.get("type").and_then(|value| value.as_str()).unwrap_or("unknown"),
                    &entity.get("transform").cloned().unwrap_or_else(|| Value::Null),
                    &entity.get("district_id").and_then(|value| value.as_str()).unwrap_or("unknown"),
                    &entity.get("state").cloned().unwrap_or_else(|| Value::Null),
                ],
            )
            .map_err(|err| err.to_string())?;
    }
    Ok(())
}
