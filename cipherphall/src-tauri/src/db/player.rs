use crate::Result;
use crate::db::connection;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use uuid::Uuid;

#[derive(Clone, Debug, Serialize)]
pub struct PlayerProgression {
    pub player_id: String,
    pub handle: String,
    pub level: i32,
    pub xp_total: i32,
    pub xp_to_next: i32,
    pub creds: i32,
    pub class_archetype: String,
    pub stats: Value,
    pub deck: Value,
    pub inventory: Value,
    pub skills: Value,
    pub loadout: Value,
    pub quest_flags: Value,
}

#[derive(Clone, Debug, Deserialize)]
pub struct ProgressionPatch {
    pub xp_delta: Option<i32>,
    pub creds_delta: Option<i32>,
    pub class_archetype: Option<String>,
    pub quest_flags: Option<Value>,
    pub stats: Option<Value>,
    pub deck: Option<Value>,
    pub inventory: Option<Value>,
    pub skills: Option<Value>,
    pub loadout: Option<Value>,
}

fn ensure_player(client: &mut postgres::Client, player_id: &str) -> Result<(Uuid, String)> {
    let parsed_id = Uuid::parse_str(player_id).ok();
    let handle = if parsed_id.is_some() {
        "runner".to_string()
    } else {
        player_id.to_string()
    };

    if let Some(row) = client
        .query_opt(
            "SELECT id, handle FROM players WHERE id = $1 OR handle = $2",
            &[&parsed_id, &handle],
        )
        .map_err(|err| err.to_string())?
    {
        let id: Uuid = row.get("id");
        let handle: String = row.get("handle");
        return Ok((id, handle));
    }

    let id = parsed_id.unwrap_or_else(Uuid::new_v4);
    client
        .execute(
            "INSERT INTO players (id, handle) VALUES ($1, $2)",
            &[&id, &handle],
        )
        .map_err(|err| err.to_string())?;
    Ok((id, handle))
}

fn default_stats() -> Value {
    json!({
        "perception": 2,
        "control": 2,
        "flow": 2,
        "nerve": 2,
        "reputation": 1
    })
}

fn default_deck() -> Value {
    json!({
        "streetdeckOwned": false,
        "deckTier": 0,
        "moduleSlots": 1,
        "programSlots": 1,
        "hud": {
            "enabled": false,
            "widgets": [],
            "presets": []
        },
        "worldState": {
            "position": { "x": 0, "y": 0.6, "z": 0 },
            "mode": "world",
            "lastPoi": null
        }
    })
}

fn default_inventory() -> Value {
    json!([])
}

fn default_skills() -> Value {
    json!([])
}

fn default_loadout() -> Value {
    json!({
        "deckId": null,
        "equippedItems": [],
        "equippedSkills": []
    })
}

fn default_progression(player_id: Uuid, handle: &str) -> PlayerProgression {
    PlayerProgression {
        player_id: player_id.to_string(),
        handle: handle.to_string(),
        level: 1,
        xp_total: 0,
        xp_to_next: 1000,
        creds: 100,
        class_archetype: "none".to_string(),
        stats: default_stats(),
        deck: default_deck(),
        inventory: default_inventory(),
        skills: default_skills(),
        loadout: default_loadout(),
        quest_flags: json!({}),
    }
}

pub fn get_progression(player_id: &str) -> Result<PlayerProgression> {
    let mut client = connection::connect()?;
    let (player_uuid, handle) = ensure_player(&mut client, player_id)?;

    if let Some(row) = client
        .query_opt(
            "SELECT level, xp_total, creds, class_archetype, stats, deck, inventory, skills, loadout, quest_flags FROM player_progression WHERE player_id = $1",
            &[&player_uuid],
        )
        .map_err(|err| err.to_string())?
    {
        let xp_total: i32 = row.get("xp_total");
        return Ok(PlayerProgression {
            player_id: player_uuid.to_string(),
            handle,
            level: row.get("level"),
            xp_total,
            xp_to_next: (1000 - xp_total).max(0),
            creds: row.get("creds"),
            class_archetype: row.get("class_archetype"),
            stats: row.get("stats"),
            deck: row.get("deck"),
            inventory: row.get("inventory"),
            skills: row.get("skills"),
            loadout: row.get("loadout"),
            quest_flags: row.get("quest_flags"),
        });
    }

    let default = default_progression(player_uuid, &handle);
    client
        .execute(
            "INSERT INTO player_progression (id, player_id, level, xp_total, creds, class_archetype, stats, deck, inventory, skills, loadout, quest_flags) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)",
            &[
                &Uuid::new_v4(),
                &player_uuid,
                &default.level,
                &default.xp_total,
                &default.creds,
                &default.class_archetype,
                &default.stats,
                &default.deck,
                &default.inventory,
                &default.skills,
                &default.loadout,
                &default.quest_flags,
            ],
        )
        .map_err(|err| err.to_string())?;

    Ok(default)
}

