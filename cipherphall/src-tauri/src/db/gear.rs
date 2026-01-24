// src-tauri/src/db/gear.rs
// Database types and functions for the gear/inventory system

use crate::db::connection;
use crate::Result;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;
use std::fmt;
use uuid::Uuid;

// ============================================================================
// Enums
// ============================================================================

/// Equipment slot types (10 total: 8 gear + 2 weapons)
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "camelCase")]
pub enum GearSlot {
    Head,
    Shoulders,
    Chest,
    Hands,
    Waist,
    Legs,
    Feet,
    Back,
    MainHand,
    OffHand,
}

impl fmt::Display for GearSlot {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let s = match self {
            GearSlot::Head => "head",
            GearSlot::Shoulders => "shoulders",
            GearSlot::Chest => "chest",
            GearSlot::Hands => "hands",
            GearSlot::Waist => "waist",
            GearSlot::Legs => "legs",
            GearSlot::Feet => "feet",
            GearSlot::Back => "back",
            GearSlot::MainHand => "mainHand",
            GearSlot::OffHand => "offHand",
        };
        write!(f, "{}", s)
    }
}

impl GearSlot {
    pub fn from_str(s: &str) -> Option<Self> {
        match s.to_lowercase().as_str() {
            "head" => Some(GearSlot::Head),
            "shoulders" => Some(GearSlot::Shoulders),
            "chest" => Some(GearSlot::Chest),
            "hands" => Some(GearSlot::Hands),
            "waist" => Some(GearSlot::Waist),
            "legs" => Some(GearSlot::Legs),
            "feet" => Some(GearSlot::Feet),
            "back" => Some(GearSlot::Back),
            "mainhand" => Some(GearSlot::MainHand),
            "offhand" => Some(GearSlot::OffHand),
            _ => None,
        }
    }

    pub fn all() -> Vec<GearSlot> {
        vec![
            GearSlot::Head,
            GearSlot::Shoulders,
            GearSlot::Chest,
            GearSlot::Hands,
            GearSlot::Waist,
            GearSlot::Legs,
            GearSlot::Feet,
            GearSlot::Back,
            GearSlot::MainHand,
            GearSlot::OffHand,
        ]
    }
}

/// Gear rarity tiers
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq, PartialOrd, Ord)]
#[serde(rename_all = "camelCase")]
pub enum GearRarity {
    Common,
    Uncommon,
    Rare,
    Epic,
    Legendary,
}

impl fmt::Display for GearRarity {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let s = match self {
            GearRarity::Common => "common",
            GearRarity::Uncommon => "uncommon",
            GearRarity::Rare => "rare",
            GearRarity::Epic => "epic",
            GearRarity::Legendary => "legendary",
        };
        write!(f, "{}", s)
    }
}

impl GearRarity {
    pub fn from_str(s: &str) -> Option<Self> {
        match s.to_lowercase().as_str() {
            "common" => Some(GearRarity::Common),
            "uncommon" => Some(GearRarity::Uncommon),
            "rare" => Some(GearRarity::Rare),
            "epic" => Some(GearRarity::Epic),
            "legendary" => Some(GearRarity::Legendary),
            _ => None,
        }
    }
}

// ============================================================================
// Structs
// ============================================================================

/// 3D attachment offset for gear meshes
#[derive(Clone, Debug, Serialize, Deserialize, Default)]
pub struct AttachOffset {
    pub x: f64,
    pub y: f64,
    pub z: f64,
}

/// Stat modifiers that gear can provide
#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct GearStatModifiers {
    // Base stats
    #[serde(skip_serializing_if = "Option::is_none")]
    pub perception: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub control: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub flow: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub nerve: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reputation: Option<i32>,
    // Combat stats
    #[serde(skip_serializing_if = "Option::is_none")]
    pub armor: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub energy: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hack_power: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cooldown_reduction: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub crit_chance: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub crit_damage: Option<f64>,
}

