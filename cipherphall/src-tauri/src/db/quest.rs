use crate::Result;
use crate::db::connection;
use serde::Serialize;
use serde_json::{json, Value};
use uuid::Uuid;

#[derive(Clone, Debug, Serialize)]
pub struct QuestInstance {
    pub id: String,
    pub template_id: String,
    pub title: String,
    pub status: String,
    pub risk_tier: String,
    pub reward_state: String,
    pub outcome: Option<String>,
    pub started_at: Option<String>,
    pub completed_at: Option<String>,
    pub location_id: Option<String>,
    pub npc_giver_id: Option<String>,
    pub objectives: Vec<Value>,
}

fn fetch_objectives(
    client: &mut postgres::Client,
    quest_id: &Uuid,
) -> Result<Vec<Value>> {
    let mut objectives = Vec::new();
    let rows = client
        .query(
            "SELECT id, template_id, status, progress_current, progress_required FROM objective_instances WHERE quest_instance_id = $1",
            &[quest_id],
        )
        .map_err(|err| err.to_string())?;

    for row in rows {
        objectives.push(json!({
            "id": row.get::<_, Uuid>("id").to_string(),
            "template_id": row.get::<_, Uuid>("template_id").to_string(),
            "status": row.get::<_, String>("status"),
            "progress_current": row.get::<_, i32>("progress_current"),
            "progress_required": row.get::<_, i32>("progress_required")
        }));
    }

    Ok(objectives)
}

pub fn list_active(player_id: &str) -> Result<Vec<QuestInstance>> {
    let mut client = connection::connect()?;
    let player_uuid = Uuid::parse_str(player_id).unwrap_or_else(|_| Uuid::new_v4());

    let rows = client
        .query(
            "SELECT qi.id, qi.template_id, qt.title, qi.status, qi.risk_tier, qi.reward_state, qi.outcome, qi.started_at, qi.completed_at, qi.location_id, qi.npc_giver_id FROM quest_instances qi LEFT JOIN quest_templates qt ON qi.template_id = qt.id WHERE qi.player_id = $1 AND qi.status IN ('offered', 'accepted', 'active')",
            &[&player_uuid],
        )
        .map_err(|err| err.to_string())?;

    let mut quests = Vec::new();
    for row in rows {
        let quest_id: Uuid = row.get("id");
        let objectives = fetch_objectives(&mut client, &quest_id)?;

        quests.push(QuestInstance {
            id: quest_id.to_string(),
            template_id: row.get::<_, Uuid>("template_id").to_string(),
            title: row.get::<_, Option<String>>("title").unwrap_or_else(|| "Unknown Contract".to_string()),
            status: row.get("status"),
            risk_tier: row.get("risk_tier"),
            reward_state: row.get("reward_state"),
            outcome: row.get("outcome"),
            started_at: row.get::<_, Option<chrono::DateTime<chrono::Utc>>>("started_at").map(|value| value.to_rfc3339()),
            completed_at: row.get::<_, Option<chrono::DateTime<chrono::Utc>>>("completed_at").map(|value| value.to_rfc3339()),
            location_id: row.get("location_id"),
            npc_giver_id: row.get("npc_giver_id"),
            objectives,
        });
    }

    Ok(quests)
}

