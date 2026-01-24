use crate::Result;
use crate::db::connection;

pub fn prune_snapshots(older_than_days: i64) -> Result<u64> {
    let mut client = connection::connect()?;
    let rows = client
        .execute(
            "DELETE FROM world_snapshots WHERE created_at < now() - ($1 || ' days')::interval",
            &[&older_than_days],
        )
        .map_err(|err| err.to_string())?;
    Ok(rows)
}

pub fn prune_event_logs(older_than_days: i64) -> Result<u64> {
    let mut client = connection::connect()?;
    let rows = client
        .execute(
            "DELETE FROM event_logs WHERE created_at < now() - ($1 || ' days')::interval",
            &[&older_than_days],
        )
        .map_err(|err| err.to_string())?;
    Ok(rows)
}
