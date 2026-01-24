use crate::Result;
use crate::db::{connection, repo};
use serde::Serialize;
use serde_json::Value;
use uuid::Uuid;

#[derive(Clone, Debug, Serialize)]
pub struct AgentEventLog {
    pub run_id: String,
    pub repo_id: Option<String>,
    pub event_type: String,
    pub status: String,
    pub summary: String,
    pub timestamp: String,
    pub error: Option<String>,
}

pub fn create_run(repo_path: &str) -> Result<String> {
    let mut client = connection::connect()?;
    let run_id = Uuid::new_v4();
    let repo_id = repo::upsert_repo(repo_path)?;
    client
        .execute(
            "INSERT INTO agent_runs (id, repo_id, status) VALUES ($1, $2, $3)",
            &[&run_id, &repo_id, &"started"],
        )
        .map_err(|err| err.to_string())?;
    Ok(run_id.to_string())
}

pub fn append_event(run_id: &str, event_type: &str, payload: Value) -> Result<()> {
    let mut client = connection::connect()?;
    let run_uuid = Uuid::parse_str(run_id).map_err(|err| err.to_string())?;
    client
        .execute(
            "INSERT INTO event_logs (id, agent_run_id, type, payload) VALUES ($1, $2, $3, $4)",
            &[&Uuid::new_v4(), &run_uuid, &event_type, &payload],
        )
        .map_err(|err| err.to_string())?;
    Ok(())
}

pub fn update_run_status(run_id: &str, status: &str) -> Result<()> {
    let mut client = connection::connect()?;
    let run_uuid = Uuid::parse_str(run_id).map_err(|err| err.to_string())?;
    let completed_at = if status == "completed" || status == "failed" || status == "cancelled" {
        Some(chrono::Utc::now())
    } else {
        None
    };
    client
        .execute(
            "UPDATE agent_runs SET status = $1, completed_at = COALESCE($2, completed_at) WHERE id = $3",
            &[&status, &completed_at, &run_uuid],
        )
        .map_err(|err| err.to_string())?;
    Ok(())
}

pub fn list_recent_events(limit: i64) -> Result<Vec<AgentEventLog>> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            "SELECT el.type, el.payload, el.created_at, ar.id as run_id, ar.repo_id FROM event_logs el LEFT JOIN agent_runs ar ON el.agent_run_id = ar.id ORDER BY el.created_at DESC LIMIT $1",
            &[&limit],
        )
        .map_err(|err| err.to_string())?;

    let mut events = Vec::new();
    for row in rows {
        let event_type: String = row.get("type");
        let payload: Value = row.get("payload");
        let status = payload
            .get("status")
            .and_then(|value| value.as_str())
            .unwrap_or("unknown")
            .to_string();
        let error = payload
            .get("error")
            .and_then(|value| value.as_str())
            .map(|value| value.to_string());
        let summary = match event_type.as_str() {
            "agent.run.started" => "Agent run started.".to_string(),
            "agent.run.completed" => "Agent run completed.".to_string(),
            "agent.run.failed" => "Agent run failed.".to_string(),
            "agent.run.progress" => "Agent run progress update.".to_string(),
            _ => "Agent event received.".to_string(),
        };
        let run_id: Option<Uuid> = row.get("run_id");
        let repo_id: Option<Uuid> = row.get("repo_id");
        let timestamp = row
            .get::<_, chrono::DateTime<chrono::Utc>>("created_at")
            .to_rfc3339();

        events.push(AgentEventLog {
            run_id: run_id.map(|value| value.to_string()).unwrap_or_else(|| "unknown".to_string()),
            repo_id: repo_id.map(|value| value.to_string()),
            event_type,
            status,
            summary,
            timestamp,
            error,
        });
    }

    Ok(events)
}

#[cfg(test)]
mod tests {
    use super::*;

    // ========================================================================
    // AgentEventLog Tests
    // ========================================================================

