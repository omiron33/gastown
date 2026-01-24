use crate::Result;
use serde::Serialize;
use tauri::{AppHandle, Manager};

#[derive(Clone, Debug)]
pub struct AgentEvent {
    pub run_id: String,
    pub repo_id: String,
    pub event_type: String,
    pub status: String,
    pub summary: String,
    pub error: Option<String>,
}

#[derive(Clone, Debug, Serialize)]
pub struct AgentEventPayload {
    pub run_id: String,
    pub repo_id: String,
    pub timestamp: String,
    pub status: String,
    pub summary: String,
    pub error: Option<String>,
}

pub fn emit(app: &AppHandle, event: AgentEvent) -> Result<()> {
    let payload = AgentEventPayload {
        run_id: event.run_id,
        repo_id: event.repo_id,
        timestamp: chrono::Utc::now().to_rfc3339(),
        status: event.status,
        summary: event.summary,
        error: event.error,
    };
    app.emit_all(&event.event_type, payload)
        .map_err(|err| err.to_string())?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    // ========================================================================
    // AgentEvent Tests
    // ========================================================================

    #[test]
    fn test_agent_event_clone() {
        let event = AgentEvent {
            run_id: "run-123".to_string(),
            repo_id: "repo-456".to_string(),
            event_type: "agent.run.started".to_string(),
            status: "started".to_string(),
            summary: "Test summary".to_string(),
            error: None,
        };
        let cloned = event.clone();
        assert_eq!(event.run_id, cloned.run_id);
        assert_eq!(event.repo_id, cloned.repo_id);
        assert_eq!(event.event_type, cloned.event_type);
        assert_eq!(event.status, cloned.status);
        assert_eq!(event.summary, cloned.summary);
        assert_eq!(event.error, cloned.error);
    }

    #[test]
    fn test_agent_event_with_error() {
        let event = AgentEvent {
            run_id: "run-789".to_string(),
            repo_id: "repo-abc".to_string(),
            event_type: "agent.run.failed".to_string(),
            status: "failed".to_string(),
            summary: "Run failed".to_string(),
            error: Some("Connection timeout".to_string()),
        };
        assert!(event.error.is_some());
        assert_eq!(event.error.unwrap(), "Connection timeout");
    }

    #[test]
    fn test_agent_event_debug() {
        let event = AgentEvent {
            run_id: "run-1".to_string(),
            repo_id: "repo-1".to_string(),
            event_type: "test".to_string(),
            status: "ok".to_string(),
            summary: "Test".to_string(),
            error: None,
        };
        let debug_str = format!("{:?}", event);
        assert!(debug_str.contains("run-1"));
        assert!(debug_str.contains("repo-1"));
    }

    // ========================================================================
    // AgentEventPayload Tests
    // ========================================================================

    #[test]
    fn test_agent_event_payload_serialization() {
        let payload = AgentEventPayload {
            run_id: "run-123".to_string(),
            repo_id: "repo-456".to_string(),
            timestamp: "2024-01-01T00:00:00Z".to_string(),
            status: "completed".to_string(),
            summary: "Task completed successfully".to_string(),
            error: None,
        };
        let json = serde_json::to_string(&payload).unwrap();
        assert!(json.contains("\"run_id\":\"run-123\""));
        assert!(json.contains("\"repo_id\":\"repo-456\""));
        assert!(json.contains("\"status\":\"completed\""));
        assert!(json.contains("\"summary\":\"Task completed successfully\""));
        assert!(json.contains("\"error\":null"));
    }

    #[test]
    fn test_agent_event_payload_serialization_with_error() {
        let payload = AgentEventPayload {
            run_id: "run-fail".to_string(),
            repo_id: "repo-fail".to_string(),
            timestamp: "2024-01-01T12:00:00Z".to_string(),
            status: "failed".to_string(),
            summary: "Run failed".to_string(),
            error: Some("Out of memory".to_string()),
        };
        let json = serde_json::to_string(&payload).unwrap();
        assert!(json.contains("\"error\":\"Out of memory\""));
    }

    #[test]
    fn test_agent_event_payload_clone() {
        let payload = AgentEventPayload {
            run_id: "r1".to_string(),
            repo_id: "p1".to_string(),
            timestamp: "2024-01-01T00:00:00Z".to_string(),
            status: "started".to_string(),
            summary: "Starting".to_string(),
            error: None,
        };
        let cloned = payload.clone();
        assert_eq!(payload.run_id, cloned.run_id);
        assert_eq!(payload.timestamp, cloned.timestamp);
    }

    #[test]
    fn test_agent_event_payload_debug() {
        let payload = AgentEventPayload {
            run_id: "debug-run".to_string(),
            repo_id: "debug-repo".to_string(),
            timestamp: "2024-01-01T00:00:00Z".to_string(),
            status: "pending".to_string(),
            summary: "Debug test".to_string(),
            error: None,
        };
        let debug_str = format!("{:?}", payload);
        assert!(debug_str.contains("debug-run"));
        assert!(debug_str.contains("debug-repo"));
    }

    // ========================================================================
    // Event Type Constants Tests
    // ========================================================================

    #[test]
    fn test_common_event_types() {
        let started = "agent.run.started";
        let progress = "agent.run.progress";
        let completed = "agent.run.completed";
        let failed = "agent.run.failed";

        assert!(started.starts_with("agent."));
        assert!(progress.starts_with("agent."));
        assert!(completed.starts_with("agent."));
        assert!(failed.starts_with("agent."));
    }

    #[test]
    fn test_status_values() {
        let statuses = ["started", "progress", "completed", "failed", "cancelled"];
        for status in statuses {
            assert!(!status.is_empty());
            assert!(status.chars().all(|c| c.is_ascii_lowercase()));
        }
    }
}
