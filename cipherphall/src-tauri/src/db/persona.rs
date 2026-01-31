// src-tauri/src/db/persona.rs
// Database types and functions for the persona memory system

use crate::db::connection;
use crate::Result;
use serde::{Deserialize, Serialize};
use serde_json::Value;

// ============================================================================
// Structs
// ============================================================================

/// Memory type enum matching DB constraint
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum MemoryType {
    Interaction,
    Preference,
    Event,
    Correction,
    Feedback,
}

impl MemoryType {
    pub fn from_str(s: &str) -> Option<Self> {
        match s.to_lowercase().as_str() {
            "interaction" => Some(MemoryType::Interaction),
            "preference" => Some(MemoryType::Preference),
            "event" => Some(MemoryType::Event),
            "correction" => Some(MemoryType::Correction),
            "feedback" => Some(MemoryType::Feedback),
            _ => None,
        }
    }

    pub fn as_str(&self) -> &str {
        match self {
            MemoryType::Interaction => "interaction",
            MemoryType::Preference => "preference",
            MemoryType::Event => "event",
            MemoryType::Correction => "correction",
            MemoryType::Feedback => "feedback",
        }
    }
}

/// A memory record from the database
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PersonaMemory {
    pub id: String,
    pub persona_id: String,
    pub memory_type: MemoryType,
    pub content: String,
    pub weight: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub session_id: Option<String>,
    pub metadata: Value,
    pub created_at: String,
}

/// Input for creating a new memory
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateMemoryInput {
    pub persona_id: String,
    pub memory_type: MemoryType,
    pub content: String,
    #[serde(default = "default_weight")]
    pub weight: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub session_id: Option<String>,
    #[serde(default = "default_metadata")]
    pub metadata: Value,
}

fn default_weight() -> f64 {
    1.0
}

fn default_metadata() -> Value {
    serde_json::json!({})
}

/// A persona preference record
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PersonaPreference {
    pub id: String,
    pub persona_id: String,
    pub preference_key: String,
    pub preference_value: String,
    pub confidence: f64,
    pub observation_count: i32,
    pub last_observed_at: String,
    pub created_at: String,
}

/// Input for saving/updating a preference
#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SavePreferenceInput {
    pub persona_id: String,
    pub preference_key: String,
    pub preference_value: String,
    #[serde(default = "default_confidence")]
    pub confidence: f64,
}

fn default_confidence() -> f64 {
    0.5
}

// ============================================================================
// Database Functions - Memory
// ============================================================================

/// Save a memory to the database
pub fn save_memory(input: CreateMemoryInput) -> Result<PersonaMemory> {
    let mut client = connection::connect()?;

    let id = format!("mem_{}_{}", chrono::Utc::now().timestamp(), uuid::Uuid::new_v4().to_string().split('-').next().unwrap_or(""));

    client
        .execute(
            "INSERT INTO persona_memory (id, persona_id, memory_type, content, weight, session_id, metadata)
             VALUES ($1, $2, $3, $4, $5, $6, $7)",
            &[
                &id,
                &input.persona_id,
                &input.memory_type.as_str(),
                &input.content,
                &input.weight,
                &input.session_id,
                &input.metadata,
            ],
        )
        .map_err(|e| e.to_string())?;

    get_memory(&id)
}

/// Get a single memory by ID
pub fn get_memory(memory_id: &str) -> Result<PersonaMemory> {
    let mut client = connection::connect()?;

    let row = client
        .query_one(
            "SELECT id, persona_id, memory_type, content, weight, session_id, metadata, created_at
             FROM persona_memory
             WHERE id = $1",
            &[&memory_id],
        )
        .map_err(|e| e.to_string())?;

    let memory_type_str: String = row.get("memory_type");
    let created_at: chrono::DateTime<chrono::Utc> = row.get("created_at");

    Ok(PersonaMemory {
        id: row.get("id"),
        persona_id: row.get("persona_id"),
        memory_type: MemoryType::from_str(&memory_type_str).unwrap_or(MemoryType::Interaction),
        content: row.get("content"),
        weight: row.get("weight"),
        session_id: row.get("session_id"),
        metadata: row.get("metadata"),
        created_at: created_at.to_rfc3339(),
    })
}