    #[test]
    fn test_agent_event_log_serialization() {
        let event = AgentEventLog {
            run_id: "run-123".to_string(),
            repo_id: Some("repo-456".to_string()),
            event_type: "agent.run.started".to_string(),
            status: "started".to_string(),
            summary: "Agent run started.".to_string(),
            timestamp: "2024-01-01T00:00:00Z".to_string(),
            error: None,
        };
        let json = serde_json::to_string(&event).unwrap();
        assert!(json.contains("\"run_id\":\"run-123\""));
        assert!(json.contains("\"repo_id\":\"repo-456\""));
        assert!(json.contains("\"event_type\":\"agent.run.started\""));
        assert!(json.contains("\"status\":\"started\""));
        assert!(json.contains("\"error\":null"));
    }

    #[test]
    fn test_agent_event_log_serialization_with_error() {
        let event = AgentEventLog {
            run_id: "run-fail".to_string(),
            repo_id: None,
            event_type: "agent.run.failed".to_string(),
            status: "failed".to_string(),
            summary: "Agent run failed.".to_string(),
            timestamp: "2024-01-01T12:00:00Z".to_string(),
            error: Some("Connection timeout".to_string()),
        };
        let json = serde_json::to_string(&event).unwrap();
        assert!(json.contains("\"error\":\"Connection timeout\""));
        assert!(json.contains("\"repo_id\":null"));
    }

    #[test]
    fn test_agent_event_log_clone() {
        let event = AgentEventLog {
            run_id: "run-1".to_string(),
            repo_id: Some("repo-1".to_string()),
            event_type: "test".to_string(),
            status: "pending".to_string(),
            summary: "Test event".to_string(),
            timestamp: "2024-01-01T00:00:00Z".to_string(),
            error: None,
        };
        let cloned = event.clone();
        assert_eq!(event.run_id, cloned.run_id);
        assert_eq!(event.repo_id, cloned.repo_id);
        assert_eq!(event.event_type, cloned.event_type);
        assert_eq!(event.status, cloned.status);
        assert_eq!(event.summary, cloned.summary);
        assert_eq!(event.timestamp, cloned.timestamp);
        assert_eq!(event.error, cloned.error);
    }

    #[test]
    fn test_agent_event_log_debug() {
        let event = AgentEventLog {
            run_id: "debug-run".to_string(),
            repo_id: Some("debug-repo".to_string()),
            event_type: "agent.run.progress".to_string(),
            status: "progress".to_string(),
            summary: "Debug test".to_string(),
            timestamp: "2024-01-01T00:00:00Z".to_string(),
            error: None,
        };
        let debug_str = format!("{:?}", event);
        assert!(debug_str.contains("debug-run"));
        assert!(debug_str.contains("debug-repo"));
        assert!(debug_str.contains("AgentEventLog"));
    }

    #[test]
    fn test_agent_event_log_no_repo() {
        let event = AgentEventLog {
            run_id: "run-no-repo".to_string(),
            repo_id: None,
            event_type: "agent.run.started".to_string(),
            status: "started".to_string(),
            summary: "Started without repo".to_string(),
            timestamp: "2024-01-01T00:00:00Z".to_string(),
            error: None,
        };
        assert!(event.repo_id.is_none());
        let json = serde_json::to_string(&event).unwrap();
        assert!(json.contains("\"repo_id\":null"));
    }

    #[test]
    fn test_agent_event_log_all_event_types() {
        let types = [
            ("agent.run.started", "started"),
            ("agent.run.progress", "progress"),
            ("agent.run.completed", "completed"),
            ("agent.run.failed", "failed"),
        ];
        for (event_type, status) in types {
            let event = AgentEventLog {
                run_id: "test-run".to_string(),
                repo_id: None,
                event_type: event_type.to_string(),
                status: status.to_string(),
                summary: format!("Event: {}", event_type),
                timestamp: "2024-01-01T00:00:00Z".to_string(),
                error: None,
            };
            assert_eq!(event.event_type, event_type);
            assert_eq!(event.status, status);
        }
    }

    #[test]
    fn test_agent_event_log_rfc3339_timestamp() {
        let event = AgentEventLog {
            run_id: "time-test".to_string(),
            repo_id: None,
            event_type: "test".to_string(),
            status: "ok".to_string(),
            summary: "Timestamp test".to_string(),
            timestamp: "2024-06-15T14:30:00+00:00".to_string(),
            error: None,
        };
        // Verify timestamp is preserved as-is
        assert!(event.timestamp.contains("2024-06-15"));
        assert!(event.timestamp.contains("14:30:00"));
    }
}