/// Gear item template (shared definition in database)
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GearTemplate {
    pub id: String,
    pub slug: String,
    pub name: String,
    pub description: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub flavor_text: Option<String>,
    pub slot: GearSlot,
    pub rarity: GearRarity,
    pub required_level: i32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub required_class: Option<Vec<String>>,
    pub stats: GearStatModifiers,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mesh_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub icon_path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub attach_point: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub attach_offset: Option<AttachOffset>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub attach_scale: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub set_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tags: Option<Vec<String>>,
    pub created_at: String,
}

/// Gear item instance (owned by a player)
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GearItem {
    // Instance-specific fields
    pub instance_id: String,
    pub template_id: String,
    pub acquired_at: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub inventory_slot: Option<i32>,
    // Template fields (flattened for convenience)
    pub id: String,
    pub slug: String,
    pub name: String,
    pub description: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub flavor_text: Option<String>,
    pub slot: GearSlot,
    pub rarity: GearRarity,
    pub required_level: i32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub required_class: Option<Vec<String>>,
    pub stats: GearStatModifiers,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mesh_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub icon_path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub attach_point: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub attach_offset: Option<AttachOffset>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub attach_scale: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub set_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tags: Option<Vec<String>>,
    pub created_at: String,
}

/// Base character stats
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct BaseStats {
    pub perception: i32,
    pub control: i32,
    pub flow: i32,
    pub nerve: i32,
    pub reputation: i32,
}

impl Default for BaseStats {
    fn default() -> Self {
        BaseStats {
            perception: 5,
            control: 5,
            flow: 5,
            nerve: 5,
            reputation: 0,
        }
    }
}

/// Complete player gear state (inventory + equipped + stats)
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayerGearState {
    pub inventory: Vec<GearItem>,
    pub equipped: HashMap<String, Option<GearItem>>,
    pub base_stats: BaseStats,
}

/// Result of equipping an item
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EquipResult {
    pub success: bool,
    pub previous_item: Option<GearItem>,
    pub new_item: GearItem,
    pub slot: GearSlot,
}

/// Result of unequipping an item
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UnequipResult {
    pub success: bool,
    pub item: GearItem,
    pub slot: GearSlot,
    pub new_inventory_slot: i32,
}

// ============================================================================
// Database Functions
// ============================================================================

/// Get all gear templates from the database
pub fn get_gear_templates() -> Result<Vec<GearTemplate>> {
    let mut client = connection::connect()?;
    let rows = client
        .query(
            "SELECT id, slug, name, description, flavor_text, slot, rarity,
                    required_level, required_class, stats, mesh_id, icon_path,
                    attach_point, attach_offset, attach_scale, set_id, tags, created_at
             FROM gear_templates
             ORDER BY required_level, rarity, name",
            &[],
        )
        .map_err(|e| e.to_string())?;

    let mut templates = Vec::new();
    for row in rows {
        let id: Uuid = row.get("id");
        let slot_str: String = row.get("slot");
        let rarity_str: String = row.get("rarity");
        let stats_json: Value = row.get("stats");
        let attach_offset_json: Option<Value> = row.get("attach_offset");
        let created_at: chrono::DateTime<chrono::Utc> = row.get("created_at");

        let template = GearTemplate {
            id: id.to_string(),
            slug: row.get("slug"),
            name: row.get("name"),
            description: row.get("description"),
            flavor_text: row.get("flavor_text"),
            slot: GearSlot::from_str(&slot_str).unwrap_or(GearSlot::Chest),
            rarity: GearRarity::from_str(&rarity_str).unwrap_or(GearRarity::Common),
            required_level: row.get("required_level"),
            required_class: row.get("required_class"),
            stats: serde_json::from_value(stats_json).unwrap_or_default(),
            mesh_id: row.get("mesh_id"),
            icon_path: row.get("icon_path"),
            attach_point: row.get("attach_point"),
            attach_offset: attach_offset_json.and_then(|v| serde_json::from_value(v).ok()),
            attach_scale: row.get("attach_scale"),
            set_id: row.get::<_, Option<Uuid>>("set_id").map(|u| u.to_string()),
            tags: row.get("tags"),
            created_at: created_at.to_rfc3339(),
        };
        templates.push(template);
    }

    Ok(templates)
}