pub fn update_progression(player_id: &str, patch: ProgressionPatch) -> Result<PlayerProgression> {
    let mut client = connection::connect()?;
    let (player_uuid, _handle) = ensure_player(&mut client, player_id)?;
    let current = get_progression(player_id)?;

    let next_xp = current.xp_total + patch.xp_delta.unwrap_or(0);
    let next_creds = current.creds + patch.creds_delta.unwrap_or(0);
    let next_class = patch
        .class_archetype
        .unwrap_or_else(|| current.class_archetype.clone());
    let next_stats = patch.stats.unwrap_or_else(|| current.stats.clone());
    let next_deck = patch.deck.unwrap_or_else(|| current.deck.clone());
    let next_inventory = patch
        .inventory
        .unwrap_or_else(|| current.inventory.clone());
    let next_skills = patch.skills.unwrap_or_else(|| current.skills.clone());
    let next_loadout = patch
        .loadout
        .unwrap_or_else(|| current.loadout.clone());
    let next_flags = patch
        .quest_flags
        .unwrap_or_else(|| current.quest_flags.clone());

    client
        .execute(
            "UPDATE player_progression SET xp_total = $1, creds = $2, class_archetype = $3, stats = $4, deck = $5, inventory = $6, skills = $7, loadout = $8, quest_flags = $9, updated_at = now() WHERE player_id = $10",
            &[
                &next_xp,
                &next_creds,
                &next_class,
                &next_stats,
                &next_deck,
                &next_inventory,
                &next_skills,
                &next_loadout,
                &next_flags,
                &player_uuid,
            ],
        )
        .map_err(|err| err.to_string())?;

    get_progression(player_id)
}

#[cfg(test)]
mod tests {
    use super::*;

    // ========================================================================
    // Default Value Functions Tests
    // ========================================================================

    #[test]
    fn test_default_stats_structure() {
        let stats = default_stats();
        assert_eq!(stats.get("perception").and_then(|v| v.as_i64()), Some(2));
        assert_eq!(stats.get("control").and_then(|v| v.as_i64()), Some(2));
        assert_eq!(stats.get("flow").and_then(|v| v.as_i64()), Some(2));
        assert_eq!(stats.get("nerve").and_then(|v| v.as_i64()), Some(2));
        assert_eq!(stats.get("reputation").and_then(|v| v.as_i64()), Some(1));
    }

    #[test]
    fn test_default_stats_is_object() {
        let stats = default_stats();
        assert!(stats.is_object());
    }

    #[test]
    fn test_default_deck_structure() {
        let deck = default_deck();
        assert_eq!(deck.get("streetdeckOwned").and_then(|v| v.as_bool()), Some(false));
        assert_eq!(deck.get("deckTier").and_then(|v| v.as_i64()), Some(0));
        assert_eq!(deck.get("moduleSlots").and_then(|v| v.as_i64()), Some(1));
        assert_eq!(deck.get("programSlots").and_then(|v| v.as_i64()), Some(1));
    }

    #[test]
    fn test_default_deck_hud() {
        let deck = default_deck();
        let hud = deck.get("hud").unwrap();
        assert_eq!(hud.get("enabled").and_then(|v| v.as_bool()), Some(false));
        assert!(hud.get("widgets").unwrap().as_array().unwrap().is_empty());
        assert!(hud.get("presets").unwrap().as_array().unwrap().is_empty());
    }

    #[test]
    fn test_default_deck_world_state() {
        let deck = default_deck();
        let world_state = deck.get("worldState").unwrap();
        let position = world_state.get("position").unwrap();
        assert_eq!(position.get("x").and_then(|v| v.as_f64()), Some(0.0));
        assert_eq!(position.get("y").and_then(|v| v.as_f64()), Some(0.6));
        assert_eq!(position.get("z").and_then(|v| v.as_f64()), Some(0.0));
        assert_eq!(world_state.get("mode").and_then(|v| v.as_str()), Some("world"));
        assert!(world_state.get("lastPoi").unwrap().is_null());
    }

    #[test]
    fn test_default_inventory_empty() {
        let inventory = default_inventory();
        assert!(inventory.is_array());
        assert!(inventory.as_array().unwrap().is_empty());
    }

    #[test]
    fn test_default_skills_empty() {
        let skills = default_skills();
        assert!(skills.is_array());
        assert!(skills.as_array().unwrap().is_empty());
    }

    #[test]
    fn test_default_loadout_structure() {
        let loadout = default_loadout();
        assert!(loadout.get("deckId").unwrap().is_null());
        assert!(loadout.get("equippedItems").unwrap().as_array().unwrap().is_empty());
        assert!(loadout.get("equippedSkills").unwrap().as_array().unwrap().is_empty());
    }

    // ========================================================================
    // default_progression Tests
    // ========================================================================

    #[test]
    fn test_default_progression_values() {
        let player_id = Uuid::new_v4();
        let prog = default_progression(player_id, "test-handle");
        assert_eq!(prog.player_id, player_id.to_string());
        assert_eq!(prog.handle, "test-handle");
        assert_eq!(prog.level, 1);
        assert_eq!(prog.xp_total, 0);
        assert_eq!(prog.xp_to_next, 1000);
        assert_eq!(prog.creds, 100);
        assert_eq!(prog.class_archetype, "none");
    }