pub fn update_status(instance_id: &str, status: &str) -> Result<QuestInstance> {
    let mut client = connection::connect()?;
    let quest_uuid = Uuid::parse_str(instance_id).map_err(|err| err.to_string())?;
    client
        .execute(
            "UPDATE quest_instances SET status = $1, completed_at = CASE WHEN $1 IN ('success','failed','abandoned') THEN now() ELSE completed_at END WHERE id = $2",
            &[&status, &quest_uuid],
        )
        .map_err(|err| err.to_string())?;

    let row = client
        .query_one(
            "SELECT qi.id, qi.template_id, qt.title, qi.status, qi.risk_tier, qi.reward_state, qi.outcome, qi.started_at, qi.completed_at, qi.location_id, qi.npc_giver_id FROM quest_instances qi LEFT JOIN quest_templates qt ON qi.template_id = qt.id WHERE qi.id = $1",
            &[&quest_uuid],
        )
        .map_err(|err| err.to_string())?;

    let objectives = fetch_objectives(&mut client, &quest_uuid)?;

    Ok(QuestInstance {
        id: quest_uuid.to_string(),
        template_id: row.get::<_, Uuid>("template_id").to_string(),
        title: row.get::<_, Option<String>>("title").unwrap_or_else(|| "Unknown Contract".to_string()),
        status: row.get("status"),
        risk_tier: row.get("risk_tier"),
        reward_state: row.get("reward_state"),
        outcome: row.get("outcome"),
        started_at: row.get::<_, Option<chrono::DateTime<chrono::Utc>>>("started_at").map(|value| value.to_rfc3339()),
        completed_at: row.get::<_, Option<chrono::DateTime<chrono::Utc>>>("completed_at").map(|value| value.to_rfc3339()),
        location_id: row.get("location_id"),
        npc_giver_id: row.get("npc_giver_id"),
        objectives,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    // ========================================================================
    // QuestInstance Tests
    // ========================================================================

    fn sample_quest() -> QuestInstance {
        QuestInstance {
            id: "quest-123".to_string(),
            template_id: "template-456".to_string(),
            title: "Signal Spike".to_string(),
            status: "active".to_string(),
            risk_tier: "medium".to_string(),
            reward_state: "pending".to_string(),
            outcome: None,
            started_at: Some("2024-01-01T00:00:00Z".to_string()),
            completed_at: None,
            location_id: Some("loc-central".to_string()),
            npc_giver_id: Some("npc-fixer".to_string()),
            objectives: vec![json!({
                "id": "obj-1",
                "status": "active",
                "progress_current": 1,
                "progress_required": 3
            })],
        }
    }

    #[test]
    fn test_quest_instance_serialization() {
        let quest = sample_quest();
        let json = serde_json::to_string(&quest).unwrap();
        assert!(json.contains("\"id\":\"quest-123\""));
        assert!(json.contains("\"template_id\":\"template-456\""));
        assert!(json.contains("\"title\":\"Signal Spike\""));
        assert!(json.contains("\"status\":\"active\""));
        assert!(json.contains("\"risk_tier\":\"medium\""));
    }

    #[test]
    fn test_quest_instance_serialization_optional_fields() {
        let quest = QuestInstance {
            id: "q1".to_string(),
            template_id: "t1".to_string(),
            title: "Test Quest".to_string(),
            status: "offered".to_string(),
            risk_tier: "low".to_string(),
            reward_state: "pending".to_string(),
            outcome: None,
            started_at: None,
            completed_at: None,
            location_id: None,
            npc_giver_id: None,
            objectives: vec![],
        };
        let json = serde_json::to_string(&quest).unwrap();
        assert!(json.contains("\"outcome\":null"));
        assert!(json.contains("\"started_at\":null"));
        assert!(json.contains("\"completed_at\":null"));
        assert!(json.contains("\"location_id\":null"));
        assert!(json.contains("\"npc_giver_id\":null"));
        assert!(json.contains("\"objectives\":[]"));
    }

    #[test]
    fn test_quest_instance_clone() {
        let quest = sample_quest();
        let cloned = quest.clone();
        assert_eq!(quest.id, cloned.id);
        assert_eq!(quest.template_id, cloned.template_id);
        assert_eq!(quest.title, cloned.title);
        assert_eq!(quest.status, cloned.status);
        assert_eq!(quest.risk_tier, cloned.risk_tier);
        assert_eq!(quest.objectives.len(), cloned.objectives.len());
    }

    #[test]
    fn test_quest_instance_debug() {
        let quest = sample_quest();
        let debug_str = format!("{:?}", quest);
        assert!(debug_str.contains("quest-123"));
        assert!(debug_str.contains("Signal Spike"));
        assert!(debug_str.contains("QuestInstance"));
    }

    #[test]
    fn test_quest_instance_with_outcome() {
        let mut quest = sample_quest();
        quest.status = "success".to_string();
        quest.outcome = Some("completed".to_string());
        quest.completed_at = Some("2024-01-02T12:00:00Z".to_string());

        let json = serde_json::to_string(&quest).unwrap();
        assert!(json.contains("\"outcome\":\"completed\""));
        assert!(json.contains("\"completed_at\":\"2024-01-02T12:00:00Z\""));
    }

    #[test]
    fn test_quest_instance_statuses() {
        let statuses = ["offered", "accepted", "active", "success", "failed", "abandoned"];
        for status in statuses {
            let quest = QuestInstance {
                id: "q1".to_string(),
                template_id: "t1".to_string(),
                title: "Test".to_string(),
                status: status.to_string(),
                risk_tier: "low".to_string(),
                reward_state: "pending".to_string(),
                outcome: None,
                started_at: None,
                completed_at: None,
                location_id: None,
                npc_giver_id: None,
                objectives: vec![],
            };
            assert_eq!(quest.status, status);
        }
    }

    #[test]
    fn test_quest_instance_risk_tiers() {
        let tiers = ["low", "medium", "high"];
        for tier in tiers {
            let quest = QuestInstance {
                id: "q1".to_string(),
                template_id: "t1".to_string(),
                title: "Risk Test".to_string(),
                status: "active".to_string(),
                risk_tier: tier.to_string(),
                reward_state: "pending".to_string(),
                outcome: None,
                started_at: None,
                completed_at: None,
                location_id: None,
                npc_giver_id: None,
                objectives: vec![],
            };
            assert_eq!(quest.risk_tier, tier);
        }
    }

    #[test]
    fn test_quest_instance_multiple_objectives() {
        let quest = QuestInstance {
            id: "multi-obj".to_string(),
            template_id: "t1".to_string(),
            title: "Multi Objective Quest".to_string(),
            status: "active".to_string(),
            risk_tier: "medium".to_string(),
            reward_state: "pending".to_string(),
            outcome: None,
            started_at: Some("2024-01-01T00:00:00Z".to_string()),
            completed_at: None,
            location_id: None,
            npc_giver_id: None,
            objectives: vec![
                json!({"id": "obj-1", "status": "completed", "progress_current": 3, "progress_required": 3}),
                json!({"id": "obj-2", "status": "active", "progress_current": 1, "progress_required": 5}),
                json!({"id": "obj-3", "status": "pending", "progress_current": 0, "progress_required": 2}),
            ],
        };
        assert_eq!(quest.objectives.len(), 3);
        assert_eq!(quest.objectives[0].get("status").and_then(|v| v.as_str()), Some("completed"));
        assert_eq!(quest.objectives[1].get("progress_current").and_then(|v| v.as_i64()), Some(1));
    }

    #[test]
    fn test_quest_instance_reward_states() {
        let states = ["pending", "claimed", "expired"];
        for state in states {
            let quest = QuestInstance {
                id: "q1".to_string(),
                template_id: "t1".to_string(),
                title: "Reward Test".to_string(),
                status: "success".to_string(),
                risk_tier: "low".to_string(),
                reward_state: state.to_string(),
                outcome: None,
                started_at: None,
                completed_at: None,
                location_id: None,
                npc_giver_id: None,
                objectives: vec![],
            };
            assert_eq!(quest.reward_state, state);
        }
    }
}