/// Get a player's inventory (items not currently equipped)
pub fn get_player_inventory(player_id: &str) -> Result<Vec<GearItem>> {
    let player_uuid = Uuid::parse_str(player_id).map_err(|e| e.to_string())?;
    let mut client = connection::connect()?;

    let rows = client
        .query(
            "SELECT
                pgi.id as instance_id, pgi.template_id, pgi.acquired_at, pgi.inventory_slot,
                gt.id, gt.slug, gt.name, gt.description, gt.flavor_text, gt.slot, gt.rarity,
                gt.required_level, gt.required_class, gt.stats, gt.mesh_id, gt.icon_path,
                gt.attach_point, gt.attach_offset, gt.attach_scale, gt.set_id, gt.tags, gt.created_at
             FROM player_gear_inventory pgi
             JOIN gear_templates gt ON gt.id = pgi.template_id
             WHERE pgi.player_id = $1 AND pgi.inventory_slot IS NOT NULL
             ORDER BY pgi.inventory_slot",
            &[&player_uuid],
        )
        .map_err(|e| e.to_string())?;

    parse_gear_items(rows)
}

/// Get a player's equipped gear
pub fn get_equipped_gear(player_id: &str) -> Result<HashMap<GearSlot, GearItem>> {
    let player_uuid = Uuid::parse_str(player_id).map_err(|e| e.to_string())?;
    let mut client = connection::connect()?;

    let rows = client
        .query(
            "SELECT
                pgi.id as instance_id, pgi.template_id, pgi.acquired_at, pgi.inventory_slot,
                gt.id, gt.slug, gt.name, gt.description, gt.flavor_text, gt.slot, gt.rarity,
                gt.required_level, gt.required_class, gt.stats, gt.mesh_id, gt.icon_path,
                gt.attach_point, gt.attach_offset, gt.attach_scale, gt.set_id, gt.tags, gt.created_at,
                peg.slot as equipped_slot
             FROM player_equipped_gear peg
             JOIN player_gear_inventory pgi ON pgi.id = peg.item_id
             JOIN gear_templates gt ON gt.id = pgi.template_id
             WHERE peg.player_id = $1",
            &[&player_uuid],
        )
        .map_err(|e| e.to_string())?;

    let mut equipped = HashMap::new();
    for row in rows {
        let equipped_slot_str: String = row.get("equipped_slot");
        if let Some(slot) = GearSlot::from_str(&equipped_slot_str) {
            if let Ok(item) = parse_gear_item_row(&row) {
                equipped.insert(slot, item);
            }
        }
    }

    Ok(equipped)
}

/// Equip an item to a slot
pub fn equip_item(player_id: &str, slot: &GearSlot, item_id: &str) -> Result<EquipResult> {
    let player_uuid = Uuid::parse_str(player_id).map_err(|e| e.to_string())?;
    let item_uuid = Uuid::parse_str(item_id).map_err(|e| e.to_string())?;
    let mut client = connection::connect()?;

    // Check if there's already something equipped in this slot
    let previous = client
        .query_opt(
            "SELECT item_id FROM player_equipped_gear WHERE player_id = $1 AND slot = $2",
            &[&player_uuid, &slot.to_string()],
        )
        .map_err(|e| e.to_string())?;

    let previous_item = if let Some(prev_row) = previous {
        let prev_item_id: Uuid = prev_row.get("item_id");
        // Get the previous item details before unequipping
        let prev_item = get_gear_item_by_instance_id(&prev_item_id.to_string())?;
        // Find next available inventory slot
        let next_slot = find_next_inventory_slot(&mut client, &player_uuid)?;
        // Move previous item back to inventory
        client
            .execute(
                "UPDATE player_gear_inventory SET inventory_slot = $1 WHERE id = $2",
                &[&next_slot, &prev_item_id],
            )
            .map_err(|e| e.to_string())?;
        // Remove from equipped
        client
            .execute(
                "DELETE FROM player_equipped_gear WHERE player_id = $1 AND slot = $2",
                &[&player_uuid, &slot.to_string()],
            )
            .map_err(|e| e.to_string())?;
        Some(prev_item)
    } else {
        None
    };

    // Equip the new item
    client
        .execute(
            "INSERT INTO player_equipped_gear (player_id, slot, item_id) VALUES ($1, $2, $3)
             ON CONFLICT (player_id, slot) DO UPDATE SET item_id = $3, equipped_at = now()",
            &[&player_uuid, &slot.to_string(), &item_uuid],
        )
        .map_err(|e| e.to_string())?;

    // Clear inventory slot (handled by trigger but let's be explicit)
    client
        .execute(
            "UPDATE player_gear_inventory SET inventory_slot = NULL WHERE id = $1",
            &[&item_uuid],
        )
        .map_err(|e| e.to_string())?;

    let new_item = get_gear_item_by_instance_id(item_id)?;

    Ok(EquipResult {
        success: true,
        previous_item,
        new_item,
        slot: slot.clone(),
    })
}