    #[test]
    fn test_default_progression_stats() {
        let player_id = Uuid::new_v4();
        let prog = default_progression(player_id, "runner");
        assert!(prog.stats.is_object());
        assert_eq!(prog.stats.get("perception").and_then(|v| v.as_i64()), Some(2));
    }

    #[test]
    fn test_default_progression_deck() {
        let player_id = Uuid::new_v4();
        let prog = default_progression(player_id, "runner");
        assert!(prog.deck.is_object());
        assert_eq!(prog.deck.get("deckTier").and_then(|v| v.as_i64()), Some(0));
    }

    #[test]
    fn test_default_progression_empty_collections() {
        let player_id = Uuid::new_v4();
        let prog = default_progression(player_id, "runner");
        assert!(prog.inventory.as_array().unwrap().is_empty());
        assert!(prog.skills.as_array().unwrap().is_empty());
        assert!(prog.quest_flags.as_object().unwrap().is_empty());
    }

    // ========================================================================
    // PlayerProgression Serialization Tests
    // ========================================================================

    #[test]
    fn test_player_progression_serialization() {
        let player_id = Uuid::new_v4();
        let prog = default_progression(player_id, "test");
        let json = serde_json::to_string(&prog).unwrap();
        assert!(json.contains("\"player_id\""));
        assert!(json.contains("\"handle\":\"test\""));
        assert!(json.contains("\"level\":1"));
        assert!(json.contains("\"xp_total\":0"));
        assert!(json.contains("\"creds\":100"));
    }

    #[test]
    fn test_player_progression_clone() {
        let player_id = Uuid::new_v4();
        let prog = default_progression(player_id, "clone-test");
        let cloned = prog.clone();
        assert_eq!(prog.player_id, cloned.player_id);
        assert_eq!(prog.handle, cloned.handle);
        assert_eq!(prog.level, cloned.level);
        assert_eq!(prog.xp_total, cloned.xp_total);
    }

    #[test]
    fn test_player_progression_debug() {
        let player_id = Uuid::new_v4();
        let prog = default_progression(player_id, "debug-test");
        let debug_str = format!("{:?}", prog);
        assert!(debug_str.contains("debug-test"));
        assert!(debug_str.contains("PlayerProgression"));
    }

    // ========================================================================
    // ProgressionPatch Tests
    // ========================================================================

    #[test]
    fn test_progression_patch_deserialization_minimal() {
        let json = "{}";
        let patch: ProgressionPatch = serde_json::from_str(json).unwrap();
        assert!(patch.xp_delta.is_none());
        assert!(patch.creds_delta.is_none());
        assert!(patch.class_archetype.is_none());
        assert!(patch.quest_flags.is_none());
    }

    #[test]
    fn test_progression_patch_deserialization_xp() {
        let json = r#"{"xp_delta": 100}"#;
        let patch: ProgressionPatch = serde_json::from_str(json).unwrap();
        assert_eq!(patch.xp_delta, Some(100));
    }

    #[test]
    fn test_progression_patch_deserialization_creds() {
        let json = r#"{"creds_delta": 50}"#;
        let patch: ProgressionPatch = serde_json::from_str(json).unwrap();
        assert_eq!(patch.creds_delta, Some(50));
    }

    #[test]
    fn test_progression_patch_deserialization_class() {
        let json = r#"{"class_archetype": "hacker"}"#;
        let patch: ProgressionPatch = serde_json::from_str(json).unwrap();
        assert_eq!(patch.class_archetype, Some("hacker".to_string()));
    }

    #[test]
    fn test_progression_patch_deserialization_full() {
        let json = r#"{
            "xp_delta": 200,
            "creds_delta": -25,
            "class_archetype": "runner",
            "quest_flags": {"tutorial_complete": true},
            "stats": {"perception": 3}
        }"#;
        let patch: ProgressionPatch = serde_json::from_str(json).unwrap();
        assert_eq!(patch.xp_delta, Some(200));
        assert_eq!(patch.creds_delta, Some(-25));
        assert_eq!(patch.class_archetype, Some("runner".to_string()));
        assert!(patch.quest_flags.is_some());
        assert!(patch.stats.is_some());
    }

    #[test]
    fn test_progression_patch_negative_xp() {
        let json = r#"{"xp_delta": -50}"#;
        let patch: ProgressionPatch = serde_json::from_str(json).unwrap();
        assert_eq!(patch.xp_delta, Some(-50));
    }

    #[test]
    fn test_progression_patch_clone() {
        let json = r#"{"xp_delta": 100}"#;
        let patch: ProgressionPatch = serde_json::from_str(json).unwrap();
        let cloned = patch.clone();
        assert_eq!(patch.xp_delta, cloned.xp_delta);
    }

    #[test]
    fn test_progression_patch_debug() {
        let json = r#"{"xp_delta": 100}"#;
        let patch: ProgressionPatch = serde_json::from_str(json).unwrap();
        let debug_str = format!("{:?}", patch);
        assert!(debug_str.contains("ProgressionPatch"));
        assert!(debug_str.contains("100"));
    }
}