/// Get all memories for a persona
pub fn get_memories(persona_id: &str, memory_type: Option<MemoryType>, limit: Option<i32>) -> Result<Vec<PersonaMemory>> {
    let mut client = connection::connect()?;

    // Build query based on parameters
    let rows = match (memory_type, limit) {
        (Some(mt), Some(lim)) => {
            let mt_str = mt.as_str();
            client.query(
                "SELECT id, persona_id, memory_type, content, weight, session_id, metadata, created_at
                 FROM persona_memory
                 WHERE persona_id = $1 AND memory_type = $2
                 ORDER BY created_at DESC
                 LIMIT $3",
                &[&persona_id, &mt_str, &lim],
            )
        }
        (Some(mt), None) => {
            let mt_str = mt.as_str();
            client.query(
                "SELECT id, persona_id, memory_type, content, weight, session_id, metadata, created_at
                 FROM persona_memory
                 WHERE persona_id = $1 AND memory_type = $2
                 ORDER BY created_at DESC",
                &[&persona_id, &mt_str],
            )
        }
        (None, Some(lim)) => {
            client.query(
                "SELECT id, persona_id, memory_type, content, weight, session_id, metadata, created_at
                 FROM persona_memory
                 WHERE persona_id = $1
                 ORDER BY created_at DESC
                 LIMIT $2",
                &[&persona_id, &lim],
            )
        }
        (None, None) => {
            client.query(
                "SELECT id, persona_id, memory_type, content, weight, session_id, metadata, created_at
                 FROM persona_memory
                 WHERE persona_id = $1
                 ORDER BY created_at DESC",
                &[&persona_id],
            )
        }
    }
    .map_err(|e| e.to_string())?;

    let mut memories = Vec::new();
    for row in rows {
        let memory_type_str: String = row.get("memory_type");
        let created_at: chrono::DateTime<chrono::Utc> = row.get("created_at");

        memories.push(PersonaMemory {
            id: row.get("id"),
            persona_id: row.get("persona_id"),
            memory_type: MemoryType::from_str(&memory_type_str).unwrap_or(MemoryType::Interaction),
            content: row.get("content"),
            weight: row.get("weight"),
            session_id: row.get("session_id"),
            metadata: row.get("metadata"),
            created_at: created_at.to_rfc3339(),
        });
    }

    Ok(memories)
}

/// Get memories by session ID
pub fn get_session_memories(session_id: &str) -> Result<Vec<PersonaMemory>> {
    let mut client = connection::connect()?;

    let rows = client
        .query(
            "SELECT id, persona_id, memory_type, content, weight, session_id, metadata, created_at
             FROM persona_memory
             WHERE session_id = $1
             ORDER BY created_at ASC",
            &[&session_id],
        )
        .map_err(|e| e.to_string())?;

    let mut memories = Vec::new();
    for row in rows {
        let memory_type_str: String = row.get("memory_type");
        let created_at: chrono::DateTime<chrono::Utc> = row.get("created_at");

        memories.push(PersonaMemory {
            id: row.get("id"),
            persona_id: row.get("persona_id"),
            memory_type: MemoryType::from_str(&memory_type_str).unwrap_or(MemoryType::Interaction),
            content: row.get("content"),
            weight: row.get("weight"),
            session_id: row.get("session_id"),
            metadata: row.get("metadata"),
            created_at: created_at.to_rfc3339(),
        });
    }

    Ok(memories)
}

/// Get the most relevant memories (highest weighted)
pub fn get_relevant_memories(persona_id: &str, limit: i32) -> Result<Vec<PersonaMemory>> {
    let mut client = connection::connect()?;

    let rows = client
        .query(
            "SELECT id, persona_id, memory_type, content, weight, session_id, metadata, created_at
             FROM persona_memory
             WHERE persona_id = $1
             ORDER BY weight DESC, created_at DESC
             LIMIT $2",
            &[&persona_id, &limit],
        )
        .map_err(|e| e.to_string())?;

    let mut memories = Vec::new();
    for row in rows {
        let memory_type_str: String = row.get("memory_type");
        let created_at: chrono::DateTime<chrono::Utc> = row.get("created_at");

        memories.push(PersonaMemory {
            id: row.get("id"),
            persona_id: row.get("persona_id"),
            memory_type: MemoryType::from_str(&memory_type_str).unwrap_or(MemoryType::Interaction),
            content: row.get("content"),
            weight: row.get("weight"),
            session_id: row.get("session_id"),
            metadata: row.get("metadata"),
            created_at: created_at.to_rfc3339(),
        });
    }

    Ok(memories)
}