/// Unequip an item from a slot
pub fn unequip_item(player_id: &str, slot: &GearSlot) -> Result<UnequipResult> {
    let player_uuid = Uuid::parse_str(player_id).map_err(|e| e.to_string())?;
    let mut client = connection::connect()?;

    // Get the currently equipped item
    let equipped_row = client
        .query_opt(
            "SELECT item_id FROM player_equipped_gear WHERE player_id = $1 AND slot = $2",
            &[&player_uuid, &slot.to_string()],
        )
        .map_err(|e| e.to_string())?
        .ok_or_else(|| "No item equipped in that slot".to_string())?;

    let item_id: Uuid = equipped_row.get("item_id");
    let item = get_gear_item_by_instance_id(&item_id.to_string())?;

    // Find next available inventory slot
    let next_slot = find_next_inventory_slot(&mut client, &player_uuid)?;

    // Remove from equipped
    client
        .execute(
            "DELETE FROM player_equipped_gear WHERE player_id = $1 AND slot = $2",
            &[&player_uuid, &slot.to_string()],
        )
        .map_err(|e| e.to_string())?;

    // Move to inventory
    client
        .execute(
            "UPDATE player_gear_inventory SET inventory_slot = $1 WHERE id = $2",
            &[&next_slot, &item_id],
        )
        .map_err(|e| e.to_string())?;

    Ok(UnequipResult {
        success: true,
        item,
        slot: slot.clone(),
        new_inventory_slot: next_slot,
    })
}

/// Add an item to a player's inventory from a template
pub fn add_item_to_inventory(player_id: &str, template_id: &str) -> Result<GearItem> {
    let player_uuid = Uuid::parse_str(player_id).map_err(|e| e.to_string())?;
    let template_uuid = Uuid::parse_str(template_id).map_err(|e| e.to_string())?;
    let mut client = connection::connect()?;

    // Find next available slot
    let next_slot = find_next_inventory_slot(&mut client, &player_uuid)?;

    // Create the item instance
    let instance_id = Uuid::new_v4();
    client
        .execute(
            "INSERT INTO player_gear_inventory (id, player_id, template_id, inventory_slot)
             VALUES ($1, $2, $3, $4)",
            &[&instance_id, &player_uuid, &template_uuid, &next_slot],
        )
        .map_err(|e| e.to_string())?;

    get_gear_item_by_instance_id(&instance_id.to_string())
}

/// Remove an item from a player's inventory
pub fn remove_item_from_inventory(player_id: &str, item_id: &str) -> Result<()> {
    let player_uuid = Uuid::parse_str(player_id).map_err(|e| e.to_string())?;
    let item_uuid = Uuid::parse_str(item_id).map_err(|e| e.to_string())?;
    let mut client = connection::connect()?;

    client
        .execute(
            "DELETE FROM player_gear_inventory WHERE id = $1 AND player_id = $2",
            &[&item_uuid, &player_uuid],
        )
        .map_err(|e| e.to_string())?;

    Ok(())
}

/// Get the complete gear state for a player
pub fn get_player_gear_state(player_id: &str) -> Result<PlayerGearState> {
    let inventory = get_player_inventory(player_id)?;
    let equipped_map = get_equipped_gear(player_id)?;

    // Convert HashMap<GearSlot, GearItem> to HashMap<String, Option<GearItem>>
    let mut equipped: HashMap<String, Option<GearItem>> = HashMap::new();
    for slot in GearSlot::all() {
        let slot_str = slot.to_string();
        equipped.insert(slot_str.clone(), equipped_map.get(&slot).cloned());
    }

    // Get base stats from player progression
    // For now, use defaults; in future, integrate with player.rs
    let base_stats = BaseStats::default();

    Ok(PlayerGearState {
        inventory,
        equipped,
        base_stats,
    })
}

// ============================================================================
// Helper Functions
// ============================================================================

fn find_next_inventory_slot(client: &mut postgres::Client, player_id: &Uuid) -> Result<i32> {
    let row = client
        .query_one(
            "SELECT COALESCE(
                (SELECT MIN(slot) FROM generate_series(0, 35) AS slot
                 WHERE slot NOT IN (
                     SELECT inventory_slot FROM player_gear_inventory
                     WHERE player_id = $1 AND inventory_slot IS NOT NULL
                 )),
                -1
             ) as next_slot",
            &[player_id],
        )
        .map_err(|e| e.to_string())?;

    let next_slot: i32 = row.get("next_slot");
    if next_slot < 0 {
        return Err("Inventory is full".to_string());
    }
    Ok(next_slot)
}

fn get_gear_item_by_instance_id(instance_id: &str) -> Result<GearItem> {
    let instance_uuid = Uuid::parse_str(instance_id).map_err(|e| e.to_string())?;
    let mut client = connection::connect()?;

    let row = client
        .query_one(
            "SELECT
                pgi.id as instance_id, pgi.template_id, pgi.acquired_at, pgi.inventory_slot,
                gt.id, gt.slug, gt.name, gt.description, gt.flavor_text, gt.slot, gt.rarity,
                gt.required_level, gt.required_class, gt.stats, gt.mesh_id, gt.icon_path,
                gt.attach_point, gt.attach_offset, gt.attach_scale, gt.set_id, gt.tags, gt.created_at
             FROM player_gear_inventory pgi
             JOIN gear_templates gt ON gt.id = pgi.template_id
             WHERE pgi.id = $1",
            &[&instance_uuid],
        )
        .map_err(|e| e.to_string())?;

    parse_gear_item_row(&row)
}

fn parse_gear_items(rows: Vec<postgres::Row>) -> Result<Vec<GearItem>> {
    let mut items = Vec::new();
    for row in rows {
        items.push(parse_gear_item_row(&row)?);
    }
    Ok(items)
}

fn parse_gear_item_row(row: &postgres::Row) -> Result<GearItem> {
    let instance_id: Uuid = row.get("instance_id");
    let template_id: Uuid = row.get("template_id");
    let acquired_at: chrono::DateTime<chrono::Utc> = row.get("acquired_at");
    let inventory_slot: Option<i32> = row.get("inventory_slot");
    let id: Uuid = row.get("id");
    let slot_str: String = row.get("slot");
    let rarity_str: String = row.get("rarity");
    let stats_json: Value = row.get("stats");
    let attach_offset_json: Option<Value> = row.get("attach_offset");
    let created_at: chrono::DateTime<chrono::Utc> = row.get("created_at");

    Ok(GearItem {
        instance_id: instance_id.to_string(),
        template_id: template_id.to_string(),
        acquired_at: acquired_at.to_rfc3339(),
        inventory_slot,
        id: id.to_string(),
        slug: row.get("slug"),
        name: row.get("name"),
        description: row.get("description"),
        flavor_text: row.get("flavor_text"),
        slot: GearSlot::from_str(&slot_str).unwrap_or(GearSlot::Chest),
        rarity: GearRarity::from_str(&rarity_str).unwrap_or(GearRarity::Common),
        required_level: row.get("required_level"),
        required_class: row.get("required_class"),
        stats: serde_json::from_value(stats_json).unwrap_or_default(),
        mesh_id: row.get("mesh_id"),
        icon_path: row.get("icon_path"),
        attach_point: row.get("attach_point"),
        attach_offset: attach_offset_json.and_then(|v| serde_json::from_value(v).ok()),
        attach_scale: row.get("attach_scale"),
        set_id: row.get::<_, Option<Uuid>>("set_id").map(|u| u.to_string()),
        tags: row.get("tags"),
        created_at: created_at.to_rfc3339(),
    })
}