/// Delete a memory
pub fn delete_memory(memory_id: &str) -> Result<()> {
    let mut client = connection::connect()?;

    client
        .execute(
            "DELETE FROM persona_memory WHERE id = $1",
            &[&memory_id],
        )
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// Delete all memories for a persona
pub fn clear_persona_memories(persona_id: &str) -> Result<usize> {
    let mut client = connection::connect()?;

    let count = client
        .execute(
            "DELETE FROM persona_memory WHERE persona_id = $1",
            &[&persona_id],
        )
        .map_err(|e| e.to_string())?;

    Ok(count as usize)
}

// ============================================================================
// Database Functions - Preferences
// ============================================================================

/// Save or update a preference
pub fn save_preference(input: SavePreferenceInput) -> Result<PersonaPreference> {
    let mut client = connection::connect()?;

    let id = format!("pref_{}_{}", chrono::Utc::now().timestamp(), uuid::Uuid::new_v4().to_string().split('-').next().unwrap_or(""));

    // Upsert: insert or update on conflict
    client
        .execute(
            "INSERT INTO persona_preferences (id, persona_id, preference_key, preference_value, confidence)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (persona_id, preference_key)
             DO UPDATE SET
                preference_value = EXCLUDED.preference_value,
                confidence = EXCLUDED.confidence,
                observation_count = persona_preferences.observation_count + 1,
                last_observed_at = now()",
            &[
                &id,
                &input.persona_id,
                &input.preference_key,
                &input.preference_value,
                &input.confidence,
            ],
        )
        .map_err(|e| e.to_string())?;

    get_preference(&input.persona_id, &input.preference_key)
}

/// Get a single preference
pub fn get_preference(persona_id: &str, preference_key: &str) -> Result<PersonaPreference> {
    let mut client = connection::connect()?;

    let row = client
        .query_one(
            "SELECT id, persona_id, preference_key, preference_value, confidence, observation_count, last_observed_at, created_at
             FROM persona_preferences
             WHERE persona_id = $1 AND preference_key = $2",
            &[&persona_id, &preference_key],
        )
        .map_err(|e| e.to_string())?;

    let last_observed_at: chrono::DateTime<chrono::Utc> = row.get("last_observed_at");
    let created_at: chrono::DateTime<chrono::Utc> = row.get("created_at");

    Ok(PersonaPreference {
        id: row.get("id"),
        persona_id: row.get("persona_id"),
        preference_key: row.get("preference_key"),
        preference_value: row.get("preference_value"),
        confidence: row.get("confidence"),
        observation_count: row.get("observation_count"),
        last_observed_at: last_observed_at.to_rfc3339(),
        created_at: created_at.to_rfc3339(),
    })
}

/// Get all preferences for a persona
pub fn get_preferences(persona_id: &str) -> Result<Vec<PersonaPreference>> {
    let mut client = connection::connect()?;

    let rows = client
        .query(
            "SELECT id, persona_id, preference_key, preference_value, confidence, observation_count, last_observed_at, created_at
             FROM persona_preferences
             WHERE persona_id = $1
             ORDER BY confidence DESC, observation_count DESC",
            &[&persona_id],
        )
        .map_err(|e| e.to_string())?;

    let mut preferences = Vec::new();
    for row in rows {
        let last_observed_at: chrono::DateTime<chrono::Utc> = row.get("last_observed_at");
        let created_at: chrono::DateTime<chrono::Utc> = row.get("created_at");

        preferences.push(PersonaPreference {
            id: row.get("id"),
            persona_id: row.get("persona_id"),
            preference_key: row.get("preference_key"),
            preference_value: row.get("preference_value"),
            confidence: row.get("confidence"),
            observation_count: row.get("observation_count"),
            last_observed_at: last_observed_at.to_rfc3339(),
            created_at: created_at.to_rfc3339(),
        });
    }

    Ok(preferences)
}

// ============================================================================
// Tests
// ============================================================================

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_memory_type_from_str() {
        assert_eq!(MemoryType::from_str("interaction"), Some(MemoryType::Interaction));
        assert_eq!(MemoryType::from_str("PREFERENCE"), Some(MemoryType::Preference));
        assert_eq!(MemoryType::from_str("event"), Some(MemoryType::Event));
        assert_eq!(MemoryType::from_str("correction"), Some(MemoryType::Correction));
        assert_eq!(MemoryType::from_str("feedback"), Some(MemoryType::Feedback));
        assert_eq!(MemoryType::from_str("invalid"), None);
    }

    #[test]
    fn test_memory_type_as_str() {
        assert_eq!(MemoryType::Interaction.as_str(), "interaction");
        assert_eq!(MemoryType::Preference.as_str(), "preference");
        assert_eq!(MemoryType::Event.as_str(), "event");
        assert_eq!(MemoryType::Correction.as_str(), "correction");
        assert_eq!(MemoryType::Feedback.as_str(), "feedback");
    }

    #[test]
    fn test_default_weight() {
        assert_eq!(default_weight(), 1.0);
    }

    #[test]
    fn test_default_confidence() {
        assert_eq!(default_confidence(), 0.5);
    }

    #[test]
    fn test_default_metadata() {
        let metadata = default_metadata();
        assert!(metadata.is_object());
        assert_eq!(metadata.as_object().unwrap().len(), 0);
    }
}