// ============================================================================
// Tests
// ============================================================================

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_gear_slot_from_str() {
        assert_eq!(GearSlot::from_str("head"), Some(GearSlot::Head));
        assert_eq!(GearSlot::from_str("HEAD"), Some(GearSlot::Head));
        assert_eq!(GearSlot::from_str("mainhand"), Some(GearSlot::MainHand));
        assert_eq!(GearSlot::from_str("invalid"), None);
    }

    #[test]
    fn test_gear_slot_display() {
        assert_eq!(GearSlot::Head.to_string(), "head");
        assert_eq!(GearSlot::MainHand.to_string(), "mainHand");
        assert_eq!(GearSlot::OffHand.to_string(), "offHand");
    }

    #[test]
    fn test_gear_slot_all() {
        let all = GearSlot::all();
        assert_eq!(all.len(), 10);
        assert!(all.contains(&GearSlot::Head));
        assert!(all.contains(&GearSlot::MainHand));
    }

    #[test]
    fn test_gear_rarity_from_str() {
        assert_eq!(GearRarity::from_str("common"), Some(GearRarity::Common));
        assert_eq!(GearRarity::from_str("LEGENDARY"), Some(GearRarity::Legendary));
        assert_eq!(GearRarity::from_str("invalid"), None);
    }

    #[test]
    fn test_gear_rarity_display() {
        assert_eq!(GearRarity::Common.to_string(), "common");
        assert_eq!(GearRarity::Legendary.to_string(), "legendary");
    }

    #[test]
    fn test_gear_rarity_ordering() {
        assert!(GearRarity::Common < GearRarity::Uncommon);
        assert!(GearRarity::Uncommon < GearRarity::Rare);
        assert!(GearRarity::Rare < GearRarity::Epic);
        assert!(GearRarity::Epic < GearRarity::Legendary);
    }

    #[test]
    fn test_attach_offset_default() {
        let offset = AttachOffset::default();
        assert_eq!(offset.x, 0.0);
        assert_eq!(offset.y, 0.0);
        assert_eq!(offset.z, 0.0);
    }

    #[test]
    fn test_gear_stat_modifiers_default() {
        let stats = GearStatModifiers::default();
        assert!(stats.perception.is_none());
        assert!(stats.armor.is_none());
    }

    #[test]
    fn test_gear_stat_modifiers_serialization() {
        let stats = GearStatModifiers {
            perception: Some(5),
            armor: Some(10),
            ..Default::default()
        };
        let json = serde_json::to_string(&stats).unwrap();
        assert!(json.contains("perception"));
        assert!(json.contains("armor"));
        // Optional fields that are None should be skipped
        assert!(!json.contains("flow"));
    }

    #[test]
    fn test_base_stats_default() {
        let stats = BaseStats::default();
        assert_eq!(stats.perception, 5);
        assert_eq!(stats.control, 5);
        assert_eq!(stats.flow, 5);
        assert_eq!(stats.nerve, 5);
        assert_eq!(stats.reputation, 0);
    }

    #[test]
    fn test_gear_slot_hash() {
        use std::collections::HashSet;
        let mut set = HashSet::new();
        set.insert(GearSlot::Head);
        set.insert(GearSlot::Chest);
        assert!(set.contains(&GearSlot::Head));
        assert!(!set.contains(&GearSlot::Feet));
    }

    #[test]
    fn test_gear_rarity_clone() {
        let rarity = GearRarity::Epic;
        let cloned = rarity.clone();
        assert_eq!(rarity, cloned);
    }

    #[test]
    fn test_gear_slot_clone() {
        let slot = GearSlot::MainHand;
        let cloned = slot.clone();
        assert_eq!(slot, cloned);
    }
}
